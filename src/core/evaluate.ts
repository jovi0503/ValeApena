import { formatCurrency, formatKm, formatMin, formatRating } from './format';
import type { CriterionId, Evaluation, Offer, Rules, VehicleCosts } from './types';

/**
 * Margem para comparações de ponto flutuante (ex.: 1,62 / 1,80 = 0,8999999…).
 * O Evaluator.kt precisa usar o mesmo valor para bater com as fixtures.
 */
export const EPSILON = 1e-9;

export function costPerKm(v: VehicleCosts): number {
  const fuel = v.kmPerLiter > 0 ? v.fuelPrice / v.kmPerLiter : 0;
  return fuel + (v.maintenancePerKm ?? 0) + (v.depreciationPerKm ?? 0) + (v.rentalPerKm ?? 0);
}

/** Minúsculas e sem acento, para comparar destinos ("Pituba" casa com "PITUBA"). */
export function normalizeText(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

export function findAvoidedDestination(
  destination: string | undefined,
  avoid: string[],
): string | undefined {
  if (!destination) return undefined;
  const dest = normalizeText(destination);
  return avoid.find((term) => {
    const t = normalizeText(term);
    return t.length > 0 && dest.includes(t);
  });
}

type Check = { id: CriterionId; ratio: number; reason: string };

export function evaluate(offer: Offer, vehicle: VehicleCosts, rules: Rules): Evaluation {
  const cpk = costPerKm(vehicle);
  const kmTotal = offer.pickupKm + offer.tripKm;
  const minTotal = offer.pickupMin + offer.tripMin;
  const hours = minTotal / 60;

  const profit = offer.price - kmTotal * cpk;
  const perKm = kmTotal > 0 ? offer.price / kmTotal : 0;
  const perHour = hours > 0 ? offer.price / hours : 0;
  const profitPerHour = hours > 0 ? profit / hours : 0;

  const metrics = { perKm, perHour, profit, profitPerHour, costPerKm: cpk };

  // Sem preço, distância ou tempo não dá para avaliar (parse incompleto, km 0 etc.).
  if (!(offer.price > 0) || !(kmTotal > 0) || !(minTotal > 0)) {
    return {
      color: 'red',
      ...metrics,
      mainCriterion: 'invalidData',
      mainReason: 'Dados da oferta incompletos',
      failed: ['invalidData'],
    };
  }

  const checks: Check[] = [];
  // Um limite <= 0 desativa o critério.
  if (rules.minPerKm > 0) {
    checks.push({
      id: 'perKm',
      ratio: perKm / rules.minPerKm,
      reason: `R$/km baixo: ${formatCurrency(perKm)} (mín. ${formatCurrency(rules.minPerKm)})`,
    });
  }
  if (rules.minPerHour > 0) {
    checks.push({
      id: 'perHour',
      ratio: perHour / rules.minPerHour,
      reason: `R$/hora baixo: ${formatCurrency(perHour)} (mín. ${formatCurrency(rules.minPerHour)})`,
    });
  }
  if (rules.minProfit > 0) {
    checks.push({
      id: 'profit',
      ratio: profit / rules.minProfit,
      reason: `Lucro baixo: ${formatCurrency(profit)} (mín. ${formatCurrency(rules.minProfit)})`,
    });
  }
  if (rules.minRating != null && rules.minRating > 0 && offer.passengerRating != null) {
    checks.push({
      id: 'rating',
      ratio: offer.passengerRating / rules.minRating,
      reason: `Nota baixa: ${formatRating(offer.passengerRating)} (mín. ${formatRating(rules.minRating)})`,
    });
  }
  if (rules.maxPickupKm > 0) {
    checks.push({
      id: 'pickupKm',
      ratio: offer.pickupKm > 0 ? rules.maxPickupKm / offer.pickupKm : Infinity,
      reason: `Embarque longe: ${formatKm(offer.pickupKm)} (máx. ${formatKm(rules.maxPickupKm)})`,
    });
  }
  if (rules.maxPickupMin > 0) {
    checks.push({
      id: 'pickupMin',
      ratio: offer.pickupMin > 0 ? rules.maxPickupMin / offer.pickupMin : Infinity,
      reason: `Embarque demorado: ${formatMin(offer.pickupMin)} (máx. ${formatMin(rules.maxPickupMin)})`,
    });
  }

  const yellowFloor = 1 - rules.yellowTolerance;
  const failedChecks = checks.filter((c) => c.ratio < 1 - EPSILON);
  const worst = failedChecks.reduce<Check | undefined>(
    (min, c) => (min === undefined || c.ratio < min.ratio ? c : min),
    undefined,
  );
  const failed: CriterionId[] = failedChecks.map((c) => c.id);

  const avoided = findAvoidedDestination(offer.destinationText, rules.avoidDestinations);
  if (avoided !== undefined) {
    return {
      color: 'red',
      ...metrics,
      mainCriterion: 'avoidDestination',
      mainReason: `Destino evitado: ${avoided}`,
      failed: ['avoidDestination', ...failed],
    };
  }

  if (worst === undefined) {
    return { color: 'green', ...metrics, failed };
  }

  return {
    color: worst.ratio < yellowFloor - EPSILON ? 'red' : 'yellow',
    ...metrics,
    mainCriterion: worst.id,
    mainReason: worst.reason,
    failed,
  };
}
