import { productImageCandidates, productImageTones } from "@/lib/product-image-candidates";

type CollectionProduct = {slug:string;image?:string;images?:string[]};
type CollectionPosition = {modelSlug:string;colorHex?:string;images?:string[]};

/** The same photo ordering and color metadata used in the model catalog. */
export function collectionProducts<T extends CollectionProduct>(products: readonly T[], positions: readonly CollectionPosition[]) {
  const byModel = new Map<string, CollectionPosition[]>();
  for (const position of positions) {
    const group = byModel.get(position.modelSlug);
    if (group) group.push(position);
    else byModel.set(position.modelSlug,[position]);
  }
  return products.filter(product=>product.slug!=="catalog").map(product=>{
    const modelPositions=byModel.get(product.slug)??[];
    const images=productImageCandidates({image:product.image,images:[...(product.images??[]),...modelPositions.flatMap(position=>position.images??[])]});
    return {...product,image:images[0]??"",images,imageTones:productImageTones(modelPositions)};
  });
}
