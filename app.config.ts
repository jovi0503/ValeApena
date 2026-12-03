import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'ValeApena',
  slug: 'valeapena',
  scheme: 'valeapena',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  platforms: ['android'],
  android: {
    package: 'com.valeapena.app',
    adaptiveIcon: {
      backgroundColor: '#E6F4FE',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  plugins: ['expo-router', 'expo-sqlite'],
  experiments: {
    typedRoutes: true,
  },
};

export default config;
