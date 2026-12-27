import type { Depo } from '@/giris/sahteServis';
import type { Ipucu, Koleksiyon } from '@/rezervasyon/koleksiyon';
import { RezervasyonHatasi, acik, type Kisi, type Rezervasyon } from '@/rezervasyon/kurallar';

import { EN_COK_DAVETLI, type DavetServisi, type DavetliKayit } from './kurallar';

type Ic = { depo: Depo; simdi: () => number; rastgele: () => number; sirayla<T>(is: () => Promise<T>): Promise<T>; rezler: Koleksiyon<Rezervasyon> };
export type Davet = { kod: string; oyuncular: (Kisi & { no: number })[] };

const anahtar = (rezId: string) => `davet_${rezId}`;
const hata = (metin: string) => new RezervasyonHatasi('degistirilemez', metin);

/** Rezervasyona katılmış davetliler, numaralarıyla. */
export const davetliler = (depo: Depo) => async (rezId: string) => (JSON.parse((await depo.oku(anahtar(rezId))) ?? 'null') as Davet | null)?.oyuncular ?? [];

export function ornekDavet({ depo, simdi, rastgele, sirayla, rezler }: Ic): DavetServisi & { /** Maç teklifini kabul eden rakibi kod istemeden ekler; sırayla çalıştırılmaz. */ rakipEkle(rezId: string, kisi: Kisi): Promise<void> } {
  const oku = async (rezId: string) => JSON.parse((await depo.oku(anahtar(rezId))) ?? 'null') as Davet | null;
  const yaz = (rezId: string, d: Davet) => depo.yaz(anahtar(rezId), JSON.stringify(d));
  const bul = async (ipucu: Ipucu) =>
    (await Promise.all((await rezler.hepsi(ipucu)).map(async (r) => ({ r, d: await oku(r.id) })))).filter((x): x is { r: Rezervasyon; d: Davet } => x.d !== null);

  const gorunen = ({ telefon: _telefon, kod, tutar: _tutar, ucretler: _ucretler, ...r }: Rezervasyon, d: Davet, kabul: boolean): DavetliKayit => ({
    ...r, davetli: true, girisKodu: kabul && r.kayit === 'onayli' ? kod : null, oyuncular: d.oyuncular.map((o) => o.ad),
  });
  const yeniKod = async () => {
    let no = Math.floor(rastgele() * 1_000_000);
    const kod = () => String(no % 1_000_000).padStart(6, '0');
    while ((await bul({ kod: kod() })).some((x) => x.d.kod === kod())) no += 1;
    return kod();
  };
  const sahibininki = async (telefon: string, rezId: string) => {
    const r = await rezler.oku(rezId);
    if (!r || r.telefon !== telefon) throw hata('Bu işlemi yalnızca rezervasyonun sahibi yapabilir.');
    if (r.ders) throw hata('Özel derslere oyuncu davet edilemez.');
    if (!acik(r, simdi())) throw hata('Bu rezervasyon için oyuncu işlemi artık yapılamaz.');
    return r;
  };
  const kodla = async (kod: string) => {
    const x = (await bul({ kod })).find((y) => y.d.kod === kod && acik(y.r, simdi()));
    if (!x) throw new RezervasyonHatasi('gecersiz', 'Bu koda ait geçerli bir davet bulunamadı. Lütfen kodu kontrol ediniz.');
    return x;
  };

  return {
    rakipEkle: async (rezId, { telefon, ad }) => yaz(rezId, { kod: await yeniKod(), oyuncular: [{ no: 1, telefon, ad }] }),
    async durum(telefon, rezId) {
      const r = await rezler.oku(rezId);
      if (!r || r.telefon !== telefon || r.ders) return null;
      const d = await oku(rezId);
      return { kod: d?.kod ?? null, oyuncular: (d?.oyuncular ?? []).map(({ no, ad }) => ({ no, ad })) };
    },
    olustur: (telefon, rezId) =>
      sirayla(async () => {
        await sahibininki(telefon, rezId);
        const d = (await oku(rezId)) ?? { kod: await yeniKod(), oyuncular: [] };
        await yaz(rezId, d);
        return d.kod;
      }),
    cikar: (telefon, rezId, no) =>
      sirayla(async () => {
        await sahibininki(telefon, rezId);
        const d = await oku(rezId);
        if (d?.oyuncular.some((o) => o.no === no)) await yaz(rezId, { kod: await yeniKod(), oyuncular: d.oyuncular.filter((o) => o.no !== no) });
      }),
    async bul(kod) {
      const { r, d } = await kodla(kod);
      return gorunen(r, d, false);
    },
    kabulEt: ({ telefon, ad }, kod) =>
      sirayla(async () => {
        const { r, d } = await kodla(kod);
        if (r.telefon === telefon) throw hata('Bu rezervasyon size aittir. Kodu davet etmek istediğiniz kişiyle paylaşabilirsiniz.');
        if (!d.oyuncular.some((o) => o.telefon === telefon)) {
          if (d.oyuncular.length >= EN_COK_DAVETLI) throw new RezervasyonHatasi('sinir', 'Bu rezervasyon için oyuncu sınırına ulaşılmıştır.');
          await yaz(r.id, { ...d, oyuncular: [...d.oyuncular, { no: Math.max(0, ...d.oyuncular.map((o) => o.no)) + 1, telefon, ad }] });
        }
        return r.id;
      }),
    ayril: (telefon, rezId) =>
      sirayla(async () => {
        const [r, d] = await Promise.all([rezler.oku(rezId), oku(rezId)]);
        if (!r || !d || !acik(r, simdi())) throw hata('Bu rezervasyondan artık ayrılamazsınız.');
        await yaz(rezId, { ...d, oyuncular: d.oyuncular.filter((o) => o.telefon !== telefon) });
      }),
    listele: async (telefon) => (await bul({ kisi: telefon })).filter(({ d }) => d.oyuncular.some((o) => o.telefon === telefon)).map(({ r, d }) => gorunen(r, d, true)),
    async getir(telefon, rezId) {
      const [r, d] = await Promise.all([rezler.oku(rezId), oku(rezId)]);
      return r && d?.oyuncular.some((o) => o.telefon === telefon) ? gorunen(r, d, true) : null;
    },
  };
}
