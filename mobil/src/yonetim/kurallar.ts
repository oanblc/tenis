import type { Kisi } from '@/rezervasyon/kurallar';
import type { Dogrulama, Tesis } from '@/tesis/tipler';

export type Basvuru = { tesis: Tesis; yetkili: Kisi; dogrulama: Dogrulama };

/** Platform yöneticisinin yapabildikleri; her işlem numaranın yetkisini yeniden denetler. */
export interface YonetimServisi {
  basvurular(telefon: string): Promise<Basvuru[]>;
  basvuru(telefon: string, tesisId: string): Promise<Basvuru | null>;
  onayla(telefon: string, tesisId: string): Promise<void>;
  /** İncelemedeki tesisi geri gönderir, yayındaki tesisi listeden kaldırır. */
  duzeltmeIste(telefon: string, tesisId: string, neden: string): Promise<void>;
}

export const NEDEN_SINIRI = 300;
export const DOGRULAMA_ADI: Record<Dogrulama['durum'], string> = { bekliyor: 'İnceleme bekliyor', onayli: 'Yayında', duzeltme: 'Düzeltme istendi' };
