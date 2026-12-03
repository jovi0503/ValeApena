import type { Color, OfferStatus } from './types';

export type SummarizableOffer = {
  status: OfferStatus;
  color: Color;
  price: number;
  finalPrice: number | null;
  pickupKm: number;
  tripKm: number;
  pickupMin: number;
  tripMin: number;
  costPerKm: number;
};

export type Summary = {
  offers: number;
  accepted: number;
  gross: number;
  cost: number;
  net: number;
  km: number;
  minutes: number;
  perKm: number;
  perHour: number;
  /** RF36: soma das ofertas verdes não aceitas. */
  leftOnTable: number;
};

/** Só corridas aceitas entram no ganho; o valor final recebido tem prioridade sobre o ofertado. */
export function summarize(offers: SummarizableOffer[]): Summary {
  let accepted = 0;
  let gross = 0;
  let cost = 0;
  let km = 0;
  let minutes = 0;
  let leftOnTable = 0;

  for (const o of offers) {
    if (o.status === 'accepted') {
      const tripKm = o.pickupKm + o.tripKm;
      accepted++;
      gross += o.finalPrice ?? o.price;
      cost += tripKm * o.costPerKm;
      km += tripKm;
      minutes += o.pickupMin + o.tripMin;
    } else if (o.color === 'green') {
      leftOnTable += o.price;
    }
  }

  return {
    offers: offers.length,
    accepted,
    gross,
    cost,
    net: gross - cost,
    km,
    minutes,
    perKm: km > 0 ? gross / km : 0,
    perHour: minutes > 0 ? gross / (minutes / 60) : 0,
    leftOnTable,
  };
}

/** Início do dia local em ISO (para filtrar "hoje"). */
export function startOfDayIso(date = new Date()): string {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

export type Period = 'today' | '7d' | '30d' | 'all';

/** Início do período (dias corridos contando hoje); undefined = sem limite. */
export function periodStartIso(period: Period, now = new Date()): string | undefined {
  if (period === 'all') return undefined;
  const days = period === 'today' ? 0 : period === '7d' ? 6 : 29;
  const d = new Date(now);
  d.setDate(d.getDate() - days);
  return startOfDayIso(d);
}
