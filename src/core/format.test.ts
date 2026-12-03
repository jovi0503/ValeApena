import {
  formatCurrency,
  formatKm,
  formatMin,
  formatNumber,
  formatPercent,
  formatRating,
  parseDecimal,
} from './format';

describe('formatNumber', () => {
  it.each([
    [1234.5, 2, false, '1.234,50'],
    [1234567.891, 2, false, '1.234.567,89'],
    [3, 1, true, '3'],
    [4.8, 1, true, '4,8'],
    [-2.5, 2, false, '-2,50'],
    [-0.001, 2, false, '0,00'],
    [0, 0, false, '0'],
  ])('%p (%p casas, trim=%p) → %p', (value, decimals, trim, expected) => {
    expect(formatNumber(value, decimals, trim)).toBe(expected);
  });

  it('valores não finitos viram travessão', () => {
    expect(formatNumber(Infinity)).toBe('—');
    expect(formatNumber(NaN)).toBe('—');
  });
});

describe('formatos específicos', () => {
  it('moeda', () => {
    expect(formatCurrency(12.5)).toBe('R$ 12,50');
    expect(formatCurrency(-3.4)).toBe('-R$ 3,40');
    expect(formatCurrency(-0.001)).toBe('R$ 0,00');
    expect(formatCurrency(NaN)).toBe('R$ —');
  });

  it('km, min, nota, percentual', () => {
    expect(formatKm(8.3)).toBe('8,3 km');
    expect(formatKm(3)).toBe('3 km');
    expect(formatMin(15)).toBe('15 min');
    expect(formatRating(4.92)).toBe('4,92');
    expect(formatPercent(0.1)).toBe('10%');
  });
});

describe('parseDecimal', () => {
  it.each([
    ['12,50', 12.5],
    ['R$ 12,50', 12.5],
    ['1.234,5', 1234.5],
    ['8.3', 8.3],
    ['7', 7],
    [',5', 0.5],
    ['10,', 10],
    [' 4,92 ', 4.92],
  ])('%p → %p', (input, expected) => {
    expect(parseDecimal(input)).toBeCloseTo(expected);
  });

  it.each(['', 'abc', '1,2,3', '--1'])('%p → NaN', (input) => {
    expect(parseDecimal(input)).toBeNaN();
  });
});
