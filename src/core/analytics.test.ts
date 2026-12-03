import {
  averageDailyNet,
  bestSlot,
  cumulativeNetSeries,
  dayKey,
  goalProgress,
  greenMissed,
  greeting,
  hourSlots,
  percentChange,
  weeklyEvolution,
  type AnalyticsOffer,
} from './analytics';

// Lucro de cada corrida base: 20 - 10 km * 0,6 = 14; 30 min.
const at = (y: number, m: number, d: number, h: number, min = 0) =>
  new Date(y, m, d, h, min).toISOString();

const offer = (over: Partial<AnalyticsOffer> = {}): AnalyticsOffer => ({
  status: 'accepted',
  color: 'green',
  price: 20,
  finalPrice: null,
  pickupKm: 1,
  tripKm: 9,
  pickupMin: 5,
  tripMin: 25,
  costPerKm: 0.6,
  platform: 'uber',
  detectedAt: at(2026, 11, 3, 10),
  ...over,
});

describe('cumulativeNetSeries', () => {
  it('acumula só aceitas, em ordem de horário', () => {
    const series = cumulativeNetSeries([
      offer({ detectedAt: at(2026, 11, 3, 12) }),
      offer({ detectedAt: at(2026, 11, 3, 9), finalPrice: 30 }),
      offer({ status: 'declined' }),
    ]);
    expect(series).toEqual([0, 24, 38]);
  });
});

describe('averageDailyNet', () => {
  it('média por dia trabalhado', () => {
    const avg = averageDailyNet([
      offer({ detectedAt: at(2026, 11, 1, 10) }),
      offer({ detectedAt: at(2026, 11, 1, 15) }),
      offer({ detectedAt: at(2026, 11, 2, 10) }),
      offer({ detectedAt: at(2026, 11, 2, 11), status: 'expired' }),
    ]);
    expect(avg).toBeCloseTo(21); // (28 + 14) / 2
  });

  it('sem corridas → undefined', () => {
    expect(averageDailyNet([offer({ status: 'declined' })])).toBeUndefined();
  });
});

it('dayKey usa o dia local', () => {
  expect(dayKey(at(2026, 0, 5, 23, 30))).toBe('2026-01-05');
});

describe('percentChange', () => {
  it('calcula a variação', () => {
    expect(percentChange(112, 100)).toBeCloseTo(0.12);
    expect(percentChange(50, 100)).toBeCloseTo(-0.5);
  });
  it('sem base positiva → undefined', () => {
    expect(percentChange(10, undefined)).toBeUndefined();
    expect(percentChange(10, 0)).toBeUndefined();
    expect(percentChange(10, -5)).toBeUndefined();
  });
});

describe('goalProgress', () => {
  it('progresso e quanto falta', () => {
    const p = goalProgress(247.9, 350)!;
    expect(p.ratio).toBeCloseTo(0.708, 3);
    expect(p.remaining).toBeCloseTo(102.1);
    expect(p.reached).toBe(false);
  });
  it('limita a barra entre 0 e 1', () => {
    expect(goalProgress(400, 350)).toMatchObject({ ratio: 1, remaining: 0, reached: true });
    expect(goalProgress(-10, 350)?.ratio).toBe(0);
  });
  it('sem meta → undefined', () => {
    expect(goalProgress(100, 0)).toBeUndefined();
  });
});

describe('hourSlots', () => {
  const slots = hourSlots([
    offer({ detectedAt: at(2026, 11, 3, 18) }),
    offer({ detectedAt: at(2026, 11, 3, 19), platform: '99', finalPrice: 26 }),
    offer({ detectedAt: at(2026, 11, 3, 9) }),
    offer({ detectedAt: at(2026, 11, 3, 10), status: 'declined' }),
  ]);

  it('agrupa por faixa de 3 h e ignora não aceitas', () => {
    expect(slots.map((s) => s.label)).toEqual(['9h–12h', '18h–21h']);
  });

  it('lucro por hora total e por plataforma', () => {
    const evening = slots[1]!;
    expect(evening.net).toBeCloseTo(34); // 14 + 20
    expect(evening.profitPerHour).toBeCloseTo(34);
    expect(evening.byPlatform.uber.profitPerHour).toBeCloseTo(28);
    expect(evening.byPlatform['99'].profitPerHour).toBeCloseTo(40);
  });

  it('bestSlot escolhe o maior lucro por hora', () => {
    expect(bestSlot(slots)?.label).toBe('18h–21h');
    expect(bestSlot([])).toBeUndefined();
  });
});

it('greenMissed conta verdes não aceitas', () => {
  expect(
    greenMissed([
      offer({ status: 'declined', price: 24.6 }),
      offer({ status: 'expired', price: 24.6 }),
      offer({ status: 'declined', color: 'yellow' }),
      offer(),
    ]),
  ).toEqual({ count: 2, total: 49.2 });
});

describe('weeklyEvolution', () => {
  const now = new Date(2026, 11, 15, 12);
  it('compara últimos 7 dias com os 7 anteriores', () => {
    const evo = weeklyEvolution(
      [
        offer({ detectedAt: at(2026, 11, 14, 10), finalPrice: 22.8 }), // 16,8
        offer({ detectedAt: at(2026, 11, 5, 10) }), // 14
      ],
      now,
    );
    expect(evo).toBeCloseTo(0.2);
  });
  it('sem semana anterior → undefined', () => {
    expect(weeklyEvolution([offer({ detectedAt: at(2026, 11, 14, 10) })], now)).toBeUndefined();
  });
});

it.each([
  [8, 'Bom dia'],
  [14, 'Boa tarde'],
  [21, 'Boa noite'],
  [3, 'Boa noite'],
])('greeting às %dh → %s', (h, expected) => {
  expect(greeting(new Date(2026, 11, 3, h))).toBe(expected);
});
