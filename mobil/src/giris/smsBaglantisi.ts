import Constants from 'expo-constants';

import { smsAdresi, smsIstemcisi } from './smsIstemcisi';

const adres = __DEV__ ? smsAdresi(Constants.expoConfig?.hostUri) : null;
/** Geliştirme bilgisayarındaki SMS sunucusu; internet üzerinden paylaşılan sürümde null. */
export const smsHizmeti = adres ? smsIstemcisi(adres) : null;
