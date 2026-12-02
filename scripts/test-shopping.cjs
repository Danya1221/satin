/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const { test, beforeEach } = require('node:test');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
let created;
let failure;
const prisma = {
  product: { findUnique: async () => ({id:'model-1'}) },
  productVariant: { create: async ({data}) => { if(failure) throw failure; created=data; return {id:'variant-1',...data}; } },
};
const originalLoad = Module._load, originalResolve = Module._resolveFilename;
Module._load = function(request,...args) {
  if (request === '@/lib/db') return {prisma};
  return originalLoad.call(this,request,...args);
};
Module._resolveFilename = function(request,...args) { return originalResolve.call(this,request.startsWith('@/') ? path.join(root,'src',request.slice(2)) : request,...args); };
for (const extension of ['.ts','.tsx']) Module._extensions[extension] = function(module,filename) { module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,filename); };
const { toggleConfiguration } = require('../src/lib/product-configuration.ts');
const { getCheckoutIssues } = require('../src/lib/checkout-validation.ts');
const { POST } = require('../src/app/api/admin/products/[id]/variants/route.ts');
const { NextRequest } = require('next/server');
const React = require('react');
const { renderToStaticMarkup: renderMarkup } = require('react-dom/server');
const { AppRouterContext } = require('next/dist/shared/lib/app-router-context.shared-runtime');
const renderToStaticMarkup = node => renderMarkup(React.createElement(AppRouterContext.Provider, { value: { prefetch() {} } }, node));
const StoreImage = require('../src/components/store-image.tsx').default;
const { ProductDetailView } = require('../src/components/product-detail-view.tsx');
const { ThemeProvider } = require('../src/components/theme-provider.tsx');
const blue = {color:'Blue',memory:'256GB',sim:'eSIM'};
const silver = {color:'Silver',memory:'512GB',sim:'SIM'};
const empty = {color:'',memory:'',sim:''};
const validCheckout = () => ({customer:{name:'Тест',phone:'+79991234567'},delivery:{method:'pickup',address:'Магазин',savedAddress:'',city:'',deliveryKey:'pickup_main'},consent:{accepted:true,offerAccepted:true,version:'current'},hasItems:true,quoteLoading:false});
const body = () => ({sku:' IP-17% ',slug:'ip-17',title:' iPhone 17 ',price:111000,stock:3,images:['https://store.test/image.jpg'],...blue});
const save = data => POST(new NextRequest('https://store.test/api/admin/products/model-1/variants',{method:'POST',headers:{'Content-Type':'application/json'},body:typeof data === 'string' ? data : JSON.stringify(data)}),{params:Promise.resolve({id:'model-1'})});
beforeEach(() => { created=undefined; failure=undefined; });
test('A chosen configuration can be deselected and reselected without losing its other choices', () => {
  let current=blue;
  for(const key of ['color','memory','sim']) {
    const cleared=toggleConfiguration(current,key,current[key],[blue,silver]);
    assert.equal(cleared[key],'');
    assert.deepEqual(toggleConfiguration(cleared,key,current[key],[blue,silver]),current);
  }
  for(const key of ['color','memory','sim']) current=toggleConfiguration(current,key,current[key],[blue,silver]);
  assert.deepEqual(current,empty);
});
test('Choosing an incompatible color clears stale dimensions instead of leaving a nonexistent SKU selected', () => {
  assert.deepEqual(toggleConfiguration(blue,'color','Silver',[blue,silver]),{color:'Silver',memory:'',sim:''});
});
test('A normal product opening never selects its only configuration; an explicit SKU link does', () => {
  const position={...blue,sku:'sku-1',title:'Тестовый товар',price:'111 000 ₽',stock:3,status:'active',images:[]};
  const props={product:{slug:'phone',name:'Phone',brand:'Test',images:[],price:'111 000 ₽'},positions:[position]};
  const render=extra=>renderToStaticMarkup(React.createElement(ThemeProvider,null,React.createElement(ProductDetailView,{...props,...extra})));
  const initial=render({});
  // Theme selection in the shared footer is unrelated to SKU configuration.
  const withoutFooter = html => html.replace(/<footer\b[\s\S]*?<\/footer>/g, '');
  assert(!withoutFooter(initial).includes('aria-pressed="true"'));
  assert(initial.includes('Выберите конфигурацию'));
  const direct=render({selectedPosition:position});
  assert.equal((withoutFooter(direct).match(/aria-pressed="true"/g)||[]).length,3);
  assert(!direct.includes('class="store-config-hint"'));
});
test('Checkout notice lists all missing sections, including both name and phone', () => {
  const input=validCheckout(); input.customer={name:'',phone:''}; input.delivery.method=null; input.consent={accepted:false,offerAccepted:false,version:''};
  const issues=getCheckoutIssues(input);
  assert.deepEqual(issues.map(i=>i.section),['Контактные данные','Доставка','Согласие на обработку данных','Условия продажи']);
  assert.match(issues[0].message,/имя и корректный телефон/);
});
test('Valid pickup and CDEK checkouts pass; incomplete courier address remains blocked', () => {
  const input=validCheckout(); assert.deepEqual(getCheckoutIssues(input),[]);
  input.delivery={method:'courier',city:'Москва',address:'',savedAddress:'',deliveryKey:'cdek'};
  assert.deepEqual(getCheckoutIssues(input),[]);
  input.delivery.deliveryKey='courier'; assert.equal(getCheckoutIssues(input)[0].section,'Доставка');
  input.delivery.address='ул. Тверская, д. 1'; assert.deepEqual(getCheckoutIssues(input),[]);
});
test('Quote still loading or invalid promo cannot bypass checkout validation', () => {
  assert.equal(getCheckoutIssues({...validCheckout(),quoteLoading:true})[0].section,'Стоимость заказа');
  assert.equal(getCheckoutIssues({...validCheckout(),promoError:'Не найден'})[0].section,'Промокод');
});
test('Create a position with photos, normalize text and preserve literal SKU percent signs', async () => {
  const response=await save(body()); assert.equal(response.status,201);
  assert.equal(created.sku,'IP-17%'); assert.equal(created.title,'iPhone 17'); assert.equal(created.images.length,1);
  const image=renderToStaticMarkup(React.createElement(StoreImage,{src:created.images[0],alt:'Фото',width:96,height:96}));
  assert.match(image,/width="96"/); assert.match(image,/height="96"/);
});
test('Malformed input and invalid numbers return useful JSON without writing a position', async () => {
  for(const input of ['{', {...body(),price:''}, {...body(),price:2147483648}, {...body(),stock:-1}, {...body(),stock:1.5}, {...body(),sku:'   '}]) {
    const response=await save(input); assert.equal(response.status,400); assert((await response.json()).error); assert.equal(created,undefined);
  }
});
test('Conflicting SKU and slug identify the field and preserve the existing position', async () => {
  for(const [target,text] of [[['sku'],/артикул/i],[['productId','slug'],/Ссылка позиции/]]) {
    failure={code:'P2002',meta:{target}}; const response=await save(body());
    assert.equal(response.status,409); assert.match((await response.json()).error,text); assert.equal(created,undefined);
  }
});

