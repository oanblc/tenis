import type { Depo } from '@/giris/sahteServis';
import type { Ipucu } from '@/rezervasyon/koleksiyon';
import { RezervasyonHatasi, baslangicMs, NEDENIYLE, type KapatmaNedeni } from '@/rezervasyon/kurallar';
import { bosSaatler, gunEkle, trSimdi } from '@/tesis/saat';
import type { DoluSaatler, Gun, TesisServisi } from '@/tesis/tipler';

import { musait, turnuvaDurumu, turnuvaGunleri, type Basvuru, type SaatSecenegi, type Turnuva, type TurnuvaPaneli } from './kurallar';
import {
  EK_GUN, EN_AZ_OYUNCU, bugunden, cikanSayisi, dinlenmis, elemeMaclari, elemeYerleri, ertelemeEngeli, grupSayisi, grupTablosu, grupTurlari, hedefGun, hukmenSkoru, kalanErteleme, kortuTutar, kuraCek, macBasi, macBicimi,
  macSaatleri, macSuresi, saatBekler, skorKazanani, sonGun, yani, yedekGecebilir, yerlestir, type KortBos, type MacSonucu, type OyuncuMaci, type TurnuvaMaci, type Yan,
} from './maclar';

/** Oyuncuların rezervasyon, ders ve davetli oldukları saatler: telefon -> "gün|saat". */
export type MesgulSaatler = (telefonlar: string[]) => Promise<Map<string, Set<string>>>;

type Ic = {
  depo: Depo;
  simdi: () => number;
  rastgele: () => number;
  tesisler: () => TesisServisi;
  turnuvaOku: (id: string) => Promise<Turnuva | null>;
  turnuvaYaz: (t: Turnuva) => Promise<void>;
  turnuvalar: (ipucu?: Ipucu) => Promise<Turnuva[]>;
  kayitlari: (turnuvaId: string) => Promise<Basvuru[]>;
  basvuruYaz: (b: Basvuru) => Promise<void>;
  mesgulSaatler: MesgulSaatler;
};
const SAAT_MS = 3_600_000;
/** Kendiliğinden verilen saat, oyunculara en az bu kadar önceden bildirilmiş olur. */
const HABER_MS = 12 * SAAT_MS;

const hata = (metin: string) => new RezervasyonHatasi('degistirilemez', metin);

