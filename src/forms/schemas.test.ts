import { DEFAULT_FUEL_PRICE, DEFAULT_RULES, DEFAULT_VEHICLE } from '@/core/rules';
import type { Vehicle } from '@/db/models';

import {
  consumptionWarning,
  formToOffer,
  formToRuleSetInput,
  formToVehicleInput,
  minProfitWarning,
  offerFormDefaults,
  offerSchema,
  parseAvoidList,
  vehicleToForm,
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
    expect(input.kmPerUnit).toBe(DEFAULT_VEHICLE.moto.kmPerUnit.gasoline);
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

  it('consumo padrão depende do combustível', () => {
    const base = { ...vehicleFormDefaults('car'), name: 'Dolphin' };
    expect(formToVehicleInput({ ...base, fuelType: 'electric' }).kmPerUnit).toBe(6.5);
    expect(formToVehicleInput({ ...base, fuelType: 'ethanol' }).kmPerUnit).toBe(8.5);
  });

  it('elétrico sem preços usa a média de casa e rua', () => {
    const input = formToVehicleInput({ ...valid, fuelType: 'electric' });
    expect(input.fuelPrice).toBeCloseTo(1 * 0.8 + 2.5 * 0.2);
    expect(input.chargeHomePrice).toBeNull();
    expect(input.chargeHomeShare).toBeNull();
  });

  it('elétrico pondera casa e rua pela % em casa e volta igual ao formulário', () => {
    const form = {
      ...valid,
      fuelType: 'electric' as const,
      chargeHomePrice: '0,90',
      chargePublicPrice: '2',
      chargeHomePct: '50',
    };
    const input = formToVehicleInput(form);
    expect(input.fuelPrice).toBeCloseTo(1.45);
    expect(input.chargeHomeShare).toBeCloseTo(0.5);
    const back = vehicleToForm({ ...input, id: 'x', isActive: true, updatedAt: '' } as Vehicle);
    expect(back).toMatchObject({
      chargeHomePrice: '0,9',
      chargePublicPrice: '2',
      chargeHomePct: '50',
      fuelPrice: '',
    });
  });

  it('rejeita % em casa acima de 100', () => {
    const r = vehicleSchema.safeParse({ ...valid, fuelType: 'electric', chargeHomePct: '120' });
    expect(r.success).toBe(false);
  });

  it('não elétrico não guarda dados de recarga', () => {
    const input = formToVehicleInput({ ...valid, chargeHomePrice: '0,9', chargeHomePct: '50' });
    expect(input.fuelPrice).toBeCloseTo(6.29);
    expect(input.chargeHomePrice).toBeNull();
    expect(input.chargeHomeShare).toBeNull();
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

describe('avisos de valores fora do comum', () => {
  it('barra recarga em casa acima de R$ 3/kWh', () => {
    const base = { ...vehicleFormDefaults('car'), name: 'Dolphin', fuelType: 'electric' as const };
    expect(vehicleSchema.safeParse({ ...base, chargeHomePrice: '0,95' }).success).toBe(true);
    const r = vehicleSchema.safeParse({ ...base, chargeHomePrice: '20' });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toMatch(/kWh custa perto de R\$ 1/);
  });

  it('avisa consumo longe do típico', () => {
    expect(consumptionWarning('car', 'electric', '6,5')).toBeUndefined();
    expect(consumptionWarning('car', 'electric', '12')).toMatch(/6,5 km\/kWh/);
    expect(consumptionWarning('moto', 'gasoline', '2,9')).toBeDefined();
    expect(consumptionWarning('moto', 'gasoline', '')).toBeUndefined();
  });

  it('avisa lucro mínimo alto e barra regras absurdas', () => {
    expect(minProfitWarning('10')).toBeUndefined();
    expect(minProfitWarning('26,5')).toBeUndefined();
    expect(minProfitWarning('35')).toBeDefined();
    const regras = rulesToForm({ ...DEFAULT_RULES.car, name: 'Padrão', platform: null });
    expect(rulesSchema.safeParse({ ...regras, minPerKm: '50' }).success).toBe(false);
  });
});
