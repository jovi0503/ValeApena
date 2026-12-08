import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'ValeApena',
  slug: 'valeapena',
  scheme: 'valeapena',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'dark',
  platforms: ['android'],
  android: {
    package: 'io.github.jovi0503.valeapena',
    adaptiveIcon: {
      backgroundColor: '#0B0D0C',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    blockedPermissions: ['android.permission.SYSTEM_ALERT_WINDOW'],
    allowBackup: false,
  },
  plugins: [
    'expo-router',
    'expo-sqlite',
    'expo-font',
    [
      'expo-splash-screen',
      { image: './assets/splash-icon.png', imageWidth: 180, backgroundColor: '#0B0D0C' },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  owner: 'joao050304',
  extra: {
    eas: {
      projectId: 'a73d6e7b-0a7e-4c48-80b2-b8c0f740521a',
    },
  },
};

export default config;
