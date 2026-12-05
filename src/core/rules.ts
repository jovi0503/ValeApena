import type { FuelType, Platform, Rules, VehicleType } from './types';

export type RuleSetLike = { platform: Platform | null; isActive: boolean };

export function pickRuleSet<T extends RuleSetLike>(
  ruleSets: T[],
  platform: Platform,
): T | undefined {
  const active = ruleSets.filter((r) => r.isActive);
  return active.find((r) => r.platform === platform) ?? active.find((r) => r.platform === null);
}

export const DEFAULT_RULES: Record<VehicleType, Rules> = {
  car: {
    minPerKm: 1.8,
    minPerHour: 40,
    minProfit: 7,
    maxPickupKm: 3,
    maxPickupMin: 8,
    minRating: undefined,
    yellowTolerance: 0.1,
    avoidDestinations: [],
  },
  moto: {
    minPerKm: 1.3,
    minPerHour: 30,
    minProfit: 5,
    maxPickupKm: 2.5,
    maxPickupMin: 6,
    minRating: undefined,
    yellowTolerance: 0.1,
    avoidDestinations: [],
  },
};

export const DEFAULT_VEHICLE: Record<
  VehicleType,
  { kmPerUnit: Record<FuelType, number>; kmPerDay: number }
> = {
  car: { kmPerUnit: { gasoline: 12, ethanol: 8.5, cng: 13, electric: 6.5 }, kmPerDay: 200 },
  moto: { kmPerUnit: { gasoline: 35, ethanol: 25, cng: 35, electric: 30 }, kmPerDay: 150 },
};

export const DEFAULT_FUEL_PRICE: Record<FuelType, number> = {
  gasoline: 6.3,
  ethanol: 4.5,
  cng: 4.8,
  electric: 1,
};

export const DEFAULT_CHARGING = { publicPrice: 2.5, homePct: 80 };

export function chargingPrice(homePrice: number, publicPrice: number, homeShare: number): number {
  return homePrice * homeShare + publicPrice * (1 - homeShare);
}

export function rentalPerKm(dailyRental: number, avgKmPerDay: number): number {
  return dailyRental > 0 && avgKmPerDay > 0 ? dailyRental / avgKmPerDay : 0;
}
