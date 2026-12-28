import { RezervasyonHatasi, acik, baslangicMs, type Rezervasyon } from '@/rezervasyon/kurallar';
import type { Ipucu, Koleksiyon } from '@/rezervasyon/koleksiyon';
import { bosSaatler, gunEkle, trSimdi } from '@/tesis/saat';
import type { Gun, Kort, Tesis, TesisServisi } from '@/tesis/tipler';

import { izinli, type Izin } from './izinler';
import { calisiyor, type HaftaSaatleri } from './saatler';
import { dersDustu, katilimBekler, paketDurumu, say, type AktarmaPlani, type KayitliNot, type Hocalik, type DersPaneli, type DersSaati, type DersServisi, type Odeme, type Paket, type PaketAyrintisi, type PaketSecimi } from './kurallar';

type Ic = {
  tesisler: () => TesisServisi;
  simdi: () => number;
  sirayla<T>(is: () => Promise<T>): Promise<T>;
  rezler: Koleksiyon<Rezervasyon>;
  paketler: Koleksiyon<Paket>;
  notOku(dersId: string): Promise<KayitliNot | null>;
  /** Aynı kişinin tüm tesislerdeki antrenör kayıtları. */
  ayniHoca(tesisId: string, antrenorId: string): Promise<Hocalik[]>;
  hocaTelefonu(tesisId: string, antrenorId: string): Promise<string | undefined>;
  /** Kişinin o gün dolu olan saatleri: kendi rezervasyonları, davetleri, turnuva maçları ve dersleri. */
  mesgulSaatler(telefon: string, gun: Gun): Promise<Set<number>>;
  calisma(tesisId: string, antrenorId: string): Promise<HaftaSaatleri | null>;
  antrenorIzinleri(tesisId: string, antrenorId: string): Promise<Izin[]>;
  ekle(tesis: Tesis, kort: Kort, kisi: { telefon: string; ad: string }, yer: { gun: Gun; saat: number }, ek: Pick<Rezervasyon, 'kaynak' | 'kayit' | 'sonYanit' | 'iptalSaat' | 'ders'>): Promise<Rezervasyon>;
};

const hata = (metin: string) => new RezervasyonHatasi('degistirilemez', metin);

