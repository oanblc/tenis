import type { Koleksiyon } from '@/rezervasyon/koleksiyon';
import { RezervasyonHatasi, antrenorHatasi, ayarHatasi, type PanelServisi, type Rezervasyon } from '@/rezervasyon/kurallar';
import type { AntrenorKaydi, Tesis } from '@/tesis/tipler';

import type { Izin } from './izinler';
import { paketDurumu, say, type Paket } from './kurallar';
import type { HaftaSaatleri } from './saatler';

type Ic = {
  simdi: () => number;
  sirayla<T>(tesisId: string, is: () => Promise<T>): Promise<T>;
  rezler: Koleksiyon<Rezervasyon>;
  paketler: Koleksiyon<Paket>;
  tesis(id: string): Promise<Tesis | null>;
  hocalar(tesisId: string): Promise<AntrenorKaydi[]>;
  hocalarYaz(tesisId: string, liste: AntrenorKaydi[]): Promise<unknown>;
  calisma(tesisId: string, antrenorId: string): Promise<HaftaSaatleri | null>;
  izinOku(telefon: string): Promise<Izin[]>;
  izinYaz(telefon: string, izinler: Izin[]): Promise<unknown>;
};
const gecersiz = (sorun: string | null) => {
  if (sorun) throw new RezervasyonHatasi('gecersiz', sorun);
};

/** Tesisin antrenör listesi. */
export function kadroIslemleri({ simdi, sirayla, rezler, paketler, tesis, hocalar, hocalarYaz, calisma, izinOku, izinYaz }: Ic): Pick<PanelServisi, 'antrenorler' | 'antrenorKaydet' | 'antrenorCikar'> & { cikarmaEngeli(tesisId: string, id: string): Promise<string | null> } {
  async function cikarmaEngeli(tesisId: string, id: string): Promise<string | null> {
    const kendi = (await paketler.hepsi({ tesisId })).filter((p) => p.tesisId === tesisId && p.antrenorId === id);
    const kayitlar = kendi.length > 0 ? await rezler.hepsi({ paketId: kendi.map((p) => p.id) }) : [];
    // Tamamlanan veya süresi dolan paketler engel değildir; süre uzatma talebi bekleyenler engeldir.
    const engel = kendi.find((p) => {
      const durum = paketDurumu({ paket: p, sayim: say(p, kayitlar) }, simdi());
      return durum === 'talep' || durum === 'aktif' || (durum === 'suresi-doldu' && p.uzatma === 'istendi');
    });
    if (engel) return engel.kayit === 'talep' ? `${engel.ad} tarafından gönderilen paket talebi yanıtlanmadan bu antrenör çıkarılamaz.` : `Kullanımda olan paketi bulunan antrenör çıkarılamaz. Önce ${engel.ad} adına tanımlı paketi başka bir antrenöre aktarınız veya iptal ediniz.`;
    const t = await tesis(tesisId);
    return t ? ayarHatasi({ ...t, antrenorler: (await hocalar(tesisId)).filter((a) => a.id !== id) }) : null;
  }

  return {
    cikarmaEngeli,
    antrenorler: async (tesisId) => Promise.all((await hocalar(tesisId)).map(async (a) => ({ ...a, saatler: await calisma(tesisId, a.id), izinler: await izinOku(a.telefon) }))),
    antrenorKaydet: (tesisId, { id, ad, telefon }) =>
      sirayla(tesisId, async () => {
        const liste = await hocalar(tesisId);
        const yeni = { id: id ?? `a${simdi()}`, ad, telefon };
        const eski = liste.find((a) => a.id === id);
        const son = id ? liste.map((a) => (a.id === id ? yeni : a)) : [...liste, yeni];
        gecersiz(antrenorHatasi(son));
        // Dersler numarayla görüldüğü için kayıt başka bir kişiye devredilemez.
        if (eski && eski.telefon !== telefon && eski.ad !== ad) gecersiz('Ad ve numara birlikte değiştirilemez. Farklı bir antrenör için yeni kayıt ekleyiniz.');
        if (eski && eski.telefon !== telefon && (await izinOku(telefon)).length === 0) await izinYaz(telefon, await izinOku(eski.telefon));
        await hocalarYaz(tesisId, son);
      }),
    antrenorCikar: (tesisId, id) =>
      sirayla(tesisId, async () => {
        gecersiz(await cikarmaEngeli(tesisId, id));
        await hocalarYaz(tesisId, (await hocalar(tesisId)).filter((a) => a.id !== id));
      }),
  };
}
