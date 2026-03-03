export function formatCurrency(cents, currency = "usd") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency
  }).format((cents || 0) / 100);
}
