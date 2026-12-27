import type { Depo } from '@/giris/sahteServis';
import { bosSaatler, kiralanabilir } from '@/tesis/saat';
import type { Gun, TesisServisi } from '@/tesis/tipler';

import { koleksiyon, type Koleksiyon } from './koleksiyon';
import { RezervasyonHatasi, acik, baslangicMs, saatleri, type Rezervasyon } from './kurallar';

/** Dolu bir saatin boşalmasını bekleyen oyuncu. Saat boşaldığında bir kez bildirilir ve takip sona erer. */
export type SaatTakibi = { id: string; telefon: string; tesisId: string; tesisAd: string; kortId: string; kortAd: string; gun: Gun; saat: number; bitti?: true };
export type TakipSecimi = Pick<SaatTakibi, 'tesisId' | 'kortId' | 'gun' | 'saat'>;

export const EN_COK_TAKIP = 5;
/** Başlayan saatin takibi kendiliğinden sona erer. */
export const takipte = (t: SaatTakibi, ms: number) => !t.bitti && ms < baslangicMs(t.gun, t.saat);
export const ayniSaat = (a: TakipSecimi, b: TakipSecimi) => a.tesisId === b.tesisId && a.kortId === b.kortId && a.gun === b.gun && a.saat === b.saat;
/** Kişinin bu saati kapsayan kendi açık rezervasyonu. */
export const kendiSaati = (kendi: Rezervasyon[], s: TakipSecimi, ms: number) =>
  kendi.some((r) => r.tesisId === s.tesisId && r.kortId === s.kortId && r.gun === s.gun && saatleri(r).includes(s.saat) && acik(r, ms));

export interface TakipServisi {
  /** Süren takipler, saat sırasıyla. */
  listele(telefon: string): Promise<SaatTakibi[]>;
  ekle(telefon: string, secim: TakipSecimi): Promise<SaatTakibi>;
  birak(telefon: string, id: string): Promise<void>;
}

type Ic = { depo: Depo; simdi: () => number; sirayla<T>(is: () => Promise<T>): Promise<T>; tesisler: () => TesisServisi; rezler: Koleksiyon<Rezervasyon> };

export function ornekTakip({ depo, simdi, sirayla, tesisler, rezler }: Ic) {
  const kayitlar = koleksiyon<SaatTakibi>(depo, 'takip');
  const surenler = async (kisi?: string) => (await kayitlar.hepsi({ suren: true, ...(kisi ? { kisi } : {}) })).filter((t) => takipte(t, simdi()));
  /** Saat, tesisin en az kiralama süresini de karşılayacak biçimde boş mu. */
  const kiralanir = async (s: TakipSecimi) => {
    const [tesis, dolu] = await Promise.all([tesisler().tesis(s.tesisId), tesisler().doluSaatler(s.tesisId, s.gun)]);
    return tesis !== null && tesis.yayinda !== false && kiralanabilir(bosSaatler(tesis, s.kortId, s.gun, dolu, simdi()), tesis.enAzSure).includes(s.saat);
  };

  const servis: TakipServisi = {
    listele: async (telefon) => (await surenler(telefon)).filter((t) => t.telefon === telefon).sort((a, b) => baslangicMs(a.gun, a.saat) - baslangicMs(b.gun, b.saat)),
    ekle: (telefon, { tesisId, kortId, gun, saat }) =>
      sirayla(async () => {
        const secim = { tesisId, kortId, gun, saat };
        const [tesis, suren, rez] = await Promise.all([tesisler().tesis(tesisId), servis.listele(telefon), rezler.hepsi({ kisi: telefon })]);
        const kort = tesis?.kortlar.find((k) => k.id === kortId);
        const mevcut = suren.find((t) => ayniSaat(t, secim));
        if (mevcut) return mevcut;
        if (!tesis || !kort || saat < tesis.acilis || saat >= tesis.kapanis || simdi() >= baslangicMs(gun, saat)) throw new RezervasyonHatasi('gecersiz', 'Bu saat artık takip edilememektedir.');
        if (kendiSaati(rez.filter((r) => r.telefon === telefon), secim, simdi())) throw new RezervasyonHatasi('gecersiz', 'Bu saat sizin rezervasyonunuza aittir.');
        if (await kiralanir(secim)) throw new RezervasyonHatasi('gecersiz', 'Bu saat az önce boşalmıştır. Hemen rezervasyon oluşturabilirsiniz.');
        if (suren.length >= EN_COK_TAKIP) throw new RezervasyonHatasi('sinir', `Aynı anda en fazla ${EN_COK_TAKIP} saati takip edebilirsiniz. Yeni bir saat için mevcut takiplerinizden birini bırakabilirsiniz.`);
        return kayitlar.ekle((id) => ({ id, telefon, ...secim, tesisAd: tesis.ad, kortAd: kort.ad }));
      }),
    birak: (telefon, id) =>
      sirayla(async () => {
        const t = await kayitlar.oku(id);
        if (t?.telefon === telefon) await kayitlar.yaz({ ...t, bitti: true });
      }),
  };

  return {
    servis,
    /** Boşalan saatlerin takibini bitirir ve bildirilecekleri verir; sıradaki bir işin içinden çağrılır. */
    async bosalanlar(): Promise<SaatTakibi[]> {
      const suren = await surenler();
      if (suren.length === 0) return [];
      const sonuc: SaatTakibi[] = [];
      for (const t of suren) {
        // Saati kendisi alan oyuncunun takibi sona erer.
        const aldi = kendiSaati((await rezler.hepsi({ kisi: t.telefon })).filter((r) => r.telefon === t.telefon), t, simdi());
        // Tesisin saatlerine ulaşılamazsa takip sürer.
        if (!aldi && !(await kiralanir(t).catch(() => false))) continue;
        await kayitlar.yaz({ ...t, bitti: true });
        if (!aldi) sonuc.push(t);
      }
      return sonuc;
    },
  };
}
