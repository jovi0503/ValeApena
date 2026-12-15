import { z } from 'zod';

import { formatNumber, parseDecimal } from '@/core/format';
import {
  chargingPrice,
  DEFAULT_CHARGING,
  DEFAULT_FUEL_PRICE,
  DEFAULT_VEHICLE,
  rentalPerKm,
} from '@/core/rules';
import type { FuelType, Offer, Platform, Rules, VehicleType } from '@/core/types';
import type { RuleSetInput, Vehicle, VehicleInput } from '@/db/models';
import { fuelUnit } from '@/i18n/labels';

type NumOpts = { min?: number; max?: number; gt?: number; integer?: boolean; maxMsg?: string };

function checkNumber(s: string, o: NumOpts): string | null {
  const n = parseDecimal(s);
  if (Number.isNaN(n)) return 'Número inválido';
  if (o.integer && !Number.isInteger(n)) return 'Use um número inteiro';
  if (o.gt !== undefined && !(n > o.gt))
    return `Precisa ser maior que ${formatNumber(o.gt, 2, true)}`;
  if (o.min !== undefined && n < o.min) return `Mínimo ${formatNumber(o.min, 2, true)}`;
  if (o.max !== undefined && n > o.max)
    return o.maxMsg ?? `Máximo ${formatNumber(o.max, 2, true)}`;
  return null;
}

export const MIN_PROFIT_WARN = 30;

export function consumptionWarning(
  type: VehicleType,
  fuelType: FuelType,
  value: string,
): string | undefined {
  const n = parseDecimal(value);
  if (value.trim() === '' || Number.isNaN(n)) return undefined;
  const typical = DEFAULT_VEHICLE[type].kmPerUnit[fuelType];
  if (n >= typical * 0.5 && n <= typical * 1.7) return undefined;
  return `Fora do comum: o normal fica perto de ${formatNumber(typical, 1, true)} ${fuelUnit[fuelType].consumption}. Confira no painel do veículo.`;
}

export function minProfitWarning(value: string): string | undefined {
  const n = parseDecimal(value);
  if (Number.isNaN(n) || n <= MIN_PROFIT_WARN) return undefined;
  return 'Alto para a maioria das corridas. Lucro é o que sobra depois do custo, não o valor da corrida.';
}

const num = (o: NumOpts = {}) =>
  z
    .string()
    .trim()
    .min(1, 'Obrigatório')
    .superRefine((s, ctx) => {
      const err = checkNumber(s, o);
      if (err) ctx.addIssue({ code: 'custom', message: err });
    });

const optionalNum = (o: NumOpts = {}) =>
  z
    .string()
    .trim()
    .superRefine((s, ctx) => {
      if (s === '') return;
      const err = checkNumber(s, o);
      if (err) ctx.addIssue({ code: 'custom', message: err });
    });

const toNum = (s: string): number => parseDecimal(s);
const toOptionalNum = (s: string): number | undefined =>
  s.trim() === '' ? undefined : parseDecimal(s);
const show = (n: number | null | undefined, decimals = 2): string =>
  n == null ? '' : formatNumber(n, decimals, true).replace(/\./g, '');

export const vehicleSchema = z.object({
  name: z.string().trim().min(1, 'Dê um nome ao veículo'),
  type: z.enum(['car', 'moto']),
  ownership: z.enum(['own', 'rented']),
  fuelType: z.enum(['gasoline', 'ethanol', 'cng', 'electric']),
  kmPerUnit: optionalNum({ gt: 0, max: 200 }),
  fuelPrice: optionalNum({ gt: 0, max: 100 }),
  chargeHomePrice: optionalNum({
    gt: 0,
    max: 3,
    maxMsg:
      'Alto demais: em casa o kWh custa perto de R$ 1. Se você sabe o valor da recarga inteira, divida pelos kWh carregados.',
  }),
  chargePublicPrice: optionalNum({
    gt: 0,
    max: 5,
    maxMsg: 'Alto demais: na rua o kWh costuma custar de R$ 2 a R$ 3.',
  }),
  chargeHomePct: optionalNum({ min: 0, max: 100 }),
  maintenancePerKm: optionalNum({ min: 0, max: 10 }),
  depreciationPerKm: optionalNum({ min: 0, max: 10 }),
  rentalDaily: optionalNum({ min: 0, max: 10000 }),
  avgKmPerDay: optionalNum({ gt: 0, max: 2000 }),
});

