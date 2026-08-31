export type HistogramBin = { label: string; count: number; midpoint: number };

export function toHistogram(values: number[], binSize = 0.5): HistogramBin[] {
  if (!values.length) return [];
  const min = Math.floor(Math.min(...values) / binSize) * binSize;
  const max = Math.ceil(Math.max(...values) / binSize) * binSize;
  const bins: HistogramBin[] = [];
  for (let start = min; start <= max; start += binSize) {
    const end = start + binSize;
    bins.push({ label: `${start.toFixed(1)}–${end.toFixed(1)}`, midpoint: start + binSize / 2, count: values.filter((value) => value >= start && value < end).length });
  }
  return bins.filter((bin) => bin.count > 0);
}

export function americanToImplied(american: number): number {
  return american >= 0 ? 100 / (american + 100) : Math.abs(american) / (Math.abs(american) + 100);
}

export function decimalToImplied(decimal: number): number {
  return decimal > 0 ? 1 / decimal : 0;
}

export function percentChange(previous: number | null, current: number | null): number | null {
  if (previous === null || current === null || previous === 0) return null;
  return ((current - previous) / Math.abs(previous)) * 100;
}

export function delta(previous: number | null, current: number | null) {
  if (previous === null || current === null) return { delta: null, absoluteDelta: null };
  const value = current - previous;
  return { delta: value, absoluteDelta: Math.abs(value) };
}
