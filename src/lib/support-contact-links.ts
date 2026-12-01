export type SupportContactKind = "telegram" | "phone" | "email";

/** Only known, public contact schemes may be opened from the help center. */
export function supportContactHref(kind: SupportContactKind, value: string): string | null {
  const clean = value.trim();
  if (kind === "telegram") {
    const handle = clean.match(/^(?:@|https:\/\/t\.me\/)?([a-z0-9_]{3,32})\/?$/i)?.[1];
    return handle ? `https://t.me/${handle}` : null;
  }
  if (kind === "phone") {
    if (!/^[+\d\s().-]+$/.test(clean)) return null;
    const number = clean.replace(/[^\d+]/g, "");
    return /^\+?\d{7,15}$/.test(number) ? `tel:${number}` : null;
  }
  return /^[\w.%+-]+@[\w.-]+\.[a-z]{2,}$/i.test(clean) ? `mailto:${clean}` : null;
}
