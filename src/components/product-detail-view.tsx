"use client";
import { emptyTabletVersion, parseTabletVersion, storageSizeInGb, toggleConfiguration, type TabletVersion } from "@/lib/product-configuration";
import { useDockHeight } from "@/components/use-dock-height";

import Link from "next/link";
import { useCollectionFavorites } from "@/components/use-collection-favorites";
import { usePageContent, PageExtras } from "@/components/page-content";
import { useStoreSettings } from "@/components/store-settings";
import Image from "@/components/store-image";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, PointerEvent } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { StoreProductCard } from "@/components/store-product-card";
import { StoreIcon } from "@/components/store-icon";
import { ArrowIcon } from "@/components/arrow-icon";
import type {
 PublicProductModel,
 PublicProductPosition,
} from "@/lib/public-catalog-db";
import { formatPrice, getPriceNumber } from "@/lib/product-pricing";

type ProductCard = PublicProductModel;
type ProductPosition = PublicProductPosition;
type TabletConfiguration = TabletVersion & Pick<ProductPosition, "color" | "memory">;
const tabletAxes: { field: keyof TabletVersion; label: string; hint: string }[] = [
 { field: "diagonal", label: "Диагональ", hint: "диагональ" },
 { field: "chip", label: "Процессор", hint: "процессор" },
 { field: "connection", label: "Подключение", hint: "подключение" },
];

function formatCapacity(value: string) {
 const match = /^(\d+(?:[.,]\d+)?)\s*(GB|ГБ|TB|ТБ|MB|МБ)?$/i.exec(value);
 if (!match) return value;
 const unit = { TB: "ТБ", GB: "ГБ", MB: "МБ" }[match[2]?.toUpperCase() ?? "GB"];
 return `${match[1]} ${unit ?? match[2].toUpperCase()}`;
}

type ProductBenefit = {
 id: string;
 title: string;
 description: string;
 icon: string;
 image: string;
 href: string;
};

type ProductDetailViewProps = {
 product: ProductCard;
 positions: ProductPosition[];
 selectedPosition?: ProductPosition;
 initialSelection?: { color?: string; memory?: string; sim?: string };
 benefits?: ProductBenefit[];
 relatedProducts?: ProductCard[];
 similarProducts?: ProductCard[];
};

type PositionDiscountQuote = {
 subtotal: number;
 statusDiscount: number;
 statusLabel: string;
 total: number;
};

type ProductReviewItem = {
 answer?: string;
 id: string;
 rating: number;
 text: string;
 verifiedPurchase: boolean;
 images: string[];
 helpfulCount: number;
 unhelpfulCount: number;
 userVote: number;
 author: string;
 createdAt: string;
};

type ProductQuestionItem = {
 id: string;
 authorName: string;
 text: string;
 answer: string;
 createdAt: string;
};

type ProductCommunity = {
 summary: {
 rating: number;
 reviewsCount: number;
 questionsCount: number;
 distribution: Array<{ rating: number; count: number }>;
 };
 authenticated: boolean;
 canReview: boolean;
 hasReview: boolean;
 reviews: ProductReviewItem[];
 questions: ProductQuestionItem[];
};

function uniqueBy<T>(items: T[], getKey: (item: T) => string) {
 const map = new Map<string, T>();

 items.forEach((item) => {
 const key = getKey(item);

 if (!map.has(key)) {
 map.set(key, item);
 }
 });

 return Array.from(map.values());
}

function getStatusName(status: string) {
 const statuses: Record<string, string> = {
 active: "В наличии",
 out_of_stock: "Нет в наличии",
 preorder: "Под заказ",
 hidden: "Скрыто",
 draft: "Черновик",
 };

 return statuses[status] ?? status;
}

function getProductStoryBlocks(product: ProductCard) {
 return Array.isArray(product.descriptionBlocks)
 ? product.descriptionBlocks
 : [];
}

function hasProductStory(product: ProductCard) {
 return (
 getProductStoryBlocks(product).length > 0 ||
 Boolean(product.description?.trim())
 );
}

function isPaddedTabletPhoto(src: string | undefined) {
 return Boolean(src?.startsWith("/api/public-image/variant/SATIN-IPAD-MINI-") ||
  /^https:\/\/store\.storeimages\.cdn-apple\.com\/1\/as-images\.apple\.com\/is\/ipad-(?:pro|air)-finish-select-/.test(src ?? ""));
}

function StudioProductPhoto({ src, alt, color, className = "" }: {
 src?: string;
 alt: string;
 color?: string;
 className?: string;
}) {
 const [failedSrc, setFailedSrc] = useState("");
 const isMainPhoto = className === "studio-product-main-photo";
 const sizes = isMainPhoto ? "(max-width: 799px) 90vw, 45vw" : className === "studio-color-photo-tight" ? "220px" : "110px";
 return src && failedSrc !== src ? <Image src={src} alt={alt} quality={85} width={900} height={900} priority={isMainPhoto} sizes={sizes} draggable={false} className={className} data-padded-tablet={isMainPhoto && isPaddedTabletPhoto(src) || undefined} onError={() => setFailedSrc(src)} /> :
 <span className={`studio-photo-fallback ${className}`} role="img" aria-label={alt}><span style={color ? {backgroundColor:color} : undefined} /> <small>Фото уточняется</small></span>;
}

function ShareIcon() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M7 11H4v10h16V11h-3"/></svg>; }

