import { NEDENIYLE, bitisi, type Rezervasyon } from '@/rezervasyon/kurallar';
import { aralikYaz } from '@/tesis/saat';

import { BILDIRIM, anYaz } from './kurallar';

/** Tesisin sonlandırdığı paketin SMS metni. */
export function paketIptalMetni(p: { tesisAd: string; ders: number }): string {
  const metin = BILDIRIM.paketIptal.yaz({ tesis: p.tesisAd, ders: p.ders })[1];
  return metin.startsWith(p.tesisAd) ? metin : `${p.tesisAd}: ${metin}`;
}

/** Tesisin yaptığı iptal veya değişikliğin oyuncuya gönderilecek SMS metni; bildirilecek bir değişiklik yoksa null. */
export function degisiklikMetni(eski: Rezervasyon, yeni: Rezervasyon): string | null {
  const an = anYaz(yeni.gun, yeni.saat);
  const metin =
    yeni.kayit === 'iptal' && eski.kayit !== 'iptal' && yeni.iptalEden === 'tesis'
      ? yeni.ders && !yeni.iptalNedeni ? BILDIRIM.dersIptal.yaz({ an })[1] : BILDIRIM.rezIptal.yaz({ an, nedeniyle: yeni.iptalNedeni && NEDENIYLE[yeni.iptalNedeni] })[1]
      : yeni.tasima && eski.kortId !== yeni.kortId
        ? BILDIRIM.rezKort.yaz({ an, nedeniyle: NEDENIYLE[yeni.tasima.neden], kort: yeni.kortAd, ders: Boolean(yeni.ders) })[1]
        : yeni.kisaltma && !eski.kisaltma
          ? BILDIRIM.rezKisa.yaz({ kort: yeni.kortAd, nedeniyle: NEDENIYLE[yeni.kisaltma.neden], aralik: aralikYaz(yeni.saat, bitisi(yeni)) })[1]
          : null;
  return metin && (metin.startsWith(yeni.tesisAd) ? metin : `${yeni.tesisAd}: ${metin}`);
}
