import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.wintak.flipz',
  appName: 'FLIPZ',
  webDir: 'dist',
  plugins: {
    AdMob: {
      appIdAndroid: 'ca-app-pub-6710624405927150~8915468926',
      appIdIos: 'ca-app-pub-6710624405927150~1172824240',
    },
  },
};

export default config;
