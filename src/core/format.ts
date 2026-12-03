function groupThousands(intPart: string): string {
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatNumber(value: number, decimals = 2, trim = false): string {
  if (!Number.isFinite(value)) return '—';
  const fixed = Math.abs(value).toFixed(decimals);
  let [intPart = '0', decPart = ''] = fixed.split('.');
  if (trim) decPart = decPart.replace(/0+$/, '');
  const sign = value < 0 && Number(fixed) !== 0 ? '-' : '';
  return sign + groupThousands(intPart) + (decPart ? ',' + decPart : '');
}

export function formatCurrency(value: number): string {
  if (!Number.isFinite(value)) return 'R$ —';
  const body = formatNumber(Math.abs(value), 2);
  return (value < 0 && body !== '0,00' ? '-R$ ' : 'R$ ') + body;
}

export function formatKm(value: number): string {
  return `${formatNumber(value, 1, true)} km`;
}

export function formatMin(value: number): string {
  return `${formatNumber(value, 0)} min`;
}

export function formatRating(value: number): string {
  return formatNumber(value, 2);
}

export function formatPercent(ratio: number): string {
  return `${formatNumber(ratio * 100, 0)}%`;
}

export function parseDecimal(input: string): number {
  let s = input.replace(/[R$\s]/g, '');
  if (s === '') return NaN;
  if (s.includes(',')) {
    s = s.replace(/\./g, '').replace(',', '.');
  }
  if (!/^-?\d*\.?\d+$|^-?\d+\.?$/.test(s)) return NaN;
  return Number(s);
}
