"use client";

import { useState } from "react";
import StoreImage from "@/components/store-image";
import { StoreIcon } from "@/components/store-icon";
import { nextProductImage } from "@/lib/product-image-candidates";

export function ProductCardPhoto({ images, name }: { images: string[]; name: string }) {
  // A failed remote image must never make the entire card look broken.
  // Candidates are scoped by the caller to this model (or its matched color).
  const [failed, setFailed] = useState<string[]>([]);
  const image = nextProductImage(images, failed);

  if (!image) return <StoreIcon name="grid" style={{ width: 44, height: 44, color: "#8b8d95" }} />;

  return <StoreImage key={image} src={image} alt={name} width={480} height={480}
    sizes="(max-width: 639px) 45vw, (max-width: 1023px) 30vw, 300px"
    draggable={false}
    onError={() => setFailed(previous => previous.includes(image) ? previous : [...previous, image])} />;
}