export type VehicleForm = z.infer<typeof vehicleSchema>;

export function vehicleFormDefaults(type: VehicleType = 'car'): VehicleForm {
  return {
    name: '',
    type,
    ownership: 'own',
    fuelType: 'gasoline',
    kmPerUnit: '',
    fuelPrice: '',
    chargeHomePrice: '',
    chargePublicPrice: '',
    chargeHomePct: '',
    maintenancePerKm: '',
    depreciationPerKm: '',
    rentalDaily: '',
    avgKmPerDay: '',
  };
}

export function vehicleToForm(v: Vehicle): VehicleForm {
  return {
    name: v.name,
    type: v.type,
    ownership: v.rentalDaily != null ? 'rented' : 'own',
    fuelType: v.fuelType,
    kmPerUnit: show(v.kmPerUnit),
    fuelPrice: v.fuelType === 'electric' ? '' : show(v.fuelPrice),
    chargeHomePrice: show(v.chargeHomePrice),
    chargePublicPrice: show(v.chargePublicPrice),
    chargeHomePct: v.chargeHomeShare == null ? '' : show(v.chargeHomeShare * 100, 0),
    maintenancePerKm: v.maintenancePerKm ? show(v.maintenancePerKm, 3) : '',
    depreciationPerKm: v.depreciationPerKm ? show(v.depreciationPerKm, 3) : '',
    rentalDaily: show(v.rentalDaily),
    avgKmPerDay: show(v.avgKmPerDay, 1),
  };
}

export function formToVehicleInput(f: VehicleForm): VehicleInput {
  const type = f.type as VehicleType;
  const fuelType = f.fuelType as FuelType;
  const rented = f.ownership === 'rented';
  const rentalDaily = rented ? (toOptionalNum(f.rentalDaily) ?? 0) : null;
  const avgKmPerDay = rented ? (toOptionalNum(f.avgKmPerDay) ?? null) : null;
  const electric = fuelType === 'electric';
  const chargeHomePrice = electric ? (toOptionalNum(f.chargeHomePrice) ?? null) : null;
  const chargePublicPrice = electric ? (toOptionalNum(f.chargePublicPrice) ?? null) : null;
  const chargeHomePct = electric ? (toOptionalNum(f.chargeHomePct) ?? null) : null;
  const fuelPrice = electric
    ? chargingPrice(
        chargeHomePrice ?? DEFAULT_FUEL_PRICE.electric,
        chargePublicPrice ?? DEFAULT_CHARGING.publicPrice,
        (chargeHomePct ?? DEFAULT_CHARGING.homePct) / 100,
      )
    : (toOptionalNum(f.fuelPrice) ?? DEFAULT_FUEL_PRICE[fuelType]);
  return {
    name: f.name.trim(),
    type,
    fuelType,
    kmPerUnit: toOptionalNum(f.kmPerUnit) ?? DEFAULT_VEHICLE[type].kmPerUnit[fuelType],
    fuelPrice,
    chargeHomePrice,
    chargePublicPrice,
    chargeHomeShare: chargeHomePct == null ? null : chargeHomePct / 100,
    maintenancePerKm: toOptionalNum(f.maintenancePerKm) ?? 0,
    depreciationPerKm: toOptionalNum(f.depreciationPerKm) ?? 0,
    rentalPerKm: rentalPerKm(rentalDaily ?? 0, avgKmPerDay ?? DEFAULT_VEHICLE[type].kmPerDay),
    rentalDaily,
    avgKmPerDay,
  };
}

