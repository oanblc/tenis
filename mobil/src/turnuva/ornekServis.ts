import type { Depo } from '@/giris/sahteServis';
import { koleksiyon, type Ipucu } from '@/rezervasyon/koleksiyon';
import { RezervasyonHatasi, type Kisi } from '@/rezervasyon/kurallar';
import { bosSaatler, gunEkle, trSimdi } from '@/tesis/saat';
import { dereceBul, type OynananTurnuvaMaci, type TurnuvaDerecesi } from '@/rakip/paylasim';
import type { TesisServisi } from '@/tesis/tipler';

import {
  EN_COK_GUN, baslamadi, etkin, kayitlarAcik, kilitliDegisti, kontenjan, musaitlikHatasi, oyuncuHatasi, sonlandirilabilir, turnuvaDurumu, turnuvaGunleri, turnuvaHatasi,
  type Basvuru, type BasvuruDurumu, type KayitIstegi, type Musaitlik, type Turnuva, type TurnuvaGorunumu, type TurnuvaPaneli, type TurnuvaServisi,
} from './kurallar';
import { macBasi, type TurnuvaMaci } from './maclar';
import { macServisi, type MesgulSaatler } from './macServisi';

type Ic = { depo: Depo; simdi: () => number; rastgele: () => number; sirayla<T>(is: () => Promise<T>): Promise<T>; tesisler: () => TesisServisi; mesgulSaatler: MesgulSaatler };

const hata = (metin: string) => new RezervasyonHatasi('degistirilemez', metin);
const gecersiz = (metin: string | null) => {
  if (metin) throw new RezervasyonHatasi('gecersiz', metin);
};

