import Storage from 'expo-sqlite/kv-store';
import { create } from 'zustand';

type PreferencesState = {
  loaded: boolean;
  dailyGoal: number;
  displayName: string;
  readerGuideSeen: boolean;
  load: () => Promise<void>;
  setDailyGoal: (value: number) => Promise<void>;
  setDisplayName: (value: string) => Promise<void>;
  setReaderGuideSeen: () => Promise<void>;
};

const KEY = 'preferences';

type Stored = Pick<PreferencesState, 'dailyGoal' | 'displayName' | 'readerGuideSeen'>;

export const usePreferencesStore = create<PreferencesState>((set, get) => {
  const persist = async (patch: Partial<Stored>) => {
    set(patch);
    const { dailyGoal, displayName, readerGuideSeen } = get();
    await Storage.setItem(
      KEY,
      JSON.stringify({ dailyGoal, displayName, readerGuideSeen } satisfies Stored),
    );
  };

  return {
    loaded: false,
    dailyGoal: 0,
    displayName: '',
    readerGuideSeen: false,
    load: async () => {
      const raw = await Storage.getItem(KEY);
      const stored = raw ? (JSON.parse(raw) as Partial<Stored>) : {};
      set({
        dailyGoal: stored.dailyGoal ?? 0,
        displayName: stored.displayName ?? '',
        readerGuideSeen: stored.readerGuideSeen ?? false,
        loaded: true,
      });
    },
    setDailyGoal: (dailyGoal) => persist({ dailyGoal }),
    setDisplayName: (displayName) => persist({ displayName: displayName.trim() }),
    setReaderGuideSeen: () => persist({ readerGuideSeen: true }),
  };
});
