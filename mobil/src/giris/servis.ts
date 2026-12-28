/** Bir kişi aynı anda oyuncu, antrenör ve tesis yetkilisi olabilir; tesisId, yetkilisi olduğu tesistir. */
export type Kullanici = { telefon: string; ad: string; tesisId?: string; antrenor?: boolean; /** Platform yöneticisi. */ yonetici?: boolean; /** Hesabı sunucuda; telefondaki örnek üyeliklerde bulunmaz. */ sunucu?: true };
/** Numaraya tesisler tarafından tanımlanan yetkiler; ad, kişi henüz üye değilse kullanılır. */
export type Roller = { ad?: string; tesisId?: string; antrenor?: boolean; yonetici?: boolean };
export type Gorunum = 'oyuncu' | 'antrenor' | 'tesis' | 'yonetim';

export const gorunumler = (k: Kullanici): Gorunum[] => ['oyuncu', ...(k.antrenor ? (['antrenor'] as const) : []), ...(k.tesisId ? (['tesis'] as const) : []), ...(k.yonetici ? (['yonetim'] as const) : [])];

/** Uygulama açıkken kazanılan ya da kaldırılan antrenörlük ve tesis yetkisi. */
export function yetkiDegisimi(eski: Kullanici, yeni: Kullanici, acikGorunum: Gorunum): { tur: 'eklendi' | 'kaldirildi'; gorunum: 'antrenor' | 'tesis' } | null {
  const [once, sonra] = [gorunumler(eski), gorunumler(yeni)];
  if (once.includes(acikGorunum) && !sonra.includes(acikGorunum) && (acikGorunum === 'antrenor' || acikGorunum === 'tesis')) return { tur: 'kaldirildi', gorunum: acikGorunum };
  const yetki = (['tesis', 'antrenor'] as const).find((g) => sonra.includes(g) && !once.includes(g));
  return yetki ? { tur: 'eklendi', gorunum: yetki } : null;
}

export type HataTuru = 'yanlis' | 'suresi-doldu' | 'cok-deneme' | 'bekle' | 'baglanti' | 'oturum';

export class GirisHatasi extends Error {
  constructor(readonly tur: HataTuru, mesaj: string) {
    super(mesaj);
  }
}

/** Ekranlar yalnızca bunu tanır; gerçek üyelik sunucuda (apiServisi), örnek üyelik cihazda (sahteServis) tutulur. */
export interface GirisServisi {
  kodGonder(telefon: string): Promise<{ tekrarSaniye: number; /** Numaraya gerçekten SMS gönderildi. */ sms?: boolean }>;
  /** Kayıtlı kişide kullanıcıyı, yeni kişide null döndürür. */
  kodDogrula(telefon: string, kod: string): Promise<Kullanici | null>;
  kaydol(telefon: string, ad: string): Promise<Kullanici>;
  /** Sonradan verilen ya da kaldırılan yetkileri işler. Oturum sunucuda kapatılmışsa 'oturum' hatası verir. */
  yetkileriYenile(k: Kullanici): Promise<Kullanici>;
  adDegistir(telefon: string, ad: string): Promise<void>;
  /** Üyelik kaydını siler; kişi aynı numarayla yeniden kaydolabilir. */
  hesapSil(telefon: string): Promise<void>;
  cik(): Promise<void>;
}
