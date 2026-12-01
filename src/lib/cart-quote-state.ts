/** A response belongs to exactly one cart quantity/promo/contact snapshot. */
export function currentCartQuote<T>(requestKey: string, result: { key: string; quote: T | null } | null, hasItems: boolean) {
  const matches = result?.key === requestKey;
  return {
    quote: matches ? result.quote : null,
    loading: hasItems && !matches,
  };
}
