import fixtures from '../../fixtures/evaluation-cases.json';
import { costPerKm, evaluate, findAvoidedDestination, normalizeText } from './evaluate';
import type { Offer, Rules, VehicleCosts } from './types';

type Case = {
  id: string;
  offer: Offer;
  vehicle?: Partial<VehicleCosts>;
  rules?: Partial<Rules>;
  expected: Record<string, unknown> & { color: string; failed: string[] };
};

const METRICS = ['perKm', 'perHour', 'profit', 'profitPerHour', 'costPerKm'] as const;

describe('evaluate — fixtures compartilhadas', () => {
  const defaults = fixtures.defaults as { vehicle: VehicleCosts; rules: Rules };

  it('tem pelo menos 15 casos', () => {
    expect(fixtures.cases.length).toBeGreaterThanOrEqual(15);
  });

  it.each((fixtures.cases as Case[]).map((c) => [c.id, c] as const))('%s', (_id, c) => {
    const vehicle = { ...defaults.vehicle, ...c.vehicle };
    const rules = { ...defaults.rules, ...c.rules };
    const result = evaluate(c.offer, vehicle, rules);

    expect(result.color).toBe(c.expected.color);
    expect(result.failed).toEqual(c.expected.failed);
    expect(result.mainCriterion).toBe(c.expected.mainCriterion);
    if (c.expected.color === 'green') {
      expect(result.mainReason).toBeUndefined();
    } else {
      expect(result.mainReason).toEqual(expect.any(String));
    }
    if (c.expected.mainReason !== undefined) {
      expect(result.mainReason).toBe(c.expected.mainReason);
    }
    for (const m of METRICS) {
      if (c.expected[m] !== undefined) {
        expect(result[m]).toBeCloseTo(c.expected[m] as number, 2);
      }
    }
  });
});

describe('costPerKm', () => {
  it('soma combustível e custos opcionais', () => {
    expect(
      costPerKm({
        fuelPrice: 6,
        kmPerLiter: 10,
        maintenancePerKm: 0.1,
        depreciationPerKm: 0.2,
        rentalPerKm: 0.3,
      }),
    ).toBeCloseTo(1.2);
  });

  it('trata campos opcionais ausentes como 0', () => {
    expect(costPerKm({ fuelPrice: 6, kmPerLiter: 12 })).toBeCloseTo(0.5);
  });

  it('não divide por zero quando o consumo é 0', () => {
    expect(costPerKm({ fuelPrice: 6, kmPerLiter: 0, maintenancePerKm: 0.1 })).toBeCloseTo(0.1);
  });
});

describe('destinos', () => {
  it('normaliza acento, caixa e espaços', () => {
    expect(normalizeText('  São CRISTÓVÃO ')).toBe('sao cristovao');
  });

  it('retorna undefined sem destino', () => {
    expect(findAvoidedDestination(undefined, ['Pituba'])).toBeUndefined();
  });

  it('retorna o termo original que casou', () => {
    expect(findAvoidedDestination('Rua A, Pituba', ['Barra', 'pituba'])).toBe('pituba');
  });
});

describe('mensagens', () => {
  const vehicle: VehicleCosts = { fuelPrice: 6, kmPerLiter: 12, maintenancePerKm: 0.1 };
  const rules = fixtures.defaults.rules as Rules;
  const base: Offer = {
    platform: 'uber',
    price: 20,
    pickupKm: 1,
    pickupMin: 3,
    tripKm: 8,
    tripMin: 17,
  };

  it('R$/km em pt-BR', () => {
    const r = evaluate({ ...base, price: 14, tripKm: 9 }, vehicle, rules);
    expect(r.mainReason).toBe('R$/km baixo: R$ 1,40 (mín. R$ 1,80)');
  });

  it('R$/hora em pt-BR', () => {
    const r = evaluate({ ...base, price: 30, tripKm: 10, tripMin: 57 }, vehicle, rules);
    expect(r.mainReason).toBe('R$/hora baixo: R$ 30,00 (mín. R$ 40,00)');
  });

  it('lucro em pt-BR', () => {
    const r = evaluate({ ...base, price: 8, pickupKm: 1, tripKm: 3, tripMin: 5 }, vehicle, rules);
    expect(r.mainReason).toBe('Lucro baixo: R$ 5,60 (mín. R$ 7,00)');
  });
});
