"use client";

import { useState, type CSSProperties } from "react";
import StoreImage from "@/components/store-image";
import { StoreIcon } from "@/components/store-icon";
import { nextProductImage, productImageTone } from "@/lib/product-image-candidates";

export function ProductCardPhoto({ images, name, imageTones, isNew, priority = false }: { images: string[]; name: string; imageTones?: Record<string, string>; isNew?: boolean; priority?: boolean }) {
  // A failed remote image must never make the entire card look broken.
  // Candidates are scoped by the caller to this model (or its matched color).
  const [failed, setFailed] = useState<string[]>([]);
  const image = nextProductImage(images, failed);

  return <div className="store-product-photo" style={{ "--catalog-tone": productImageTone(image, imageTones) } as CSSProperties}>
    {isNew && <span className="store-product-badge">Новинка</span>}
    {image ? <StoreImage key={image} src={image} alt={name} width={480} height={480}
      sizes={priority ? "(max-width: 599px) 45vw, 54vw" : "(max-width: 639px) 45vw, (max-width: 1023px) 30vw, 300px"}
      priority={priority && failed.length === 0}
      draggable={false}
      onError={() => setFailed(previous => previous.includes(image) ? previous : [...previous, image])} /> :
      <StoreIcon name="grid" style={{ width: 44, height: 44, color: "#8b8d95" }} />}
  </div>;
}
