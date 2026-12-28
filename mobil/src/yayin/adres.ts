import { Share } from 'react-native';

import { sunucuda } from '@/sunucu/kimlik';

const SKOR_ADRESI = 'https://federicosports.up.railway.app/skorlar/';

/** Uygulaması olmayanlar da skorları tarayıcıda izleyebilir. */
export const skorlariPaylas = (turnuva?: { id: string; ad: string }) =>
  void Share.share({ message: turnuva && sunucuda(turnuva.id) ? `${turnuva.ad} maç programı ve sonuçları: ${SKOR_ADRESI}?turnuva=${turnuva.id}` : `Federico Sports canlı skorlar: ${SKOR_ADRESI}` }).catch(() => {});