export const PLATFORM_ALL = 'all' as const;

export const rulesSchema = z.object({
  name: z.string().trim().min(1, 'Dê um nome (ex.: Padrão, Noite)'),
  platform: z.enum([PLATFORM_ALL, 'uber', '99']),
  minPerKm: num({ min: 0, max: 10 }),
  minPerHour: num({ min: 0, max: 300 }),
  minProfit: num({ min: 0, max: 100 }),
  maxPickupKm: num({ min: 0, max: 100 }),
  maxPickupMin: num({ min: 0, max: 120, integer: true }),
  minRating: optionalNum({ min: 1, max: 5 }),
  yellowTolerancePct: num({ min: 0, max: 50 }),
  avoidDestinations: z.string(),
});

export type RulesForm = z.infer<typeof rulesSchema>;

export function rulesToForm(r: Rules & { name: string; platform: Platform | null }): RulesForm {
  return {
    name: r.name,
    platform: r.platform ?? PLATFORM_ALL,
    minPerKm: show(r.minPerKm),
    minPerHour: show(r.minPerHour),
    minProfit: show(r.minProfit),
    maxPickupKm: show(r.maxPickupKm, 1),
    maxPickupMin: show(r.maxPickupMin, 0),
    minRating: show(r.minRating),
    yellowTolerancePct: show(r.yellowTolerance * 100, 0),
    avoidDestinations: r.avoidDestinations.join('\n'),
  };
}

export function parseAvoidList(text: string): string[] {
  const seen = new Set<string>();
  return text
    .split(/[\n,;]/)
    .map((t) => t.trim())
    .filter((t) => {
      const key = t.toLowerCase();
      if (t === '' || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

export function formToRuleSetInput(f: RulesForm): RuleSetInput {
  return {
    name: f.name.trim(),
    platform: f.platform === PLATFORM_ALL ? null : (f.platform as Platform),
    minPerKm: toNum(f.minPerKm),
    minPerHour: toNum(f.minPerHour),
    minProfit: toNum(f.minProfit),
    maxPickupKm: toNum(f.maxPickupKm),
    maxPickupMin: toNum(f.maxPickupMin),
    minRating: toOptionalNum(f.minRating),
    yellowTolerance: toNum(f.yellowTolerancePct) / 100,
    avoidDestinations: parseAvoidList(f.avoidDestinations),
  };
}

export const offerSchema = z.object({
  platform: z.enum(['uber', '99']),
  price: num({ gt: 0, max: 10000 }),
  pickupKm: num({ min: 0, max: 200 }),
  pickupMin: num({ min: 0, max: 600 }),
  tripKm: num({ gt: 0, max: 2000 }),
  tripMin: num({ gt: 0, max: 1440 }),
  passengerRating: optionalNum({ min: 1, max: 5 }),
  destinationText: z.string(),
});

export type OfferForm = z.infer<typeof offerSchema>;

export const offerFormDefaults: OfferForm = {
  platform: 'uber',
  price: '',
  pickupKm: '',
  pickupMin: '',
  tripKm: '',
  tripMin: '',
  passengerRating: '',
  destinationText: '',
};

export function formToOffer(f: OfferForm): Offer {
  const dest = f.destinationText.trim();
  return {
    platform: f.platform as Platform,
    price: toNum(f.price),
    pickupKm: toNum(f.pickupKm),
    pickupMin: toNum(f.pickupMin),
    tripKm: toNum(f.tripKm),
    tripMin: toNum(f.tripMin),
    passengerRating: toOptionalNum(f.passengerRating),
    destinationText: dest === '' ? undefined : dest,
  };
}

export const loginSchema = z.object({
  name: z.string().trim(),
  email: z.email('E-mail inválido'),
  password: z.string().min(6, 'A senha precisa ter pelo menos 6 caracteres'),
});

export type LoginForm = z.infer<typeof loginSchema>;
