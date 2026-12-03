// Métricas derivadas para Home, Metas e Relatórios (RF33, RF35–RF37). Funções puras.
import { summarize, type SummarizableOffer } from './summary';
import type { Platform } from './types';

export type AnalyticsOffer = SummarizableOffer & { detectedAt: string; platform: Platform };

const isAccepted = (o: SummarizableOffer) => o.status === 'accepted';
const netOf = (o: SummarizableOffer) =>
  (o.finalPrice ?? o.price) - (o.pickupKm + o.tripKm) * o.costPerKm;

/** Lucro acumulado corrida a corrida (para o gráfico de tendência). Começa em 0. */
export function cumulativeNetSeries(offers: AnalyticsOffer[]): number[] {
  const accepted = offers
    .filter(isAccepted)
    .sort((a, b) => a.detectedAt.localeCompare(b.detectedAt));
  const series = [0];
  let total = 0;
  for (const o of accepted) {
    total += netOf(o);
    series.push(total);
  }
  return series;
}

/** Chave do dia local (AAAA-MM-DD). */
export function dayKey(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Média do lucro por dia trabalhado (dias com ao menos uma corrida aceita). */
export function averageDailyNet(offers: AnalyticsOffer[]): number | undefined {
  const byDay = new Map<string, number>();
  for (const o of offers.filter(isAccepted)) {
    const k = dayKey(o.detectedAt);
    byDay.set(k, (byDay.get(k) ?? 0) + netOf(o));
  }
  if (byDay.size === 0) return undefined;
  let sum = 0;
  byDay.forEach((v) => (sum += v));
  return sum / byDay.size;
}

/** Variação relativa (0,12 = +12%). Sem base positiva não há comparação. */
export function percentChange(current: number, baseline: number | undefined): number | undefined {
  if (baseline === undefined || !(baseline > 0)) return undefined;
  return (current - baseline) / baseline;
}

export type GoalProgress = { ratio: number; remaining: number; reached: boolean };

/** RF33. `ratio` limitado a 0..1 para a barra. */
export function goalProgress(net: number, goal: number): GoalProgress | undefined {
  if (!(goal > 0)) return undefined;
  return {
    ratio: Math.min(1, Math.max(0, net / goal)),
    remaining: Math.max(0, goal - net),
    reached: net >= goal,
  };
}

export type SlotPlatformStats = { net: number; minutes: number; profitPerHour: number };

export type HourSlot = {
  startHour: number;
  endHour: number;
  label: string;
  net: number;
  minutes: number;
  profitPerHour: number;
  byPlatform: Record<Platform, SlotPlatformStats>;
};

const perHour = (net: number, minutes: number) => (minutes > 0 ? net / (minutes / 60) : 0);

/**
 * RF37: corridas aceitas agrupadas por faixa de horário (início da oferta, hora local).
 * Retorna só as faixas com dados, em ordem de horário.
 */
export function hourSlots(offers: AnalyticsOffer[], slotHours = 3): HourSlot[] {
  const slots = new Map<number, HourSlot>();
  for (const o of offers.filter(isAccepted)) {
    const start = Math.floor(new Date(o.detectedAt).getHours() / slotHours) * slotHours;
    let slot = slots.get(start);
    if (!slot) {
      const empty = (): SlotPlatformStats => ({ net: 0, minutes: 0, profitPerHour: 0 });
      slot = {
        startHour: start,
        endHour: start + slotHours,
        label: `${start}h–${start + slotHours}h`,
        net: 0,
        minutes: 0,
        profitPerHour: 0,
        byPlatform: { uber: empty(), '99': empty() },
      };
      slots.set(start, slot);
    }
    const net = netOf(o);
    const minutes = o.pickupMin + o.tripMin;
    slot.net += net;
    slot.minutes += minutes;
    slot.byPlatform[o.platform].net += net;
    slot.byPlatform[o.platform].minutes += minutes;
  }
  const list = [...slots.values()].sort((a, b) => a.startHour - b.startHour);
  for (const s of list) {
    s.profitPerHour = perHour(s.net, s.minutes);
    for (const p of Object.values(s.byPlatform)) p.profitPerHour = perHour(p.net, p.minutes);
  }
  return list;
}

export function bestSlot(slots: HourSlot[]): HourSlot | undefined {
  return slots.reduce<HourSlot | undefined>(
    (best, s) => (best === undefined || s.profitPerHour > best.profitPerHour ? s : best),
    undefined,
  );
}

/** Ofertas verdes não aceitas (RF36): quantidade e soma. */
export function greenMissed(offers: SummarizableOffer[]): { count: number; total: number } {
  const missed = offers.filter((o) => o.color === 'green' && o.status !== 'accepted');
  return { count: missed.length, total: missed.reduce((s, o) => s + o.price, 0) };
}

/** Lucro dos últimos 7 dias contra os 7 anteriores. `now` define o fim da janela. */
export function weeklyEvolution(offers: AnalyticsOffer[], now = new Date()): number | undefined {
  const day = 24 * 60 * 60 * 1000;
  const end = now.getTime();
  const inRange = (o: AnalyticsOffer, from: number, to: number) => {
    const t = new Date(o.detectedAt).getTime();
    return t >= from && t < to;
  };
  const last = summarize(offers.filter((o) => inRange(o, end - 7 * day, end))).net;
  const previous = summarize(offers.filter((o) => inRange(o, end - 14 * day, end - 7 * day))).net;
  return percentChange(last, previous > 0 ? previous : undefined);
}

export function greeting(date = new Date()): string {
  const h = date.getHours();
  if (h >= 5 && h < 12) return 'Bom dia';
  if (h >= 12 && h < 18) return 'Boa tarde';
  return 'Boa noite';
}
