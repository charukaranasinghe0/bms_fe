// Currency symbol is set once at app load from LoyaltyConfig
let _symbol = "Rs";
let _code = "LKR";

export function setCurrency(symbol: string, code: string) {
  _symbol = symbol;
  _code = code;
}

export function getCurrencySymbol() { return _symbol; }
export function getCurrencyCode() { return _code; }

/**
 * Formats a number as a currency string.
 * e.g. fmt(3.5) → "Rs 3.50"
 */
export function fmt(n: number): string {
  return `${_symbol} ${n.toFixed(2)}`;
}
