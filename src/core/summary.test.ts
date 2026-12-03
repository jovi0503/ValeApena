import { periodStartIso, startOfDayIso, summarize, type SummarizableOffer } from './summary';

const base: SummarizableOffer = {
  status: 'accepted',
  color: 'green',
  price: 20,
  finalPrice: null,
  pickupKm: 1,
  tripKm: 9,
  pickupMin: 5,
  tripMin: 25,
  costPerKm: 0.6,
};

describe('summarize', () => {
  it('lista vazia não divide por zero', () => {
    const s = summarize([]);
    expect(s).toMatchObject({ offers: 0, accepted: 0, gross: 0, net: 0, perKm: 0, perHour: 0 });
  });

  it('soma só as aceitas e usa o valor final quando existe', () => {
    const s = summarize([
      base,
      { ...base, finalPrice: 25 },
      { ...base, status: 'declined', color: 'green', price: 30 },
      { ...base, status: 'expired', color: 'red', price: 99 },
    ]);
    expect(s.offers).toBe(4);
    expect(s.accepted).toBe(2);
    expect(s.gross).toBeCloseTo(45);
    expect(s.km).toBeCloseTo(20);
    expect(s.cost).toBeCloseTo(12);
    expect(s.net).toBeCloseTo(33);
    expect(s.minutes).toBe(60);
    expect(s.perKm).toBeCloseTo(2.25);
    expect(s.perHour).toBeCloseTo(45);
    expect(s.leftOnTable).toBeCloseTo(30);
  });
});

describe('periodStartIso', () => {
  const now = new Date(2026, 11, 3, 15, 30);
  it.each([
    ['today', 3],
    ['7d', 27],
    ['30d', 4],
  ] as const)('%s começa no dia %d', (period, day) => {
    const d = new Date(periodStartIso(period, now)!);
    expect([d.getDate(), d.getHours()]).toEqual([day, 0]);
  });

  it('all não tem limite', () => {
    expect(periodStartIso('all', now)).toBeUndefined();
  });
});

it('startOfDayIso zera a hora local', () => {
  const iso = startOfDayIso(new Date(2026, 11, 3, 15, 30));
  const d = new Date(iso);
  expect([d.getHours(), d.getMinutes(), d.getDate()]).toEqual([0, 0, 3]);
});
