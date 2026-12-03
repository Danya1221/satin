const vendorImagePaths = {
  "i02.appmifile.com": "/",
  "i05.appmifile.com": "/",
  "images.samsung.com": "/is/image/samsung/",
  "www.apple.com": "/v/",
  "store.storeimages.cdn-apple.com": "/1/as-images.apple.com/is/",
} as const;

export const productPhotoRemotePatterns = Object.entries(vendorImagePaths).map(([hostname, path]) => ({
  protocol: "https" as const,
  hostname,
  port: "",
  pathname: path + "**",
}));

export function canOptimizeVendorPhoto(src: string) {
  try {
    const url = new URL(src);
    const path = vendorImagePaths[url.hostname as keyof typeof vendorImagePaths];
    return Boolean(path && url.protocol === "https:" && !url.port && url.pathname.startsWith(path));
  } catch {
    return false;
  }
}
