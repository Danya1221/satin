/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const { test, beforeEach } = require('node:test');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
let session = null;
let cookie = '';
let state;
const clone = value => structuredClone(value);
const makeDb = get => ({
  product: { findMany: async () => get().products || [] },
  siteSetting: {
    findUnique: async ({where}) => get().settings[where.key] || null,
    upsert: async ({where,create,update}) => { const current = get().settings[where.key]; return get().settings[where.key] = current ? {...current,...update} : {...create,updatedAt:new Date()}; },
  },
  pageBlock: {
    findUnique: async ({where}) => get().blocks[where.id] || null,
    count: async ({where}) => Object.values(get().blocks).filter(b => b.pageKey === where.pageKey).length,
    findMany: async ({where}) => Object.values(get().blocks).filter(b => !where || b.pageKey === where.pageKey),
    createMany: async () => { throw new Error('Deleted blocks must not be recreated'); },
    update: async ({where,data}) => { if (!get().blocks[where.id]) throw new Error('missing'); return get().blocks[where.id] = {...get().blocks[where.id],...data,updatedAt:new Date()}; },
  },
  siteBanner: {
    findUnique: async ({where}) => get().banners?.[where.id] || null,
    update: async ({where,data}) => get().banners[where.id] = {...get().banners[where.id],...data,updatedAt:new Date()},
  },
  siteBenefit: {
    findUnique: async ({where}) => get().benefits?.[where.id] || null,
    update: async ({where,data}) => get().benefits[where.id] = {...get().benefits[where.id],...data,updatedAt:new Date()},
  },
  category: { findFirst: async ({where}) => where.slug === 'смартфон' ? {slug:'смартфон',name:'Смартфоны',description:'',image:'',seoTitle:'',seoDescription:''} : null, findMany: async ({where,select}) => (get().categories || []).filter(category => category.status === where.status).map(category => select ? Object.fromEntries(Object.keys(select).map(key=>[key,category[key]])) : category) },
  supportRequest: { findFirst: async ({where}) => get().requests.find(record => where.OR.some(condition => condition.id === record.id || condition.publicId === record.publicId)) || null },
});
const prisma = makeDb(() => state);
prisma.$transaction = async work => { const draft = clone(state); const result = await work(makeDb(() => draft)); state = draft; return result; };
const load = Module._load, resolve = Module._resolveFilename;
Module._load = function(request,...args) {
  if (request === 'server-only') return {};
  if (request === '@/lib/db') return { prisma };
  if (request === '@/lib/auth') return { getAuthSession: async () => session, normalizeAdminRoles: (roles, fallback = ['manager']) => roles?.length ? roles : fallback };
  if (request === 'next/headers') return { cookies: async () => ({get: () => cookie ? {value:cookie} : undefined}) };
  return load.call(this,request,...args);
};
Module._resolveFilename = function(request,...args) { return resolve.call(this,request.startsWith('@/') ? path.join(root,'src',request.slice(2)) : request,...args); };
for (const extension of ['.ts','.tsx']) Module._extensions[extension] = function(module,filename) { module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,filename); };
const React = require('react');
const { renderToStaticMarkup: renderMarkup } = require('react-dom/server');
const { AppRouterContext } = require('next/dist/shared/lib/app-router-context.shared-runtime');
const renderToStaticMarkup = node => renderMarkup(React.createElement(AppRouterContext.Provider, { value: { prefetch() {} } }, node));
const { NextRequest } = require('next/server');
const { PATCH } = require('../src/app/api/admin/site-editor/route.ts');
const { getPublicCategoryBySlug } = require('../src/lib/public-categories-db.ts');
const { getPublicPageBlocks } = require('../src/lib/page-builder-db.ts');
const { defaultLegalSettings } = require('../src/lib/legal-settings.ts');
const { legalVersion, validateConsent } = require('../src/lib/legal-db.ts');
const { mayReadSupport, supportTokenHash } = require('../src/lib/support-access.ts');
const { adminSectionAccess, getAdminSection } = require('../src/lib/admin-policy.ts');
const { allowedAdminNavigation } = require('../src/lib/admin-navigation.ts');
const { safeStoreHref } = require('../src/lib/route-paths.ts');
const Home = require('../src/app/home-client.tsx').default;
const { ThemeProvider } = require('../src/components/theme-provider.tsx');
const { SiteFooter } = require('../src/components/site-footer.tsx');
const { GET: getAdminSettings } = require('../src/app/api/admin/site-settings/route.ts');
const stamp = '2026-09-09T00:00:00.000Z';
const block = (id,type='text-image',settings={}) => ({id,type,pageKey:'home',title:id,description:'',enabled:true,sortOrder:10,settings,updatedAt:new Date(stamp),createdAt:new Date(stamp)});
const inputBlock = item => ({...item,updatedAt:item.updatedAt.toISOString(),createdAt:item.createdAt.toISOString()});
const save = body => PATCH(new NextRequest('https://store.test/api/admin/site-editor',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}));
const render = element => renderToStaticMarkup(React.createElement(ThemeProvider,null,element));
beforeEach(() => { session = {role:'admin',roles:['owner']}; cookie = ''; state = {settings:{site:{key:'site',value:{branding:{storeName:'Исходный магазин'}}},legal:{key:'legal',value:defaultLegalSettings}},blocks:{a:block('a'),b:block('b')},requests:[]}; });
test('Cyrillic category route resolves the encoded segment and returns a canonical URL', async () => { const category = await getPublicCategoryBySlug('%D1%81%D0%BC%D0%B0%D1%80%D1%82%D1%84%D0%BE%D0%BD'); assert.equal(category.slug,'смартфон'); assert.equal(category.href,'/catalog/'+encodeURIComponent('смартфон')); });
test('Real unknown category remains not found', async () => { assert.equal(await getPublicCategoryBySlug('missing-category'),null); });
test('Save all commits both edited modules and site settings together', async () => { const response = await save({blocks:[{...inputBlock(state.blocks.a),settings:{title:'Первый'}},{...inputBlock(state.blocks.b),settings:{title:'Второй'}}],site:{branding:{storeName:'Новый магазин'}}}); assert.equal(response.status,200); assert.equal(state.blocks.a.settings.title,'Первый'); assert.equal(state.blocks.b.settings.title,'Второй'); assert.equal(state.settings.site.value.branding.storeName,'Новый магазин'); });
test('A stale module rolls back the entire save, including other modules and branding', async () => { const before = clone(state); const response = await save({blocks:[{...inputBlock(state.blocks.a),settings:{title:'Must not commit'}},{...inputBlock(state.blocks.b),updatedAt:'2020-01-01T00:00:00.000Z'}],site:{branding:{storeName:'Must not commit'}}}); assert.equal(response.status,409); assert.deepEqual(state,before); });
test('Support staff cannot publish editor changes', async () => { session.roles = ['support']; assert.equal((await save({blocks:[inputBlock(state.blocks.a)]})).status,403); });
test('An existing empty page stays empty after deleting its final block', async () => { state.blocks={}; state.settings['page-blocks-initialized:home']={value:true}; assert.deepEqual(await getPublicPageBlocks('home'),[]); });
test('An explicitly disabled homepage never restores default hero or sections', () => { const html=render(React.createElement(Home,{initialData:{pageBlocks:[],products:[],categories:[]}})); assert(!html.includes('store-hero')); assert(!html.includes('Ближе к тому')); assert(html.includes('store-footer')); });
test('Hero and support module copy from the editor is rendered', () => { const html=render(React.createElement(Home,{initialData:{pageBlocks:[{...block('hero','hero',{title:'Мой первый экран',subtitle:'Мой текст',buttonText:'Выбрать',buttonHref:'/new'}),updatedAt:stamp,createdAt:stamp},{...block('help','support',{title:'Моя поддержка',subtitle:'Мы рядом'}),sortOrder:20,updatedAt:stamp,createdAt:stamp}]}})); assert(html.includes('Мой первый экран')); assert(html.includes('Мой текст')); assert(html.includes('Моя поддержка')); assert(html.includes('Мы рядом')); });
test('Manual promotional content is not replaced by an unrelated library banner', () => { const html=render(React.createElement(Home,{initialData:{pageBlocks:[{...block('promo','promo-banner',{title:'Ручной заголовок',bannerId:''}),updatedAt:stamp,createdAt:stamp}],banners:[{id:'other',enabled:true,title:'Чужой баннер',sortOrder:1,placement:'manual'}]}})); assert(html.includes('Ручной заголовок')); assert(!html.includes('Чужой баннер')); });
test('Every footer page and every permitted admin tab has a route', () => { const html=render(React.createElement(SiteFooter)); for(const [,href] of html.matchAll(/href="(\/[^"?#]*)"/g)){const target=href==='/'?'src/app/page.tsx':`src/app${href}/page.tsx`; assert(fs.existsSync(path.join(root,target)),`Missing footer route: ${href}`);} for(const role of ['owner','admin','manager','content','support']) for(const link of allowedAdminNavigation([role])) { assert(fs.existsSync(path.join(root,'src/app',link.href,'page.tsx')),link.href); assert(adminSectionAccess[getAdminSection(link.href)].includes(role),`${role} cannot open advertised ${link.href}`); } });
test('Content staff cannot retrieve integration tokens through the all-settings scope', async () => { session.roles=['content']; const r=await getAdminSettings(new NextRequest('https://store.test/api/admin/site-settings?scope=all')); assert.equal(r.status,403); });
test('Unchecked and outdated personal-data consents are rejected', async () => { await assert.rejects(validateConsent({accepted:false},'order')); await assert.rejects(validateConsent({accepted:true,version:'old'},'order')); const proof=await validateConsent({accepted:true,version:legalVersion(defaultLegalSettings)},'order'); assert.equal(proof.purpose,'order'); assert(proof.documentText.includes('не включает рекламу')); assert.equal(proof.documentHash.length,64); });
test('Private support history is accessible only to its owner, authorized staff or the guest cookie', async () => { const secret='a'.repeat(64); state.requests=[{id:'r1',publicId:'SUP-1',customerId:'customer-1',guestTokenHash:supportTokenHash(secret)}]; session=null; assert.equal(await mayReadSupport('SUP-1'),false); cookie='b'.repeat(64); assert.equal(await mayReadSupport('SUP-1'),false); cookie=secret; assert.equal(await mayReadSupport('SUP-1'),true); cookie=''; session={role:'customer',customerId:'customer-2'}; assert.equal(await mayReadSupport('SUP-1'),false); session.customerId='customer-1'; assert.equal(await mayReadSupport('SUP-1'),true); session={role:'admin',roles:['support']}; assert.equal(await mayReadSupport('SUP-1'),true); session.roles=['content']; assert.equal(await mayReadSupport('SUP-1'),false); });
test('Unsafe editor links cannot execute scripts or change origin using a scheme-relative URL', () => { for (const href of ['javascript:alert(1)','//evil.test','/\\evil.test','data:text/html,test']) assert.equal(safeStoreHref(href),'/catalog'); assert.equal(safeStoreHref('/returns'),'/returns'); });

test('Editing banner text preserves the original stored image and saves with all page changes', async () => {
  state.banners = {hero:{id:'hero',adminTitle:'Hero',title:'Old title',imageLight:'data:image/png;base64,AA==',imageDark:'',imageMobile:'',createdAt:new Date(stamp),updatedAt:new Date(stamp)}};
  const banner = {...state.banners.hero,title:'New title',imageLight:'/api/public-image/banner/hero/imageLight?v=1',updatedAt:stamp,createdAt:stamp};
  const response = await save({blocks:[{...inputBlock(state.blocks.a),settings:{title:'Updated page'}}],media:{banners:[banner],benefits:[]}});
  assert.equal(response.status,200); assert.equal(state.banners.hero.title,'New title'); assert.equal(state.banners.hero.imageLight,'data:image/png;base64,AA=='); assert.equal(state.blocks.a.settings.title,'Updated page');
});
test('A concurrently changed banner rolls back page edits as part of save all', async () => {
  state.banners = {hero:{id:'hero',updatedAt:new Date(stamp)}};
  const before=clone(state); const response=await save({blocks:[{...inputBlock(state.blocks.a),settings:{title:'Do not publish'}}],media:{banners:[{id:'hero',title:'stale',updatedAt:'2020-01-01T00:00:00.000Z'}],benefits:[]}});
  assert.equal(response.status,409); assert.deepEqual(state,before);
});


test('Editor response provides timestamps for an immediate second save', async () => {
 const response = await save({blocks:[{...inputBlock(state.blocks.a),settings:{title:'First'}}]});
 assert.equal(response.status,200); const body=await response.json();
 const saved=body.blocks.find(item=>item.id==='a'); assert(saved.updatedAt);
 const second=await save({blocks:[{...saved,settings:{title:'Second'}}]});
 assert.equal(second.status,200); assert.equal(state.blocks.a.settings.title,'Second');
});


test('New information pages initialize without inserting an empty block batch', async () => {
 delete state.settings['page-blocks-initialized:delivery'];
 const blocks = await getPublicPageBlocks('delivery');
 assert.deepEqual(blocks, []);
 assert.equal(state.settings['page-blocks-initialized:delivery'].value, true);
});

test('Fresh storefront branding uses the original Quantumm logo, while custom branding remains editable', () => {
  const { normalizeSiteEditorSettings } = require('../src/lib/site-settings-db.ts');
  const defaults = normalizeSiteEditorSettings(undefined, false);
  assert.equal(defaults.branding.storeName, 'Quantumm');
  assert.equal(defaults.branding.logoLight, '/logo-light.png');
  assert.equal(defaults.branding.logoDark, '/logo-light.png');
  assert.equal(defaults.seo.homeTitle, 'Quantumm — магазин техники');
  assert(fs.existsSync(path.join(root, 'public', defaults.branding.logoLight)));
  assert(fs.existsSync(path.join(root, 'public', defaults.branding.favicon)));
  const custom = normalizeSiteEditorSettings({
    branding: { storeName: 'Custom', logoLight: '/my-logo.png' },
  }, false);
  assert.equal(custom.branding.storeName, 'Custom');
  assert.equal(custom.branding.logoLight, '/my-logo.png');
});

test('Home categories use editorial artwork, preserve uploaded images, and fall back to glyphs for custom categories', () => {
  const html = render(React.createElement(Home,{initialData:{
    pageBlocks:[{...block('categories','category-grid',{title:'Категории'}),updatedAt:stamp,createdAt:stamp}],
    categories:[
      {id:'phone',slug:'smartphones',name:'Смартфоны',href:'/catalog/smartphones',description:''},
      {id:'laptop',slug:'laptops',name:'Ноутбуки',href:'/catalog/laptops',description:''},
      {id:'custom',slug:'custom',name:'Фото категории',href:'/catalog/custom',description:'',image:'/images/technology-hero.webp'},
      {id:'other',slug:'other',name:'Другие товары',href:'/catalog/other',description:''},
    ]
  }}));
  assert(html.includes('Смартфоны'));
  assert(html.includes('Ноутбуки'));
  assert(html.includes('data-has-image="false"'));
  assert(html.includes('studio-directory-grid'));
  assert(!html.includes('Следующие категории'));
  assert(html.includes('showroom-nav-dropdown'));
  assert(html.includes('/studio/phone-silver.webp') || html.includes('%2Fstudio%2Fphone-silver.webp'));
  assert(html.includes('/studio/laptop-blue.webp') || html.includes('%2Fstudio%2Flaptop-blue.webp'));
  assert(html.includes('studio-directory-featured')); assert(html.includes('studio-directory-index'));
  assert(html.includes('category-glyph'));
  assert(html.includes('data-has-image="true"'));
  assert(html.includes('technology-hero.webp'));
});

test('Every built-in Quantumm artwork resolves to an existing optimized static asset', () => {
  const { categoryArtwork, DEFAULT_HERO_ARTWORK } = require('../src/lib/category-artwork.ts');
  const categories = ['smartphones','laptops','tablets','headphones','watches','accessories','home','vacuums','beauty','monitors','gaming','tv'];
  for (const slug of categories) assert(fs.existsSync(path.join(root,'public',categoryArtwork(slug))));
  assert(fs.existsSync(path.join(root,'public',DEFAULT_HERO_ARTWORK)));
  assert.equal(categoryArtwork('custom-slug'), '');
});

test('Studio homepage renders a real sidebar, theme control and independent category features', () => {
  const categories = [
    { id:'phone',slug:'smartphones',name:'Смартфоны',description:'',href:'/catalog/smartphones' },
    { id:'audio',slug:'headphones',name:'Наушники',description:'',href:'/catalog/headphones' },
    { id:'laptop',slug:'laptops',name:'Ноутбуки',description:'',href:'/catalog/laptops' },
  ];
  const products = [
    { slug:'iphone-17', name:'iPhone 17', category:'smartphones', price:'100 000 ₽', colors:[] },
    { slug:'poco-f8-ultra', name:'POCO F8 Ultra', category:'smartphones', price:'75 000 ₽', colors:[] },
  ];
  const html = render(React.createElement(Home,{ initialData:{ categories, products, pageBlocks:[block('hero','hero'),block('categories','category-grid')] } }));
  assert(html.includes('studio-sidebar'));
  assert(html.includes('Категории каталога'));
  assert(html.includes('Включить тёмную тему'));
  assert(html.includes('studio-intro'));
  assert(html.includes('По-твоему.'));
  assert(html.includes('studio-highlights'));
  assert(html.includes('href="/catalog/smartphones"'));
  assert(html.includes('href="/catalog/headphones"'));
  assert(html.includes('Найди своё'));
  const interests = html.slice(html.indexOf('class="studio-selection"'), html.indexOf('class="studio-directory"'));
  assert.match(interests, /<button[^>]*aria-pressed="false"[^>]*><svg[^]*?<\/svg>Для игр<\/button>/);
  assert(interests.includes('Мобильная свобода'));
  assert(!interests.includes('href="/catalog/'));
  assert(!interests.includes('Для спорта'));
  for (const image of ['phone-orange','headphones-blue','laptop-blue','phone-silver','headphones-violet','speaker']) assert(fs.existsSync(path.join(root,'public/images/quantumm/studio',image+'.webp')));
});

test('Studio homepage keeps uploaded single banners and multi-slide banner controls', () => {
 const banner = {id:'custom',title:'Мой баннер',adminTitle:'Мой баннер',enabled:true,placement:'home',imageLight:'/images/custom.webp',sortOrder:1};
 const custom = render(React.createElement(Home,{initialData:{pageBlocks:[block('hero','hero')],banners:[banner]}}));
 assert(custom.includes('/images/custom.webp')); assert(custom.includes('Мой баннер')); assert(!custom.includes('studio-intro-copy'));
 const multi = render(React.createElement(Home,{initialData:{pageBlocks:[block('hero','hero')],banners:[banner,{...banner,id:'second',title:'Второй баннер',sortOrder:2}]}}));
 assert(multi.includes('Следующий баннер')); assert(multi.includes('Предыдущий баннер'));
});


test('Studio lower homepage preserves editable benefits, links, thumbnails and footer themes', () => {
 const slugs = ['smartphones','laptops','tablets','headphones','watches','accessories','home','vacuums','beauty','monitors','gaming','tv'];
 const categories=slugs.map(slug=>({id:slug,slug,name:slug,description:'',href:'/catalog/'+slug}));
 const benefits=[{id:'one',title:'Только оригинал',description:'Проверенные поставщики',enabled:true,href:'/returns',image:'',icon:'',sortOrder:1},{id:'two',title:'Своя гарантия',description:'Из редактора',enabled:true,href:'',image:'/custom-benefit.webp',icon:'',sortOrder:2}];
 const html=render(React.createElement(Home,{initialData:{categories,benefits,pageBlocks:[block('categories','category-grid',{limit:12}),block('benefits','benefits',{title:'Наши преимущества',limit:6}),block('support','support',{title:'Помощь покупателям',subtitle:'Поддержка'})]}}));
 assert.equal((html.match(/class="studio-directory-item"/g)||[]).length,12);
 for(const slug of slugs) assert(fs.existsSync(path.join(root,'public/images/quantumm/studio/categories',slug+'.webp')));
 assert(html.includes('studio-trust-grid')); assert(html.includes('Наши преимущества')); assert(html.includes('Своя гарантия')); assert(html.includes('custom-benefit.webp'));
 assert(html.includes('studio-service-cta')); assert(html.includes('studio-service-faq')); assert(!html.includes('studio-service-card-blue')); assert(!html.includes('data-featured="true"')); assert(html.includes('Помощь покупателям'));
 assert(html.includes('studio-theme-switch')); assert(html.includes('aria-label="Светлая тема"')); assert(html.includes('aria-label="Тёмная тема"'));
});

test('Compound iPad choices resolve the original variants and clear only conflicting options', () => {
 const { parseTabletVersion, toggleConfiguration } = require('../src/lib/product-configuration.ts');
 const old = '11″ · M4 · Wi-Fi';
 const next = '13″ · M5 · Wi-Fi + Cellular';
 const previousVersion = parseTabletVersion(old);
 const nextVersion = parseTabletVersion(next);
 assert.deepEqual(previousVersion, {diagonal:'11″',chip:'M4',connection:'Wi-Fi'});
 assert.deepEqual(nextVersion, {diagonal:'13″',chip:'M5',connection:'Wi-Fi + Cellular'});
 assert.deepEqual(parseTabletVersion('A17 Pro · Wi-Fi + Cellular'),{diagonal:'',chip:'A17 Pro',connection:'Wi-Fi + Cellular'});
 assert.equal(parseTabletVersion('Custom edition'),null);
 const input = {color:'Silver',memory:'256GB',...previousVersion};
 const options = [input,{color:'Silver',memory:'256GB',...nextVersion}];
 assert.deepEqual(toggleConfiguration(input,'chip','M5',options),{
  color:'Silver',memory:'256GB',diagonal:'',chip:'M5',connection:'',
 });
});

test('Navigation payload contains only active categories and omits image data', async () => {
 const { getPublicNavigationCategories } = require('../src/lib/public-categories-db.ts');
 state.categories=[{slug:'смартфоны',name:'Смартфоны',status:'active',image:'data:image/png;base64,abc'},{slug:'hidden',name:'Скрытая',status:'inactive'}];
 const categories=await getPublicNavigationCategories();
 assert.deepEqual(categories,[{id:'смартфоны',slug:'смартфоны',name:'Смартфоны',href:'/catalog/'+encodeURIComponent('смартфоны')}]);
});

test('A header without page-specific category props renders the shared root navigation synchronously', () => {
 const { StoreNavigationProvider } = require('../src/components/store-navigation.tsx');
 const { SiteHeader } = require('../src/components/site-header.tsx');
 const categories=[{id:'phone',slug:'smartphones',name:'Смартфоны',href:'/catalog/smartphones'},{id:'watch',slug:'watches',name:'Часы',href:'/catalog/watches'}];
 const html=render(React.createElement(StoreNavigationProvider,{initialCategories:categories},React.createElement(SiteHeader)));
 assert(html.includes('Смартфоны')); assert(html.includes('Часы')); assert(!html.includes('Все разделы')); assert(html.includes('Помощь покупателям'));
});


test('Header reserves the Quantumm brand immediately before asynchronously loaded settings', () => {
 const { SiteHeader } = require('../src/components/site-header.tsx');
 const first=render(React.createElement(SiteHeader));
 assert.match(first, /class="store-brand studio-sidebar-brand"[^>]*>\s*<img[^>]*src="\/logo-light\.png"/);
 const custom=render(React.createElement(SiteHeader,{initialSettings:{branding:{storeName:'Custom',logoLight:'/custom.png',logoDark:'/custom.png'}}}));
 assert.match(custom, /class="store-brand studio-sidebar-brand"[^>]*>\s*<img[^>]*src="\/custom\.png"/);
});

test('iPhone configurations stay within one card and unpriced positions cannot be purchased', async () => {
  const { getPublicCatalogData } = require('../src/lib/public-catalog-db.ts');
  const base = {title:'iPhone 17',slug:'test-position',sku:'test-sku',memory:'256 ГБ',color:'Black',colorHex:'#202020',sim:'eSIM',images:[],price:0,oldPrice:null,stock:7,status:'active',relatedProductIds:[]};
  state.products = [{id:'iphone-test',slug:'iphone-17',name:'iPhone 17',brand:'Apple',categorySlug:'smartphones',category:{name:'Смартфоны'},description:'',shortDescription:'',descriptionBlocks:[],characteristics:'',image:'',promoImage:'',images:[],colors:[],status:'active',isNew:false,isPopular:false,sortOrder:1,variants:[base,{...base,sku:'test-sku-2',slug:'test-position-2',memory:'512 ГБ',price:69000,stock:2}]}];
  const catalog = await getPublicCatalogData();
  assert.equal(catalog.productCards.length,1);
  assert.equal(catalog.positions.length,2);
  assert.equal(catalog.positions[0].price,'Цена по запросу');
  assert.equal(catalog.positions[0].stock,0);
  assert.equal(catalog.positions[0].status,'out_of_stock');
  assert.equal(catalog.positions[1].stock,2);
  assert.equal(catalog.positions[1].status,'active');
});

test('catalog filtering keeps one model card and carries uniquely matched options into its detail page', () => {
  const { groupCatalogModelMatches } = require('../src/lib/catalog-model-matches.ts');
  const product = {slug:'iphone-17',name:'iPhone 17',price:'Цена по запросу',colors:['#000000','#ffffff']};
  const base = {modelSlug:product.slug,product,sku:'one',memory:'256 ГБ',color:'Black',sim:'eSIM',price:'Цена по запросу'};
  const matches = groupCatalogModelMatches([base,{...base,sku:'two',color:'White'},{...base,sku:'three',modelSlug:'iphone-17-pro',product:{...product,slug:'iphone-17-pro'},color:'Silver'}]);
  assert.equal(matches.length,2);
  assert.equal(matches[0].product.name,'iPhone 17');
  assert.equal(matches[0].product.price,'Цена по запросу');
  const query = new URL(matches[0].href,'https://store.test').searchParams;
  assert.equal(query.get('memory'),'256 ГБ');
  assert.equal(query.get('sim'),'eSIM');
  assert.equal(query.has('color'),false);
  assert.equal(query.has('sku'),false);
  assert.equal(new URL(matches[1].href,'https://store.test').searchParams.get('sku'),'three');
});

test('search resolves exact iPhone memory and color, keeps SIM choice and does not mix variants', async () => {
  const { GET } = require('../src/app/api/catalog-search/route.ts');
  const { buildCatalogSearch, scoreCatalogSearchTarget } = require('../src/lib/search-v2.ts');
  const product = {slug:'iphone-17-pro-max',name:'iPhone 17 Pro Max',brand:'Apple',categorySlug:'smartphones',category:{name:'Смартфоны'},description:'Все цвета Silver Deep Blue и память 256 ГБ 512 ГБ',shortDescription:'',colors:['#34475D','#eeeeee'],images:['/silver.jpg'],image:'/silver.jpg',sortOrder:1,isNew:false,isPopular:false};
  const v=(sku,memory,color,sim,images=[])=>({sku,slug:sku,title:`${product.name} ${memory} ${color} ${sim}`,memory,color,sim,images,colorHex:color==='Deep Blue'?'#34475D':'#eeeeee',price:0,oldPrice:null,stock:0,seoTitle:'',seoDescription:'',seoKeywords:''});
  const variants = [v('silver','256 ГБ','Silver','eSIM',['/silver.jpg']),v('blue512','512 ГБ','Deep Blue','eSIM',['/blue.jpg']),v('blue256-esim','256 ГБ','Deep Blue','eSIM',['/blue.jpg']),v('blue256-sim','256 ГБ','Deep Blue','SIM + eSIM',['/blue.jpg'])];
  state.products=[{...product,variants}];
  let response=await GET(new NextRequest('https://store.test/api/catalog-search?q='+encodeURIComponent('iphone 17 pro max 256 blue')));
  let data=await response.json();
  assert.equal(data.products.length,1);
  assert.equal(data.products[0].configuration,'256 ГБ · Deep Blue');
  assert.equal(data.products[0].image,'/blue.jpg');
  let params=new URL(data.products[0].href,'https://store.test').searchParams;
  assert.equal(params.get('memory'),'256 ГБ'); assert.equal(params.get('color'),'Deep Blue');
  assert.equal(params.has('sim'),false); assert.equal(params.has('sku'),false);
  response=await GET(new NextRequest('https://store.test/api/catalog-search?q='+encodeURIComponent('айфон 17 про макс 256 синий есим')));
  data=await response.json(); params=new URL(data.products[0].href,'https://store.test').searchParams;
  assert.equal(params.get('sku'),'blue256-esim');
  const score=(query, variant) => scoreCatalogSearchTarget(buildCatalogSearch(query),{values:[product.name,product.description,variant.title],modelName:product.name,configuration:variant,category:'smartphones'});
  assert.equal(score('iphone 17 pro max 256 blue',variants[0]),-Infinity);
  assert.equal(score('iphone 17 pro max 256 blue',variants[1]),-Infinity);
  assert(score('iphone 17 pro max 256gb blue',variants[2])>-Infinity);
  state.products=[{...product,variants:variants.slice(0,2)}];
  response=await GET(new NextRequest('https://store.test/api/catalog-search?q='+encodeURIComponent('iphone 17 pro max 256 blue')));
  assert.deepEqual((await response.json()).products,[]);
});

test('missing color photo never falls back to another color in search results', async () => {
  const {groupCatalogModelMatches}=require('../src/lib/catalog-model-matches.ts');
  const product={slug:'iphone-17-pro-max',name:'iPhone 17 Pro Max',price:'Цена по запросу',image:'/silver.jpg',images:['/silver.jpg']};
  const [match]=groupCatalogModelMatches([{sku:'blue',modelSlug:product.slug,product,memory:'256 ГБ',color:'Deep Blue',sim:'eSIM',images:[],price:'Цена по запросу'}]);
  assert.equal(match.product.image,''); assert.deepEqual(match.product.images,[]);
});


test('Desktop catalog keeps categories in the navigation until filters are opened, with one model card and a visual rail', () => {
 const {CatalogView}=require('../src/components/catalog-view.tsx');
 const category={id:'smartphones',slug:'smartphones',name:'Смартфоны',description:'',href:'/catalog/smartphones'};
 const product={slug:'iphone-17',name:'iPhone 17',brand:'Apple',category:'smartphones',categoryName:'Смартфоны',price:'Цена по запросу',description:'',shortDescription:'',images:['/phone.webp'],colors:['#34475d'],sortOrder:1,isNew:true,isPopular:false};
 const positions=[{sku:'one',slug:'one',modelSlug:product.slug,title:'iPhone 17 256 ГБ',memory:'256 ГБ',color:'Deep Blue',colorHex:'#34475d',sim:'eSIM',images:['/phone.webp'],price:'29 ₽',oldPrice:'',status:'active',stock:5},{sku:'two',slug:'two',modelSlug:product.slug,title:'iPhone 17 512 ГБ',memory:'512 ГБ',color:'Deep Blue',colorHex:'#34475d',sim:'eSIM',images:['/phone.webp'],price:'49 ₽',oldPrice:'',status:'active',stock:1}];
 const html=render(React.createElement(CatalogView,{categoryId:'smartphones',productsData:[product],positionsData:positions,categoriesData:[category]}));
 assert(html.includes('studio-catalog-desktop-header'));
 assert(html.includes('studio-catalog-directory'));
 assert(html.includes('/images/quantumm/smartphones.webp'));
 const sidebar=html.match(/<aside class="studio-sidebar"[\s\S]*?<\/aside>/)?.[0];
 assert(!sidebar?.includes('studio-catalog-sidebar-filters'));
 assert(sidebar?.includes('studio-sidebar-categories'));
 assert(/class="studio-catalog-filter-toggle" aria-expanded="false"/.test(html));
 assert.equal((html.match(/class="studio-catalog-model"/g)||[]).length,1);
 assert(html.includes('Добавить iPhone 17 в избранное'));
 assert(html.includes('от 29 ₽ до 49 ₽'));
});

test('Catalog visits reshuffle model cards and keep an explicit price sort', () => {
 const { CatalogView } = require('../src/components/catalog-view.tsx');
 const items = Array.from({ length: 8 }, (_, index) => ({
  slug: `shuffle-${index}`, name: `Модель ${index}`, brand: 'Apple',
  price: `${1000 * (index + 1)} ₽`, colors: [], images: [], sortOrder: index,
 }));
 const readCards = (seed, sort) => {
  const html = render(React.createElement(CatalogView, {
   productsData: items, initialShuffleSeed: seed, initialSort: sort,
  }));
  return [...html.matchAll(/href="\/product\/(shuffle-\d+)"/g)].map(match => match[1]);
 };
 const first = readCards(1);
 assert.deepEqual(first, readCards(1));
 assert.notDeepEqual(first, readCards(2));
 assert.deepEqual(first.toSorted(), items.map(item => item.slug));
 assert.deepEqual(readCards(2, 'price_desc'), items.map(item => item.slug).reverse());
});

test('Every catalog brand links to the full brand assortment and deep links render only that brand', () => {
 const {CatalogView}=require('../src/components/catalog-view.tsx');
 const category={id:'smartphones',slug:'smartphones',name:'Смартфоны',description:'',href:'/catalog/smartphones'};
 const tablet={id:'tablets',slug:'tablets',name:'Планшеты',description:'',href:'/catalog/tablets'};
 const makeProduct=(slug,name,brand,category)=>({slug,name,brand,category,categoryName:category,price:'Цена по запросу',description:'',shortDescription:'',images:['/phone.webp'],colors:['#34475d'],sortOrder:1,isNew:false,isPopular:false});
 const products=[makeProduct('apple-phone','iPhone 17','Apple',category.id),makeProduct('apple-tablet','iPad mini','Apple',tablet.id),makeProduct('xiaomi-phone','Xiaomi 18','Xiaomi',category.id),makeProduct('custom-device','Custom device','A & B',category.id)];
 const props={productsData:products,positionsData:[],categoriesData:[category,tablet]};
 const html=render(React.createElement(CatalogView,props));
 for(const [brand, href] of [['Apple','/catalog/brand/apple'],['Xiaomi','/catalog/brand/xiaomi'],['A & B','/catalog/brand/a-%26-b']]){
  assert(html.includes('href="'+href+'"'), brand+' link missing');
  assert(html.includes('aria-label="Все товары бренда '+brand.replace('&','&amp;')+'"'));
 }
 const filtered=render(React.createElement(CatalogView,{...props,initialBrand:'Apple'}));
 assert.match(filtered,/<h1>Apple<\/h1>/);
 assert(filtered.includes('/product/apple-phone'));
 assert(filtered.includes('/product/apple-tablet'));
 assert(!filtered.includes('/product/xiaomi-phone'));
 assert(!filtered.includes('/product/custom-device'));
 assert.equal((filtered.match(/class="studio-catalog-model"/g)||[]).length,2);
 const singleBrandCategory=render(React.createElement(CatalogView,{...props,categoryId:'tablets'}));
 assert(singleBrandCategory.includes('href="/catalog/brand/apple"'));
 assert.equal((singleBrandCategory.match(/class="studio-catalog-model"/g)||[]).length,1);
});

test('Order attribution keeps the first source and the latest campaign through checkout', () => {
 const { attributeVisit, describeOrderSource, readOrderAttribution } = require('../src/lib/order-attribution.ts');
 const first = attributeVisit(new URL('https://store.test/product/demo'), 'https://yandex.ru/search/?text=private', null);
 const paid = attributeVisit(new URL('https://store.test/catalog?utm_source=telegram&utm_medium=social&utm_campaign=winter'), '', first);
 const checkout = attributeVisit(new URL('https://store.test/cart'), 'https://store.test/catalog', paid);
 assert.deepEqual(describeOrderSource(checkout), { label: 'Telegram · соцсети', campaign: 'winter' });
 assert.equal(checkout.first.source, 'yandex');
 assert.equal(checkout.first.referrer, 'yandex.ru');
 assert.equal(checkout.first.landing, '/product/demo');
 assert.equal(checkout.last.landing, '/catalog');
 assert.deepEqual(readOrderAttribution(checkout), checkout);
 const ad = attributeVisit(new URL('https://store.test/?yclid=123'), '', null);
 assert.deepEqual(describeOrderSource(ad), { label: 'Яндекс · платная реклама', campaign: '' });
 assert(!JSON.stringify(ad).includes('123'));
});

test('Seasonal settings follow Moscow calendar boundaries and preserve manual overrides', async () => {
 const { seasonForDate } = require('../src/lib/store-seasons.ts');
 const { getSiteEditorSettings } = require('../src/lib/site-settings-db.ts');
 state.settings.site.updatedAt = new Date(stamp);
 assert.equal(seasonForDate(new Date('2026-11-30T20:59:59Z')), 'autumn');
 assert.equal(seasonForDate(new Date('2026-11-30T21:00:00Z')), 'winter');
 assert.equal(seasonForDate(new Date('2026-02-28T21:00:00Z')), 'spring');
 assert.equal(seasonForDate(new Date('2026-05-31T21:00:00Z')), 'summer');
 assert.equal((await getSiteEditorSettings()).seasonalMode, 'auto');
 assert.equal((await save({ blocks: [], site: { seasonalMode: 'summer' } })).status, 200);
 assert.equal((await getSiteEditorSettings()).seasonalMode, 'summer');
 assert.equal((await save({ blocks: [], site: { branding: { storeName: 'Новый магазин' } } })).status, 200);
 assert.equal((await getSiteEditorSettings()).seasonalMode, 'summer');
});

test('Seasonal decorations render the right ornaments and disappear in off mode', () => {
 const { SeasonalDecor, SeasonalSidebarDecor, useStoreSeason } = require('../src/components/seasonal-decor.tsx');
 function Mode({ mode }) { return React.createElement(SeasonalDecor, { season: useStoreSeason(mode) }); }
 const show = mode => render(React.createElement(Mode, { mode }));
 assert.match(show('winter'), /data-particle-kind="snow"/);
 assert.doesNotMatch(show('winter'), /decorated-fir\.webp/);
 const sidebar = render(React.createElement(SeasonalSidebarDecor, { season: 'winter' }));
 assert.match(sidebar, /data-sidebar-season="winter"/);
 const home = render(React.createElement(Home, { initialData: { siteSettings: { seasonalMode: 'winter' } } }));
 assert.match(home, /<header class="store-header">[\s\S]*?fir-garland\.webp[\s\S]*?<\/header>/);
 assert.match(home, /<aside class="studio-sidebar"[\s\S]*?fir-sprig\.webp[\s\S]*?<\/aside>/);
 assert.match(home, /<section class="studio-intro"[\s\S]*?decorated-fir\.webp[\s\S]*?<\/section>/);
 assert.match(show('spring'), /data-particle-kind="petal"/);
 assert.match(show('spring'), /sakura-blossom\.webp/);
 assert.match(show('autumn'), /data-particle-kind="leaf"/);
 assert.match(show('autumn'), /data-particle-kind="rain"/);
 for (const leaf of ['maple', 'oak', 'birch', 'ginkgo']) assert(show('autumn').includes(`/images/seasons/${leaf}.webp`));
 assert.match(show('summer'), /\/images\/seasons\/palm-and-lounger\.webp/);
 for (const html of [home, show('spring'), show('summer'), show('autumn')]) {
  for (const imagePath of html.match(/\/images\/seasons\/[a-z-]+\.webp/g)) {
   assert(fs.existsSync(path.join(root, 'public', imagePath.slice(1))), imagePath);
  }
 }
 assert.equal(show('off'), '');
});

test('A percent-encoded Cyrillic brand opens without redirecting to its own address', async () => {
 const BrandPage = require('../src/app/catalog/brand/[brand]/page.tsx').default;
 state.products = [{ slug: 'station', name: 'Станция', brand: 'Яндекс', categorySlug: 'home', status: 'active', variants: [], images: [], colors: [] }];
 const page = await BrandPage({ params: Promise.resolve({ brand: encodeURIComponent('яндекс') }), searchParams: Promise.resolve({}) });
 const html = render(page);
 assert.match(html, /<h1>Яндекс<\/h1>/);
 assert.match(html, /href="\/product\/station"/);
});

test('Product markup links to real configurations and contains only actual offers', () => {
 const { productStructuredData } = require('../src/lib/product-structured-data.ts');
 const product = { slug: 'device', name: 'Device', brand: 'Brand', shortDescription: '', description: '', image: '/device.webp', images: [] };
 const positions = [
   { sku: 'DEV 01', price: '12 000 ₽', stock: 3, status: 'active', color: 'Black', images: [] },
   { sku: 'DEV 02', price: 'Цена по запросу', stock: 0, status: 'out_of_stock', color: 'White', images: [] },
 ];
 const result = productStructuredData(product, positions);
 assert.equal(result['@type'], 'ProductGroup');
 assert.equal(new URL(result.hasVariant[0].url).searchParams.get('sku'), 'DEV 01');
 assert.equal(result.hasVariant[0].offers.price, 12000);
 assert.equal(result.hasVariant[1].offers, undefined);
});

test('card photos skip broken and duplicate URLs in order and end at a placeholder', () => {
 const {productImageCandidates,nextProductImage}=require('../src/lib/product-image-candidates.ts');
 const images=productImageCandidates({image:' /broken.jpg ',images:['','/broken.jpg','/same-model.jpg',' /third.jpg ']});
 assert.deepEqual(images,['/broken.jpg','/same-model.jpg','/third.jpg']);
 assert.equal(nextProductImage(images,[]),'/broken.jpg');
 assert.equal(nextProductImage(images,['/broken.jpg']),'/same-model.jpg');
 assert.equal(nextProductImage(images,['/broken.jpg','/same-model.jpg']),'/third.jpg');
 assert.equal(nextProductImage(images,images),'');
});

test('photo fallback for a matched color retains all photos of that color only', () => {
 const {groupCatalogModelMatches}=require('../src/lib/catalog-model-matches.ts');
 const product={slug:'iphone-17',price:'Цена по запросу',image:'/silver.jpg',images:['/silver.jpg','/blue.jpg']};
 const position={modelSlug:product.slug,product,memory:'256 ГБ',color:'Deep Blue',sim:'eSIM',price:'Цена по запросу'};
 const [match]=groupCatalogModelMatches([
   {...position,sku:'blue1',images:['/blue.jpg','/blue-detail.jpg']},
   {...position,sku:'blue2',sim:'SIM + eSIM',images:['/blue.jpg','/blue-other.jpg']}
 ]);
 assert.equal(match.product.image,'/blue.jpg');
 assert.deepEqual(match.product.images,['/blue.jpg','/blue-detail.jpg','/blue-other.jpg']);
});

test('catalog photo tone follows the actual image, including a different-color fallback', () => {
 const {productImageCandidates,nextProductImage,productImageTones,productImageTone}=require('../src/lib/product-image-candidates.ts');
 const tones=productImageTones([
   {colorHex:'#202020',images:['/black.jpg']},
   {colorHex:'#b1c9df',images:['/blue.jpg']},
   {colorHex:'#7d2139',images:['/burgundy.jpg']},
   {colorHex:'#7d2139',images:['/burgundy.jpg']},
   {colorHex:'invalid',images:['/unknown.jpg']},
   {colorHex:'#111111',images:['/shared.jpg']},
   {colorHex:'#eeeeee',images:['/shared.jpg']},
 ]);
 const images=productImageCandidates({image:'/blue.jpg',images:['/burgundy.jpg','/black.jpg']});
 assert.equal(productImageTone(nextProductImage(images,[]),tones),'#b1c9df');
 assert.equal(productImageTone(nextProductImage(images,['/blue.jpg']),tones),'#7d2139');
 assert.equal(productImageTone('/unknown.jpg',tones),'#b8bec7');
 assert.equal(productImageTone('/shared.jpg',tones),'#b8bec7');
});

test('catalog desktop card renders a photo-specific tone instead of the first swatch', () => {
 const {StoreProductCard}=require('../src/components/store-product-card.tsx');
 const html=render(React.createElement(StoreProductCard,{product:{slug:'phone',name:'Phone',price:'Цена по запросу',colors:['#202020','#b1c9df'],image:'/blue.jpg',images:['/blue.jpg','/black.jpg'],imageTones:{'/blue.jpg':'#b1c9df','/black.jpg':'#202020'}}}));
 assert(html.includes('--catalog-tone:#b1c9df'));
});

test('desktop filter panel has a close button, result count and numerically sorted storage options', () => {
 const {DesktopCatalogFilters,catalogResultLabel}=require('../src/components/catalog-studio.tsx');
 const groups=[{id:'brand',label:'Бренд',selected:'Apple',options:[{value:'Apple',label:'Apple'}],onSelect:()=>{}},{id:'memory',label:'Память',selected:'256 ГБ',options:['2 ТБ','256 ГБ','512 ГБ','1 ТБ','128 ГБ'].map(value=>({value,label:value})),onSelect:()=>{}}];
 const html=render(React.createElement(DesktopCatalogFilters,{groups,priceFrom:'',priceTo:'',onPriceFrom:()=>{},onPriceTo:()=>{},onReset:()=>{},onClose:()=>{},resultCount:3,activeCount:2}));
 assert(html.includes('id="desktop-catalog-filters"'));
 assert(html.includes('Закрыть фильтры'));
 assert(html.includes('Показать 3 модели'));
 assert(html.includes('Выбрано: 2'));
 assert(html.includes('Сбросить фильтры'));
 const memory=html.match(/class="studio-filter-options studio-filter-chips"[\s\S]*?<\/div>/)?.[0];
 assert(memory);
 const ordered=[...memory.matchAll(/title="([^"]+)"/g)].map(match=>match[1]);
 assert.deepEqual(ordered,['128 ГБ','256 ГБ','512 ГБ','1 ТБ','2 ТБ']);
 assert.equal(catalogResultLabel(12),'12 моделей');
 assert.equal(catalogResultLabel(21),'21 модель');
});

test('Support showroom keeps all real topics, quick replies and accessible message controls', () => {
 const HelpPage=require('../src/app/help/page.tsx').default;
 const {supportTopics}=require('../src/lib/support-topics.ts');
 const html=render(React.createElement(HelpPage));
 assert(html.includes('store-help-studio'));
 assert(html.includes('studio-help-channels'));
 assert(html.includes('Выберите тему'));
 for(const topic of supportTopics) assert(html.includes(topic.shortTitle));
 assert(html.includes(supportTopics[0].quickMessages[0]));
 assert(html.includes('aria-label="Сообщение в поддержку"'));
 assert(html.includes('aria-label="Отправить сообщение"'));
 assert(html.includes('href="/faq"'));
 assert(html.includes('href="/contacts"'));
});

test('Support contact links are limited to valid public contact schemes', () => {
 const {supportContactHref}=require('../src/lib/support-contact-links.ts');
 assert.equal(supportContactHref('telegram','@quantumm_store'),'https://t.me/quantumm_store');
 assert.equal(supportContactHref('telegram','https://t.me/quantumm_store'),'https://t.me/quantumm_store');
 assert.equal(supportContactHref('telegram','https://evil.test/quantumm_store'),null);
 assert.equal(supportContactHref('phone','+7 (800) 555-33-10'),'tel:+78005553310');
 assert.equal(supportContactHref('phone','+7 800 555 33 10?body=x'),null);
 assert.equal(supportContactHref('email','support@example.com'),'mailto:support@example.com');
 assert.equal(supportContactHref('email','support@example.com?body=hello'),null);
});

test('Saved and newly arrived model cards use actual model photo candidates and matching tones', () => {
 const {collectionProducts}=require('../src/lib/collection-products.ts');
 const products=[{slug:'phone',name:'Phone',image:'/main.jpg',images:['/main.jpg'],colors:['#aabbcc']},{slug:'tablet',name:'Tablet',images:[]},{slug:'catalog'}];
 const cards=collectionProducts(products,[{modelSlug:'phone',colorHex:'#aabbcc',images:['/main.jpg','/blue.jpg']},{modelSlug:'tablet',colorHex:'#882233',images:['/red.jpg']}]);
 assert.equal(cards.length,2);
 assert.deepEqual(cards[0].images,['/main.jpg','/blue.jpg']);
 assert.equal(cards[0].imageTones['/blue.jpg'],'#aabbcc');
 assert.equal(cards[1].image,'/red.jpg');
 assert.equal(cards[1].imageTones['/red.jpg'],'#882233');
 assert(!cards[0].images.includes('/red.jpg'));
});

test('The new arrivals showroom features one model and renders the remainder exactly once', () => {
 const {ArrivalShowcase}=require('../src/components/collection-studio.tsx');
 const arrivals=[{slug:'phone',name:'First model',price:'Цена по запросу',image:'/one.jpg',isNew:true},{slug:'tablet',name:'Second model',price:'Цена по запросу',image:'/two.jpg',isNew:true}];
 const html=render(React.createElement(ArrivalShowcase,{arrivals,favoriteSlugs:['phone'],onToggleFavorite:()=>{}}));
 assert.equal((html.match(/class="studio-new-feature"/g)||[]).length,1);
 assert.equal((html.match(/class="studio-catalog-model"/g)||[]).length,1);
 assert.equal((html.match(/href="\/product\/phone"/g)||[]).length,1);
 assert.equal((html.match(/href="\/product\/tablet"/g)||[]).length,1);
 assert(html.includes('Убрать First model из избранного'));
 assert(html.includes('Добавить Second model в избранное'));
});

test('Reference blue storefront palette keeps only the logo orange and has readable primary buttons', () => {
 const css=fs.readFileSync(path.join(root,'src/app/studio.css'),'utf8');
 assert(css.includes('--studio-accent:#2576b8'));
 assert(css.includes('--studio-accent-link:#115a91'));
 assert(css.includes('--studio-accent-link:#a1d0f4'));
 assert(css.includes('--brand-logo:#ef4c0b'));
 assert(css.includes('.storefront .store-brand-word{color:var(--brand-logo)}'));
 assert(css.includes('.storefront .store-brand-mark{background:var(--brand-logo)}'));
 const linear=x=>x<=0.04045?x/12.92:((x+.055)/1.055)**2.4;
 const rgb=[37,118,184].map(v=>linear(v/255));
 const lum=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
 assert(1.05/(lum+.05)>=4.5);
 const {defaultSiteEditorSettings}=require('../src/lib/site-settings-db.ts');
 assert.equal(defaultSiteEditorSettings.branding.accentColor,'#2576b8');
});

test('Adaptive header exposes the primary mobile destinations and a category menu without losing desktop navigation', () => {
 const {SiteHeader}=require('../src/components/site-header.tsx');
 const category={id:'smartphones',slug:'smartphones',name:'Смартфоны',href:'/catalog/smartphones'};
 const html=render(React.createElement(SiteHeader,{initialCategories:[category]}));
 assert(html.includes('studio-sidebar-toggle'));
 assert(html.includes('aria-label="Развернуть меню"'));
 assert(html.includes('studio-mobile-menu-panel'));
 assert(!html.includes('studio-delivery-link'));
 assert(!html.includes('href="/delivery"'));
 const mobile=html.match(/<nav[^>]+class="store-bottom-nav"[\s\S]*?<\/nav>/)?.[0];
 for(const [href,label] of [['/','Главная'],['/catalog','Каталог'],['/new','Новинки'],['/favorites','Избранное'],['/cart','Корзина']]){
  assert(mobile.includes('href="'+href+'"'));
  assert(mobile.includes(label));
 }
 assert.match(html,/studio-mobile-menu-panel[\s\S]*?href="\/profile"/);
 assert(html.includes('href="/help"'));
 assert(html.includes('href="/catalog/smartphones"'));
});

test('Buyer help exposes in-page purchase guides even without FAQ entries', () => {
 const {FaqClient}=require('../src/app/faq/faq-client.tsx');
 const html=render(React.createElement(FaqClient,{initialPage:{},initialFaq:{categories:[],highlights:[]}}));
 const guides=html.match(/<div class="faq-studio-guides">[\s\S]*?<\/div>/)?.[0];
 assert(guides);
 assert(!guides.includes('href='));
 for(const [kind,label] of [['delivery','Доставка и самовывоз'],['payment','Оплата'],['returns','Возврат и гарантия']]){
  assert.match(guides,new RegExp('<button[^>]+aria-expanded="false"[^>]+aria-controls="faq-guide-'+kind+'"[^>]*>.*?<span>'+label+'</span>'));
  assert.match(html,new RegExp('<article id="faq-guide-'+kind+'"[^>]+hidden'));
 }
});

test('Adaptive system preserves wide desktop and covers phone, tablet and compact desktop with fixed purchase actions', () => {
 const css=fs.readFileSync(path.join(root,'src/app/responsive-studio.css'),'utf8');
 for(const breakpoint of ['(min-width:1024px) and (max-width:1439px)','(min-width:600px) and (max-width:1023px)','(max-width:599px)','(max-width:359px)'])assert(css.includes(breakpoint));
 assert(css.includes('--studio-sidebar-width:76px'));
 assert(css.includes('repeat(2,minmax(0,1fr))'));
 assert(css.includes('repeat(3,minmax(0,1fr))'));
 assert(css.includes('--store-purchase-height'));
 assert(css.includes('--store-cart-dock-height'));
 const cart=fs.readFileSync(path.join(root,'src/app/cart/page.tsx'),'utf8');
 assert.match(cart,/className="studio-cart-checkout-dock"[\s\S]*?onClick=\{placeOrder\}/);
 const layout=fs.readFileSync(path.join(root,'src/app/layout.tsx'),'utf8');
 assert(layout.indexOf('responsive-studio.css')>layout.indexOf('collection-studio.css'));
});

test('Admin SKU listing applies literal search in the database and fetches only the requested page', async () => {
 const { getAdminPositionPage } = require('../src/lib/admin-positions-db.ts');
 const previousQuery = prisma.$queryRaw;
 const statements = [];
 prisma.$queryRaw = async statement => {
  statements.push(statement);
  return statements.length === 1
   ? [{ all: 940, active: 80, out: 860, draft: 12, hidden: 16, filtered: 64 }]
   : [{ id: 'position', sku: 'SKU-001', imageCount: 2 }];
 };
 try {
  const page = await getAdminPositionPage({ tab: 'active', q: '  50%_OFF  ', productId: 'product', page: '99' });
  assert.equal(page.page, 3);
  assert.equal(page.pageCount, 3);
  assert.equal(page.counts.all, 940);
  assert.deepEqual(statements[0].values, ['product', '50%_off']);
  assert.match(statements[0].text, /COUNT\(\*\) FILTER/);
  assert.match(statements[1].text, /STRPOS/);
  assert.match(statements[1].text, /CARDINALITY\(v\."images"\) AS "imageCount"/);
  assert.deepEqual(statements[1].values, ['product', '50%_off', 30, 60]);
  assert.equal(page.positions[0].imageCount, 2);
 } finally {
  prisma.$queryRaw = previousQuery;
 }
});

test('A search for iPad Air M3 does not return the 13-inch M4 configuration', () => {
 const { buildCatalogSearch, scoreCatalogSearchTarget } = require('../src/lib/search-v2.ts');
 const target = { values: ['iPad Air 13″ Apple M4', '13″ · M4 · Wi-Fi'], category: 'tablets' };
 assert.equal(scoreCatalogSearchTarget(buildCatalogSearch('iPad Air M3'), target), -Infinity);
 assert.equal(scoreCatalogSearchTarget(buildCatalogSearch('iPad Air М3'), target), -Infinity);
 assert.ok(scoreCatalogSearchTarget(buildCatalogSearch('iPad Air M4'), target) > -Infinity);
});

test('Quick price and stock changes are atomic and leave hidden positions hidden', async () => {
 const { PATCH: quickUpdate } = require('../src/app/api/admin/positions/quick-update/route.ts');
 const originalTransaction = prisma.$transaction;
 let records = [{ id: 'existing', sku: 'A', price: 250, stock: 0, status: 'out_of_stock' }, { id: 'hidden', sku: 'B', price: 200, stock: 0, status: 'hidden' }];
 prisma.$transaction = async operation => {
  const pending = clone(records);
  const result = await operation({ productVariant: {
   findMany: async ({ where }) => pending.filter(row => where.id.in.includes(row.id)),
   updateMany: async ({ where, data }) => {
    const row = pending.find(item => Object.entries(where).every(([key, value]) => item[key] === value));
    if (!row) return { count: 0 };
    Object.assign(row, Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined)));
    return { count: 1 };
   },
  } });
  records = pending;
  return result;
 };
 const send = changes => quickUpdate(new Request('https://store.test/api/admin/positions/quick-update', { method: 'PATCH', body: JSON.stringify({ changes }) }));
 const price = { id: 'existing', expected: { price: 250 }, values: { price: 199 } };
 try {
  session = null;
  assert.equal((await send([price])).status, 403);
  session = { role: 'admin', roles: ['manager'] };
  const stale = { id: 'hidden', expected: { stock: 1 }, values: { stock: 2 } };
  assert.equal((await send([price, stale])).status, 409);
  assert.equal(records[0].price, 250);
  assert.equal((await send([price, { ...stale, expected: { stock: 0 } }])).status, 200);
  assert.equal(records[0].price, 199);
  assert.equal(records[0].status, 'out_of_stock');
  assert.equal(records[1].stock, 2);
  assert.equal(records[1].status, 'hidden');
  assert.equal((await send([{ id: 'existing', expected: { stock: 0 }, values: { stock: 3 } }])).status, 200);
  assert.equal(records[0].status, 'active');
 } finally {
  prisma.$transaction = originalTransaction;
 }
});

test('Moving an order checks its prior status and records the change without rewriting delivery or prices', async () => {
 const { PATCH: updateOrder } = require('../src/app/api/admin/orders/[id]/route.ts');
 const order = { id: 'order', publicId: 'TEST-1', status: 'new', deliveryType: 'pickup', total: 250 };
 const writes = [];
 prisma.order = {
  findFirst: async () => order,
  update: async input => { writes.push(input); return { status: input.data.status }; },
 };
 const move = (status, expectedStatus) => updateOrder(new Request('https://store.test/api/admin/orders/order', { method: 'PATCH', body: JSON.stringify({ status, expectedStatus }) }), { params: Promise.resolve({ id: 'order' }) });
 try {
  assert.equal((await move('confirming', 'in_work')).status, 409);
  assert.equal((await move('invalid', 'new')).status, 400);
  assert.equal(writes.length, 0);
  assert.equal((await move('confirming', 'new')).status, 200);
  assert.deepEqual(writes[0].where, { id: 'order', status: 'new', deliveryType: 'pickup', funnelStageId: null });
  assert.deepEqual(Object.keys(writes[0].data), ['status', 'changes']);
  assert.match(writes[0].data.changes.create.details, /Новая заявка → Ожидает подтверждения/);
 } finally {
  delete prisma.order;
 }
});
