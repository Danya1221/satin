import type { Metadata } from "next";
import { getSeoSettings, siteOrigin } from "@/lib/store-seo";
import { ThemeProvider } from "@/components/theme-provider";
import { StoreNavigationProvider } from "@/components/store-navigation";
import { VisitAttribution } from "@/components/visit-attribution";
import { getPublicNavigationCategories } from "@/lib/public-categories-db";
import "./globals.css";
import "./polish.css";
import "./quantumm.css";
import "./showroom.css";
import "./studio.css";
import "./product-studio.css";
import "./catalog-studio.css";
import "./cart-studio.css";
import "./help-studio.css";
import "./collection-studio.css";
import "./responsive-studio.css";
import "./store-motion.css";
import "./store-seasons.css";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSeoSettings();
  const name = site?.branding.storeName || "Quantumm";
  const title = site?.seo.homeTitle || name;
  const description = site?.seo.homeDescription || "Техника, аксессуары и помощь с выбором.";
  return { metadataBase: new URL(siteOrigin()), manifest: "/site.webmanifest", applicationName: name, title, description, keywords: site?.seo.keywords, icons: site?.branding.favicon ? { icon: site.branding.favicon } : { icon: "/quantumm-icon-32.png" } };
}

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const initialCategories = await getPublicNavigationCategories().catch(() => null);
  return (
    <html lang="ru" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#2576b8" />
        <script dangerouslySetInnerHTML={{ __html: `try { document.documentElement.classList.toggle("dark", localStorage.getItem("netizen-theme") === "dark"); } catch {}` }} />
      </head>
      <body>
        <ThemeProvider><StoreNavigationProvider initialCategories={initialCategories}><VisitAttribution />{children}</StoreNavigationProvider></ThemeProvider>
      </body>
    </html>
  );
}
