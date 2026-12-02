const priceFormatter = new Intl.NumberFormat("en-US");

export function formatPrice(price: number | null | undefined): string {
  return price == null
    ? "N/A"
    : `${priceFormatter.format(Math.round(price))} ₽`;
}

export function formatDuration(seconds: number): string {
  if (seconds <= 0) return "Instant";
  const totalMinutes = Math.max(1, Math.round(seconds / 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

/**
 * "1,500 ₽", or "≥ 1,500 ₽" when some items have no price and so aren't in
 * the total, or "N/A" when nothing could be priced.
 */
export function formatCost(total: number, missing: number): string {
  if (missing > 0) {
    return total > 0 ? `≥ ${formatPrice(total)}` : "N/A";
  }
  return formatPrice(total);
}
