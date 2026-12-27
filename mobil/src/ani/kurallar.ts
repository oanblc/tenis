import type { Gun } from '@/tesis/tipler';
import type { Kisi } from '@/rezervasyon/kurallar';

export type AniTuru = 'foto' | 'video';
export const EN_COK_ANI = 20;
export const EN_UZUN_VIDEO_SN = 30;

export type AniGorunumu = {
  id: string;
  tur: AniTuru;
  /** Uygulama klasöründeki dosyanın adı. */
  dosya: string;
  /** Videonun saniye olarak süresi. */
  sure?: number;
  zaman: number;
  cekenAd: string;
};

export type MacAnilari = {
  macId: string;
  gun: Gun;
  saat: number;
  tesisAd: string;
  oyuncular: [string, string];
  /** Sayı girilmediyse boştur. */
  skor: string;
  /** Çekim sırasına göre. */
  anilar: AniGorunumu[];
  /** Kişi maçın oyuncusuysa bütün çekimleri, değilse yalnızca kendi çektiklerini görür. */
  oyuncu: boolean;
  /** Bu maça eklenebilecek çekim sayısı; çekim süresi sona erdiyse sıfırdır. */
  kalan: number;
};

export interface AniServisi {
  /** Kişi maça katılmadıysa null. */
  mac(telefon: string, macId: string): Promise<MacAnilari | null>;
  /** Kişinin görebildiği anısı olan maçlar, yeniden eskiye. */
  liste(telefon: string): Promise<MacAnilari[]>;
  ekle(kisi: Kisi, macId: string, ani: { tur: AniTuru; dosya: string; sure?: number }): Promise<string>;
  /** Çeken kişi ve maçın oyuncuları kaldırabilir; çekim herkes için silinir. */
  sil(telefon: string, id: string): Promise<void>;
}

/** "3 fotoğraf, 1 video" */
export function aniSayisi(anilar: Pick<AniGorunumu, 'tur'>[]): string {
  const video = anilar.filter((a) => a.tur === 'video').length;
  const foto = anilar.length - video;
  return [foto > 0 && `${foto} fotoğraf`, video > 0 && `${video} video`].filter(Boolean).join(', ');
}

/** 75 saniye için "1:15". */
export const sureYazisi = (sn: number) => `${Math.floor(sn / 60)}:${String(Math.round(sn) % 60).padStart(2, '0')}`;
