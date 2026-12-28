import { RezervasyonHatasi, baslangicMs, type Rezervasyon } from '@/rezervasyon/kurallar';
import type { Koleksiyon } from '@/rezervasyon/koleksiyon';

import type { Gun } from '@/tesis/tipler';

import { izinHatasi, type Izin } from './izinler';
import { saatHatasi, type HaftaSaatleri } from './saatler';
import { NOT_SINIRI, katilimBekler, say, type AntrenorDersi, type AntrenorServisi, type KayitliNot, type Hocalik, type Paket } from './kurallar';

type Ic = {
  simdi: () => number;
  sirayla<T>(is: () => Promise<T>): Promise<T>;
  rezler: Koleksiyon<Rezervasyon>;
  paketler: Koleksiyon<Paket>;
  hocaliklar(telefon: string): Promise<Hocalik[]>;
  notOku(dersId: string): Promise<KayitliNot | null>;
  notYaz(dersId: string, not: KayitliNot): Promise<void>;
  calisma(tesisId: string, antrenorId: string): Promise<HaftaSaatleri | null>;
  calismaYaz(tesisId: string, antrenorId: string, h: HaftaSaatleri): Promise<void>;
  /** Süresi geçmiş izinler gelmez. */
  izinOku(telefon: string): Promise<Izin[]>;
  izinYaz(telefon: string, izinler: Izin[]): Promise<void>;
};

export function ornekAntrenor({ simdi, sirayla, rezler, paketler, hocaliklar, notOku, notYaz, calisma, calismaYaz, izinOku, izinYaz }: Ic): AntrenorServisi {
  const kendi = async (telefon: string) => {
    const yerler = await hocaliklar(telefon);
    return yerler.length === 0 ? [] : (await rezler.hepsi({ hoca: yerler })).filter((r) => yerler.some((y) => y.tesisId === r.tesisId && y.antrenorId === r.ders?.antrenorId));
  };
  /** Öğrencinin numarası, giriş kodu ve ücret bilgisi antrenöre gönderilmez. */
  const gorunen = async (antrenor: string, { telefon: _t, kod: _k, tutar: _u, ...r }: Rezervasyon): Promise<AntrenorDersi> => {
    const not = await notOku(r.id);
    const gorur = not && (not.paylasildi || !not.yazan || not.yazan === antrenor);
    return { ...r, not: gorur ? { metin: not.metin, paylasildi: not.paylasildi } : null };
  };
  const bul = async (telefon: string, id: string) => {
    const r = (await kendi(telefon)).find((x) => x.id === id);
    if (!r?.ders) throw new RezervasyonHatasi('degistirilemez', 'Bu ders programınızda bulunmamaktadır.');
    return { r, ders: r.ders };
  };

  return {
    tesisler: hocaliklar,
    program: async (telefon) => Promise.all((await kendi(telefon)).sort((a, b) => baslangicMs(a.gun, a.saat) - baslangicMs(b.gun, b.saat)).map((r) => gorunen(telefon, r))),
    async ders(telefon, id) {
      const hepsi = await kendi(telefon);
      const r = hepsi.find((x) => x.id === id);
      if (!r?.ders) return null;
      const bas = baslangicMs(r.gun, r.saat);
      const onceki = hepsi
        .filter((x) => x.telefon === r.telefon && x.kayit === 'onayli' && baslangicMs(x.gun, x.saat) < bas)
        .sort((a, b) => baslangicMs(b.gun, b.saat) - baslangicMs(a.gun, a.saat))
        .slice(0, 20);
      const paket = await paketler.oku(r.ders.paketId);
      return {
        ders: await gorunen(telefon, r),
        paket: paket ? { ders: paket.ders, kalan: say(paket, await rezler.hepsi({ paketId: paket.id })).kalan } : null,
        onceki: await Promise.all(onceki.map((x) => gorunen(telefon, x))),
      };
    },
    katilim: (telefon, id, katilim) =>
      sirayla(async () => {
        const { r, ders } = await bul(telefon, id);
        if (!katilimBekler(r, simdi())) throw new RezervasyonHatasi('degistirilemez', 'Katılım bilgisi yalnızca başlamış ve işlenmemiş derslere girilebilir.');
        await rezler.yaz({ ...r, ders: { ...ders, katilim } });
      }),
    saatler: async (telefon) => Promise.all((await hocaliklar(telefon)).map(async (yer) => ({ yer, saatler: await calisma(yer.tesisId, yer.antrenorId) }))),
    saatKaydet: (telefon, tesisId, h) =>
      sirayla(async () => {
        const yer = (await hocaliklar(telefon)).find((y) => y.tesisId === tesisId);
        if (!yer) throw new RezervasyonHatasi('degistirilemez', 'Bu tesiste antrenör olarak tanımlı değilsiniz.');
        const sorun = saatHatasi(h);
        if (sorun) throw new RezervasyonHatasi('gecersiz', sorun);
        await calismaYaz(tesisId, yer.antrenorId, h);
      }),
    izinler: izinOku,
    izinEkle: (telefon, { bas, bit }) =>
      sirayla(async () => {
        if ((await hocaliklar(telefon)).length === 0) throw new RezervasyonHatasi('degistirilemez', 'Antrenör olarak tanımlı değilsiniz.');
        const mevcut = await izinOku(telefon);
        const sorun = izinHatasi({ bas, bit }, mevcut, simdi());
        if (sorun) throw new RezervasyonHatasi('gecersiz', sorun);
        await izinYaz(telefon, [...mevcut, { bas, bit }].sort((a, b) => (a.bas < b.bas ? -1 : 1)));
      }),
    izinKaldir: (telefon, bas: Gun) => sirayla(async () => izinYaz(telefon, (await izinOku(telefon)).filter((i) => i.bas !== bas))),
    notKaydet: (telefon, id, not) =>
      sirayla(async () => {
        const { r } = await bul(telefon, id);
        const metin = not.metin.trim();
        if (metin.length > NOT_SINIRI) throw new RezervasyonHatasi('gecersiz', `Not en fazla ${NOT_SINIRI} karakter olabilir.`);
        if (metin && r.kayit !== 'onayli') throw new RezervasyonHatasi('degistirilemez', 'İptal edilen derslere not eklenemez.');
        await notYaz(id, { metin, paylasildi: metin !== '' && not.paylasildi, yazan: telefon });
      }),
  };
}