export function ProductDetailView({
 product,
 positions,
 selectedPosition,
 initialSelection,
 benefits = [],
 relatedProducts = [],
 similarProducts = [],
}: ProductDetailViewProps) {
 const content = usePageContent("product");
 const site = useStoreSettings();
 const [selectedColor, setSelectedColor] = useState(selectedPosition?.color ?? initialSelection?.color ?? "");
 const [selectedMemory, setSelectedMemory] = useState(selectedPosition?.memory ?? initialSelection?.memory ?? "");
 const [selectedRam, setSelectedRam] = useState(() => (selectedPosition?.memory ?? initialSelection?.memory ?? "").split("/")[1] ? (selectedPosition?.memory ?? initialSelection?.memory ?? "").split("/")[0] : "");
 const [storedSim, setSelectedSim] = useState(selectedPosition?.sim ?? initialSelection?.sim ?? "");
 const [tabletVersion, setTabletVersion] = useState(() => parseTabletVersion(selectedPosition?.sim ?? initialSelection?.sim ?? "") ?? emptyTabletVersion);
 const [selectedDiagonal, setSelectedDiagonal] = useState(() => { const parts = (selectedPosition?.sim ?? initialSelection?.sim ?? "").split(" · "); return parts.length === 2 ? parts[0] : ""; });
 const [selectedChip, setSelectedChip] = useState(() => { const parts = (selectedPosition?.sim ?? initialSelection?.sim ?? "").split(" · "); return parts.length === 2 ? parts[1] : parts[0]; });
 const purchaseDock = useDockHeight<HTMLDivElement>("--store-purchase-height");

 const [quantity, setQuantity] = useState(1);
 const [studioTab, setStudioTab] = useState<"description" | "specs" | "community">("description");
 const [photoZoom, setPhotoZoom] = useState(false);
 const [addedToCart, setAddedToCart] = useState(false);
 const { slugs: favoriteSlugs, toggle: toggleFavorite } = useCollectionFavorites();
 const isFavorite = favoriteSlugs.includes(product.slug);
 const [activeImageIndex, setActiveImageIndex] = useState(0);
 const [quoteState, setQuoteState] = useState<{ sku: string; quantity: number; quote: PositionDiscountQuote } | null>(null);
 const [community, setCommunity] = useState<ProductCommunity | null>(null);
 const [communityLoading, setCommunityLoading] = useState(true);
 const [showQuestionForm, setShowQuestionForm] = useState(false);
 const [showReviewForm, setShowReviewForm] = useState(false);
 const [questionText, setQuestionText] = useState("");
 const [questionName, setQuestionName] = useState("");
 const [questionEmail, setQuestionEmail] = useState("");
 const [reviewText, setReviewText] = useState("");
 const [reviewRating, setReviewRating] = useState(5);
 const [reviewImages, setReviewImages] = useState<string[]>([]);
 const [reviewSort, setReviewSort] = useState<
 "newest" | "oldest" | "highest" | "lowest" | "helpful"
 >("newest");
 const [communityMessage, setCommunityMessage] = useState("");
 const [communitySubmitting, setCommunitySubmitting] = useState(false);
 const [communityTab, setCommunityTab] = useState<"reviews" | "questions">("reviews");
 const galleryDragStartRef = useRef<{
 x: number;
 y: number;
 pointerId: number;
 } | null>(null);
 const configurationUrlReadyRef = useRef(false);


 const categoryName = product.categoryName || product.category;
 const isDisplay = product.category === "tv" || product.category === "monitors";
 const isWatch = product.category === "watches";
 const memoryLabel = isDisplay ? "Диагональ" : isWatch ? "Размер корпуса" : "Память";
 const tabletRows = useMemo(() => product.category === "tablets"
  ? positions.flatMap(position => {
    const version = parseTabletVersion(position.sim);
    return version ? [{ position, version, color: position.color, memory: position.memory, ...version }] : [];
  }) : [], [positions, product.category]);
 const separateTabletVersion = tabletRows.length > 0 && tabletRows.length === positions.length &&
  tabletRows.every(row => tabletAxes.every(({ field }) => Boolean(row[field]) === Boolean(tabletRows[0][field])));
 const tabletGroups = separateTabletVersion ? tabletAxes.map(axis => ({
  ...axis,
  values: [...new Set(tabletRows.map(row => row[axis.field]).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true })),
 })).filter(axis => axis.values.length) : [];
 const tabletVersionRows = separateTabletVersion ? tabletRows.filter(row =>
  tabletGroups.every(({ field }) => !tabletVersion[field] || row[field] === tabletVersion[field])
 ) : [];
 const tabletVersionComplete = separateTabletVersion && tabletGroups.every(({ field }) => tabletVersion[field]);
 const selectedSim = separateTabletVersion
  ? (tabletVersionComplete ? tabletVersionRows.find(row =>
    (!selectedColor || row.color === selectedColor) && (!selectedMemory || row.memory === selectedMemory)
  )?.position.sim ?? "" : "")
  : storedSim;

 const groupedApple = product.brand === "Apple" && ["MacBook Air", "MacBook Pro", "MacBook Pro Touch", "MacBook Neo", "iPad", "iPad Air", "iPad Pro", "iPad mini"].includes(product.name);
 const versionLabel = product.category === "tablets" || isWatch ? "Подключение" : groupedApple ? "Диагональ и чип" : "SIM";
 const splitStorage = positions.length > 0 && positions.every(p => /^\d+(?:GB|ГБ)?\/\d+(?:GB|ГБ|TB|ТБ)$/i.test(p.memory));
 const separateMacVersion = groupedApple && product.category === "laptops" && splitStorage && positions.some(p => !!p.sim);
 function macDiagonal(p: ProductPosition) { const parts = p.sim.split(" · "); return parts.length === 2 ? parts[0] : ""; }
 function macChip(p: ProductPosition) { const parts = p.sim.split(" · "); return parts.length === 2 ? parts[1] : parts[0]; }
 const macColorPositions = positions.filter(p => !selectedColor || p.color === selectedColor);
 const diagonalOptions = Array.from(new Set(macColorPositions.map(macDiagonal).filter(Boolean))).sort((a,b)=>parseInt(a)-parseInt(b));
 const chipOptions = Array.from(new Set(macColorPositions.filter(p=>!selectedDiagonal||macDiagonal(p)===selectedDiagonal).map(macChip).filter(Boolean))).sort((a,b)=>a.localeCompare(b,"en",{numeric:true}));
 const versionPositions = separateTabletVersion ? tabletVersionRows.map(row => row.position) : separateMacVersion
  ? positions.filter(p=>(!selectedDiagonal||macDiagonal(p)===selectedDiagonal)&&(!selectedChip||macChip(p)===selectedChip))
  : (groupedApple || splitStorage) && selectedSim ? positions.filter(position => position.sim === selectedSim) : positions;
 const memoryOptions = uniqueBy(versionPositions, (position) => position.memory).filter(p => p.memory)
  .sort((a, b) => storageSizeInGb(a.memory) - storageSizeInGb(b.memory) || a.memory.localeCompare(b.memory, "ru", { numeric: true }));
 const colorOptions = uniqueBy(splitStorage ? positions : versionPositions, (position) => position.color).filter(p => p.color);
 const simOptions = uniqueBy(positions, (position) => position.sim).filter(p => p.sim).sort((a,b) => a.sim.localeCompare(b.sim, "en", {numeric:true}));
 const storagePositions = versionPositions.filter(p => !selectedColor || p.color === selectedColor);
 const ramOptions = Array.from(new Set(storagePositions.map(p => p.memory.split("/")[0]).filter(Boolean))).sort((a,b)=>parseInt(a)-parseInt(b));
 const storageOptions = Array.from(new Set(storagePositions.filter(p => !selectedRam || p.memory.split("/")[0] === selectedRam).map(p=>p.memory.split("/")[1]).filter(Boolean))).sort((a,b)=>storageSizeInGb(a)-storageSizeInGb(b));
 const selectedStorage = selectedMemory.split("/")[1] || "";

 const isConfigurationComplete =
 (!colorOptions.length || Boolean(selectedColor)) && (!memoryOptions.length || Boolean(selectedMemory)) && (!simOptions.length || Boolean(selectedSim));

 const activePosition = useMemo(() => {
 if (!isConfigurationComplete) {
 return undefined;
 }

 return positions.find(
 (position) =>
 position.color === selectedColor &&
 position.memory === selectedMemory &&
 position.sim === selectedSim,
 );
 }, [
 isConfigurationComplete,
 positions,
 selectedColor,
 selectedMemory,
 selectedSim,
 ]);
 const unitPrice = activePosition ? getPriceNumber(activePosition.price) : 0;
 const canPurchase = Boolean(activePosition && activePosition.status === "active" && activePosition.stock > 0 && unitPrice > 0);
 const quoteSku = canPurchase ? activePosition?.sku : undefined;


 useEffect(() => { configurationUrlReadyRef.current = true; }, []);

 useEffect(() => {
 if (!configurationUrlReadyRef.current) return;

 const params = new URLSearchParams(window.location.search);

 if (activePosition) {
 params.set("sku", activePosition.sku);
 params.set("color", activePosition.color);
 params.set("memory", activePosition.memory);
 params.set("sim", activePosition.sim);
 } else {
 params.delete("sku");

 if (selectedColor) params.set("color", selectedColor);
 else params.delete("color");

 if (selectedMemory) params.set("memory", selectedMemory);
 else params.delete("memory");

 if (selectedSim) params.set("sim", selectedSim);
 else params.delete("sim");
 }

 const query = params.toString();
 const nextUrl = `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`;
 window.history.replaceState(window.history.state, "", nextUrl);
 }, [activePosition, selectedColor, selectedMemory, selectedSim]);

 const hasInvalidCompleteConfiguration =
 isConfigurationComplete && !activePosition;

 // Show a photo of the selected color even while the buyer is still choosing SIM or memory.
 const matchingColorPhotos = selectedColor
 ? versionPositions.find(position => position.color === selectedColor && position.images?.length)?.images
 : undefined;
 const modelPhotos = product.images?.length ? product.images : product.image ? [product.image] : [];
 const onlyModelColor = positions[0]?.color && positions.every(position => position.color === positions[0].color) ? positions[0].color : "";
 const variantPhotos = activePosition?.images?.length
 ? activePosition.images
 : matchingColorPhotos;
 const mediaImages = variantPhotos ?? modelPhotos;
 const showsModelOverview = Boolean(selectedColor && selectedColor !== onlyModelColor && !variantPhotos && modelPhotos.length);
 const galleryAlt = selectedColor && !showsModelOverview ? `${product.name} — ${selectedColor}` : product.name;

 const activeImage = mediaImages[activeImageIndex] ?? mediaImages[0] ?? "";

 useEffect(() => {
 try {
 const storageKey = "netizen-recently-viewed";
 const savedItems = localStorage.getItem(storageKey);
 const parsedItems = savedItems ? JSON.parse(savedItems) : [];
 const currentItems = Array.isArray(parsedItems) ? parsedItems : [];
 const viewedProduct = {
 slug: product.slug,
 name: product.name,
 brand: product.brand,
 price: activePosition?.price || product.price,
 image: activeImage || product.images?.[0] || product.image || "",
 };
 const nextItems = [
 viewedProduct,
 ...currentItems.filter(
 (item: { slug?: string }) => item?.slug && item.slug !== product.slug,
 ),
 ].slice(0, 10);

 localStorage.setItem(storageKey, JSON.stringify(nextItems));
 } catch {
 // Просмотр товара не должен мешать работе карточки.
 }
 }, [
 activeImage,
 activePosition?.price,
 product.brand,
 product.image,
 product.images,
 product.name,
 product.price,
 product.slug,
 ]);

 useEffect(() => {
 setActiveImageIndex(0);
 }, [activePosition?.sku, selectedColor, selectedMemory, selectedSim, product.slug]);

 useEffect(() => {
 if (!quoteSku) {
 setQuoteState(null);
 return;
 }

 let active = true;
 fetch("/api/checkout/quote", {
 method: "POST",
 headers: { "Content-Type": "application/json" },
 body: JSON.stringify({ items: [{ sku: quoteSku, quantity }] }),
 })
 .then((response) => response.json())
 .then((payload: { quote?: PositionDiscountQuote }) => {
 if (active) setQuoteState(payload.quote ? {sku: quoteSku, quantity, quote: payload.quote} : null);
 })
 .catch(() => {
 if (active) setQuoteState(null);
 });

 return () => {
 active = false;
 };
 }, [quoteSku, quantity]);

 async function loadCommunity() {
 setCommunityLoading(true);

 try {
 const response = await fetch(`/api/products/${product.slug}/community`, {
 cache: "no-store",
 });
 const payload = (await response.json().catch(() => null)) as ProductCommunity | null;
 setCommunity(response.ok ? payload : null);
 } catch {
 setCommunity(null);
 } finally {
 setCommunityLoading(false);
 }
 }

 useEffect(() => {
 void loadCommunity();
 }, [product.slug]);

 function scrollToCommunity(tab: "reviews" | "questions") {
 setCommunityTab(tab);
 setStudioTab("community");
 requestAnimationFrame(() => document.getElementById("product-community")?.scrollIntoView({behavior:"smooth",block:"start"}));
 }

 async function submitQuestion() {
 if (communitySubmitting) return;
 setCommunitySubmitting(true);
 setCommunityMessage("");

 try {
 const response = await fetch(`/api/products/${product.slug}/community`, {
 method: "POST",
 headers: { "Content-Type": "application/json" },
 body: JSON.stringify({
 type: "question",
 text: questionText,
 authorName: questionName,
 authorEmail: questionEmail,
 }),
 });
 const payload = (await response.json().catch(() => ({}))) as { error?: string };

 if (!response.ok) {
 setCommunityMessage(payload.error || "Не удалось отправить вопрос.");
 return;
 }

 setQuestionText("");
 setQuestionName("");
 setQuestionEmail("");
 setShowQuestionForm(false);
 setCommunityMessage("Вопрос отправлен.");
 await loadCommunity();
 } catch {
 setCommunityMessage("Не удалось отправить вопрос.");
 } finally {
 setCommunitySubmitting(false);
 }
 }

 async function submitReview() {
 if (communitySubmitting) return;
 setCommunitySubmitting(true);
 setCommunityMessage("");

 try {
 const response = await fetch(`/api/products/${product.slug}/community`, {
 method: "POST",
 headers: { "Content-Type": "application/json" },
 body: JSON.stringify({
 type: "review",
 text: reviewText,
 rating: reviewRating,
 images: reviewImages,
 }),
 });
 const payload = (await response.json().catch(() => ({}))) as { error?: string };

 if (!response.ok) {
 setCommunityMessage(payload.error || "Не удалось отправить отзыв.");
 return;
 }

 setReviewText("");
 setReviewRating(5);
 setReviewImages([]);
 setShowReviewForm(false);
 setCommunityMessage("Спасибо! Отзыв опубликован.");
 await loadCommunity();
 } catch {
 setCommunityMessage("Не удалось отправить отзыв.");
 } finally {
 setCommunitySubmitting(false);
 }
 }

 function showPreviousImage() {
 if (mediaImages.length <= 1) return;
 setActiveImageIndex((current) =>
 current <= 0 ? mediaImages.length - 1 : current - 1,
 );
 }

 function showNextImage() {
 if (mediaImages.length <= 1) return;
 setActiveImageIndex((current) =>
 current >= mediaImages.length - 1 ? 0 : current + 1,
 );
 }

 function handleGalleryPointerDown(event: PointerEvent<HTMLDivElement>) {
 if (mediaImages.length <= 1) return;
 if (event.pointerType === "mouse" && event.button !== 0) return;

 const target = event.target;

 if (target instanceof Element && target.closest("button")) return;

 galleryDragStartRef.current = {
 x: event.clientX,
 y: event.clientY,
 pointerId: event.pointerId,
 };

 try {
 event.currentTarget.setPointerCapture(event.pointerId);
 } catch {
 // pointer capture может быть недоступен в отдельных браузерах.
 }
 }

 function handleGalleryPointerUp(event: PointerEvent<HTMLDivElement>) {
 const dragStart = galleryDragStartRef.current;
 galleryDragStartRef.current = null;

 if (!dragStart || mediaImages.length <= 1) return;

 try {
 event.currentTarget.releasePointerCapture(dragStart.pointerId);
 } catch {
 // Если браузер уже сам отпустил pointer capture — это нормально.
 }

 const diffX = event.clientX - dragStart.x;
 const diffY = event.clientY - dragStart.y;

 if (Math.abs(diffX) < 28 || Math.abs(diffX) < Math.abs(diffY) * 1.15)
 return;

 if (diffX < 0) {
 showNextImage();
 } else {
 showPreviousImage();
 }
 }

 function handleGalleryPointerCancel() {
 galleryDragStartRef.current = null;
 }

 function handleGalleryKeyDown(event: KeyboardEvent<HTMLDivElement>) {
 if (mediaImages.length <= 1) return;

 if (event.key === "ArrowLeft") {
 event.preventDefault();
 showPreviousImage();
 }

 if (event.key === "ArrowRight") {
 event.preventDefault();
 showNextImage();
 }
 }

 const sortedReviews = useMemo(() => {
 const reviews = [...(community?.reviews ?? [])];

 return reviews.sort((a, b) => {
 if (reviewSort === "oldest") {
 return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
 }

 if (reviewSort === "highest") {
 return b.rating - a.rating || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
 }

 if (reviewSort === "lowest") {
 return a.rating - b.rating || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
 }

 if (reviewSort === "helpful") {
 return (
 b.helpfulCount - b.unhelpfulCount -
 (a.helpfulCount - a.unhelpfulCount)
 );
 }

 return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
 });
 }, [community?.reviews, reviewSort]);

 function formatReviewDate(value: string) {
 const date = new Date(value);

 if (Number.isNaN(date.getTime())) return "";

 return new Intl.DateTimeFormat("ru-RU", {
 day: "numeric",
 month: "long",
 year: "numeric",
 }).format(date);
 }

 async function handleReviewImages(files: FileList | null) {
 if (!files) return;

 const selected = Array.from(files).slice(0, Math.max(0, 4 - reviewImages.length));
 const nextImages: string[] = [];

 for (const file of selected) {
 if (!file.type.startsWith("image/") || file.size > 2 * 1024 * 1024) {
 setCommunityMessage("Можно добавить до 4 изображений, каждое не больше 2 МБ.");
 continue;
 }

 const image = await new Promise<string>((resolve, reject) => {
 const reader = new FileReader();
 reader.onload = () =>
 typeof reader.result === "string"
 ? resolve(reader.result)
 : reject(new Error("read"));
 reader.onerror = () => reject(reader.error);
 reader.readAsDataURL(file);
 }).catch(() => "");

 if (image) nextImages.push(image);
 }

 setReviewImages((current) => [...current, ...nextImages].slice(0, 4));
 }

 async function voteReview(reviewId: string, vote: "helpful" | "unhelpful") {
 setCommunityMessage("");

 try {
 const response = await fetch(`/api/products/${product.slug}/community`, {
 method: "POST",
 headers: { "Content-Type": "application/json" },
 body: JSON.stringify({ type: "vote", reviewId, vote }),
 });
 const payload = (await response.json().catch(() => ({}))) as { error?: string };

 if (!response.ok) {
 setCommunityMessage(payload.error || "Не удалось оценить отзыв.");
 return;
 }

 await loadCommunity();
 } catch {
 setCommunityMessage("Не удалось оценить отзыв.");
 }
 }

 // Never display a price or a discount from another SKU or an incomplete selection.
 const positionDiscountQuote = activePosition && quoteState?.sku===activePosition.sku && quoteState.quantity===quantity ? quoteState.quote : null;

 const oldUnitPrice = activePosition ? getPriceNumber(activePosition.oldPrice) : 0;
 const finalTotalPrice =
 activePosition && positionDiscountQuote
 ? positionDiscountQuote.total
 : unitPrice * quantity;
 const finalUnitPrice =
 quantity > 0 ? Math.round(finalTotalPrice / quantity) : finalTotalPrice;
 const oldTotalPrice = oldUnitPrice > 0 ? oldUnitPrice * quantity : 0;
 const baseTotalPrice = unitPrice * quantity;
 const crossedTotalPrice =
 positionDiscountQuote?.statusDiscount && baseTotalPrice > finalTotalPrice
 ? baseTotalPrice
 : oldTotalPrice;
 const selectedColorHex = colorOptions.find(position => position.color === selectedColor)?.colorHex;
 const safeColorHex = /^#[0-9a-f]{6}$/i.test(selectedColorHex || "") ? selectedColorHex : "#b8bec7";
 const currentPrice = activePosition ? (finalTotalPrice > 0 ? formatPrice(finalTotalPrice) : activePosition.price) : "Цена после выбора";
 const versionSummary = separateTabletVersion ? tabletGroups.map(({ field }) => tabletVersion[field]) : [selectedSim];
 const storageLabel = product.category === "laptops" ? "Накопитель SSD" : "Накопитель";
 const selectionSummary = (splitStorage
  ? [selectedColor, ...(separateMacVersion ? [selectedDiagonal, selectedChip] : versionSummary),
    selectedRam ? `${formatCapacity(selectedRam)} ОЗУ` : "", formatCapacity(selectedStorage)]
  : [formatCapacity(selectedMemory), selectedColor, ...versionSummary]).filter(Boolean).join(" · ");
 const missingOptions = [
   colorOptions.length && !selectedColor ? "цвет" : "",
   memoryOptions.length && !selectedMemory
    ? (splitStorage ? (selectedRam ? storageLabel.toLowerCase() : "оперативную память") : memoryLabel.toLowerCase()) : "",
   ...(!separateTabletVersion && simOptions.length && !selectedSim
    ? [separateMacVersion ? (!selectedDiagonal && diagonalOptions.length ? "диагональ" : "процессор") : versionLabel]
    : tabletGroups.filter(({ field }) => !tabletVersion[field]).map(({ hint }) => hint)),
 ].filter(Boolean);
 const variantHeading = activePosition?.title?.trim() || (selectionSummary ? `${product.name} · ${selectionSummary}` : product.name);
 useEffect(() => { document.title = `${variantHeading} — Quantumm`; }, [variantHeading]);
 const supportDraft = `Здравствуйте! Уточните наличие и стоимость ${product.name}${selectionSummary ? " (" + selectionSummary + ")" : ""}.`;
 const supportHref = `/help?draft=${encodeURIComponent(supportDraft)}`;
 const techSpecs = (product.characteristics || "").split("\n").filter(line => line.trim()).map(line => {
   const split = line.indexOf(":");
   return {label: split > 0 ? line.slice(0,split).trim() : "Характеристика", value: split > 0 ? line.slice(split+1).trim() : line.trim()};
 });
 const highlights = ["Экран","Процессор","Память"].map(label => techSpecs.find(spec => spec.label === label)).filter((spec): spec is {label:string;value:string} => Boolean(spec)).map(spec => spec.label === "Память" ? {...spec,value:selectedMemory || (spec.value.includes(",") ? "до "+spec.value.split(",").at(-1)?.trim() : spec.value)} : spec).map(spec => ({...spec,value:spec.value.replace(/^Apple /,"")}));
 const visibleSpecs = site?.productPage?.showSpecs !== false;
 const visibleCommunity = site?.productPage?.showProductFaq !== false;


 function canSelectConfiguration(nextSelection: {
 color?: string;
 memory?: string;
 sim?: string;
 }) {
 return positions.some(position => Object.entries(nextSelection).every(([key, value]) => position[key as "color" | "memory" | "sim"] === value));
 }

 function saveSelectedPositionToCart() {
 if (!activePosition || !canPurchase) return;

 const cartItem = {
 sku: activePosition.sku,
 modelSlug: product.slug,
 productName: product.name,
 brand: product.brand,
 title: activePosition.title,
 price: activePosition.price,
 oldPrice: activePosition.oldPrice,
 memory: activePosition.memory,
 color: activePosition.color,
 colorHex: activePosition.colorHex,
 sim: activePosition.sim,
 quantity,
 stock: activePosition.stock,
 status: activePosition.status,
 image:
 activePosition.images?.[0] ||
 positions.find(position => position.color===activePosition.color && position.images?.length)?.images[0] ||
 (!activePosition.color || activePosition.color === onlyModelColor ? modelPhotos[0] : "") || "",
 };

 try {
 const savedItems = localStorage.getItem("netizen-cart-items");
 const parsedItems = savedItems ? JSON.parse(savedItems) : [];
 const currentItems = Array.isArray(parsedItems) ? parsedItems : [];
 const existingItem = currentItems.find(
 (item: { sku?: string }) => item.sku === activePosition.sku,
 );

 const nextItems = existingItem
 ? currentItems.map((item: typeof cartItem) =>
 item.sku === activePosition.sku
 ? {
 ...item,
 ...cartItem,
 quantity: Math.min(
 activePosition.stock,
 Number(item.quantity || 0) + quantity,
 ),
 }
 : item,
 )
 : [...currentItems, cartItem];

 const cartCount = nextItems.reduce(
 (sum: number, item: { quantity?: number }) =>
 sum + Number(item.quantity || 0),
 0,
 );

 localStorage.setItem("netizen-cart-items", JSON.stringify(nextItems));
 localStorage.setItem("netizen-cart-count", String(cartCount));
 window.dispatchEvent(new Event("netizen-cart-updated"));
 } catch {
 localStorage.setItem("netizen-cart-items", JSON.stringify([cartItem]));
 localStorage.setItem("netizen-cart-count", String(quantity));
 window.dispatchEvent(new Event("netizen-cart-updated"));
 }
 }

 function decreaseQuantity() {
 setQuantity((current) => Math.max(1, current - 1));
 }

 function increaseQuantity() {
 if (!activePosition) return;

 setQuantity((current) => Math.min(activePosition.stock, current + 1));
 }

 function handleAddToCart() {
 if (!activePosition || !canPurchase) return;

 saveSelectedPositionToCart();
 setAddedToCart(true);

 setTimeout(() => {
 setAddedToCart(false);
 }, 1800);
 }

 function updateMacSelection(color: string, diagonal: string, chip: string, changed: "color" | "diagonal" | "chip") {
  const match = (p: ProductPosition) => (!color || p.color === color) && (!diagonal || macDiagonal(p) === diagonal) && (!chip || macChip(p) === chip);
  if (!positions.some(match)) {
   if (changed !== "chip") chip = "";
   if (!positions.some(match) && changed !== "diagonal") diagonal = "";
  }
  const available = positions.filter(match);
  if (!available.length) return;
  setSelectedColor(color); setSelectedDiagonal(diagonal); setSelectedChip(chip);
  const requiresDiagonal = positions.some(p=>!!macDiagonal(p));
  const exact = chip && (!requiresDiagonal || diagonal) ? available.find(p=>macDiagonal(p)===diagonal && macChip(p)===chip) : undefined;
  setSelectedSim(exact?.sim || "");
  if (!available.some(p=>p.memory===selectedMemory)) setSelectedMemory("");
  if (!available.some(p=>p.memory.split("/")[0]===selectedRam)) setSelectedRam("");
  setAddedToCart(false); setQuantity(1);
 }
 function selectMacDiagonal(value: string) {
  updateMacSelection(selectedColor, selectedDiagonal===value?"":value, selectedChip, "diagonal");
 }
 function selectMacChip(value: string) {
  updateMacSelection(selectedColor, selectedDiagonal, selectedChip===value?"":value, "chip");
 }
 function selectTabletOption(field: keyof TabletConfiguration, value: string) {
  const next = toggleConfiguration<keyof TabletConfiguration>(
    { color: selectedColor, memory: selectedMemory, ...tabletVersion }, field, value, tabletRows,
  );
  setTabletVersion({ diagonal: next.diagonal, chip: next.chip, connection: next.connection });
  setSelectedColor(next.color);
  setSelectedMemory(next.memory);
  if (splitStorage && selectedRam && !tabletRows.some(row => row.memory.split("/")[0] === selectedRam &&
    (!next.color || row.color === next.color) && tabletAxes.every(({ field: axis }) => !next[axis] || row[axis] === next[axis]))) setSelectedRam("");
  setAddedToCart(false);
  setQuantity(1);
 }
 function selectConfiguration(key: "color" | "memory" | "sim", value: string) {
 if (separateTabletVersion && key !== "sim") {
  selectTabletOption(key, value);
  return;
 }
 if (separateMacVersion && key === "color") {
  updateMacSelection(selectedColor===value?"":value, selectedDiagonal, selectedChip, "color"); return;
 }
 if (splitStorage && (key === "color" || key === "sim")) {
  const nextColor = key === "color" ? (selectedColor === value ? "" : value) : selectedColor;
  let nextSim = key === "sim" ? (selectedSim === value ? "" : value) : selectedSim;
  const matches = (p: ProductPosition) => (!nextColor || p.color === nextColor) && (!nextSim || p.sim === nextSim);
  if (!positions.some(matches) && key === "color") nextSim = "";
  const available = positions.filter(matches);
  if (!available.length) return;
  setSelectedColor(nextColor); setSelectedSim(nextSim);
  if (!available.some(p=>p.memory === selectedMemory)) setSelectedMemory("");
  if (!available.some(p=>p.memory.split("/")[0] === selectedRam)) setSelectedRam("");
  setAddedToCart(false); setQuantity(1); return;
 }
 const selection = toggleConfiguration({ color: selectedColor, memory: selectedMemory, sim: selectedSim }, key, value, positions);
 setAddedToCart(false);
 setSelectedColor(selection.color); setSelectedMemory(selection.memory); setSelectedSim(selection.sim); setQuantity(1);
 }
 function selectRam(value: string) {
 const next = selectedRam === value ? "" : value;
 setSelectedRam(next);
 if (!next || !selectedStorage || !storagePositions.some(p=>p.memory === next+"/"+selectedStorage)) setSelectedMemory("");
 else setSelectedMemory(next+"/"+selectedStorage);
 setAddedToCart(false); setQuantity(1);
 }
 function selectStorage(value: string) {
 if (!selectedRam || !storagePositions.some(p=>p.memory === selectedRam+"/"+value)) return;
 setSelectedMemory(selectedStorage === value ? "" : selectedRam+"/"+value);
 setAddedToCart(false); setQuantity(1);
 }
 function selectColor(value: string) { selectConfiguration("color", value); }
 function selectMemory(value: string) { selectConfiguration("memory", value); }
 function selectSim(value: string) { selectConfiguration("sim", value); }

 async function copyConfigurationLink() {
 try {
 await navigator.clipboard.writeText(window.location.href);
 setCommunityMessage("Ссылка на конфигурацию скопирована.");
 } catch {
 setCommunityMessage("Не удалось скопировать ссылку.");
 }
 }

 return (
 <main className="storefront storefront-page store-product-studio min-h-screen">
 <div className="mx-auto max-w-[1440px]">
 <SiteHeader />

 <nav className="studio-product-breadcrumb" aria-label="Хлебные крошки">
 <Link href="/" className="transition-colors hover:text-blue-500">
 Главная
 </Link>
 <span className="text-muted-soft inline-flex"><ArrowIcon width={12} height={12} direction="right" /></span>
 <Link href="/catalog" className="transition-colors hover:text-blue-500">
 Каталог
 </Link>
 {product.category ? (
 <>
 <span className="text-muted-soft inline-flex"><ArrowIcon width={12} height={12} direction="right" /></span>
 <Link href={`/catalog/${product.category}`} className="transition-colors hover:text-blue-500">
 {categoryName}
 </Link>
 </>
 ) : null}
 <span className="text-muted-soft inline-flex"><ArrowIcon width={12} height={12} direction="right" /></span>
 <span className="text-main">{product.name}</span>
 </nav>

 <section className="studio-product-hero">
 <div className="studio-product-gallery" hidden={!content.visible("product-gallery")}>
  <div className="studio-product-stage" data-wide-media={isDisplay || undefined} style={{"--photo-tone":safeColorHex} as CSSProperties}
   role="region" aria-label="Галерея товара" tabIndex={0}
   onPointerDown={handleGalleryPointerDown} onPointerUp={handleGalleryPointerUp} onPointerCancel={handleGalleryPointerCancel} onKeyDown={handleGalleryKeyDown}>
   <div className="studio-product-stage-top">
    <span className="studio-photo-tag">{showsModelOverview ? "ОБЗОР МОДЕЛИ" : selectedColor || "ОБЗОР МОДЕЛИ"}</span>
    {mediaImages.length > 0 && <span className="studio-photo-count">{String(activeImageIndex+1).padStart(2,"0")} / {String(mediaImages.length).padStart(2,"0")}</span>}
   </div>
   <StudioProductPhoto key={activeImage || selectedColor} src={activeImage} color={selectedColorHex} alt={galleryAlt} className="studio-product-main-photo"/>
   {mediaImages.length > 1 && <><button type="button" className="studio-gallery-arrow prev" aria-label="Предыдущее фото" onClick={showPreviousImage}><StoreIcon name="back"/></button><button type="button" className="studio-gallery-arrow next" aria-label="Следующее фото" onClick={showNextImage}><StoreIcon name="arrow"/></button></>}
   {activeImage && <button className="studio-gallery-zoom" type="button" onClick={()=>setPhotoZoom(true)} aria-label="Увеличить фото"><StoreIcon name="search"/><span>Увеличить</span></button>}
  </div>
  {mediaImages.length > 1 && <div className="studio-photo-thumbs" aria-label="Фотографии товара">{mediaImages.slice(0,8).map((src,index)=><button type="button" key={src+index} className="studio-photo-thumb" aria-current={index===activeImageIndex ? "true":undefined} aria-label={`Показать фото ${index+1}`} onClick={()=>setActiveImageIndex(index)}><StudioProductPhoto src={src} alt={`${product.name}, фото ${index+1}`}/></button>)}</div>}
  {(mediaImages.length <= 1 || showsModelOverview) && <div className="studio-gallery-caption"><span>{selectedColor ? `Цвет: ${selectedColor}` : colorOptions.length > 0 ? "Выберите цвет, чтобы увидеть его фото" : ""}</span><span>{showsModelOverview ? "Фото выбранного цвета уточняется" : mediaImages.length ? "Фото товара" : "Фото уточняется"}</span></div>}
 </div>
 <div id="product-purchase" className="studio-product-config" hidden={!content.visible("product-info")}>
  <div className="studio-config-head">
   <div hidden={content.settings("product-info").showBrand === false} className="studio-product-eyebrow">{product.brand} / {categoryName}</div>
   <div className="studio-config-actions">
    <button type="button" aria-label={isFavorite ? "Убрать из избранного" : "В избранное"} aria-pressed={isFavorite} title="Избранное" onClick={()=>toggleFavorite(product.slug,product)}><StoreIcon name="heart"/></button>
    <button type="button" aria-label="Скопировать ссылку" title="Поделиться" onClick={()=>void copyConfigurationLink()}><ShareIcon/></button>
   </div>
  </div>
  <h1 className="studio-product-title">{product.name}{selectionSummary && <span key={selectionSummary} className="studio-product-variant-title">{selectionSummary}</span>}</h1>
  {!selectionSummary && product.shortDescription && <p className="studio-product-subtitle">{product.shortDescription}</p>}
  {visibleCommunity && <div className="studio-product-review-line">
   <button type="button" onClick={() => scrollToCommunity("reviews")}>
    {community?.summary.reviewsCount ? `★ ${community.summary.rating.toFixed(1)} · Отзывы (${community.summary.reviewsCount})` : "Отзывы"}
   </button>
   <span aria-hidden="true">·</span>
   <button type="button" onClick={() => scrollToCommunity("questions")}>
    {community?.summary.questionsCount ? `Вопросы (${community.summary.questionsCount})` : "Вопросы"}
   </button>
  </div>}
  {communityMessage && <p className="studio-product-notice" role="status">{communityMessage}</p>}
  <div id="product-options" className="studio-config-options" tabIndex={-1} role="group" aria-label="Параметры товара">

   {colorOptions.length > 0 && <fieldset className="studio-choice-group"><legend>Цвет <span>{selectedColor || "Выберите цвет"}</span></legend>
    <div className="studio-color-options" data-scrollable={colorOptions.length > 4 || undefined}>{colorOptions.map(position => {
     const isActive = selectedColor === position.color;
     const photo = versionPositions.find(variant => variant.color===position.color && variant.images?.length)?.images[0]
      ?? (position.color === onlyModelColor ? modelPhotos[0] : undefined);
     const photoClass = isPaddedTabletPhoto(photo) ? "studio-color-photo-tight" : undefined;
     return <button key={position.color} type="button" className="studio-color-option" aria-pressed={isActive} disabled={!isActive&&!canSelectConfiguration({color:position.color})} onClick={()=>selectColor(position.color)}>
      <span className="studio-color-photo" aria-hidden="true"><StudioProductPhoto src={photo} alt={position.color} color={position.colorHex} className={photoClass}/></span>
      <span className="studio-color-name"><span className="studio-color-dot" style={{backgroundColor:position.colorHex}}/>{position.color}</span>
      {isActive && <span className="studio-choice-check"><StoreIcon name="check"/></span>}
     </button>;
    })}</div>
   </fieldset>}
   {separateTabletVersion ? tabletGroups.map(({ field, label, values }) => (
    <fieldset className="studio-choice-group" key={field}>
     <legend>{label} <span>{tabletVersion[field]}</span></legend>
     <div className="studio-choice-options">{values.map(value =>
      <button type="button" key={value} aria-pressed={tabletVersion[field] === value} onClick={() => selectTabletOption(field, value)}>{value}</button>
     )}</div>
    </fieldset>
   )) : separateMacVersion ? <>
    {diagonalOptions.length > 0 && <fieldset className="studio-choice-group"><legend>Диагональ <span>{selectedDiagonal}</span></legend><div className="studio-choice-options">{diagonalOptions.map(diagonal=><button type="button" key={diagonal} aria-pressed={selectedDiagonal===diagonal} onClick={()=>selectMacDiagonal(diagonal)}>{diagonal}</button>)}</div></fieldset>}
    {chipOptions.length > 0 && <fieldset className="studio-choice-group"><legend>Процессор <span>{selectedChip}</span></legend><div className="studio-choice-options">{chipOptions.map(chip=><button type="button" key={chip} aria-pressed={selectedChip===chip} onClick={()=>selectMacChip(chip)}>{chip}</button>)}</div></fieldset>}
   </> : simOptions.length > 0 && <fieldset className="studio-choice-group"><legend>{versionLabel} <span>{selectedSim}</span></legend><div className="studio-choice-options">{simOptions.map(position=><button type="button" key={position.sim} aria-pressed={selectedSim===position.sim} disabled={splitStorage ? !positions.some(p=>p.sim===position.sim&&(!selectedColor||p.color===selectedColor)) : !canSelectConfiguration({sim:position.sim})} onClick={()=>selectSim(position.sim)}>{position.sim}</button>)}</div></fieldset>}
   {splitStorage ? <>
    {ramOptions.length > 0 && <fieldset className="studio-choice-group"><legend>Оперативная память <span>{formatCapacity(selectedRam)}</span></legend><div className="studio-choice-options">{ramOptions.map(ram=><button type="button" key={ram} aria-pressed={selectedRam===ram} onClick={()=>selectRam(ram)}>{formatCapacity(ram)}</button>)}</div></fieldset>}
    {storageOptions.length > 0 && <fieldset className="studio-choice-group"><legend>{storageLabel} <span>{formatCapacity(selectedStorage)}</span></legend><div className="studio-choice-options">{storageOptions.map(storage=><button type="button" key={storage} aria-pressed={selectedStorage===storage} disabled={!selectedRam} onClick={()=>selectStorage(storage)}>{formatCapacity(storage)}</button>)}</div></fieldset>}
   </> : memoryOptions.length > 0 && <fieldset className="studio-choice-group"><legend>{memoryLabel} <span>{formatCapacity(selectedMemory)}</span></legend><div className="studio-choice-options">{memoryOptions.map(position=><button type="button" key={position.memory} aria-pressed={selectedMemory===position.memory} disabled={!canSelectConfiguration({memory:position.memory})} onClick={()=>selectMemory(position.memory)}>{formatCapacity(position.memory)}</button>)}</div></fieldset>}

  </div>
  <div className="studio-purchase-panel">
   <div className="studio-price-top">
    <div className="studio-price-main">
     <span className="studio-old-price" aria-hidden={crossedTotalPrice<=0}>{crossedTotalPrice>0 ? formatPrice(crossedTotalPrice) : ""}</span>
     <strong className="studio-product-price">{currentPrice}</strong>
     <span className="studio-price-caption studio-unit-price" aria-hidden={!(quantity>1 && finalUnitPrice>0)}>{quantity>1 && finalUnitPrice>0 ? `${formatPrice(finalUnitPrice)} за 1 шт.` : ""}</span>
    </div>
    {activePosition && <span className="studio-stock-pill" data-available={canPurchase}>{unitPrice > 0 ? getStatusName(activePosition.status) : "Наличие уточняется"}{canPurchase ? ` · ${activePosition.stock} шт.` : ""}</span>}
   </div>
   <div className="studio-discount-slot" aria-hidden={!positionDiscountQuote?.statusDiscount}>{positionDiscountQuote?.statusDiscount ? `Ваша цена · ${positionDiscountQuote.statusLabel} · скидка ${formatPrice(positionDiscountQuote.statusDiscount)}` : ""}</div>
   <div className="studio-purchase-state">
    {!activePosition ? <div className="store-config-hint" role="status"><strong>Выберите конфигурацию</strong><span>{hasInvalidCompleteConfiguration ? "Такой комбинации нет. Измените один из параметров." : `Осталось выбрать: ${missingOptions.join(", ") || "доступный вариант"}.`}</span></div> : !canPurchase ? <p className="studio-price-caption">Уточним наличие выбранной комплектации</p> :
    <div className="studio-purchase-quantity"><span>Количество</span><div><button type="button" onClick={decreaseQuantity} disabled={quantity<=1} aria-label="Уменьшить количество">−</button><strong>{quantity}</strong><button type="button" onClick={increaseQuantity} disabled={quantity>=(activePosition?.stock??0)} aria-label="Увеличить количество">+</button></div></div>}
   </div>
   <div className="studio-purchase-actions">
    {canPurchase ? <><button type="button" className="studio-primary-cta" onClick={handleAddToCart}>{addedToCart ? "Добавлено ✓" : "В корзину"}<StoreIcon name="bag"/></button><Link className="studio-secondary-cta" href="/cart" onClick={saveSelectedPositionToCart}>Купить сейчас</Link></> : <><Link className="studio-primary-cta" href={supportHref}>Уточнить наличие <span aria-hidden="true">↗</span></Link><button type="button" className="studio-secondary-cta" onClick={()=>setShowQuestionForm(v=>!v)}>Задать вопрос</button></>}
   </div>
   {content.settings("product-info").showSku!==false && <div className="studio-purchase-sku" aria-hidden={!activePosition}>{activePosition ? `Артикул: ${activePosition.sku}` : ""}</div>}
  </div>
   {showQuestionForm ? (
 <div className="mt-4 rounded-2xl border border-theme bg-page p-4">
 <div className="text-sm font-bold">Задать вопрос о товаре</div>

 {!community?.authenticated ? (
 <div className="mt-3 grid gap-2 sm:grid-cols-2">
 <input
 value={questionName}
 onChange={(event) => setQuestionName(event.target.value)}
 placeholder="Ваше имя"
 className="rounded-xl border border-theme bg-card px-3 py-2.5 text-sm outline-none focus:border-blue-500"
 />
 <input
 value={questionEmail}
 onChange={(event) => setQuestionEmail(event.target.value)}
 placeholder="Email — необязательно"
 className="rounded-xl border border-theme bg-card px-3 py-2.5 text-sm outline-none focus:border-blue-500"
 />
 </div>
 ) : null}

 <textarea
 value={questionText}
 onChange={(event) => setQuestionText(event.target.value)}
 placeholder="Напишите вопрос"
 rows={3}
 className="mt-3 w-full resize-none rounded-xl border border-theme bg-card px-3 py-2.5 text-sm outline-none focus:border-blue-500"
 />

 <div className="mt-3 flex justify-end">
 <button
 type="button"
 onClick={() => void submitQuestion()}
 disabled={communitySubmitting}
 className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
 >
 {communitySubmitting ? "Отправляем…" : "Отправить вопрос"}
 </button>
 </div>
 </div>
 ) : null}


 </div>
 </section>
 {photoZoom && activeImage && <div className="studio-photo-zoom-layer" role="dialog" aria-modal="true" aria-label="Фото товара" onClick={()=>setPhotoZoom(false)} onKeyDown={e=>{if(e.key==="Escape")setPhotoZoom(false)}}><button autoFocus type="button" className="studio-photo-zoom-close" aria-label="Закрыть фото" onClick={()=>setPhotoZoom(false)}><StoreIcon name="close"/></button><div onClick={e=>e.stopPropagation()}><StudioProductPhoto src={activeImage} alt={product.name} color={selectedColorHex}/></div></div>}
 <section className="studio-product-details" id="studio-product-details">
  <nav className="studio-product-tabs" aria-label="Информация о товаре" role="tablist">
   <button type="button" role="tab" aria-selected={studioTab==="description"} aria-controls="studio-product-description" onClick={()=>setStudioTab("description")}>Описание</button>
   {visibleSpecs && <button type="button" role="tab" aria-selected={studioTab==="specs"} aria-controls="studio-product-specs" onClick={()=>setStudioTab("specs")}>Характеристики</button>}
   {visibleCommunity && <button type="button" role="tab" aria-selected={studioTab==="community"} aria-controls="product-community" onClick={()=>setStudioTab("community")}>Отзывы и вопросы</button>}
  </nav>
  <div id="studio-product-description" role="tabpanel" hidden={studioTab!=="description"}>
   {visibleSpecs && highlights.length>0 && <div className="studio-product-highlights">{highlights.map(spec=><div key={spec.label}><strong>{spec.value}</strong><span>{spec.label}</span></div>)}<Link href="/help">Поддержка и сервис <span aria-hidden="true">↗</span></Link></div>}
   {content.visible("product-description") && content.settings("product-description").showDescriptionBlocks!==false && site?.productPage?.showSeoBlock!==false && hasProductStory(product) && (getProductStoryBlocks(product).length ? <ProductStory product={product}/> : <div className="studio-product-description-copy"><h2>О модели</h2><p>{product.description}</p></div>)}
   {site?.productPage?.showDeliveryWarranty!==false && benefits.length>0 && <div className="studio-product-benefits">{benefits.map(benefit=><Link key={benefit.id} href={benefit.href || "/help"}><StoreIcon name="shield"/><div><strong>{benefit.title}</strong><span>{benefit.description}</span></div><StoreIcon name="arrow"/></Link>)}</div>}
  </div>
  {visibleSpecs && <div id="studio-product-specs" role="tabpanel" hidden={studioTab!=="specs"} className="studio-product-specs"><h2>Характеристики</h2><dl>{techSpecs.map((spec,index)=><div key={`${spec.label}-${index}`}><dt>{spec.label}</dt><dd>{spec.value}</dd></div>)}{selectionSummary && <div><dt>Выбранная конфигурация</dt><dd>{selectionSummary}</dd></div>}{activePosition && <div><dt>Артикул</dt><dd>{activePosition.sku}</dd></div>}</dl></div>}
 </section>

 <section
 id="product-community"
 role="tabpanel"
 hidden={!visibleCommunity || studioTab!=="community"}
 className="studio-product-community mt-6 scroll-mt-24 rounded-[24px] border border-theme sm:mt-10 sm:rounded-[26px]"
 >
 <div className="border-b border-theme p-4 sm:p-7">
 <div className="flex flex-wrap items-center justify-between gap-4">
 <div>
 <h2 className="text-2xl font-bold tracking-[-0.04em] sm:text-3xl">
 Отзывы и вопросы о товаре
 </h2>
 <p className="mt-1 text-sm text-muted">
 Отзывы оставляют только покупатели. Вопрос можно задать сразу.
 </p>
 </div>

 <div className="flex flex-wrap gap-2">
 {communityTab === "reviews" ? (
 community?.canReview ? (
 <button
 type="button"
 onClick={() => setShowReviewForm((value) => !value)}
 className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-500"
 >
 Оставить отзыв
 </button>
 ) : community?.hasReview ? (
 <span className="rounded-xl border border-green-500/30 bg-green-500/10 px-4 py-2.5 text-sm text-green-600">
 Отзыв уже оставлен
 </span>
 ) : community?.authenticated ? (
 <span className="rounded-xl border border-theme px-4 py-2.5 text-sm text-muted">
 Доступно после покупки
 </span>
 ) : (
 <button
 type="button"
 onClick={() =>
 window.dispatchEvent(
 new CustomEvent("netizen-open-auth", { detail: "login" }),
 )
 }
 className="rounded-xl border border-theme px-4 py-2.5 text-sm font-medium hover:border-blue-500/40 hover:bg-blue-soft"
 >
 Войти для отзыва
 </button>
 )
 ) : (
 <button
 type="button"
 onClick={() => {
 setShowQuestionForm(true);
 window.scrollTo({ top: 0, behavior: "smooth" });
 }}
 className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-500"
 >
 Задать вопрос
 </button>
 )}
 </div>
 </div>

 <div className="mt-5 flex gap-2 overflow-x-auto">

 <button
 type="button"
 onClick={() => setCommunityTab("reviews")}
 className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
 communityTab === "reviews"
 ? "bg-blue-600 text-white"
 : "border border-theme bg-transparent text-muted hover:border-blue-500/40 hover:bg-blue-soft hover:text-main"
 }`}
 >
 Отзывы · {community?.summary.reviewsCount ?? 0}
 </button>

 <button
 type="button"
 onClick={() => setCommunityTab("questions")}
 className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
 communityTab === "questions"
 ? "bg-blue-600 text-white"
 : "border border-theme bg-transparent text-muted hover:border-blue-500/40 hover:bg-blue-soft hover:text-main"
 }`}
 >
 Вопросы о товаре · {community?.summary.questionsCount ?? 0}
 </button>
 </div>
 </div>

 <div className="p-4 sm:p-7">
 {communityTab === "reviews" ? (
 <>
 {showReviewForm ? (
 <div className="mb-5 rounded-2xl border border-theme bg-page p-4">
 <div className="text-sm font-bold">Ваш отзыв</div>

 <div className="mt-3 flex gap-1">
 {[1, 2, 3, 4, 5].map((rating) => (
 <button
 key={rating}
 type="button"
 onClick={() => setReviewRating(rating)}
 className={`text-2xl ${
 rating <= reviewRating ? "text-amber-500" : "text-muted-soft"
 }`}
 aria-label={`${rating} из 5`}
 >
 ★
 </button>
 ))}
 </div>

 <textarea
 value={reviewText}
 onChange={(event) => setReviewText(event.target.value)}
 placeholder="Расскажите о товаре"
 rows={4}
 className="mt-3 w-full resize-none rounded-xl border border-theme bg-card px-3 py-2.5 text-sm outline-none focus:border-blue-500"
 />

 <div className="mt-3">
 <label className="inline-flex cursor-pointer items-center rounded-xl border border-theme bg-card px-4 py-2.5 text-sm font-medium transition-colors hover:border-blue-500/40 hover:bg-blue-soft">
 Добавить фотографии
 <input
 type="file"
 accept="image/*"
 multiple
 className="hidden"
 onChange={(event) => {
 void handleReviewImages(event.target.files);
 event.currentTarget.value = "";
 }}
 />
 </label>
 <span className="ml-3 text-xs text-muted">
 До 4 фото, каждое до 2 МБ
 </span>

 {reviewImages.length > 0 ? (
 <div className="mt-3 flex flex-wrap gap-2">
 {reviewImages.map((image, index) => (
 <div
 key={`${image.slice(0, 32)}-${index}`}
 className="relative h-20 w-20 overflow-hidden rounded-xl border border-theme bg-white"
 >
 <img
 src={image}
 alt={`Фото отзыва ${index + 1}`}
 className="h-full w-full object-cover"
 />
 <button
 type="button"
 onClick={() =>
 setReviewImages((current) =>
 current.filter((_, itemIndex) => itemIndex !== index),
 )
 }
 className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/65 text-sm text-white"
 aria-label="Удалить фотографию"
 >
 ×
 </button>
 </div>
 ))}
 </div>
 ) : null}
 </div>

 <div className="mt-3 flex justify-end">
 <button
 type="button"
 onClick={() => void submitReview()}
 disabled={communitySubmitting}
 className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
 >
 {communitySubmitting ? "Публикуем…" : "Опубликовать отзыв"}
 </button>
 </div>
 </div>
 ) : null}

 {community?.summary.reviewsCount ? (
 <div className="mb-5 grid gap-5 rounded-2xl border border-theme bg-page p-4 sm:grid-cols-[180px_1fr]">
 <div>
 <div className="text-4xl font-bold">
 {community.summary.rating.toFixed(1)}
 </div>
 <div className="mt-1 text-lg text-amber-500">★★★★★</div>
 <div className="mt-1 text-sm text-muted">
 {community.summary.reviewsCount} отзывов
 </div>
 </div>

 <div className="grid gap-2">
 {community.summary.distribution.map((item) => {
 const percent =
 community.summary.reviewsCount > 0
 ? Math.round(
 (item.count / community.summary.reviewsCount) * 100,
 )
 : 0;

 return (
 <div
 key={item.rating}
 className="grid grid-cols-[34px_1fr_34px] items-center gap-2 text-xs"
 >
 <span>{item.rating} ★</span>
 <div className="h-2 overflow-hidden rounded-full bg-black/10">
 <div
 className="h-full rounded-full bg-amber-500"
 style={{ width: `${percent}%` }}
 />
 </div>
 <span className="text-right text-muted">{item.count}</span>
 </div>
 );
 })}
 </div>
 </div>
 ) : null}

 <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
 <div className="font-semibold">Отзывы покупателей</div>
 <select
 value={reviewSort}
 onChange={(event) =>
 setReviewSort(
 event.target.value as
 | "newest"
 | "oldest"
 | "highest"
 | "lowest"
 | "helpful",
 )
 }
 className="rounded-xl border border-theme bg-card px-3 py-2 text-sm outline-none"
 >
 <option value="newest">Сначала новые</option>
 <option value="oldest">Сначала старые</option>
 <option value="highest">С высокой оценкой</option>
 <option value="lowest">С низкой оценкой</option>
 <option value="helpful">Самые полезные</option>
 </select>
 </div>

 <div className="space-y-3">
 {sortedReviews.length ? (
 sortedReviews.map((review) => (
 <article
 key={review.id}
 className="rounded-2xl border border-theme bg-page p-4"
 >
 <div className="flex flex-wrap items-start justify-between gap-3">
 <div>
 <div className="font-semibold">{review.author}</div>
 <div className="mt-1 text-xs text-muted">
 {formatReviewDate(review.createdAt)}
 </div>
 </div>
 <div className="text-sm text-amber-500">
 {"★".repeat(review.rating)}
 <span className="text-muted-soft">
 {"★".repeat(5 - review.rating)}
 </span>
 </div>
 </div>

 {review.verifiedPurchase ? (
 <div className="mt-1 text-xs text-green-600">
 Подтверждённая покупка
 </div>
 ) : null}

 <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted">
 {review.text}
 </p>

 {review.answer && <div className="store-info-card mt-4"><strong>Ответ магазина</strong><p className="mt-2 whitespace-pre-line text-muted">{review.answer}</p></div>}
 {review.images.length > 0 ? (
 <div className="mt-4 flex flex-wrap gap-2">
 {review.images.map((image, index) => (
 <a
 key={`${review.id}-${index}`}
 href={image}
 target="_blank"
 rel="noreferrer"
 className="block h-24 w-24 overflow-hidden rounded-xl border border-theme bg-white"
 >
 <img
 src={image}
 alt={`Фото покупателя ${index + 1}`}
 loading="lazy"
 className="h-full w-full object-cover"
 />
 </a>
 ))}
 </div>
 ) : null}

 <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-theme pt-3">
 <span className="mr-1 text-xs text-muted">
 Отзыв полезен?
 </span>
 <button
 type="button"
 onClick={() => void voteReview(review.id, "helpful")}
 className={`rounded-lg border px-3 py-1.5 text-xs transition-colors ${
 review.userVote === 1
 ? "border-green-500/40 bg-green-500/10 text-green-600"
 : "border-theme hover:border-green-500/40"
 }`}
 >
 Да · {review.helpfulCount}
 </button>
 <button
 type="button"
 onClick={() => void voteReview(review.id, "unhelpful")}
 className={`rounded-lg border px-3 py-1.5 text-xs transition-colors ${
 review.userVote === -1
 ? "border-red-500/40 bg-red-500/10 text-red-600"
 : "border-theme hover:border-red-500/40"
 }`}
 >
 Нет · {review.unhelpfulCount}
 </button>
 </div>
 </article>
 ))
 ) : (
 <div className="rounded-2xl border border-dashed border-theme p-6 text-sm text-muted">
 Отзывов пока нет. Первый отзыв сможет оставить покупатель после завершённого заказа.
 </div>
 )}
 </div>
 </>
 ) : (
 <div className="space-y-3">
 {community?.questions.length ? (
 community.questions.map((question) => (
 <article
 key={question.id}
 className="rounded-2xl border border-theme bg-page p-4"
 >
 <div className="font-semibold">{question.authorName}</div>

 <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted">
 {question.text}
 </p>

 {question.answer ? (
 <div className="mt-3 rounded-xl border border-blue-500/20 bg-blue-soft p-3">
 <div className="text-xs font-semibold text-blue-500">
 Ответ магазина
 </div>
 <p className="mt-1 text-sm leading-relaxed">
 {question.answer}
 </p>
 </div>
 ) : (
 <div className="mt-3 text-xs text-muted-soft">
 Магазин ещё не ответил.
 </div>
 )}
 </article>
 ))
 ) : (
 <div className="rounded-2xl border border-dashed border-theme p-6 text-sm text-muted">
 Вопросов пока нет. Задайте первый вопрос о товаре прямо из карточки.
 </div>
 )}
 </div>
 )}

 {communityMessage ? (
 <div className="mt-4 text-sm text-blue-500">{communityMessage}</div>
 ) : null}
 </div>
 </section>

 {site?.productPage?.showAccessories !== false && relatedProducts.length > 0 ? (
 <section className="mt-6 sm:mt-10">
 <ProductStrip title="С этим товаром покупают" products={relatedProducts} />
 </section>
 ) : null}

 {content.visible("related-products") && site?.productPage?.showRelated !== false && similarProducts.length > 0 ? (
 <section className="mb-8 mt-6 sm:mb-10 sm:mt-10">
 <ProductStrip title={content.text("related-products", "title", "Похожие товары")} products={similarProducts.slice(0, Math.max(0, Math.min(48, Number(content.settings("related-products").limit) || 8)))} />
 </section>
 ) : null}
 <PageExtras content={content} />
 <SiteFooter />
 <div ref={purchaseDock} hidden={!content.visible("product-info")} className="store-mobile-purchase" aria-label="Покупка товара" data-configured={Boolean(activePosition)}>
   <div>{selectionSummary && <small>{selectionSummary}</small>}<strong>{currentPrice}</strong></div>
   {canPurchase ? <button type="button" className="store-button" onClick={handleAddToCart}>{addedToCart ? "Добавлено ✓" : "В корзину"}</button>
    : activePosition ? <Link className="store-button" href={supportHref}>Уточнить наличие</Link>
    : <button type="button" className="store-button" aria-controls="product-options" onClick={() => {
        const options = document.getElementById("product-options");
        options?.focus({ preventScroll: true });
        options?.scrollIntoView({ block: "start" });
      }}>Выбрать вариант</button>}
 </div>
 </div>
 </main>
 );
}

