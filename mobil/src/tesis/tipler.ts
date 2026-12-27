import type { Nokta } from '@/konum/iller';

export type Zemin = 'toprak' | 'sert' | 'cim';
export type OnayKurali = 'otomatik' | 'karisik' | 'onayli';

/** Ücretler saatliktir ve her kort için ayrı belirlenir. */
export type Kort = { id: string; ad: string; zemin: Zemin; kapali: boolean; gunduzFiyat: number; aksamFiyat: number };

/** Oyuncuların gördüğü antrenör bilgisi; numara yalnızca tesise gösterilir. */
export type Antrenor = { id: string; ad: string };
export type AntrenorKaydi = Antrenor & { telefon: string };
export type PaketSecenegi = { ders: number; fiyat: number };

/** Tesis yetkilisinin değiştirebildiği kurallar. */
export type TesisAyari = {
  /** İlk oyun saati ve kapanış; 24 gece yarısıdır. */
  acilis: number;
  kapanis: number;
  aksam: number;
  onay: OnayKurali;
  /** Onay talebinin yanıtlanması için tanınan süre. */
  yanitDakika: number;
  /** Tesis kapalıyken gelen ve açılışta yanıtlanmaya yetişmeyen talep; belirtilmemişse bekler. */
  yetismeyen?: 'bekle' | 'onayla';
  /** Bir kişinin aynı anda tutabileceği kort rezervasyonu ve talebi. */
  acikSinir: number;
  /** Uygulamadan gönderilen bir istekteki en az saat. */
  enAzSure: number;
  /** Bir kişinin aynı güne ayırabileceği toplam kort saati. */
  gunlukSinir: number;
  /** Müşteri kortu başlangıca bu kadar saat kalana dek iptal edebilir; 0, başlangıca kadar demektir. */
  iptalSaat: number;
  /** Bundan geç iptal edilen ders paketten düşer. */
  dersIptalSaat: number;
  paketGun: number;
  antrenorler: Antrenor[];
  paketler: PaketSecenegi[];
  kortlar: Kort[];
};

/** iletisimAd ve iletisimTelefon oyunculara gösterilir; tesis kendisi belirler, yetkilinin giriş numarasından alınmaz. */
export type TesisBilgisi = { ad: string; semt: string; sehir: string; adres: string; iletisimAd?: string; iletisimTelefon?: string; /** Haritadaki yeri; uzaklık bununla hesaplanır. */ nokta?: Nokta };
export type Tesis = TesisAyari & Omit<TesisBilgisi, 'adres'> & { id: string; adres?: string; /** Platform onayı bekleyen tesiste false; oyunculara gösterilmez. */ yayinda?: false };
/** Yeni tesisin platform yöneticisi tarafından incelenmesi. */
export type Dogrulama = { durum: 'bekliyor' | 'onayli' | 'duzeltme'; neden?: string };
export type YeniTesis = TesisBilgisi & Pick<TesisAyari, 'acilis' | 'kapanis' | 'aksam' | 'onay' | 'kortlar'> & { antrenorler: Omit<AntrenorKaydi, 'id'>[] };

/** YYYY-AA-GG, her zaman Türkiye saatiyle. */
export type Gun = string;

/** Kort kimliğine göre dolu saatler. */
export type DoluSaatler = Record<string, number[]>;

export type EnYakin = { gun: Gun; saat: number } | null;

export interface TesisServisi {
  /** enErken: en yakın uygun saat, en az bu kadar saat sonrası için aranır. il verilirse yalnızca o ildeki tesisler döner. */
  tesisler(enErken?: number, il?: string): Promise<{ tesis: Tesis; enYakin: EnYakin }[]>;
  /** Yayında tesisi bulunan iller. */
  iller(): Promise<{ il: string; adet: number }[]>;
  tesis(id: string): Promise<Tesis | null>;
  doluSaatler(tesisId: string, gun: Gun): Promise<DoluSaatler>;
}
