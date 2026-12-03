import { DEFAULT_RULES, pickRuleSet, rentalPerKm } from './rules';

describe('pickRuleSet', () => {
  const both = { id: 'both', platform: null, isActive: true };
  const uber = { id: 'uber', platform: 'uber' as const, isActive: true };
  const uberNight = { id: 'uber-noite', platform: 'uber' as const, isActive: false };

  it('prefere o conjunto ativo da plataforma', () => {
    expect(pickRuleSet([both, uber, uberNight], 'uber')?.id).toBe('uber');
  });

  it('cai no conjunto geral quando não há um específico', () => {
    expect(pickRuleSet([both, uber], '99')?.id).toBe('both');
  });

  it('ignora inativos', () => {
    expect(pickRuleSet([uberNight], 'uber')).toBeUndefined();
  });
});

describe('rentalPerKm', () => {
  it('converte diária em R$/km', () => {
    expect(rentalPerKm(150, 250)).toBeCloseTo(0.6);
  });

  it('retorna 0 com dados ausentes', () => {
    expect(rentalPerKm(150, 0)).toBe(0);
    expect(rentalPerKm(0, 200)).toBe(0);
  });
});

it('padrões existem para carro e moto', () => {
  expect(DEFAULT_RULES.car.minPerKm).toBeGreaterThan(DEFAULT_RULES.moto.minPerKm);
});
