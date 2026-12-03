// Schemas dos formulários. Os campos numéricos ficam como string no formulário (aceitam
// "12,50") e são convertidos com parseDecimal no envio.
import { z } from 'zod';

import { formatNumber, parseDecimal } from '@/core/format';
import { rentalPerKm } from '@/core/rules';
import type { FuelType, Offer, Platform, Rules, VehicleType } from '@/core/types';
import type { RuleSetInput, Vehicle, VehicleInput } from '@/db/models';

type NumOpts = { min?: number; max?: number; gt?: number; integer?: boolean };

function checkNumber(s: string, o: NumOpts): string | null {
  const n = parseDecimal(s);
  if (Number.isNaN(n)) return 'Número inválido';
  if (o.integer && !Number.isInteger(n)) return 'Use um número inteiro';
  if (o.gt !== undefined && !(n > o.gt))
    return `Precisa ser maior que ${formatNumber(o.gt, 2, true)}`;
  if (o.min !== undefined && n < o.min) return `Mínimo ${formatNumber(o.min, 2, true)}`;
  if (o.max !== undefined && n > o.max) return `Máximo ${formatNumber(o.max, 2, true)}`;
  return null;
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

// Veículo (M2) -------------------------------------------------------------------

export const vehicleSchema = z
  .object({
    name: z.string().trim().min(1, 'Dê um nome ao veículo'),
    type: z.enum(['car', 'moto']),
    fuelType: z.enum(['gasoline', 'ethanol', 'cng', 'electric']),
    kmPerUnit: num({ gt: 0, max: 200 }),
    fuelPrice: num({ gt: 0, max: 100 }),
    maintenancePerKm: optionalNum({ min: 0, max: 10 }),
    depreciationPerKm: optionalNum({ min: 0, max: 10 }),
    rentalDaily: optionalNum({ min: 0, max: 10000 }),
    avgKmPerDay: optionalNum({ gt: 0, max: 2000 }),
  })
  .superRefine((v, ctx) => {
    if (v.rentalDaily !== '' && parseDecimal(v.rentalDaily) > 0 && v.avgKmPerDay === '') {
      ctx.addIssue({
        code: 'custom',
        path: ['avgKmPerDay'],
        message: 'Informe a média rodada por dia para calcular o aluguel por km',
      });
    }
  });

export type VehicleForm = z.infer<typeof vehicleSchema>;

export function vehicleFormDefaults(type: VehicleType = 'car'): VehicleForm {
  return {
    name: '',
    type,
    fuelType: 'gasoline',
    kmPerUnit: type === 'car' ? '12' : '35',
    fuelPrice: '',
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
    fuelType: v.fuelType,
    kmPerUnit: show(v.kmPerUnit),
    fuelPrice: show(v.fuelPrice),
    maintenancePerKm: v.maintenancePerKm ? show(v.maintenancePerKm, 3) : '',
    depreciationPerKm: v.depreciationPerKm ? show(v.depreciationPerKm, 3) : '',
    rentalDaily: show(v.rentalDaily),
    avgKmPerDay: show(v.avgKmPerDay, 1),
  };
}

export function formToVehicleInput(f: VehicleForm): VehicleInput {
  const rentalDaily = toOptionalNum(f.rentalDaily) ?? null;
  const avgKmPerDay = toOptionalNum(f.avgKmPerDay) ?? null;
  return {
    name: f.name.trim(),
    type: f.type as VehicleType,
    fuelType: f.fuelType as FuelType,
    kmPerUnit: toNum(f.kmPerUnit),
    fuelPrice: toNum(f.fuelPrice),
    maintenancePerKm: toOptionalNum(f.maintenancePerKm) ?? 0,
    depreciationPerKm: toOptionalNum(f.depreciationPerKm) ?? 0,
    rentalPerKm: rentalPerKm(rentalDaily ?? 0, avgKmPerDay ?? 0),
    rentalDaily,
    avgKmPerDay,
  };
}

// Regras (M3) --------------------------------------------------------------------

export const PLATFORM_ALL = 'all' as const;

export const rulesSchema = z.object({
  name: z.string().trim().min(1, 'Dê um nome (ex.: Padrão, Noite)'),
  platform: z.enum([PLATFORM_ALL, 'uber', '99']),
  minPerKm: num({ min: 0, max: 50 }),
  minPerHour: num({ min: 0, max: 1000 }),
  minProfit: num({ min: 0, max: 1000 }),
  maxPickupKm: num({ min: 0, max: 100 }),
  maxPickupMin: num({ min: 0, max: 120, integer: true }),
  minRating: optionalNum({ min: 1, max: 5 }),
  yellowTolerancePct: num({ min: 0, max: 50 }),
  /** Um termo por linha ou separados por vírgula. */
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

// Calculadora (M4) ---------------------------------------------------------------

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

// Login ----------------------------------------------------------------------------

export const loginSchema = z.object({
  name: z.string().trim(),
  email: z.email('E-mail inválido'),
  password: z.string().min(6, 'A senha precisa ter pelo menos 6 caracteres'),
});

export type LoginForm = z.infer<typeof loginSchema>;
