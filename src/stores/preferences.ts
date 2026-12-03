import Storage from 'expo-sqlite/kv-store';
import { create } from 'zustand';

/** Preferências do motorista guardadas no aparelho (espelham profiles.daily_goal / name no sync). */
type PreferencesState = {
  loaded: boolean;
  /** RF33: meta diária de lucro líquido; 0 = sem meta. */
  dailyGoal: number;
  displayName: string;
  load: () => Promise<void>;
  setDailyGoal: (value: number) => Promise<void>;
  setDisplayName: (value: string) => Promise<void>;
};

const KEY = 'preferences';

type Stored = Pick<PreferencesState, 'dailyGoal' | 'displayName'>;

export const usePreferencesStore = create<PreferencesState>((set, get) => {
  const persist = async (patch: Partial<Stored>) => {
    set(patch);
    const { dailyGoal, displayName } = get();
    await Storage.setItem(KEY, JSON.stringify({ dailyGoal, displayName } satisfies Stored));
  };

  return {
    loaded: false,
    dailyGoal: 0,
    displayName: '',
    load: async () => {
      const raw = await Storage.getItem(KEY);
      const stored = raw ? (JSON.parse(raw) as Partial<Stored>) : {};
      set({
        dailyGoal: stored.dailyGoal ?? 0,
        displayName: stored.displayName ?? '',
        loaded: true,
      });
    },
    setDailyGoal: (dailyGoal) => persist({ dailyGoal }),
    setDisplayName: (displayName) => persist({ displayName: displayName.trim() }),
  };
});
