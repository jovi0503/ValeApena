import { DEFAULT_RULES } from '@/core/rules';

import {
  formToOffer,
  formToRuleSetInput,
  formToVehicleInput,
  offerFormDefaults,
  offerSchema,
  parseAvoidList,
  rulesSchema,
  rulesToForm,
  vehicleFormDefaults,
  vehicleSchema,
} from './schemas';

describe('vehicleSchema', () => {
  const valid = { ...vehicleFormDefaults('car'), name: 'Onix', fuelPrice: '6,29' };

  it('aceita valores com vírgula', () => {
    expect(vehicleSchema.safeParse(valid).success).toBe(true);
  });

  it('rejeita consumo zero', () => {
    const r = vehicleSchema.safeParse({ ...valid, kmPerUnit: '0' });
    expect(r.success).toBe(false);
  });

  it('exige km/dia quando há aluguel', () => {
    const r = vehicleSchema.safeParse({ ...valid, rentalDaily: '150' });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(['avgKmPerDay']);
  });

  it('converte aluguel diário em R$/km', () => {
    const input = formToVehicleInput({ ...valid, rentalDaily: '150', avgKmPerDay: '250' });
    expect(input.rentalPerKm).toBeCloseTo(0.6);
    expect(input.fuelPrice).toBeCloseTo(6.29);
    expect(input.maintenancePerKm).toBe(0);
  });
});

describe('regras', () => {
  it('ida e volta preserva os valores', () => {
    const form = rulesToForm({
      ...DEFAULT_RULES.car,
      minRating: 4.8,
      avoidDestinations: ['Pituba', 'Barra'],
      name: 'Padrão',
      platform: null,
    });
    expect(rulesSchema.safeParse(form).success).toBe(true);
    const back = formToRuleSetInput(form);
    expect(back).toMatchObject({
      name: 'Padrão',
      platform: null,
      minPerKm: 1.8,
      minRating: 4.8,
      avoidDestinations: ['Pituba', 'Barra'],
    });
    expect(back.yellowTolerance).toBeCloseTo(0.1);
  });

  it('min de embarque precisa ser inteiro', () => {
    const form = rulesToForm({ ...DEFAULT_RULES.moto, name: 'x', platform: 'uber' });
    expect(rulesSchema.safeParse({ ...form, maxPickupMin: '6,5' }).success).toBe(false);
  });

  it('lista de destinos ignora vazios e duplicados', () => {
    expect(parseAvoidList('Pituba, barra\n\npituba; Liberdade ')).toEqual([
      'Pituba',
      'barra',
      'Liberdade',
    ]);
  });
});

describe('oferta manual', () => {
  const form = {
    ...offerFormDefaults,
    price: '12,50',
    pickupKm: '1,2',
    pickupMin: '4',
    tripKm: '8,3',
    tripMin: '15',
  };

  it('valida e converte', () => {
    expect(offerSchema.safeParse(form).success).toBe(true);
    expect(formToOffer(form)).toEqual({
      platform: 'uber',
      price: 12.5,
      pickupKm: 1.2,
      pickupMin: 4,
      tripKm: 8.3,
      tripMin: 15,
      passengerRating: undefined,
      destinationText: undefined,
    });
  });

  it('rejeita campos vazios e nota fora da faixa', () => {
    expect(offerSchema.safeParse({ ...form, price: '' }).success).toBe(false);
    expect(offerSchema.safeParse({ ...form, passengerRating: '6' }).success).toBe(false);
    expect(offerSchema.safeParse({ ...form, price: 'abc' }).success).toBe(false);
  });
});
