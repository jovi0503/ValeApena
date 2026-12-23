import { toRows } from './captures';

jest.mock('./supabase', () => ({ supabase: null }));
jest.mock('../../modules/ride-reader', () => ({ RideReader: null }));

describe('toRows', () => {
  it('converte cada linha gravada em uma linha da tabela', () => {
    const batch = [
      JSON.stringify({
        at: Date.UTC(2026, 11, 23, 12, 0, 0),
        pkg: 'com.ubercab.driver',
        source: 'ocr',
        parser: 10,
        offers: 1,
        lines: ['UberX', 'R$ 12,50'],
      }),
      JSON.stringify({ at: 0, pkg: 'com.app99.driver', source: 'tree', lines: ['A caminho'] }),
      '',
    ].join('\n');

    expect(toRows(batch)).toEqual([
      {
        captured_at: '2026-12-23T12:00:00.000Z',
        pkg: 'com.ubercab.driver',
        source: 'ocr',
        parser: 10,
        offers: 1,
        lines: ['UberX', 'R$ 12,50'],
      },
      {
        captured_at: '1970-01-01T00:00:00.000Z',
        pkg: 'com.app99.driver',
        source: 'tree',
        parser: null,
        offers: 0,
        lines: ['A caminho'],
      },
    ]);
  });

  it('ignora linhas cortadas ou sem texto', () => {
    const batch = ['{"at":1,"pkg":"x"', JSON.stringify({ at: 1, pkg: 'x', lines: [] })].join('\n');
    expect(toRows(batch)).toEqual([]);
  });
});
