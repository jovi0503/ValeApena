import { requireOptionalNativeModule } from 'expo';

export type DumpStats = { count: number; lastAt: number; bytes: number; full: boolean };

type RideReaderModule = {
  isAccessibilityEnabled(): boolean;
  openAccessibilitySettings(): void;
  isDebugMode(): boolean;
  setDebugMode(on: boolean): void;
  getDumpStats(): DumpStats;
  clearDumps(): void;
  syncConfig(json: string | null): void;
  simulateOffer(json: string): boolean;
};

export const RideReader = requireOptionalNativeModule<RideReaderModule>('RideReader');