test('Product studio uses the selected color photo and offers a configuration-specific support draft for unpriced models', () => {
  const product={slug:'iphone-17-pro-max',name:'iPhone 17 Pro Max',brand:'Apple',category:'smartphones',categoryName:'Смартфоны',price:'Цена по запросу',description:'Описание',shortDescription:'A19 Pro',characteristics:'Экран: 6,9″\nПроцессор: Apple A19 Pro\nПамять: 256 ГБ, 512 ГБ',images:['/silver.jpg'],image:'/silver.jpg'};
  const positions=[
    {sku:'silver',title:'iPhone 17 Pro Max Silver',color:'Silver',memory:'256 ГБ',sim:'eSIM',images:['/silver.jpg'],colorHex:'#e1e2e3',price:'Цена по запросу',oldPrice:'',status:'out_of_stock',stock:0},
    {sku:'blue',title:'iPhone 17 Pro Max Deep Blue',color:'Deep Blue',memory:'256 ГБ',sim:'eSIM',images:['/blue.jpg'],colorHex:'#34475d',price:'Цена по запросу',oldPrice:'',status:'out_of_stock',stock:0},
  ];
  const html=renderToStaticMarkup(React.createElement(ThemeProvider,null,React.createElement(ProductDetailView,{product,positions,selectedPosition:positions[1]})));
  assert(html.includes('store-product-studio'));
  assert(html.includes('studio-product-main-photo'));
  assert(html.includes('Deep Blue'));
  assert(html.includes('Уточнить наличие'));
  assert(html.includes('/help?draft='));
  assert(html.includes('studio-product-tabs'));
  assert(html.includes('Характеристики'));
  assert(!html.includes('Купить сейчас'));
});

