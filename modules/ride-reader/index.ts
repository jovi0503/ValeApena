import { requireOptionalNativeModule } from 'expo';

export type DumpStats = { count: number; lastAt: number; bytes: number; full: boolean };

type RideReaderModule = {
  isAccessibilityEnabled(): boolean;
  openAccessibilitySettings(): void;
  isDebugMode(): boolean;
  setDebugMode(on: boolean): void;
  hasConsent(): boolean;
  setConsent(on: boolean): void;
  getDumpStats(): DumpStats;
  clearDumps(): void;
  exportDumps(): Promise<string | null>;
  isCaptureUploadOn(): boolean;
  setCaptureUploadOn(on: boolean): void;
  getCapturePendingBytes(): number;
  takeCaptureBatch(): Promise<string | null>;
  confirmCaptureBatch(): void;
  getAndroidSdk(): number;
  isScreenCaptureActive(): boolean;
  usesScreenshot(): boolean;
  getImageReadingError(): string | null;
  startScreenCapture(): void;
  startScreenSharing(): void;
  stopScreenCapture(): void;
  isBatteryUnrestricted(): boolean;
  isXiaomi(): boolean;
  openBatterySettings(): void;
  openAutostartSettings(): void;
  openAppSettings(): void;
  syncConfig(json: string | null): void;
  simulateOffer(json: string): boolean;
  readOffers(): string;
  removeOffers(count: number): void;
};

export type QueuedOffer = {
  id: string;
  detectedAt: number;
  platform: 'uber' | '99';
  price: number;
  pickupKm: number;
  pickupMin: number;
  tripKm: number;
  tripMin: number;
  passengerRating?: number;
  destinationText?: string;
};

export type QueuedTripEvent =
  | { event: 'accepted'; offerId: string }
  | { event: 'completed'; offerId: string; finalPrice: number };

export const RideReader = requireOptionalNativeModule<RideReaderModule>('RideReader');