/** Kura, maç programı ve sonuçlar. İşlemler çağıranın sırası içinde çalışır. */
export function macServisi({ depo, simdi, rastgele, tesisler, turnuvaOku, turnuvaYaz, turnuvalar, kayitlari, basvuruYaz, mesgulSaatler }: Ic) {
  // Doluluk her gün için ayrı sorulduğundan maçlar bellekte de tutulur; tek yazan bu servistir.
  const bellek = new Map<string, TurnuvaMaci[]>();
  const adetAnahtari = (id: string) => `tmac_${id}_adet`;
  const maclari = async (id: string): Promise<TurnuvaMaci[]> => {
    // Sunucuda aynı anda iki sürüm çalışabildiği için bellek kullanılmaz.
    if (depo.turnuvaMaclari) return depo.turnuvaMaclari(id);
    const hazir = bellek.get(id);
    if (hazir) return hazir;
    const adet = Number((await depo.oku(adetAnahtari(id))) ?? 0);
    const liste = await Promise.all(Array.from({ length: adet }, async (_, i) => JSON.parse((await depo.oku(`tmac_${id}-${i + 1}`))!) as TurnuvaMaci));
    bellek.set(id, liste);
    return liste;
  };
  const yaz = async (m: TurnuvaMaci) => {
    if (depo.turnuvaMaclari) return depo.yaz(`tmac_${m.id}`, JSON.stringify(m));
    const liste = await maclari(m.turnuvaId);
    await depo.yaz(`tmac_${m.id}`, JSON.stringify(m));
    bellek.set(m.turnuvaId, liste.map((x) => (x.id === m.id ? m : x)));
  };
  const hepsiniYaz = async (id: string, yeni: Omit<TurnuvaMaci, 'id' | 'turnuvaId'>[], onceki: TurnuvaMaci[] = []) => {
    const eklenen = yeni.map((m, i): TurnuvaMaci => ({ ...m, turnuvaId: id, id: `${id}-${onceki.length + i + 1}` }));
    await Promise.all(eklenen.map((m) => depo.yaz(`tmac_${m.id}`, JSON.stringify(m))));
    await depo.yaz(adetAnahtari(id), String(onceki.length + eklenen.length));
    if (!depo.turnuvaMaclari) bellek.set(id, [...onceki, ...eklenen]);
  };

  const suren = async (tesisId: string) => (await turnuvalar({ tesisId })).filter((t) => t.tesisId === tesisId && t.program && !t.iptal);
  const tesisMaclari = async (tesisId: string, gun?: Gun) =>
    (await Promise.all((await suren(tesisId)).map(async (t) => (await maclari(t.id)).filter((m) => m.yer && (!gun || m.yer.gun === gun)).map((m) => ({ t, m }))))).flat();

  const tesisin = async (tesisId: string, id: string) => {
    const t = await turnuvaOku(id);
    if (t?.tesisId !== tesisId) throw hata('Bu turnuva tesisinize ait değildir.');
    if (t.iptal) throw hata('İptal edilmiş turnuvada bu işlem yapılamaz.');
    return t;
  };
  const programli = async (tesisId: string, id: string, macId: string, yayinda = true) => {
    const t = await tesisin(tesisId, id);
    const m = (await maclari(id)).find((x) => x.id === macId);
    if (!m || !t.program) throw hata('Maç bulunamadı.');
    if (yayinda && t.program !== 'yayinda') throw hata('Bu işlem için maç programı yayımlanmış olmalıdır.');
    return { t, m };
  };
  const bosluk = async (t: Turnuva, gunler: Gun[], haric?: TurnuvaMaci): Promise<Record<Gun, KortBos[]>> => {
    const tesis = await tesisler().tesis(t.tesisId);
    if (!tesis) throw hata('Tesis bulunamadı.');
    const ms = simdi();
    return Object.fromEntries(await Promise.all(gunler.map(async (gun): Promise<[Gun, KortBos[]]> => {
      const dolu = await tesisler().doluSaatler(t.tesisId, gun);
      const kendi = haric?.yer?.gun === gun && kortuTutar(haric, ms) ? macSaatleri(t, haric) : [];
      const kalan: DoluSaatler = Object.fromEntries(Object.entries(dolu).map(([k, s]) => [k, k === haric?.yer?.kortId ? s.filter((x) => !kendi.includes(x)) : s]));
      return [gun, tesis.kortlar.map((k) => ({ id: k.id, ad: k.ad, saatler: new Set(bosSaatler(tesis, k.id, gun, kalan, ms)) }))];
    })));
  };
  const oynanacak = (t: Turnuva, liste: TurnuvaMaci[], haric?: string): OyuncuMaci[] =>
    liste.flatMap((m) => (m.yer && m.id !== haric && m.sonuc?.hukmen !== 'cekildi' ? [{ oyuncular: m.oyuncular, gun: m.yer.gun, saat: m.yer.saat, sure: macSuresi(t, m) }] : []));
  /** Oyuncu, müsaitlik takvimi uygunsa ve o saatte başka bir kaydı ya da başka bir turnuvada maçı yoksa uygundur. */
  const uygunluk = async (t: Turnuva, kayitlar: Basvuru[]) => {
    const m = new Map(kayitlar.map((b) => [b.id, b]));
    const telefonlar = kayitlar.map((b) => b.telefon).filter(Boolean);
    const mesgul = await mesgulSaatler(telefonlar);
    for (const d of await turnuvalar({ kisi: telefonlar })) {
      if (d.id === t.id || d.program !== 'yayinda' || d.iptal) continue;
      const digerKayitlar = new Map((await kayitlari(d.id)).map((b) => [b.id, b.telefon]));
      for (const x of await maclari(d.id)) if (x.yer && !x.sonuc) for (const o of x.oyuncular) for (const saat of macSaatleri(d, x)) mesgul.get(digerKayitlar.get(o ?? '') ?? '')?.add(`${x.yer.gun}|${saat}`);
    }
    return (id: string, gun: Gun, saat: number) => musait(m.get(id)!.musaitlik, gun, saat) && !mesgul.get(m.get(id)!.telefon)?.has(`${gun}|${saat}`);
  };
  const elemeKisi = (t: Turnuva, liste: TurnuvaMaci[], kategoriId: string) => {
    const grup = Math.max(0, ...liste.filter((m) => m.kategoriId === kategoriId && m.tur === 0).map((m) => m.grup)) + 1;
    return grup * cikanSayisi(t, grup);
  };

  async function bekleyenleriYerlestir(t: Turnuva): Promise<number> {
    const liste = await maclari(t.id);
    const bekleyen = liste.filter(saatBekler);
    const ms = simdi();
    const bas = bugunden(t.bas, ms);
    if (bekleyen.length === 0 || bas > t.bit) return 0;
    const gunler = turnuvaGunleri({ bas, bit: t.bit });
    const [bos, kayitlar] = await Promise.all([bosluk(t, gunler), kayitlari(t.id)]);
    const yerler = yerlestir(
      bekleyen.map((m) => {
        const son = sonGun(t, m, elemeKisi(t, liste, m.kategoriId));
        const turSayisi = Math.max(...liste.filter((x) => x.tur === 0 && x.kategoriId === m.kategoriId && x.grup === m.grup).map((x) => x.sira)) + 1;
        const onceki = m.tur === 0 ? [] : liste.filter((x) => x.kategoriId === m.kategoriId && (x.tur === m.tur * 2 ? x.sira >> 1 === m.sira : false) && x.yer && x.sonuc?.hukmen !== 'cekildi');
        const enErken = Math.max(ms + HABER_MS, ...onceki.map((x) => macBasi(x)! + (macSuresi(t, x) + 1) * SAAT_MS));
        return { id: m.id, oyuncular: m.oyuncular as [string, string], sure: macSuresi(t, m), enErken, enGec: son, hedef: m.tur === 0 && son > bas ? hedefGun(bas, son, m.sira, turSayisi) : bas };
      }),
      { gunler, bos, musait: await uygunluk(t, kayitlar), mevcut: oynanacak(t, liste) },
    );
    for (const m of bekleyen) if (yerler.has(m.id)) await yaz({ ...m, yer: yerler.get(m.id)! });
    return yerler.size;
  }

  /** Sonucu yazar, eleme kazananını bir sonraki tura geçirir. */
  async function sonuclandir(t: Turnuva, m: TurnuvaMaci, sonuc: MacSonucu): Promise<void> {
    const liste = await maclari(t.id);
    const ayni = liste.filter((x) => x.kategoriId === m.kategoriId);
    if (m.tur === 0 && ayni.some((x) => x.tur > 0)) throw hata('Eleme tablosu oluşturulduğu için grup maçlarının sonucu değiştirilemez.');
    const sonraki = m.tur > 2 ? ayni.find((x) => x.tur === m.tur / 2 && x.sira === m.sira >> 1) : undefined;
    const gecen = sonuc.kazanan === null ? null : m.oyuncular[sonuc.kazanan];
    const degisir = sonraki && sonraki.oyuncular[m.sira % 2] !== gecen;
    if (degisir && sonraki.sonuc) throw hata('Bir sonraki turun maçı sonuçlandığı için kazanan değiştirilemez.');
    await yaz({ ...m, sonuc });
    if (!degisir) return;
    const { geldi: _g, degisiklik: _d, erteleyen: _e, ...sade } = sonraki;
    const yeni: TurnuvaMaci = { ...sade, yer: null, oyuncular: m.sira % 2 === 0 ? [gecen, sonraki.oyuncular[1]] : [sonraki.oyuncular[0], gecen] };
    await yaz(yeni);
    await cekileniEle(t, yeni);
  }
  /** Rakibi turnuvadan çekilmiş oyuncu maçı oynamadan geçer. */
  async function cekileniEle(t: Turnuva, m: TurnuvaMaci) {
    if (m.sonuc || m.oyuncular.includes(null)) return;
    const kayitlar = await kayitlari(t.id);
    const yan = m.oyuncular.findIndex((o) => kayitlar.find((b) => b.id === o)?.durum === 'cekildi');
    if (yan < 0) return;
    const kazanan = (1 - yan) as Yan;
    await sonuclandir(t, m, { setler: hukmenSkoru(macBicimi(t, m), kazanan), kazanan, hukmen: 'cekildi' });
  }
  const baslamis = (m: TurnuvaMaci) => {
    if (m.oyuncular.includes(null)) throw hata('Maçın oyuncuları henüz belli değildir.');
    if (!m.yer) throw hata('Önce maçın gününü ve saatini belirleyiniz.');
    if (simdi() < macBasi(m)!) throw hata('Maç saati gelmeden sonuç kaydedilemez. Maç öne alındıysa önce saatini değiştiriniz.');
  };

  const panel: Pick<TurnuvaPaneli, 'kuraCek' | 'taslakSil' | 'yayimla' | 'elemeKur' | 'otomatikYerlestir' | 'macSaatleri' | 'macTasi' | 'gelisKaydet' | 'skorKaydet' | 'hukmenKaydet' | 'yedekAl'> = {
    async kuraCek(tesisId, id, seriler) {
      const t = await tesisin(tesisId, id);
      if (t.program === 'yayinda') throw hata('Yayımlanan maç programı yeniden oluşturulamaz.');
      if (turnuvaDurumu(t, simdi()) === 'bitti') throw hata('Turnuva tarihleri sona ermiştir. Önce bitiş tarihini ileri alınız.');
      const kayitlar = await kayitlari(id);
      if (kayitlar.some((b) => b.durum === 'bekliyor')) throw hata('Önce onay bekleyen kayıtları sonuçlandırınız.');
      const maclar = t.kategoriler.flatMap((k) => {
        const oyuncular = kayitlar.filter((b) => b.durum === 'onayli' && b.kategoriId === k.id).map((b) => b.id);
        if (oyuncular.length === 0) return [];
        if (oyuncular.length < EN_AZ_OYUNCU) throw hata(`${k.ad} kategorisinde en az ${EN_AZ_OYUNCU} onaylı oyuncu bulunmalıdır. Oyuncuları başka bir kategoriye taşıyabilirsiniz.`);
        return kuraCek(oyuncular, seriler, grupSayisi(k, oyuncular.length), rastgele).flatMap((grup, g) =>
          grupTurlari(grup).flatMap((tur, sira) => tur.map((o) => ({ kategoriId: k.id, tur: 0, grup: g, sira, oyuncular: o, yer: null }))));
      });
      if (maclar.length === 0) throw hata('Turnuvada onaylı oyuncu bulunmamaktadır.');
      const taslak: Turnuva = { ...t, program: 'taslak' };
      await turnuvaYaz(taslak);
      await hepsiniYaz(id, maclar);
      await bekleyenleriYerlestir(taslak);
    },
    async taslakSil(tesisId, id) {
      const t = await tesisin(tesisId, id);
      if (t.program !== 'taslak') throw hata('Silinecek bir taslak bulunmamaktadır.');
      await turnuvaYaz({ ...t, program: undefined });
      await hepsiniYaz(id, []);
    },
    async yayimla(tesisId, id) {
      const t = await tesisin(tesisId, id);
      if (t.program !== 'taslak') throw hata('Yayımlanacak bir taslak bulunmamaktadır.');
      if (turnuvaDurumu(t, simdi()) === 'bitti') throw hata('Turnuva tarihleri sona ermiştir. Önce bitiş tarihini ileri alınız.');
      const gecen = (await maclari(id)).filter((m) => m.yer && macBasi(m)! <= simdi()).length;
      if (gecen > 0) throw hata(`Taslaktaki ${gecen} maçın saati geçmiştir. Bu maçlara yeni saat belirleyiniz veya yeniden kura çekiniz.`);
      await turnuvaYaz({ ...t, program: 'yayinda' });
    },
    async elemeKur(tesisId, id, kategoriId) {
      const t = await tesisin(tesisId, id);
      const [liste, kayitlar] = await Promise.all([maclari(id), kayitlari(id)]);
      const grupMaclari = liste.filter((m) => m.kategoriId === kategoriId && m.tur === 0);
      if (t.program !== 'yayinda' || grupMaclari.length === 0) throw hata('Bu kategorinin maç programı yayımlanmamıştır.');
      if (liste.some((m) => m.kategoriId === kategoriId && m.tur > 0)) throw hata('Eleme tablosu daha önce oluşturulmuştur.');
      if (grupMaclari.some((m) => !m.sonuc)) throw hata('Eleme tablosu, bütün grup maçları sonuçlandığında oluşturulabilir.');
      const cekilen = kayitlar.filter((b) => b.durum === 'cekildi').map((b) => b.id);
      const grup = Math.max(...grupMaclari.map((m) => m.grup)) + 1;
      const cikanlar = Array.from({ length: grup }, (_, g) =>
        grupTablosu(grupMaclari.filter((m) => m.grup === g), cekilen).map((x) => x.id).filter((o) => !cekilen.includes(o)).slice(0, cikanSayisi(t, grup))).filter((g) => g.length > 0);
      if (cikanlar.flat().length < 2) throw hata('Eleme tablosu için en az 2 oyuncu gerekmektedir.');
      await hepsiniYaz(id, elemeMaclari(elemeYerleri(cikanlar)).map((m) => ({ ...m, kategoriId, grup: 0, yer: null })), liste);
      await bekleyenleriYerlestir(t);
    },
    otomatikYerlestir: async (tesisId, id) => bekleyenleriYerlestir(await tesisin(tesisId, id)),
    async macSaatleri(tesisId, id, macId, gun): Promise<SaatSecenegi[]> {
      const { t, m } = await programli(tesisId, id, macId, false);
      const [bos, kayitlar] = await Promise.all([bosluk(t, [gun], m), kayitlari(id)]);
      const uygun = await uygunluk(t, kayitlar);
      const saatler = (saat: number) => Array.from({ length: macSuresi(t, m) }, (_, i) => saat + i);
      return Array.from({ length: 24 }, (_, saat): SaatSecenegi => ({
        saat,
        kortlar: bos[gun].filter((k) => saatler(saat).every((x) => k.saatler.has(x))).map(({ id: k, ad }) => ({ id: k, ad })),
        uygun: m.oyuncular.map((o) => o === null || saatler(saat).every((x) => uygun(o, gun, x))) as [boolean, boolean],
      })).filter((x) => x.kortlar.length > 0);
    },
    async macTasi(tesisId, id, macId, { kortId, gun, saat }, kim, aciklama) {
      const { t, m } = await programli(tesisId, id, macId, false);
      const liste = await maclari(id);
      if (m.sonuc) throw hata('Sonuçlanan maçın saati değiştirilemez.');
      if (m.oyuncular.includes(null)) throw hata('Maçın oyuncuları henüz belli değildir.');
      if (gun < t.bas || gun > gunEkle(t.bit, EK_GUN)) throw hata('Maç, turnuva tarihleri dışında bir güne yazılamaz.');
      if (kim !== null) {
        if (yani(m, kim) === null) throw hata('Oyuncu bu maçta yer almamaktadır.');
        if (kalanErteleme(t, liste, kim, m.tur) === 0) throw hata('Oyuncunun bu dönem için erteleme hakkı kalmamıştır.');
      }
      const sure = macSuresi(t, m);
      const kort = (await bosluk(t, [gun], m))[gun].find((k) => k.id === kortId);
      if (!kort || !Array.from({ length: sure }, (_, i) => saat + i).every((x) => kort.saatler.has(x))) throw new RezervasyonHatasi('dolu', 'Seçtiğiniz saat artık uygun değildir. Lütfen farklı bir saat seçiniz.');
      const cakisan = oynanacak(t, liste, m.id).some((x) => x.gun === gun && m.oyuncular.some((o) => x.oyuncular.includes(o)) && saat < x.saat + x.sure && x.saat < saat + sure);
      if (cakisan) throw hata('Oyunculardan birinin aynı saatte başka bir turnuva maçı bulunmaktadır.');
      const bas = baslangicMs(gun, saat);
      const onceki = liste.filter((x) => m.tur > 0 && x.kategoriId === m.kategoriId && x.tur === m.tur * 2 && x.sira >> 1 === m.sira && x.yer && x.sonuc?.hukmen !== 'cekildi');
      if (onceki.some((x) => macBasi(x)! + macSuresi(t, x) * SAAT_MS > bas)) throw hata('Maç, bir önceki turun maçlarından sonraya yazılmalıdır.');
      const metin = aciklama.trim().slice(0, 200);
      const eski = m.yer ?? m.degisiklik?.eski;
      await yaz({
        ...m,
        geldi: undefined,
        yer: { kortId, kortAd: kort.ad, gun, saat },
        ...(t.program === 'yayinda' && eski ? { degisiklik: { eski, ...(kim ? { kim } : {}), ...(metin || (!m.yer && m.degisiklik?.aciklama) ? { aciklama: metin || m.degisiklik?.aciklama } : {}) } } : {}),
        ...(kim ? { erteleyen: [...(m.erteleyen ?? []), kim] } : {}),
      });
    },
    async gelisKaydet(tesisId, id, macId, yan, geldi) {
      const { m } = await programli(tesisId, id, macId);
      if (m.sonuc) throw hata('Maç sonuçlandığı için geliş kaydı değiştirilemez.');
      if (m.yer?.gun !== trSimdi(simdi()).gun) throw hata('Geliş kaydı yalnızca maç günü yapılabilir.');
      const yeni: [boolean, boolean] = [...(m.geldi ?? [false, false])];
      yeni[yan] = geldi;
      await yaz({ ...m, geldi: yeni });
    },
    async skorKaydet(tesisId, id, macId, setler) {
      const { t, m } = await programli(tesisId, id, macId);
      baslamis(m);
      const kazanan = skorKazanani(macBicimi(t, m), setler);
      if (kazanan === null) throw new RezervasyonHatasi('gecersiz', 'Girilen skor maç biçimine uygun değildir.');
      await sonuclandir(t, m, { setler, kazanan });
      await bekleyenleriYerlestir(t);
    },
    async hukmenKaydet(tesisId, id, macId, kaybeden, neden) {
      const { t, m } = await programli(tesisId, id, macId);
      baslamis(m);
      if (neden === 'gelmedi') {
        if (simdi() < macBasi(m)! + t.beklemeDakika * 60_000) throw hata(`Hükmen mağlubiyet, maç saatinden ${t.beklemeDakika} dakika sonra kaydedilebilir.`);
        if (kaybeden === 'ikisi' ? m.geldi?.some(Boolean) : m.geldi?.[kaybeden]) throw hata('Geldiği kaydedilen oyuncu için gelmeme nedeniyle hükmen mağlubiyet verilemez.');
        if (kaybeden !== 'ikisi' && !m.geldi?.[1 - kaybeden]) throw hata('Önce tesiste bulunan oyuncunun geldiğini kaydediniz.');
      }
      if (kaybeden === 'ikisi' && (m.tur > 0 || neden !== 'gelmedi')) throw hata('Eleme maçında tura geçecek oyuncu belirlenmelidir.');
      const kazanan = kaybeden === 'ikisi' ? null : ((1 - kaybeden) as Yan);
      await sonuclandir(t, m, { setler: hukmenSkoru(macBicimi(t, m), kazanan), kazanan, hukmen: neden });
      await bekleyenleriYerlestir(t);
    },
    async yedekAl(tesisId, id, cekilenId, yedekId) {
      const t = await tesisin(tesisId, id);
      const [liste, kayitlar] = await Promise.all([maclari(id), kayitlari(id)]);
      const cekilen = kayitlar.find((b) => b.id === cekilenId);
      const yedek = kayitlar.find((b) => b.id === yedekId);
      const maclar = liste.filter((m) => yani(m, cekilenId) !== null);
      if (cekilen?.durum !== 'cekildi' || yedek?.durum !== 'yedek' || yedek.kategoriId !== cekilen.kategoriId) throw hata('Bu oyuncunun yerine geçebilecek bir yedek bulunmamaktadır.');
      if (!yedekGecebilir(liste, cekilenId)) throw hata('Maçlarına başlanan oyuncunun yerine yedek alınamaz.');
      const ms = simdi();
      const uygun = await uygunluk(t, kayitlar);
      const bos = await bosluk(t, [...new Set(maclar.flatMap((m) => (m.yer ? [m.yer.gun] : [])))]);
      for (const { sonuc: _s, geldi: _g, ...m } of maclar) {
        // Çekilme sonrası boşalan kort bu arada başkasına verilmiş olabilir.
        const kalir = m.yer && ms < macBasi(m)! && macSaatleri(t, m).every((x) => uygun(yedekId, m.yer!.gun, x) && bos[m.yer!.gun].find((k) => k.id === m.yer!.kortId)?.saatler.has(x));
        await yaz({ ...m, yer: kalir ? m.yer : null, oyuncular: m.oyuncular.map((o) => (o === cekilenId ? yedekId : o)) as [string, string] });
      }
      await basvuruYaz({ ...yedek, durum: 'onayli' });
      await bekleyenleriYerlestir(t);
    },
  };

  const oyuncunun = async (t: Turnuva, b: Basvuru, macId: string) => {
    const liste = await maclari(t.id);
    const m = liste.find((x) => x.id === macId);
    if (t.program !== 'yayinda' || !m || yani(m, b.id) === null) throw hata('Maç bulunamadı.');
    const engel = ertelemeEngeli(t, liste, m, b.id, simdi());
    if (engel) throw hata(engel);
    return { liste, m };
  };
  const ertelemeSecenekleri = async (t: Turnuva, b: Basvuru, macId: string) => {
    const { liste, m } = await oyuncunun(t, b, macId);
    const son = sonGun(t, m, elemeKisi(t, liste, m.kategoriId));
    const gunler = turnuvaGunleri({ bas: m.yer!.gun, bit: son });
    const [bos, kayitlar] = await Promise.all([bosluk(t, gunler), kayitlari(t.id)]);
    const uygun = await uygunluk(t, kayitlar);
    const sure = macSuresi(t, m);
    const mevcut = oynanacak(t, liste, m.id);
    return {
      m,
      secenekler: gunler.map((gun) => ({
        gun,
        saatler: Array.from({ length: 25 - sure }, (_, saat) => {
          const dilim = Array.from({ length: sure }, (_x, i) => saat + i);
          const kort = bos[gun].find((k) => dilim.every((x) => k.saatler.has(x)));
          return kort && baslangicMs(gun, saat) > macBasi(m)! && dilim.every((x) => m.oyuncular.every((o) => uygun(o!, gun, x))) && dinlenmis(m.oyuncular as string[], gun, saat, sure, mevcut, true) ? { saat, kort } : null;
        }).filter((x) => x !== null),
      })).filter((x) => x.saatler.length > 0),
    };
  };

  return {
    maclari,
    panel,
    ertelemeSaatleri: async (t: Turnuva, b: Basvuru, macId: string) => (await ertelemeSecenekleri(t, b, macId)).secenekler.map(({ gun, saatler }) => ({ gun, saatler: saatler.map((x) => x.saat) })),
    async ertele(t: Turnuva, b: Basvuru, macId: string, { gun, saat }: { gun: Gun; saat: number }, neden: string) {
      if (neden.trim().length < 3) throw new RezervasyonHatasi('gecersiz', 'Mazeretinizi yazmanız gerekmektedir.');
      const { m, secenekler } = await ertelemeSecenekleri(t, b, macId);
      const yeni = secenekler.find((x) => x.gun === gun)?.saatler.find((x) => x.saat === saat);
      if (!yeni) throw new RezervasyonHatasi('dolu', 'Seçtiğiniz saat artık uygun değildir. Lütfen farklı bir saat seçiniz.');
      await yaz({ ...m, yer: { kortId: yeni.kort.id, kortAd: yeni.kort.ad, gun, saat }, degisiklik: { eski: m.yer!, kim: b.id, kendisi: true, aciklama: neden.trim().slice(0, 200) }, erteleyen: [...(m.erteleyen ?? []), b.id] });
    },
    /** Kaydı çekildi olarak yazılmış oyuncunun kalan maçları rakiplerine geçer. */
    async cekildi(t: Turnuva, basvuruId: string) {
      for (const { id } of (await maclari(t.id)).filter((m) => yani(m, basvuruId) !== null)) await cekileniEle(t, (await maclari(t.id)).find((m) => m.id === id)!);
      await bekleyenleriYerlestir(t);
    },

    async doluSaatler(tesisId: string, gun: Gun): Promise<DoluSaatler> {
      const sonuc: DoluSaatler = {};
      for (const { t, m } of await tesisMaclari(tesisId, gun)) if (kortuTutar(m, simdi())) (sonuc[m.yer!.kortId] ??= []).push(...macSaatleri(t, m));
      return sonuc;
    },
    /** İki gün arasında (dahil) maçların tuttuğu saatler. */
    async araliktaki(tesisId: string, bas: Gun, bit: Gun) {
      return (await tesisMaclari(tesisId)).filter(({ m }) => m.yer!.gun >= bas && m.yer!.gun <= bit && kortuTutar(m, simdi())).flatMap(({ t, m }) => macSaatleri(t, m).map((saat) => ({ gun: m.yer!.gun, kortId: m.yer!.kortId, saat })));
    },
    async takvim(tesisId: string, gun: Gun) {
      const maclar = (await tesisMaclari(tesisId, gun)).filter(({ m }) => kortuTutar(m, simdi()));
      const adlar = await adlari(maclar.map((x) => x.t.id));
      return maclar.flatMap(({ t, m }) => macSaatleri(t, m).map((saat) => ({ macId: m.id, kortId: m.yer!.kortId, saat, ad: m.oyuncular.map((o) => adlar[`${t.id}|${o}`] ?? '').join(' - '), bitti: Boolean(m.sonuc) })));
    },
    /** Kapatılacak kortlardaki sonuçlanmamış maçlar. */
    async etkilenen(tesisId: string, gun: Gun, kortIdler: string[], bas: number, bit: number) {
      const maclar = (await tesisMaclari(tesisId, gun)).filter(({ t, m }) => !m.sonuc && kortIdler.includes(m.yer!.kortId) && macSaatleri(t, m).some((x) => x >= bas && x < bit));
      const adlar = await adlari(maclar.map((x) => x.t.id));
      return maclar.map(({ t, m }) => ({ id: m.id, ad: m.oyuncular.map((o) => adlar[`${t.id}|${o}`] ?? '').join(' - '), saatler: macSaatleri(t, m), kortAd: m.yer!.kortAd, basladi: simdi() >= macBasi(m)! }));
    },
    /** Kort kapandığında maçı taşır; uygun kort yoksa maç saat bekler ve kimsenin hakkından düşmez. */
    async kortDegistir(macId: string, kort: { id: string; ad: string } | null, neden: KapatmaNedeni) {
      const m = (await maclari(macId.slice(0, macId.lastIndexOf('-')))).find((x) => x.id === macId);
      if (!m?.yer) return;
      const metin = `Kort ${NEDENIYLE[neden]} kapatılmıştır.`;
      await yaz({ ...m, geldi: undefined, yer: kort ? { ...m.yer, kortId: kort.id, kortAd: kort.ad } : null, degisiklik: { eski: m.yer, aciklama: metin } });
    },
    /** Oyuncunun o günkü oynanacak maçları. */
    async oyuncuMaclari(telefon: string, gun: Gun) {
      const sonuc: { ad: string; yer: string; saatler: number[] }[] = [];
      for (const t of await turnuvalar({ kisi: telefon })) {
        if (t.program !== 'yayinda' || t.iptal) continue;
        const b = (await kayitlari(t.id)).find((x) => x.telefon === telefon && x.durum === 'onayli');
        const tesis = b && (await tesisler().tesis(t.tesisId));
        if (!b || !tesis) continue;
        for (const m of await maclari(t.id)) if (!m.sonuc && m.yer?.gun === gun && yani(m, b.id) !== null) sonuc.push({ ad: `${t.ad} maçı`, yer: tesis.ad, saatler: macSaatleri(t, m) });
      }
      return sonuc;
    },
    /** Saati gelmemiş ve sonuçlanmamış maçlar. */
    async yaklasan(tesisId: string) {
      const maclar = (await tesisMaclari(tesisId)).filter(({ m }) => !m.sonuc && macBasi(m)! > simdi());
      const adlar = await adlari(maclar.map((x) => x.t.id));
      return maclar.map(({ t, m }) => ({ ad: m.oyuncular.map((o) => adlar[`${t.id}|${o}`] ?? '').join(' - '), kortAd: m.yer!.kortAd, gun: m.yer!.gun, saat: m.yer!.saat, sure: macSuresi(t, m) }));
    },
    async bekleyenMacKortu(tesisId: string, kalan: Set<string>) {
      return (await tesisMaclari(tesisId)).find(({ m }) => !m.sonuc && macBasi(m)! > simdi() && !kalan.has(m.yer!.kortId))?.m.yer!.kortAd;
    },
  };

  async function adlari(idler: string[]): Promise<Record<string, string>> {
    return Object.fromEntries((await Promise.all([...new Set(idler)].map(async (id) => (await kayitlari(id)).map((b): [string, string] => [`${id}|${b.id}`, b.ad])))).flat());
  }
}