test('All missing seeded iPhone color photos are mapped exactly once without updating prices/stock', () => {
  const path=require('node:path');
  const fs=require('node:fs');
  const base=fs.readFileSync(path.resolve(__dirname,'../prisma/migrations/20261201030000_quantumm_iphone_models/migration.sql'),'utf8');
  const photo=fs.readFileSync(path.resolve(__dirname,'../prisma/migrations/20261201050000_iphone_variant_color_photos/migration.sql'),'utf8');
  const missing=[];
  for(const block of base.split(/\n-- iPhone /).slice(1)){
    const slug=block.match(/SELECT 'q-model-[^']+', '([^']+)'/)[1];
    const colors=block.match(/CROSS JOIN \(VALUES (.*?)\) AS color/)[1];
    for(const entry of colors.matchAll(/\('[^']+', '([^']+)', '[^']+', false\)/g)){
      if(slug==='iphone-17-pro-max'&&entry[1]==='Deep Blue')continue;
      missing.push([slug,entry[1]]);
    }
  }
  assert.equal(missing.length,48);
  for(const [slug,color] of missing)assert.equal(photo.split(`('${slug}', '${color}', 'https://`).length,2,`${slug} ${color}`);
  assert(photo.includes('COALESCE(cardinality(v."images"), 0) = 0'));
  assert(!/SET[^;]*"price"\s*=|SET[^;]*"stock"\s*=/i.test(photo));
});

test('Changing memory retains the color and clears only an incompatible SIM option', () => {
  const available=[{color:'Deep Blue',memory:'256 ГБ',sim:'SIM + eSIM'},{color:'Deep Blue',memory:'2 ТБ',sim:'eSIM'}];
  assert.deepEqual(toggleConfiguration(available[0],'memory','2 ТБ',available),{color:'Deep Blue',memory:'2 ТБ',sim:''});
});

test('Product price is hidden for all incomplete choices and displayed for an exact configuration only', () => {
  const product={slug:'iphone-18-pro-max',name:'iPhone 18 Pro Max',brand:'Apple',category:'smartphones',categoryName:'Смартфоны',price:'от 29 ₽ до 139 990 ₽',description:'Описание',images:[]};
  const base={color:'Burgundy',colorHex:'#692b3a',memory:'256 ГБ',images:[],title:product.name,oldPrice:'',status:'active',stock:1};
  const positions=[{...base,sim:'eSIM',sku:'test-esim',price:'29 ₽'},{...base,sim:'SIM + eSIM',sku:'test-sim',price:'139 990 ₽'}];
  const render=initialSelection=>renderToStaticMarkup(React.createElement(ThemeProvider,null,React.createElement(ProductDetailView,{product,positions,initialSelection})));
  const price=html=>html.match(/<strong class="studio-product-price">([^<]+)<\/strong>/)?.[1];
  for(const selection of [{},{color:'Burgundy'},{memory:'256 ГБ'},{sim:'eSIM'},{color:'Burgundy',memory:'256 ГБ'},{color:'Burgundy',sim:'eSIM'},{memory:'256 ГБ',sim:'eSIM'},{color:'Black',memory:'256 ГБ',sim:'eSIM'}]){
    const html=render(selection);
    assert.equal(price(html),'Цена после выбора');
    assert(!html.includes('29 ₽'));
    assert(!html.includes('Купить сейчас'));
  }
  assert.equal(price(render({color:'Burgundy',memory:'256 ГБ',sim:'eSIM'})),'29 ₽');
  assert.match(price(render({color:'Burgundy',memory:'256 ГБ',sim:'SIM + eSIM'})),/139\s990 ₽/);
});

test('Purchase panel reserves price, unit, discount and quantity slots in every configuration state', () => {
  const product={slug:'phone',name:'Phone',brand:'Apple',price:'29 ₽',images:[]};
  const position={...blue,sku:'p',title:'Phone',price:'29 ₽',oldPrice:'49 ₽',stock:5,status:'active',images:[]};
  const render=extra=>renderToStaticMarkup(React.createElement(ThemeProvider,null,React.createElement(ProductDetailView,{product,positions:[position],...extra})));
  for(const html of [render({}),render({initialSelection:{color:blue.color}}),render({selectedPosition:position}),render({selectedPosition:{...position,stock:0,status:'out_of_stock'}})]) {
    for(const slot of ['studio-price-main','studio-old-price','studio-unit-price','studio-discount-slot','studio-purchase-state','studio-purchase-actions','studio-purchase-sku']) assert(html.includes(slot),slot);
  }
  assert(render({selectedPosition:position}).includes('Увеличить количество'));
  assert(!render({}).includes('Купить сейчас'));
});


test('Product heading identifies the currently selected configuration without changing the model card', () => {
  const product={slug:'iphone-18-pro-max',name:'iPhone 18 Pro Max',brand:'Apple',price:'29 ₽',shortDescription:'Описание модели',images:[]};
  const position={...blue,color:'Burgundy',memory:'512 ГБ',sim:'SIM + eSIM',sku:'test-burgundy',title:'iPhone 18 Pro Max 512 ГБ Burgundy SIM + eSIM',price:'29 ₽',stock:5,status:'active',images:[]};
  const render=extra=>renderToStaticMarkup(React.createElement(ThemeProvider,null,React.createElement(ProductDetailView,{product,positions:[position],...extra})));
  assert.match(render({}),/<h1 class="studio-product-title">iPhone 18 Pro Max<\/h1>/);
  assert.match(render({initialSelection:{color:'Burgundy'}}),/<h1 class="studio-product-title">iPhone 18 Pro Max<span class="studio-product-variant-title">Burgundy<\/span><\/h1>/);
  assert.match(render({selectedPosition:position}),/<h1 class="studio-product-title">iPhone 18 Pro Max<span class="studio-product-variant-title">512 ГБ · Burgundy · SIM \+ eSIM<\/span><\/h1>/);
});

test('cart quote never displays totals from a previous cart quantity, promo or contact snapshot', () => {
  const {currentCartQuote}=require('../src/lib/cart-quote-state.ts');
  const previous={key:'one-item',quote:{subtotal:29,total:29}};
  assert.deepEqual(currentCartQuote('one-item',previous,true),{quote:previous.quote,loading:false});
  assert.deepEqual(currentCartQuote('two-items',previous,true),{quote:null,loading:true});
  assert.deepEqual(currentCartQuote('two-items',{key:'two-items',quote:{subtotal:58,total:58}},true),{quote:{subtotal:58,total:58},loading:false});
  assert.deepEqual(currentCartQuote('new-promo',{key:'new-promo',quote:null},true),{quote:null,loading:false});
  assert.deepEqual(currentCartQuote('empty',previous,false),{quote:null,loading:false});
});
