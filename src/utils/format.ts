/**
 * Formats a number as a currency string with $ prefix and 2 decimal places.
 * e.g. fmt(3.5) → "$3.50"
 */
export function fmt(n: number): string {
  return `$${n.toFixed(2)}`;
}
