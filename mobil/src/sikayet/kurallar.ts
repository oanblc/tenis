import type { Gun } from '@/tesis/tipler';

export type SikayetNedeni = 'davranis' | 'gelmedi' | 'profil' | 'icerik' | 'diger';
export const NEDENLER: { deger: SikayetNedeni; ad: string; not: string }[] = [
  { deger: 'davranis', ad: 'Rahatsız edici davranış', not: 'Hakaret, tehdit veya ısrarlı rahatsızlık' },
  { deger: 'gelmedi', ad: 'Maça gelmedi', not: 'Kesinleşen maça haber vermeden katılmadı' },
  { deger: 'profil', ad: 'Yanıltıcı profil', not: 'Seviye veya kişi bilgisi gerçeği yansıtmıyor' },
  { deger: 'icerik', ad: 'Uygunsuz içerik', not: 'Tanıtım yazısı veya teklif notu' },
  { deger: 'diger', ad: 'Diğer neden', not: 'Açıklama yazmanız gerekmektedir' },
];
export const nedenAdi = (n: SikayetNedeni) => NEDENLER.find((x) => x.deger === n)!.ad;

export const EN_UZUN_ACIKLAMA = 300;
export const EN_KISA_ACIKLAMA = 10;
/** Kişinin aynı anda inceleme bekleyebilecek şikâyeti. */
export const EN_COK_SIKAYET = 5;

export type SikayetIstegi = { neden: SikayetNedeni; aciklama: string; engelle: boolean };
export function sikayetHatasi({ neden, aciklama }: Pick<SikayetIstegi, 'neden' | 'aciklama'>): string | null {
  if (!NEDENLER.some((n) => n.deger === neden)) return 'Şikâyet nedenini seçiniz.';
  const uzunluk = aciklama.trim().length;
  if (neden === 'diger' && uzunluk < EN_KISA_ACIKLAMA) return `Açıklama en az ${EN_KISA_ACIKLAMA} karakter olmalıdır.`;
  if (uzunluk > EN_UZUN_ACIKLAMA) return `Açıklama en fazla ${EN_UZUN_ACIKLAMA} karakter olabilir.`;
  return null;
}

export type Karar = 'gecersiz' | 'uyari' | 'kapat';
export const KARARLAR: { deger: Karar; ad: string; not: string }[] = [
  { deger: 'gecersiz', ad: 'İhlal bulunmadı', not: 'Oyuncuya bildirim gönderilmez' },
  { deger: 'uyari', ad: 'Oyuncuyu uyar', not: 'Açıklamanız oyuncu profilinde gösterilir' },
  { deger: 'kapat', ad: 'Profili kapat', not: 'Listeden kaldırılır, teklif gönderip alamaz' },
];
export const KARAR_ADI: Record<Karar, string> = { gecersiz: 'İhlal bulunmadı', uyari: 'Oyuncu uyarıldı', kapat: 'Profil kapatıldı' };

/** Şikâyet edecek kişinin gördüğü bilgi. */
export type SikayetHedefi = {
  ad: string;
  /** Bu oyuncu hakkında inceleme bekleyen şikâyeti var. */
  bekleyen: boolean;
  /** Aralarında başlangıç saati geçmiş, kesinleşmiş bir maç var. */
  macVar: boolean;
  engelli: boolean;
};

export type SikayetOzeti = { id: string; neden: SikayetNedeni; sikayetci: string; edilen: string; zaman: number; karar: { tur: Karar; aciklama: string; zaman: number } | null };
export type SikayetAyrintisi = SikayetOzeti & {
  aciklama: string;
  /** Şikâyet edildiği andaki tanıtım yazısı. */
  tanitim: string;
  /** Şikâyet edilenin, şikâyet edene gönderdiği teklif notları. */
  notlar: string[];
  sonMac: { tesisAd: string; gun: Gun; saat: number } | null;
  /** Aynı oyuncu hakkındaki diğer şikâyetler ve verilmiş uyarılar. */
  gecmis: { sikayet: number; uyari: number };
  profil: 'acik' | 'kapali' | 'yok';
};

export interface SikayetServisi {
  /** Oyuncu bulunamazsa null. */
  hedef(telefon: string, no: string): Promise<SikayetHedefi | null>;
  /** Şikâyet edilene bildirilmez. */
  gonder(telefon: string, no: string, istek: SikayetIstegi): Promise<void>;
}

/** Her işlem platform yöneticisi yetkisini yeniden denetler. */
export interface SikayetPaneli {
  /** Yeniden eskiye. */
  listele(telefon: string): Promise<SikayetOzeti[]>;
  getir(telefon: string, id: string): Promise<SikayetAyrintisi | null>;
  sonuclandir(telefon: string, id: string, karar: Karar, aciklama: string): Promise<void>;
  profilAc(telefon: string, id: string): Promise<void>;
}
