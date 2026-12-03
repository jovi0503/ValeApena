import type { Platform, Rules, VehicleType } from './types';

export type RuleSetLike = { platform: Platform | null; isActive: boolean };

/**
 * Regras usadas para uma oferta (RF14): o conjunto ativo específico da plataforma
 * tem prioridade; senão, o conjunto ativo que vale para as duas (platform = null).
 */
export function pickRuleSet<T extends RuleSetLike>(
  ruleSets: T[],
  platform: Platform,
): T | undefined {
  const active = ruleSets.filter((r) => r.isActive);
  return active.find((r) => r.platform === platform) ?? active.find((r) => r.platform === null);
}

/**
 * Sugestões iniciais para Salvador (editáveis no onboarding).
 * PROVISÓRIO: valores a confirmar — ver "Perguntas em aberto" no escopo.
 */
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

/** RF05: aluguel diário convertido em R$/km pela média rodada por dia. */
export function rentalPerKm(dailyRental: number, avgKmPerDay: number): number {
  return dailyRental > 0 && avgKmPerDay > 0 ? dailyRental / avgKmPerDay : 0;
}
