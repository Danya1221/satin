import type { ReactNode } from "react";

const glyphs: Record<string, ReactNode> = {
  smartphones: <><rect x="30" y="13" width="36" height="56" rx="7" fill="var(--category-fill)" /><rect x="36" y="19" width="24" height="44" rx="3" /><path d="M44 23h8M45 59h6" /></>,
  laptops: <><rect x="16" y="17" width="64" height="43" rx="4" fill="var(--category-fill)" /><path d="M22 23h52v31H22zM9 61h78l-6 7H15zM39 61h18" /></>,
  tablets: <><rect x="15" y="17" width="66" height="48" rx="6" fill="var(--category-fill)" /><rect x="21" y="23" width="54" height="36" rx="2" /><path d="M48 62h0" /></>,
  headphones: <><path d="M20 46v-9a28 28 0 0 1 56 0v9" strokeWidth="5" /><rect x="15" y="39" width="17" height="28" rx="7" fill="var(--category-fill)" /><rect x="64" y="39" width="17" height="28" rx="7" fill="var(--category-fill)" /><path d="M32 46v15M64 46v15" /></>,
  watches: <><path d="M38 22 41 8h14l3 14M38 60l3 14h14l3-14" fill="var(--category-fill)" /><rect x="31" y="20" width="34" height="42" rx="10" fill="var(--category-fill)" /><rect x="37" y="26" width="22" height="30" rx="5" /><path d="M48 32v9l7 4M65 34h4v7h-4" /></>,
  accessories: <><path d="M22 53V31a9 9 0 0 1 18 0v18a9 9 0 0 0 18 0V31" strokeWidth="4" /><rect x="52" y="14" width="13" height="17" rx="3" fill="var(--category-fill)" /><rect x="16" y="53" width="12" height="16" rx="3" fill="var(--category-fill)" /><path d="M55 14V8m7 6V8" /></>,
  home: <><path d="m18 36 30-24 30 24v29H56V47H40v18H18Z" fill="var(--category-fill)" /><path d="M12 37 48 9l36 28M32 34h7m18 0h7M44 25h8" /></>,
  vacuums: <><circle cx="48" cy="42" r="29" fill="var(--category-fill)" /><circle cx="48" cy="42" r="22" /><rect x="41" y="19" width="14" height="8" rx="3" /><path d="M40 42h16M48 38v8M37 66h22" /></>,
  beauty: <><path d="M19 27h44l13 8v14l-13 7H19z" fill="var(--category-fill)" /><path d="M44 56 38 71H26l4-15M25 34v15M63 27v29M78 36h9m-9 11h9" /></>,
  monitors: <><rect x="13" y="13" width="70" height="48" rx="5" fill="var(--category-fill)" /><rect x="19" y="19" width="58" height="35" rx="2" /><path d="M48 61v10M33 71h30M24 48l17-14 10 7 20-16" /></>,
  gaming: <><path d="M35 23h26c10 0 15 6 18 18l4 14c3 13-7 17-15 10l-12-12H40L28 65c-8 7-18 3-15-10l4-14c3-12 8-18 18-18Z" fill="var(--category-fill)" /><path d="M32 32v16M24 40h16M64 34h0M71 41h0M57 41h0M64 48h0" strokeWidth="3" /></>,
  tv: <><rect x="10" y="13" width="76" height="51" rx="5" fill="var(--category-fill)" /><rect x="17" y="20" width="62" height="37" rx="2" /><path d="m28 64-5 7M68 64l5 7M42 30l15 9-15 9z" /></>,
};

const navigationGlyphs: Record<string, ReactNode> = {
  smartphones: <><rect x="6.5" y="2.5" width="11" height="19" rx="2.4" /><path d="M10 5h4m-3 13.8h2" /></>,
  laptops: <><rect x="5" y="4.5" width="14" height="11" rx="1.5" /><path d="m5 15.5-2.5 4h19l-2.5-4m-9 2h4" /></>,
  tablets: <><rect x="2.5" y="5" width="19" height="14" rx="2.2" /><path d="M18.5 11v2" /></>,
  headphones: <><path d="M4.5 14v-2a7.5 7.5 0 0 1 15 0v2" /><rect x="3.5" y="12" width="4.5" height="8" rx="1.7" /><rect x="16" y="12" width="4.5" height="8" rx="1.7" /></>,
  watches: <><path d="m9 6 .8-3.5h4.4L15 6m-6 12 .8 3.5h4.4L15 18m3-7h1.5" /><rect x="6.5" y="6" width="11" height="12" rx="3" /><path d="M12 9v3l2 1" /></>,
  accessories: <><path d="M9 3v4m6-4v4M7 7h10v2.5a5 5 0 0 1-10 0V7zm5 7.5v3a3 3 0 0 0 3 3h4" /></>,
  home: <><path d="m3 11 9-7.5 9 7.5M5 10v10h5v-6h4v6h5V10" /></>,
  vacuums: <><circle cx="12" cy="12" r="8.5" /><path d="M4 15h16M9.5 8.5h5m-2.5 2.8h.01" /></>,
  beauty: <><path d="M4 7h9l5.5 1.5v4L13 14H4a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2zm7 7-1.6 6H5.5l1-6m6.5-7v7m7.5-5h1.5m-1.5 3.5H22" /></>,
  monitors: <><rect x="2.5" y="3.5" width="19" height="13" rx="1.8" /><path d="M12 16.5v4m-4.5 0h9" /></>,
  gaming: <><path d="M8 7h8a4.5 4.5 0 0 1 4.3 3.3l1.3 4.4a2 2 0 0 1-3.3 2.1l-2.7-2.4H8.4l-2.7 2.4a2 2 0 0 1-3.3-2.1l1.3-4.4A4.5 4.5 0 0 1 8 7zM7 9.5v4m-2-2h4m5.5 0h.01m3-.9h.01" /></>,
  tv: <><rect x="2.5" y="5" width="19" height="13" rx="2" /><path d="m7 18-1.5 2.5M17 18l1.5 2.5M10 9l5 2.5-5 2.5z" /></>,
};

export function CategoryGlyph({ slug, className = "", variant = "illustration" }: {
  slug: string;
  className?: string;
  variant?: "illustration" | "navigation";
}) {
  if (variant === "navigation") {
    return <svg className={`category-glyph ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {navigationGlyphs[slug] ?? <path d="M3.5 3.5h6v6h-6zm11 0h6v6h-6zm-11 11h6v6h-6zm11 0h6v6h-6z" />}
    </svg>;
  }

  return <svg className={`category-glyph ${className}`} viewBox="0 0 96 82" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {glyphs[slug] ?? <><rect x="19" y="15" width="24" height="23" rx="5" fill="var(--category-fill)" /><rect x="53" y="15" width="24" height="23" rx="5" /><rect x="19" y="45" width="24" height="23" rx="5" /><rect x="53" y="45" width="24" height="23" rx="5" fill="var(--category-fill)" /></>}
  </svg>;
}
