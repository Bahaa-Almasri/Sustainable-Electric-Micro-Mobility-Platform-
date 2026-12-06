/**
 * Rides are priced in units (unlock fee + minutes × rate). The wallet holds units, and one unit
 * costs a set dollar price that the backend reports with the wallet (`unit_price_usd`).
 * Until the wallet has loaded we assume the default below.
 */
export const DEFAULT_UNIT_PRICE_USD = 1.5;

let unitPriceUsd = DEFAULT_UNIT_PRICE_USD;

export function setUnitPriceUsd(price: number | null | undefined): void {
  if (typeof price === 'number' && Number.isFinite(price) && price > 0) unitPriceUsd = price;
}

export function getUnitPriceUsd(): number {
  return unitPriceUsd;
}

export function unitsToUsd(units: number): number {
  return Math.round(units * unitPriceUsd * 100) / 100;
}

function trim(n: number): string {
  // 2 decimals, but drop a trailing ".00" / "0": 2 → "2", 2.5 → "2.5", 2.25 → "2.25".
  return Number(n.toFixed(2)).toString();
}

/** "2.5 units", "1 unit"; `short` gives "2.5u". */
export function formatUnits(units: number | null | undefined, opts: { short?: boolean } = {}): string {
  const n = Number(units ?? 0);
  if (opts.short) return `${trim(n)}u`;
  return `${trim(n)} ${Math.abs(n) === 1 ? 'unit' : 'units'}`;
}

export function formatUsd(amount: number | null | undefined): string {
  const n = Number(amount ?? 0);
  return `${n < 0 ? '-' : ''}$${Math.abs(n).toFixed(2)}`;
}

/** "2.5 units · $3.75" */
export function formatUnitsWithUsd(units: number | null | undefined): string {
  const n = Number(units ?? 0);
  return `${formatUnits(n)} · ${formatUsd(unitsToUsd(n))}`;
}
