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

export function CategoryGlyph({ slug, className = "" }: { slug: string; className?: string }) {
  return <svg className={`category-glyph ${className}`} viewBox="0 0 96 82" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {glyphs[slug] ?? <><rect x="19" y="15" width="24" height="23" rx="5" fill="var(--category-fill)" /><rect x="53" y="15" width="24" height="23" rx="5" /><rect x="19" y="45" width="24" height="23" rx="5" /><rect x="53" y="45" width="24" height="23" rx="5" fill="var(--category-fill)" /></>}
  </svg>;
}
