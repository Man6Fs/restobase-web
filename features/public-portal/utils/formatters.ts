const CURRENCY_SYMBOLS: Record<string, string> = {
  PEN: "S/",
  USD: "$",
  EUR: "€",
};

export function resolveCurrencySymbol(symbolOrCode?: string | null): string {
  if (!symbolOrCode) {
    return "S/";
  }

  const normalized = symbolOrCode.trim().toUpperCase();

  return CURRENCY_SYMBOLS[normalized] ?? symbolOrCode.trim();
}

export function formatCurrency(
  amount: number,
  symbolOrCode?: string | null,
): string {
  const symbol = resolveCurrencySymbol(symbolOrCode);
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat("es-PE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safeAmount);

  return `${symbol} ${formatted}`;
}

export const FOCUS_RING_CLASS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
