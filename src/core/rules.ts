import type { Platform, Rules, VehicleType } from './types';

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

export function rentalPerKm(dailyRental: number, avgKmPerDay: number): number {
  return dailyRental > 0 && avgKmPerDay > 0 ? dailyRental / avgKmPerDay : 0;
}