function ProductStory({ product }: { product: ProductCard }) {
 const blocks = getProductStoryBlocks(product);

 if (blocks.length === 0 && product.description.trim()) {
 return (
 <section className="mt-6 rounded-[24px] border border-theme bg-card p-4 text-main sm:mt-10 sm:rounded-[38px] sm:p-8 lg:p-12">
 <div className="text-sm font-semibold uppercase tracking-[0.24em] text-blue-500">
 Описание
 </div>
 <h2 className="mt-2 text-2xl font-bold tracking-[-0.05em] sm:mt-3 sm:text-4xl lg:text-5xl">
 {product.name}
 </h2>
 <p className="mt-3 max-w-[860px] whitespace-pre-line text-sm leading-relaxed text-muted sm:mt-5 sm:text-base lg:text-lg">
 {product.description}
 </p>
 </section>
 );
 }

 return (
 <section className="mt-6 space-y-4 sm:mt-10 sm:space-y-5">
 {blocks.map((block, index) => {
 const hasImage = Boolean(block.image);
 const imageFirst = block.imageSide === "left";
 const isDark = block.tone === "dark";

 return (
 <article
 key={block.id || `${block.title}-${index}`}
 className={`overflow-hidden rounded-[24px] border sm:rounded-[38px] ${
 isDark
 ? "border-white/10 bg-[#050914] text-white"
 : "border-theme bg-card text-main"
 }`}
 >
 <div className="grid min-h-[260px] lg:min-h-[360px] lg:grid-cols-2">
 <div
 className={`flex flex-col justify-center p-4 sm:p-8 lg:p-12 ${imageFirst ? "lg:order-2" : ""}`}
 >
 {block.eyebrow ? (
 <div className="text-xs font-semibold uppercase tracking-[0.24em] text-blue-500">
 {block.eyebrow}
 </div>
 ) : null}

 {block.title ? (
 <h2 className="mt-3 text-2xl font-bold tracking-[-0.055em] sm:mt-4 sm:text-4xl lg:text-6xl">
 {block.title}
 </h2>
 ) : null}

 {block.text ? (
 <p
 className={`mt-3 whitespace-pre-line text-sm leading-relaxed sm:mt-5 sm:text-base lg:text-lg ${isDark ? "text-white/65" : "text-muted"}`}
 >
 {block.text}
 </p>
 ) : null}
 </div>

 <div
 className={`flex min-h-[220px] items-center justify-center sm:min-h-[320px] ${imageFirst ? "lg:order-1" : ""} ${isDark ? "bg-white/[0.03]" : "bg-blue-soft"}`}
 >
 {hasImage ? (
 <Image quality={75} src={block.image}
 alt={block.imageAlt || block.title || product.name}
 className="h-full max-h-[520px] w-full object-contain p-6 lg:p-10"
 />
 ) : (
 <div className="text-sm text-muted-soft">Фото блока</div>
 )}
 </div>
 </div>
 </article>
 );
 })}
 </section>
 );
}

function ProductStrip({
 title,
 products,
}: {
 title: string;
 products?: ProductCard[];
}) {
 const items = Array.isArray(products) ? products : [];

 if (items.length === 0) {
 return null;
 }

 return (
 <section>
 <h2 className="text-2xl font-bold tracking-[-0.04em] sm:text-3xl">{title}</h2>

 <div className="store-product-grid mt-5">
 {items.map(item => <StoreProductCard key={item.slug} product={item} />)}
 </div>
 </section>
 );
}
