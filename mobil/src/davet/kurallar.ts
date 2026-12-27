import type { Kayit, Kisi } from '@/rezervasyon/kurallar';

/** Çiftler maçında rezervasyon sahibiyle birlikte dört oyuncu olur. */
export const EN_COK_DAVETLI = 3;

/** Davetlinin gördüğü rezervasyon; sahibin numarası ve ücret bulunmaz. */
export type DavetliKayit = Kayit & {
  davetli: true;
  /** Yalnızca davet kabul edilmiş ve rezervasyon onaylanmışsa bulunur. */
  girisKodu: string | null;
  /** Rezervasyon sahibi dışındaki oyuncular. */
  oyuncular: string[];
};

/** Rezervasyon sahibinin gördüğü davet; davet açılmadıysa kod null'dır. */
export type DavetDurumu = { kod: string | null; oyuncular: { no: number; ad: string }[] };

export interface DavetServisi {
  /** Kişi rezervasyonun sahibi değilse null. */
  durum(telefon: string, rezId: string): Promise<DavetDurumu | null>;
  /** Davet kodu oluşturur; kod varsa aynı kodu verir. */
  olustur(telefon: string, rezId: string): Promise<string>;
  /** Çıkarılan kişi eski kodla geri dönemesin diye kod yenilenir. */
  cikar(telefon: string, rezId: string, no: number): Promise<void>;
  /** Kabul etmeden önce gösterilen bilgi. */
  bul(kod: string): Promise<DavetliKayit>;
  kabulEt(kisi: Kisi, kod: string): Promise<string>;
  ayril(telefon: string, rezId: string): Promise<void>;
  listele(telefon: string): Promise<DavetliKayit[]>;
  getir(telefon: string, rezId: string): Promise<DavetliKayit | null>;
}
