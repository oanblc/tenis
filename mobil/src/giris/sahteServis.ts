import type { Koleksiyon } from '@/rezervasyon/koleksiyon';
import type { TurnuvaMaci } from '@/turnuva/maclar';
import { GirisHatasi, type GirisServisi, type HataTuru, type Kullanici, type Roller } from './servis';
import type { SmsHizmeti } from './smsIstemcisi';

export const DENEME_KODU = '123456';
export const TEKRAR_SANIYE = 60;
const GECERLI_MS = 3 * 60_000;
const EN_COK_DENEME = 5;

export type Depo = {
  oku(anahtar: string): Promise<string | null>;
  yaz(anahtar: string, deger: string): Promise<void>;
  /** Sunucuda kayıtlar veritabanı koleksiyonlarında durur. */
  koleksiyon?<T extends { id: string }>(ad: string): Koleksiyon<T>;
  /** Sunucuda bir turnuvanın bütün maçları, numara sırasıyla, tek sorguda okunur. */
  turnuvaMaclari?(turnuvaId: string): Promise<TurnuvaMaci[]>;
};

const KOD_HATASI = {
  'suresi-doldu': 'Doğrulama kodunun süresi dolmuştur. Lütfen yeni kod talep ediniz.',
  'cok-deneme': 'Hatalı deneme sınırına ulaşılmıştır. Lütfen yeni kod talep ediniz.',
  yanlis: 'Girdiğiniz kod hatalıdır. Lütfen mesajdaki kodu kontrol ediniz.',
} satisfies Partial<Record<HataTuru, string>>;
export const kodHatasi = (tur: keyof typeof KOD_HATASI) => new GirisHatasi(tur, KOD_HATASI[tur]);

export const birlestir = ({ telefon, ad }: Kullanici, { tesisId, antrenor, yonetici }: Roller): Kullanici => ({ telefon, ad, ...(tesisId ? { tesisId } : {}), ...(antrenor ? { antrenor } : {}), ...(yonetici ? { yonetici } : {}) });

/** Geliştirme içindir: üyelikler cihazda tutulur. SMS gitmeyen numaralarda kod hep 123456'dır. */
export function sahteServis(depo: Depo, simdi: () => number = Date.now, gecikmeMs = 500, roller: (telefon: string) => Promise<Roller> = async () => ({}), sms?: SmsHizmeti | null): GirisServisi {
  const kodlar = new Map<string, { zaman: number; yanlis: number }>();
  const dogrulanan = new Set<string>();
  /** Son kodu SMS ile gönderilen numaralar; bunlarda deneme kodu geçmez. */
  const smsGiden = new Set<string>();
  const bekle = () => new Promise<void>((bitti) => setTimeout(bitti, gecikmeMs));
  const anahtar = (telefon: string) => `sahte_uye_${telefon}`;

  return {
    async kodGonder(telefon) {
      const giden = await sms?.gonder(telefon);
      if (giden) {
        smsGiden.add(telefon);
        return { tekrarSaniye: giden.tekrarSaniye, sms: true };
      }
      smsGiden.delete(telefon);
      await bekle();
      const onceki = kodlar.get(telefon);
      const kalan = onceki ? Math.ceil((onceki.zaman + TEKRAR_SANIYE * 1000 - simdi()) / 1000) : 0;
      // Aynı numaraya geri dönülürse yeni SMS atılmaz, eldeki kod geçerli kalır.
      if (kalan > 0) return { tekrarSaniye: kalan };
      kodlar.set(telefon, { zaman: simdi(), yanlis: 0 });
      return { tekrarSaniye: TEKRAR_SANIYE };
    },
    async kodDogrula(telefon, kod) {
      if (sms && smsGiden.has(telefon)) {
        const sonuc = await sms.dogrula(telefon, kod);
        if (sonuc !== 'tamam') throw kodHatasi(sonuc);
        smsGiden.delete(telefon);
      } else {
        await bekle();
        const kayit = kodlar.get(telefon);
        if (!kayit || simdi() - kayit.zaman > GECERLI_MS) throw kodHatasi('suresi-doldu');
        if (kayit.yanlis >= EN_COK_DENEME) throw kodHatasi('cok-deneme');
        if (kod !== DENEME_KODU) {
          kayit.yanlis += 1;
          throw kodHatasi(kayit.yanlis >= EN_COK_DENEME ? 'cok-deneme' : 'yanlis');
        }
        kodlar.delete(telefon);
      }
      dogrulanan.add(telefon);
      const [uye, rol] = await Promise.all([depo.oku(anahtar(telefon)), roller(telefon)]);
      const ad = uye ? (JSON.parse(uye) as Kullanici).ad : rol.ad;
      return ad ? birlestir({ telefon, ad }, rol) : null;
    },
    async kaydol(telefon, ad) {
      await bekle();
      if (!dogrulanan.has(telefon)) throw new GirisHatasi('suresi-doldu', 'Devam edebilmek için telefon numaranızı yeniden doğrulamanız gerekmektedir.');
      const kullanici = { telefon, ad };
      await depo.yaz(anahtar(telefon), JSON.stringify(kullanici));
      return birlestir(kullanici, await roller(telefon));
    },
    yetkileriYenile: async (k) => birlestir(k, await roller(k.telefon)),
    adDegistir: (telefon, ad) => depo.yaz(anahtar(telefon), JSON.stringify({ telefon, ad })),
    hesapSil: (telefon) => depo.yaz(anahtar(telefon), ''),
    cik: async () => {},
  };
}
