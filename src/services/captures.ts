import { RideReader } from '../../modules/ride-reader';

import { supabase } from './supabase';

const CHUNK = 200;
const FORBIDDEN = '42501';

type Entry = {
  at: number;
  pkg: string;
  source: string;
  parser?: number;
  offers?: number;
  lines: string[];
};

let inFlight: Promise<number> | null = null;

export async function canSendCaptures(): Promise<boolean> {
  if (!supabase) return false;
  const { data, error } = await supabase.rpc('can_send_captures');
  return !error && data === true;
}

export function toRows(batch: string) {
  return batch.split('\n').flatMap((line) => {
    if (!line.trim()) return [];
    try {
      const e = JSON.parse(line) as Entry;
      if (!Array.isArray(e.lines) || e.lines.length === 0) return [];
      return [
        {
          captured_at: new Date(e.at).toISOString(),
          pkg: e.pkg,
          source: e.source,
          parser: e.parser ?? null,
          offers: e.offers ?? 0,
          lines: e.lines,
        },
      ];
    } catch {
      return [];
    }
  });
}

async function send(): Promise<number> {
  const reader = RideReader;
  const client = supabase;
  if (!reader || !client || !reader.isCaptureUploadOn()) return 0;
  const { data } = await client.auth.getSession();
  if (!data.session) return 0;
  const batch = await reader.takeCaptureBatch();
  if (!batch) return 0;
  const rows = toRows(batch);
  for (let i = 0; i < rows.length; i += CHUNK) {
    const { error } = await client.from('screen_captures').insert(rows.slice(i, i + CHUNK));
    if (error?.code === FORBIDDEN) {
      reader.setCaptureUploadOn(false);
      return 0;
    }
    if (error) throw new Error(error.message);
  }
  reader.confirmCaptureBatch();
  return rows.length;
}

export function uploadCaptures(): Promise<number> {
  inFlight ??= send().finally(() => {
    inFlight = null;
  });
  return inFlight;
}