export function ornekDers({ tesisler, simdi, sirayla, rezler, paketler, notOku, ayniHoca, hocaTelefonu, mesgulSaatler, calisma, antrenorIzinleri, ekle }: Ic): { oyuncu: DersServisi; panel: DersPaneli } {
  const ozetle = async (ipucu: Ipucu, uygun: (p: Paket) => boolean) => {
    const liste = (await paketler.hepsi(ipucu)).filter(uygun);
    const dersler = liste.length > 0 ? await rezler.hepsi({ paketId: liste.map((p) => p.id) }) : [];
    return liste.reverse().map((paket) => ({ paket, sayim: say(paket, dersler) }));
  };
  const ayrinti = async (paket: Paket | null, uygun: boolean): Promise<PaketAyrintisi | null> => {
    if (!paket || !uygun) return null;
    const dersler = (await rezler.hepsi({ paketId: paket.id })).filter((r) => r.ders?.paketId === paket.id).sort((a, b) => baslangicMs(b.gun, b.saat) - baslangicMs(a.gun, a.saat));
    return { paket, dersler, sayim: say(paket, dersler) };
  };
  const oyuncununki = async (telefon: string, id: string) => {
    const p = await paketler.oku(id);
    return ayrinti(p, p?.telefon === telefon);
  };
  const tesisinki = async (tesisId: string, id: string) => {
    const p = await paketler.oku(id);
    return ayrinti(p, p?.tesisId === tesisId);
  };
  const tesisPaketi = async (tesisId: string, id: string, kayit: Paket['kayit']) => {
    const a = await tesisinki(tesisId, id);
    if (a?.paket.kayit !== kayit) throw hata('Bu paketin durumu değişmiştir. Lütfen sayfayı yenileyiniz.');
    return a.paket;
  };
  const tesisDersi = async (tesisId: string, id: string) => {
    const r = await rezler.oku(id);
    return r?.tesisId === tesisId && r.ders ? { r, ders: r.ders } : null;
  };

  /** Antrenör kendi öğrencisi olarak tanımlanamaz. */
  const kendisiOlmasin = async (telefon: string, tesisId: string, antrenorId: string) => {
    if (telefon && telefon === (await hocaTelefonu(tesisId, antrenorId))) throw hata('Öğrenci ve antrenör aynı kişi olamaz. Lütfen farklı bir antrenör seçiniz.');
  };
  const hocaMesgul = async (tesisId: string, antrenorId: string, gun: Gun) => {
    const telefon = await hocaTelefonu(tesisId, antrenorId);
    return telefon ? mesgulSaatler(telefon, gun) : new Set<number>();
  };

  async function secimiBul({ tesisId, ders, antrenorId }: PaketSecimi) {
    const tesis = await tesisler().tesis(tesisId);
    const secenek = tesis?.paketler.find((x) => x.ders === ders);
    const antrenor = tesis?.antrenorler.find((x) => x.id === antrenorId);
    if (!tesis || !secenek || !antrenor) throw hata('Seçtiğiniz paket veya antrenör artık sunulmamaktadır.');
    return { tesis, bilgi: { tesisId, tesisAd: tesis.ad, ders, fiyat: secenek.fiyat, antrenorId, antrenorAd: antrenor.ad } };
  }

  async function uygunlar(p: Paket, gun: Gun): Promise<{ tesis: Tesis; saatler: DersSaati[] }> {
    const hoca = await ayniHoca(p.tesisId, p.antrenorId);
    const [tesis, dolu, kayitlar, hafta, izinler] = await Promise.all([tesisler().tesis(p.tesisId), tesisler().doluSaatler(p.tesisId, gun), rezler.hepsi({ hoca, gun }), calisma(p.tesisId, p.antrenorId), antrenorIzinleri(p.tesisId, p.antrenorId)]);
    if (!tesis) throw hata('Tesis bulunamadı.');
    // Antrenör tesisten ayrıldıysa bu paketle ders ayrılamaz.
    if (hoca.length === 0 || p.sonGun === null || gun > p.sonGun || izinli(izinler, gun)) return { tesis, saatler: [] };
    const ms = simdi();
    const baska = await hocaMesgul(p.tesisId, p.antrenorId, gun);
    const mesgul = new Set(kayitlar.filter((r) => r.gun === gun && acik(r, ms) && hoca.some((h) => h.tesisId === r.tesisId && h.antrenorId === r.ders?.antrenorId)).map((r) => r.saat));
    const bul = new Map<number, DersSaati>();
    for (const k of tesis.kortlar)
      for (const saat of bosSaatler(tesis, k.id, gun, dolu, ms)) if (!mesgul.has(saat) && !baska.has(saat) && !bul.has(saat) && calisiyor(hafta, gun, saat)) bul.set(saat, { saat, kortId: k.id, kortAd: k.ad });
    return { tesis, saatler: [...bul.values()].sort((a, b) => a.saat - b.saat) };
  }

  /** Paketin başlamamış dersleri. */
  const baslamayanlar = async (paketId: string) => (await rezler.hepsi({ paketId })).filter((r) => r.ders?.paketId === paketId && r.kayit === 'onayli' && simdi() < baslangicMs(r.gun, r.saat));
  async function aktarma(tesisId: string, id: string, antrenorId: string) {
    const paket = await tesisPaketi(tesisId, id, 'aktif');
    const antrenor = (await tesisler().tesis(tesisId))?.antrenorler.find((x) => x.id === antrenorId);
    if (!antrenor || antrenorId === paket.antrenorId) throw hata('Paketin aktarılacağı antrenör seçilmelidir.');
    await kendisiOlmasin(paket.telefon, tesisId, antrenorId);
    const hoca = await ayniHoca(tesisId, antrenorId);
    const [dersler, hafta, izinler, hepsi] = await Promise.all([baslamayanlar(id), calisma(tesisId, antrenorId), antrenorIzinleri(tesisId, antrenorId), rezler.hepsi({ hoca })]);
    const dolu = (r: Rezervasyon) => hepsi.some((x) => x.gun === r.gun && x.saat === r.saat && acik(x, simdi()) && hoca.some((h) => h.tesisId === x.tesisId && h.antrenorId === x.ders?.antrenorId));
    const baska = new Map<Gun, Set<number>>();
    for (const { gun } of dersler) if (!baska.has(gun)) baska.set(gun, await hocaMesgul(tesisId, antrenorId, gun));
    const uygun = (r: Rezervasyon) => !dolu(r) && !baska.get(r.gun)?.has(r.saat) && !izinli(izinler, r.gun) && calisiyor(hafta, r.gun, r.saat);
    const plan: AktarmaPlani = { aktarilan: dersler.filter(uygun).map((r) => r.id), iptal: dersler.filter((r) => !uygun(r)).map((r) => r.id) };
    return { paket, antrenor, dersler, plan };
  }

  return {
    oyuncu: {
      paketler: (telefon) => ozetle({ kisi: telefon }, (p) => p.telefon === telefon && p.kayit !== 'geri-cekildi'),
      paket: oyuncununki,
      talepEt: (kisi, secim) =>
        sirayla(async () => {
          const { tesis, bilgi } = await secimiBul(secim);
          await kendisiOlmasin(kisi.telefon, secim.tesisId, secim.antrenorId);
          if (tesis.yayinda === false) throw hata('Bu tesis şu anda paket talebi almamaktadır.');
          if ((await paketler.hepsi({ kisi: kisi.telefon })).some((p) => p.telefon === kisi.telefon && p.tesisId === secim.tesisId && p.kayit === 'talep')) {
            throw new RezervasyonHatasi('sinir', 'Bu tesiste yanıt bekleyen bir paket talebiniz bulunmaktadır.');
          }
          return paketler.ekle((id) => ({ id, telefon: kisi.telefon, ad: kisi.ad, ...bilgi, kayit: 'talep', sonGun: null, odeme: null }));
        }),
      talebiGeriCek: (telefon, id) =>
        sirayla(async () => {
          const a = await oyuncununki(telefon, id);
          if (a?.paket.kayit !== 'talep') throw hata('Bu talep tesis tarafından yanıtlanmıştır.');
          await paketler.yaz({ ...a.paket, kayit: 'geri-cekildi' });
        }),
      async uygunSaatler(telefon, paketId, gun) {
        const a = await oyuncununki(telefon, paketId);
        return a?.paket.kayit === 'aktif' ? (await uygunlar(a.paket, gun)).saatler : [];
      },
      dersAyir: (telefon, paketId, gun, saat) =>
        sirayla(async () => {
          const a = await oyuncununki(telefon, paketId);
          if (!a || paketDurumu(a, simdi()) !== 'aktif' || a.sayim.bos < 1) throw hata('Paketinizde ayrılabilecek ders hakkı bulunmamaktadır.');
          const { paket } = a;
          const { tesis, saatler } = await uygunlar(paket, gun);
          const yer = saatler.find((x) => x.saat === saat);
          const kort = tesis.kortlar.find((k) => k.id === yer?.kortId);
          if (!kort) throw new RezervasyonHatasi('dolu', 'Seçtiğiniz saat artık uygun değildir. Lütfen farklı bir saat seçiniz.');
          return ekle(tesis, kort, { telefon, ad: paket.ad }, { gun, saat }, {
            kaynak: 'uygulama', kayit: 'onayli', sonYanit: null, iptalSaat: tesis.dersIptalSaat,
            ders: { paketId, antrenorId: paket.antrenorId, antrenorAd: paket.antrenorAd },
          });
        }),
      uzatmaIste: (telefon, id) =>
        sirayla(async () => {
          const a = await oyuncununki(telefon, id);
          if (!a || paketDurumu(a, simdi()) !== 'suresi-doldu' || a.paket.uzatma) throw hata('Bu paket için süre uzatma talebi oluşturulamamaktadır.');
          await paketler.yaz({ ...a.paket, uzatma: 'istendi' });
        }),
      async antrenorNotu(telefon, dersId) {
        const r = await rezler.oku(dersId);
        const not = r?.ders && r.telefon === telefon ? await notOku(dersId) : null;
        return not?.paylasildi ? not.metin : null;
      },
    },

    panel: {
      paketler: (tesisId) => ozetle({ tesisId }, (p) => p.tesisId === tesisId && (p.kayit === 'talep' || p.kayit === 'aktif')),
      paket: tesisinki,
      tanimla: (tesisId, id, antrenorId, odeme) =>
        sirayla(async () => {
          const p = await tesisPaketi(tesisId, id, 'talep');
          const tesis = await tesisler().tesis(tesisId);
          const antrenor = tesis?.antrenorler.find((x) => x.id === antrenorId);
          if (!tesis || !antrenor) throw hata('Seçtiğiniz antrenör artık tanımlı değildir.');
          await kendisiOlmasin(p.telefon, tesisId, antrenorId);
          await paketler.yaz({ ...p, antrenorId, antrenorAd: antrenor.ad, kayit: 'aktif', odeme, satis: trSimdi(simdi()).gun, sonGun: gunEkle(trSimdi(simdi()).gun, tesis.paketGun) });
        }),
      dogrudanTanimla: (kisi, secim, odeme) =>
        sirayla(async () => {
          const { tesis, bilgi } = await secimiBul(secim);
          await kendisiOlmasin(kisi.telefon, secim.tesisId, secim.antrenorId);
          return paketler.ekle((id) => ({ id, telefon: kisi.telefon, ad: kisi.ad, ...bilgi, kayit: 'aktif', odeme, satis: trSimdi(simdi()).gun, sonGun: gunEkle(trSimdi(simdi()).gun, tesis.paketGun) }));
        }),
      reddet: (tesisId, id) => sirayla(async () => paketler.yaz({ ...(await tesisPaketi(tesisId, id, 'talep')), kayit: 'reddedildi' })),
      odemeAl: (tesisId, id, odeme: Odeme) => sirayla(async () => paketler.yaz({ ...(await tesisPaketi(tesisId, id, 'aktif')), odeme })),
      uzat: (tesisId, id, gun) =>
        sirayla(async () => {
          const { uzatma: _, ...p } = await tesisPaketi(tesisId, id, 'aktif');
          const bugun = trSimdi(simdi()).gun;
          // Süresi dolmuş paket bugünden, dolmamış paket kendi son gününden uzar.
          await paketler.yaz({ ...p, sonGun: gunEkle(p.sonGun && p.sonGun > bugun ? p.sonGun : bugun, gun) });
        }),
      uzatmayiReddet: (tesisId, id) => sirayla(async () => paketler.yaz({ ...(await tesisPaketi(tesisId, id, 'aktif')), uzatma: 'reddedildi' })),
      aktarmaPlani: async (tesisId, id, antrenorId) => (await aktarma(tesisId, id, antrenorId)).plan,
      antrenorDegistir: (tesisId, id, antrenorId, gorulen) =>
        sirayla(async () => {
          const { paket, antrenor, dersler, plan } = await aktarma(tesisId, id, antrenorId);
          if (JSON.stringify(plan) !== JSON.stringify(gorulen)) throw new RezervasyonHatasi('plan-degisti', 'Paketin dersleri bu sırada değişmiştir. Lütfen antrenörü yeniden seçiniz.');
          await paketler.yaz({ ...paket, antrenorId, antrenorAd: antrenor.ad });
          for (const r of dersler) await rezler.yaz(plan.aktarilan.includes(r.id) ? { ...r, ders: { ...r.ders!, antrenorId, antrenorAd: antrenor.ad } } : { ...r, kayit: 'iptal', iptalEden: 'tesis' });
        }),
      iptal: (tesisId, id) =>
        sirayla(async () => {
          const a = await tesisinki(tesisId, id);
          if (a?.paket.kayit !== 'aktif' || paketDurumu(a, simdi()) === 'tamamlandi') throw hata('Bu paket iptal edilememektedir.');
          const { uzatma: _, ...p } = a.paket;
          await paketler.yaz({ ...p, kayit: 'iptal' });
          for (const r of await baslamayanlar(id)) await rezler.yaz({ ...r, kayit: 'iptal', iptalEden: 'tesis' });
        }),
      isaretlenecek: async (tesisId) =>
        (await rezler.hepsi({ tesisId, ders: true })).filter((r) => r.tesisId === tesisId && katilimBekler(r, simdi())).sort((a, b) => baslangicMs(a.gun, a.saat) - baslangicMs(b.gun, b.saat)),
      katilim: (tesisId, dersId, katilim) =>
        sirayla(async () => {
          const d = await tesisDersi(tesisId, dersId);
          if (!d || !katilimBekler(d.r, simdi())) throw hata('Katılım bilgisi yalnızca başlamış ve işlenmemiş derslere girilebilir.');
          await rezler.yaz({ ...d.r, ders: { ...d.ders, katilim } });
        }),
      iade: (tesisId, dersId) =>
        sirayla(async () => {
          const d = await tesisDersi(tesisId, dersId);
          if (!d || !dersDustu(d.r)) throw hata('Bu ders paketten düşülmemiştir.');
          await rezler.yaz({ ...d.r, ders: { ...d.ders, iade: true } });
        }),
    },
  };
}