/** Sunucu yokken geliştirme içindir; kayıtlar yalnızca bu cihazda durur. */
export function ornekTurnuva({ depo, simdi, rastgele, sirayla, tesisler, mesgulSaatler }: Ic): { maclari(id: string): Promise<TurnuvaMaci[]>; oyuncu: TurnuvaServisi; panel: TurnuvaPaneli; kort: Pick<ReturnType<typeof macServisi>, 'doluSaatler' | 'takvim' | 'etkilenen' | 'kortDegistir' | 'yaklasan' | 'araliktaki' | 'bekleyenMacKortu' | 'oyuncuMaclari'>; /** Oynanıp sonuçlanan maçlar, oynanış sırasıyla; telefon verilirse yalnızca o oyuncuların maçları. */ oynananlar(telefon?: string | string[]): Promise<OynananTurnuvaMaci[]>; /** Yeniden eskiye. */ dereceler(telefon: string): Promise<TurnuvaDerecesi[]> } {
  const turnuvalar = koleksiyon<Turnuva>(depo, 'turnuva');
  const basvurular = koleksiyon<Basvuru>(depo, 'turnuvakayit');
  const kayitlari = async (id: string) => (await basvurular.hepsi({ turnuvaId: id })).filter((b) => b.turnuvaId === id);

  const mac = macServisi({ depo, simdi, rastgele, tesisler, turnuvaOku: turnuvalar.oku, turnuvaYaz: turnuvalar.yaz, turnuvalar: turnuvalar.hepsi, kayitlari, basvuruYaz: basvurular.yaz, mesgulSaatler });

  const gorunum = async (t: Turnuva, telefon: string, kayitlar: Basvuru[]): Promise<TurnuvaGorunumu | null> => {
    const tesis = await tesisler().tesis(t.tesisId);
    const son = kayitlar.findLast((b) => b.turnuvaId === t.id && b.telefon === telefon);
    // Tesis yayından kaldırılsa da kayıtlı oyuncu turnuvasını görmeye devam eder.
    if (!tesis || ((tesis.yayinda === false || t.iptal) && !son)) return null;
    const { telefon: _, ...kendi } = son ?? { telefon };
    const maclar = t.program === 'yayinda' ? await mac.maclari(t.id) : [];
    const oynayan = new Set(maclar.flatMap((m) => m.oyuncular));
    return {
      turnuva: t,
      yer: { tesisAd: tesis.ad, semt: tesis.semt, sehir: tesis.sehir, acilis: tesis.acilis, kapanis: tesis.kapanis },
      katilanlar: Object.fromEntries(t.kategoriler.map((k) => [k.id, kayitlar.filter((b) => b.turnuvaId === t.id && b.durum === 'onayli' && b.kategoriId === k.id).map((b) => b.ad)])),
      kendi: son ? (kendi as Omit<Basvuru, 'telefon'>) : null,
      // Mazeret yalnızca yazan oyuncuya ve tesise gösterilir.
      maclar: maclar.map((m) => (m.degisiklik?.kim && m.degisiklik.kim !== son?.id ? { ...m, degisiklik: { ...m.degisiklik, aciklama: undefined } } : m)),
      cekilenler: kayitlar.filter((b) => b.turnuvaId === t.id && oynayan.has(b.id) && b.durum === 'cekildi').map((b) => b.id),
      adlar: Object.fromEntries(kayitlar.filter((b) => b.turnuvaId === t.id && oynayan.has(b.id)).map((b) => [b.id, b.ad])),
    };
  };
  const kendiTurnuvasi = async (tesisId: string, id: string) => {
    const t = await turnuvalar.oku(id);
    if (t?.tesisId !== tesisId) throw hata('Bu turnuva tesisinize ait değildir.');
    return t;
  };
  const tesisin = async (tesisId: string, id: string) => {
    const t = await kendiTurnuvasi(tesisId, id);
    if (!baslamadi(t, simdi())) throw hata('Başlamış veya iptal edilmiş turnuvada bu işlem yapılamaz.');
    return t;
  };
  const tesisinKaydi = async (tesisId: string, basvuruId: string) => {
    const b = await basvurular.oku(basvuruId);
    if (!b) throw hata('Kayıt bulunamadı.');
    return { b, t: await kendiTurnuvasi(tesisId, b.turnuvaId) };
  };
  const kayitDuzenlenir = (t: Turnuva) => {
    if (t.program) throw hata('Gruplar oluşturulduğu için kayıtlar değiştirilemez.');
    if (!kayitlarAcik(t, simdi())) throw hata('Tamamlanmış veya iptal edilmiş turnuvada bu işlem yapılamaz.');
  };
  const surer = async (t: Turnuva) => {
    if (['bitti', 'iptal'].includes(turnuvaDurumu(t, simdi(), await mac.maclari(t.id)))) throw hata('Tamamlanmış veya iptal edilmiş turnuvada bu işlem yapılamaz.');
  };
  /** Program yayımlandıysa oyuncunun kalan maçları da sonuçlanır. */
  const cek = async (t: Turnuva, b: Basvuru, cikaran?: 'tesis') => {
    if (t.program === 'taslak') throw hata('Maç programı hazırlanmaktadır. Program yayımlandıktan sonra tekrar deneyiniz.');
    await basvurular.yaz({ ...b, durum: 'cekildi', ...(cikaran ? { cikaran } : {}) });
    if (t.program) await mac.cekildi(t, b.id);
  };
  const oyuncunun = async (telefon: string, id: string) => {
    const [t, liste] = await Promise.all([turnuvalar.oku(id), kayitlari(id)]);
    const b = liste.findLast((x) => x.telefon === telefon && etkin(x));
    if (!t || !b) throw hata('Bu turnuvada etkin bir kaydınız bulunmamaktadır.');
    await surer(t);
    return { t, b };
  };
  const kategorisi = (t: Turnuva, kategoriId: string) => {
    const k = t.kategoriler.find((x) => x.id === kategoriId);
    if (!k) throw new RezervasyonHatasi('gecersiz', 'Kategori seçilmelidir.');
    return k;
  };
  /** Kategoride yer varsa asıl, yoksa yedek liste. */
  const yeri = (t: Turnuva, kategoriId: string, liste: Basvuru[], haric?: string): BasvuruDurumu =>
    liste.filter((b) => b.id !== haric && b.durum === 'onayli' && b.kategoriId === kategoriId).length < kontenjan(t, kategorisi(t, kategoriId)) ? 'onayli' : 'yedek';
  const ekle = async (t: Turnuva, { telefon, ad }: Kisi, { kategoriId, musaitlik }: KayitIstegi, ekleyen: Basvuru['ekleyen']) => {
    kategorisi(t, kategoriId);
    gecersiz(musaitlikHatasi(t, musaitlik));
    const liste = await kayitlari(t.id);
    if (telefon && liste.some((b) => b.telefon === telefon && etkin(b))) throw hata(ekleyen === 'oyuncu' ? 'Bu turnuvaya kaydınız bulunmaktadır.' : 'Bu cep telefonu numarasıyla kayıtlı bir oyuncu bulunmaktadır.');
    const durum = ekleyen === 'oyuncu' ? 'bekliyor' : yeri(t, kategoriId, liste);
    await basvurular.ekle((id) => ({ id, turnuvaId: t.id, telefon, ad, kategoriId, istenen: kategoriId, durum, ekleyen, musaitlik }));
    return durum;
  };
  const musaitlikYaz = async (t: Turnuva, b: Basvuru, m: Musaitlik) => {
    gecersiz(musaitlikHatasi(t, m));
    await basvurular.yaz({ ...b, musaitlik: m });
  };

  /** Turnuvalar ve bütün kayıtları. */
  const kayitlariyla = async (ipucu?: Ipucu): Promise<[Turnuva[], Basvuru[]]> => {
    const liste = await turnuvalar.hepsi(ipucu);
    return [liste, liste.length > 0 ? await basvurular.hepsi({ turnuvaId: liste.map((t) => t.id) }) : []];
  };
  const oynananlar = async (telefon?: string | string[]): Promise<OynananTurnuvaMaci[]> => {
    const kisiler = telefon === undefined ? null : [telefon].flat();
    const [liste, kayitlar] = await kayitlariyla(kisiler ? { kisi: kisiler } : undefined);
    const kayit = new Map(kayitlar.map((b) => [b.id, b]));
    const ilgili = liste.filter((t) => t.program === 'yayinda' && (!kisiler || kayitlar.some((b) => b.turnuvaId === t.id && kisiler.includes(b.telefon))));
    const sonuc = await Promise.all(ilgili.map(async (t) => {
      const [tesis, maclar] = await Promise.all([tesisler().tesis(t.tesisId), mac.maclari(t.id)]);
      return maclar.flatMap((m): OynananTurnuvaMaci[] => {
        const [a, b] = m.oyuncular.map((id) => (id === null ? undefined : kayit.get(id)));
        if (!m.sonuc || m.sonuc.hukmen || !m.yer || !a || !b || (kisiler && !kisiler.includes(a.telefon) && !kisiler.includes(b.telefon))) return [];
        return [{ mac: m, turnuva: t, tesisAd: tesis?.ad ?? 'Tesis', taraflar: [a, b] }];
      });
    }));
    return sonuc.flat().sort((a, b) => macBasi(a.mac)! - macBasi(b.mac)!);
  };

  const dereceler = async (telefon: string): Promise<TurnuvaDerecesi[]> => {
    const [liste, kayitlar] = await kayitlariyla({ kisi: telefon });
    const sonuc = await Promise.all(liste.filter((t) => t.program === 'yayinda' && !t.iptal).map(async (t) => {
      const benim = kayitlar.filter((b) => b.turnuvaId === t.id && b.telefon === telefon);
      if (benim.length === 0) return [];
      const [tesis, maclar] = await Promise.all([tesisler().tesis(t.tesisId), mac.maclari(t.id)]);
      return maclar.flatMap((m) => benim.flatMap((b): TurnuvaDerecesi[] => {
        const derece = dereceBul(m, b.id);
        return derece ? [{ id: `d${m.id}`, derece, turnuva: t.ad, kategori: t.kategoriler.find((k) => k.id === m.kategoriId)?.ad ?? '', tesisAd: tesis?.ad ?? 'Tesis', gun: m.yer?.gun ?? t.bit }] : [];
      }));
    }));
    return sonuc.flat().sort((a, b) => b.gun.localeCompare(a.gun));
  };

  return {
    maclari: mac.maclari,
    oynananlar,
    dereceler,
    oyuncu: {
      async listele(telefon) {
        const [liste, kayitlar] = await kayitlariyla();
        return (await Promise.all(liste.map((t) => gorunum(t, telefon, kayitlar)))).filter((x) => x !== null).sort((a, b) => a.turnuva.bas.localeCompare(b.turnuva.bas));
      },
      async getir(telefon, id) {
        const [t, kayitlar] = await Promise.all([turnuvalar.oku(id), kayitlari(id)]);
        return t && gorunum(t, telefon, kayitlar);
      },
      kaydol: (kisi, id, istek) =>
        sirayla(async () => {
          const t = await turnuvalar.oku(id);
          if (!t || turnuvaDurumu(t, simdi()) !== 'kayit') throw hata('Bu turnuva için kayıtlar kapalıdır.');
          if ((await tesisler().tesis(t.tesisId))?.yayinda === false) throw hata('Bu tesis şu anda turnuva kaydı almamaktadır.');
          if ((await kayitlari(id)).findLast((b) => b.telefon === kisi.telefon)?.durum === 'reddedildi') throw hata('Kaydınız tesis tarafından onaylanmamıştır. Ayrıntılı bilgi için tesisle iletişime geçebilirsiniz.');
          await ekle(t, kisi, istek, 'oyuncu');
        }),
      musaitlikKaydet: (telefon, id, m) =>
        sirayla(async () => {
          const { t, b } = await oyuncunun(telefon, id);
          await musaitlikYaz(t, b, m);
        }),
      cekil: (telefon, id) =>
        sirayla(async () => {
          const { t, b } = await oyuncunun(telefon, id);
          if (!t.program && !baslamadi(t, simdi())) throw hata('Turnuva başladığı için bu işlem uygulamadan yapılamaz. Lütfen tesisle iletişime geçiniz.');
          await cek(t, b);
        }),
      async ertelemeSaatleri(telefon, id, macId) {
        const { t, b } = await oyuncunun(telefon, id);
        return mac.ertelemeSaatleri(t, b, macId);
      },
      ertele: (telefon, id, macId, yeni, neden) =>
        sirayla(async () => {
          const { t, b } = await oyuncunun(telefon, id);
          await mac.ertele(t, b, macId, yeni, neden);
        }),
    },
    panel: {
      async listele(tesisId) {
        const [liste, kayitlar] = await kayitlariyla({ tesisId });
        return Promise.all(liste.filter((t) => t.tesisId === tesisId).reverse().map(async (t) => ({ turnuva: t, basvurular: kayitlar.filter((b) => b.turnuvaId === t.id), maclar: await mac.maclari(t.id) })));
      },
      async getir(tesisId, id) {
        const t = await turnuvalar.oku(id);
        return t?.tesisId === tesisId ? { turnuva: t, basvurular: await kayitlari(id), maclar: await mac.maclari(id) } : null;
      },
      kaydet: (tesisId, id, gelen) =>
        sirayla(async () => {
          const ayar = { ...gelen, ad: gelen.ad.trim(), ekKural: gelen.ekKural.trim(), kategoriler: gelen.kategoriler.map((k) => ({ ...k, ad: k.ad.trim() })) };
          const eski = id === null ? undefined : await tesisin(tesisId, id);
          gecersiz(turnuvaHatasi(ayar, simdi(), eski));
          if (eski?.program && (eski.bas !== ayar.bas || eski.bit !== ayar.bit || eski.sonKayit !== ayar.sonKayit)) throw hata('Gruplar oluşturulduğu için turnuva tarihleri değiştirilemez.');
          if (!eski) return (await turnuvalar.ekle((yeni) => ({ ...ayar, id: yeni, tesisId }))).id;
          const kayitVar = (await kayitlari(eski.id)).some(etkin);
          if (kayitVar && kilitliDegisti(eski, ayar)) throw hata('Kayıtlı oyuncu bulunduğu için kategoriler, maç biçimi, ücret ve turnuva kuralları değiştirilemez.');
          await turnuvalar.yaz({ ...eski, ...ayar, ...(kayitVar && eski.ekKural !== ayar.ekKural ? { kuralDegisti: simdi() } : {}) });
          return eski.id;
        }),
      iptal: (tesisId, id) =>
        sirayla(async () => {
          const t = await kendiTurnuvasi(tesisId, id);
          if (!sonlandirilabilir(t, simdi(), await mac.maclari(id))) throw hata('Tamamlanmış veya iptal edilmiş turnuvada bu işlem yapılamaz.');
          await turnuvalar.yaz({ ...t, iptal: true });
        }),
      bitisUzat: (tesisId, id, bit) =>
        sirayla(async () => {
          const t = await kendiTurnuvasi(tesisId, id);
          if (!sonlandirilabilir(t, simdi(), await mac.maclari(id))) throw hata('Tamamlanmış veya iptal edilmiş turnuvada bu işlem yapılamaz.');
          if (bit <= t.bit || bit < trSimdi(simdi()).gun) throw new RezervasyonHatasi('gecersiz', 'Yeni bitiş tarihi, mevcut bitiş tarihinden ve bugünden sonra olmalıdır.');
          if (bit > gunEkle(t.bas, EN_COK_GUN - 1)) throw new RezervasyonHatasi('gecersiz', `Turnuva en fazla ${EN_COK_GUN} gün sürebilir.`);
          await turnuvalar.yaz({ ...t, bit });
        }),
      async bosKortSaati(tesisId, bas, bit) {
        const tesis = await tesisler().tesis(tesisId);
        if (!tesis) throw hata('Tesis bulunamadı.');
        const gunler = await Promise.all(
          turnuvaGunleri({ bas, bit }).map(async (gun) => {
            const dolu = await tesisler().doluSaatler(tesisId, gun);
            return tesis.kortlar.reduce((n, k) => n + bosSaatler(tesis, k.id, gun, dolu, simdi()).length, 0);
          }),
        );
        return gunler.reduce((a, b) => a + b, 0);
      },
      oyuncuEkle: (tesisId, id, kisi, istek) =>
        sirayla(async () => {
          const t = await kendiTurnuvasi(tesisId, id);
          kayitDuzenlenir(t);
          gecersiz(oyuncuHatasi(kisi));
          return ekle(t, kisi, istek, 'tesis');
        }),
      onayla: (tesisId, basvuruId, kategoriId) =>
        sirayla(async () => {
          const { b, t } = await tesisinKaydi(tesisId, basvuruId);
          kayitDuzenlenir(t);
          if (!etkin(b)) throw hata('Bu kayıt artık onaylanamaz.');
          const durum = yeri(t, kategoriId, await kayitlari(t.id), b.id);
          await basvurular.yaz({ ...b, kategoriId, durum });
          return durum;
        }),
      reddet: (tesisId, basvuruId, neden) =>
        sirayla(async () => {
          const { b, t } = await tesisinKaydi(tesisId, basvuruId);
          kayitDuzenlenir(t);
          if (b.durum !== 'bekliyor') throw hata('Yalnızca onay bekleyen kayıtlar reddedilebilir.');
          await basvurular.yaz({ ...b, durum: 'reddedildi', ...(neden.trim() ? { neden: neden.trim() } : {}) });
        }),
      cikar: (tesisId, basvuruId) =>
        sirayla(async () => {
          const { b, t } = await tesisinKaydi(tesisId, basvuruId);
          await surer(t);
          if (!etkin(b)) throw hata('Bu kayıt etkin değildir.');
          await cek(t, b, 'tesis');
        }),
      musaitlikKaydet: (tesisId, basvuruId, m) =>
        sirayla(async () => {
          const { b, t } = await tesisinKaydi(tesisId, basvuruId);
          await surer(t);
          if (!etkin(b)) throw hata('Bu kayıt etkin değildir.');
          await musaitlikYaz(t, b, m);
        }),
      kuraCek: (...a) => sirayla(() => mac.panel.kuraCek(...a)),
      taslakSil: (...a) => sirayla(() => mac.panel.taslakSil(...a)),
      yayimla: (...a) => sirayla(() => mac.panel.yayimla(...a)),
      elemeKur: (...a) => sirayla(() => mac.panel.elemeKur(...a)),
      otomatikYerlestir: (...a) => sirayla(() => mac.panel.otomatikYerlestir(...a)),
      macSaatleri: mac.panel.macSaatleri,
      macTasi: (...a) => sirayla(() => mac.panel.macTasi(...a)),
      gelisKaydet: (...a) => sirayla(() => mac.panel.gelisKaydet(...a)),
      skorKaydet: (...a) => sirayla(() => mac.panel.skorKaydet(...a)),
      hukmenKaydet: (...a) => sirayla(() => mac.panel.hukmenKaydet(...a)),
      yedekAl: (...a) => sirayla(() => mac.panel.yedekAl(...a)),
    },
    /** Kort takvimi, doluluk ve kort kapatma için. */
    kort: { doluSaatler: mac.doluSaatler, takvim: mac.takvim, etkilenen: mac.etkilenen, kortDegistir: mac.kortDegistir, yaklasan: mac.yaklasan, araliktaki: mac.araliktaki, bekleyenMacKortu: mac.bekleyenMacKortu, oyuncuMaclari: mac.oyuncuMaclari },
  };
}
