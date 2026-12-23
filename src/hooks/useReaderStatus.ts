import { useCallback, useEffect, useState } from 'react';
import { AppState, PermissionsAndroid, Platform } from 'react-native';

import { RideReader, type DumpStats } from '../../modules/ride-reader';

export type ReaderStatus = {
  consent: boolean;
  accessibility: boolean;
  capture: boolean;
  imageError: string | null;
  debug: boolean;
  dumps: DumpStats;
  upload: boolean;
  uploadPending: number;
  battery: boolean;
  notifications: boolean;
  xiaomi: boolean;
};

export const needsNotificationPermission =
  Platform.OS === 'android' && Number(Platform.Version) >= 33;

async function readStatus(): Promise<ReaderStatus | null> {
  if (!RideReader) return null;
  const notifications = needsNotificationPermission
    ? await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS)
    : true;
  return {
    consent: RideReader.hasConsent(),
    accessibility: RideReader.isAccessibilityEnabled(),
    capture: RideReader.isScreenCaptureActive(),
    imageError: RideReader.getImageReadingError(),
    debug: RideReader.isDebugMode(),
    dumps: RideReader.getDumpStats(),
    upload: RideReader.isCaptureUploadOn(),
    uploadPending: RideReader.getCapturePendingBytes(),
    battery: RideReader.isBatteryUnrestricted(),
    notifications,
    xiaomi: RideReader.isXiaomi(),
  };
}

export function useReaderStatus(intervalMs = 1500) {
  const [status, setStatus] = useState<ReaderStatus | null>(null);

  const refresh = useCallback(() => {
    void readStatus().then(setStatus);
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, intervalMs);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [refresh, intervalMs]);

  return { status, refresh };
}

export async function requestNotifications() {
  if (!needsNotificationPermission) return;
  await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
}
