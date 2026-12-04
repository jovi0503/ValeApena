import { DEFAULT_FUEL_PRICE, DEFAULT_RULES, DEFAULT_VEHICLE } from '@/core/rules';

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

  it('só nome e tipo bastam: consumo e preço usam médias', () => {
    const input = formToVehicleInput({ ...vehicleFormDefaults('moto'), name: 'CG 160' });
    expect(input.kmPerUnit).toBe(DEFAULT_VEHICLE.moto.kmPerUnit);
    expect(input.fuelPrice).toBe(DEFAULT_FUEL_PRICE.gasoline);
    expect(input.rentalDaily).toBeNull();
    expect(input.rentalPerKm).toBe(0);
  });

  it('converte aluguel diário em R$/km', () => {
    const rented = { ...valid, ownership: 'rented' as const, rentalDaily: '150' };
    const input = formToVehicleInput({ ...rented, avgKmPerDay: '250' });
    expect(input.rentalPerKm).toBeCloseTo(0.6);
    expect(input.fuelPrice).toBeCloseTo(6.29);
    expect(input.maintenancePerKm).toBe(0);
    expect(formToVehicleInput(rented).rentalPerKm).toBeCloseTo(150 / DEFAULT_VEHICLE.car.kmPerDay);
  });

  it('próprio ignora diária; alugado sem diária guarda 0', () => {
    expect(formToVehicleInput({ ...valid, rentalDaily: '150' }).rentalDaily).toBeNull();
    const input = formToVehicleInput({ ...valid, ownership: 'rented' });
    expect(input.rentalDaily).toBe(0);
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
