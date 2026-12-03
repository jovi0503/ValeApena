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
    package: 'com.valeapena.app',
    adaptiveIcon: {
      backgroundColor: '#0B0D0C',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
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
};

export default config;
