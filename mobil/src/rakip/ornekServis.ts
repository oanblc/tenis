import type { Depo } from '@/giris/sahteServis';
import { ayniIl, ilBul } from '@/konum/iller';
import { sonucDurumu, type Mac } from '@/mac/kurallar';
import { koleksiyon } from '@/rezervasyon/koleksiyon';
import { RezervasyonHatasi, baslangicMs, bitisi, type Kisi, type Rezervasyon, type Secim } from '@/rezervasyon/kurallar';
import { gunEkle, trSimdi } from '@/tesis/saat';
import type { Kort, Tesis } from '@/tesis/tipler';

import { DOLU_METNI, EN_COK_TEKLIF, EN_ERKEN_SAAT, EN_UZUN_MESAJ, kisaAd, profilAcik, profilHatasi, profilIli, teklifDurumu, teklifEdilebilir, teklifSonu, type DoluNedeni, type OyuncuKarti, type Paylasim, type ProfilBilgisi, type RakipServisi, type TeklifGorunumu, type TeklifKaydi, type TeklifYeri, type YonetimKarari } from './kurallar';
import type { PaylasilanMac } from './paylasim';
import { EN_COK_PAYLASIM, macOzeti, turnuvaMaciOzeti, type OynananTurnuvaMaci, type TurnuvaDerecesi } from './paylasim';

export type Profil = ProfilBilgisi & Kisi & { id: string; /** Engellenen profillerin numaraları. */ engelli?: string[]; yonetim?: YonetimKarari; /** Profilde paylaşılan maçların ve turnuva derecelerinin kimlikleri. */ paylasilan?: string[] };
export type Taraf = Kisi & { no: string };
export type Teklif = TeklifYeri & {
  id: string; gonderen: Taraf; alan: Taraf; paylasim: Paylasim; mesaj: string; durum: TeklifKaydi; doluNedeni?: DoluNedeni; sonYanit: number; rezId?: string;
  /** Rakibin teklifine karşılık önerilen yeni saat; bildirimin başlığı buna göre yazılır. */
  karsiTeklif?: true;
};

type Ic = {
  depo: Depo;
  simdi: () => number;
  sirayla<T>(is: () => Promise<T>): Promise<T>;
  /** Seçimi rezervasyon kurallarına göre denetler; sırayla çalıştırılmaz. */
  kortDenetle(kisi: Kisi, secim: Secim): Promise<{ tesis: Tesis; kort: Kort; tutar: number }>;
  kortAyir(kisi: Kisi, secim: Secim): Promise<Rezervasyon>;
  rakipEkle(rezId: string, kisi: Kisi): Promise<void>;
  /** Kişinin bu saatlerde başka bir kaydı var mı. */
  cakisir(telefon: string, secim: Pick<Secim, 'gun' | 'saat' | 'sure'>): Promise<boolean>;
  turnuvaMaclari(telefon?: string | string[]): Promise<OynananTurnuvaMaci[]>;
  turnuvaDereceleri(telefon: string): Promise<TurnuvaDerecesi[]>;
};

const hata = (metin: string) => new RezervasyonHatasi('degistirilemez', metin);
const NEDEN: Partial<Record<RezervasyonHatasi['tur'], DoluNedeni>> = { dolu: 'dolu', sinir: 'sinir', 'ucret-degisti': 'ucret' };
const ULASILAMAZ = 'Bu oyuncu şu anda maç teklifi almamaktadır.';

export function ornekRakip({ depo, simdi, sirayla, kortDenetle, kortAyir, rakipEkle, cakisir, turnuvaMaclari, turnuvaDereceleri }: Ic): { servis: RakipServisi; /** Oyuncunun bekleyen bütün tekliflerini kapatır; sırayla çalıştırılmaz. */ teklifleriKapat(no: string): Promise<void> } {
  const profiller = koleksiyon<Profil>(depo, 'profil');
  const teklifler = koleksiyon<Teklif>(depo, 'teklif');
  const maclar = koleksiyon<Mac>(depo, 'mac');
  const kendi = async (telefon: string) => (await profiller.hepsi({ kisi: telefon })).find((p) => p.telefon === telefon) ?? null;
  const engelVar = (a: Profil, b: Profil) => Boolean(a.engelli?.includes(b.id) || b.engelli?.includes(a.id));
  const bekliyor = (t: Teklif) => teklifDurumu(t, simdi()) === 'bekliyor';
  const arasinda = (t: Teklif, a: string, b: string) => (t.gonderen.no === a && t.alan.no === b) || (t.gonderen.no === b && t.alan.no === a);
  const kesisir = (a: TeklifYeri, b: TeklifYeri) => a.gun === b.gun && a.saat < bitisi(b) && b.saat < bitisi(a);

  const macSayilari = async (kisi: string[]) => {
    const [sayi, ms] = [new Map<string, number>(), simdi()];
    for (const m of await maclar.hepsi({ kisi })) {
      if (sonucDurumu(m, ms) !== 'onaylandi') continue;
      for (const tel of m.taraflar ? m.taraflar.map((k) => k.telefon) : [m.sahip.telefon, m.rakipTelefon]) if (tel) sayi.set(tel, (sayi.get(tel) ?? 0) + 1);
    }
    for (const { taraflar } of await turnuvaMaclari(kisi)) for (const { telefon } of taraflar) if (telefon) sayi.set(telefon, (sayi.get(telefon) ?? 0) + 1);
    return sayi;
  };
  /** Kişinin paylaşabileceği kort ve turnuva maçları. Turnuva maçının kimliği "3-12" biçiminde olduğundan kort maçınınkiyle çakışmaz. */
  const ozetler = async (telefon: string) => {
    const [kort, turnuva] = await Promise.all([maclar.hepsi({ kisi: telefon }), turnuvaMaclari(telefon)]);
    return [...kort.map((m) => macOzeti(m, telefon, simdi())), ...turnuva.map((m) => turnuvaMaciOzeti(m, telefon))].filter((x) => x !== null);
  };
  /** Bakan kişinin görebildiği profil: kendisininki ya da engel bulunmayan açık bir profil. */
  const gorunenProfil = async (telefon: string, no: string) => {
    const [ben, p] = await Promise.all([kendi(telefon), profiller.oku(no)]);
    return ben && p && (p.id === ben.id || (profilAcik(p) && !engelVar(ben, p))) ? { ben, p } : null;
  };
  /** Adının gösterilmesini kabul etmemiş veya bakan kişiyle engelli olan rakip adsız yazılır. */
  const adlandir = async (liste: Awaited<ReturnType<typeof ozetler>>, ben: Profil | null): Promise<PaylasilanMac[]> => {
    const kisiler = await profiller.hepsi({ kisi: liste.flatMap((x) => x.rakip.telefon ?? []) });
    return liste.map((x) => {
      const r = x.rakip.telefon ? kisiler.find((k) => k.telefon === x.rakip.telefon) : undefined;
      return { ...x.ozet, rakip: r && profilAcik(r) && !(ben && engelVar(ben, r)) ? kisaAd(r.ad) : null };
    });
  };
  const kart = (p: Profil, sayilar: Map<string, number>): OyuncuKarti => ({ no: p.id, ad: kisaAd(p.ad), seviye: p.seviye, sehir: profilIli(p), semtler: p.semtler, vakitler: p.vakitler, tanitim: p.tanitim, mac: sayilar.get(p.telefon) ?? 0 });

  const gorunen = (t: Teklif, telefon: string): TeklifGorunumu | null => {
    const { gonderen, alan, karsiTeklif: _, rezId, ...ortak } = t;
    if (gonderen.telefon !== telefon && alan.telefon !== telefon) return null;
    const gelen = alan.telefon === telefon;
    const rakip = gelen ? gonderen : alan;
    return { ...ortak, gelen, rakip: { no: rakip.no, ad: t.durum === 'kabul' ? rakip.ad : kisaAd(rakip.ad) }, rezId: rezId ?? null };
  };

  /** Kişinin gönderdikleri geri çekilmiş, aldıkları reddedilmiş sayılır. */
  const kapat = async (no: string, digeri?: string) => {
    for (const t of await teklifler.hepsi({ no })) if (bekliyor(t) && (digeri ? arasinda(t, no, digeri) : [t.gonderen.no, t.alan.no].includes(no))) await teklifler.yaz({ ...t, durum: t.gonderen.no === no ? 'geri' : 'ret' });
  };

  const servis: RakipServisi = {
    async profil(telefon) {
      const p = await kendi(telefon);
      return p && { no: p.id, seviye: p.seviye, sehir: profilIli(p), semtler: p.semtler, vakitler: p.vakitler, tanitim: p.tanitim, gorunur: p.gorunur, yonetim: p.yonetim ?? null };
    },
    profilKaydet: ({ telefon, ad }, b) =>
      sirayla(async () => {
        const sorun = profilHatasi(b);
        if (sorun) throw new RezervasyonHatasi('gecersiz', sorun);
        const bilgi = { telefon, ad, seviye: b.seviye, sehir: ilBul(profilIli(b))!, semtler: b.semtler, vakitler: b.vakitler, tanitim: b.tanitim.trim().replace(/\s+/g, ' '), gorunur: b.gorunur };
        const eski = await kendi(telefon);
        if (eski) await profiller.yaz({ ...eski, ...bilgi });
        else await profiller.ekle((id) => ({ id, ...bilgi }));
      }),
    async oyuncular(telefon) {
      const ben = await kendi(telefon);
      if (!ben || ben.yonetim?.tur === 'kapali') return [];
      const liste = (await profiller.hepsi({ il: profilIli(ben) })).filter((p) => p.id !== ben.id && ayniIl(profilIli(p), profilIli(ben)) && profilAcik(p) && !engelVar(ben, p));
      const sayilar = await macSayilari(liste.map((p) => p.telefon));
      return liste.map((p) => kart(p, sayilar));
    },
    async oyuncu(telefon, no) {
      const [ben, p] = await Promise.all([kendi(telefon), profiller.oku(no)]);
      return ben && p && p.id !== ben.id && profilAcik(p) && !engelVar(ben, p) ? kart(p, await macSayilari([p.telefon])) : null;
    },
    async paylasilanMaclar(telefon, no) {
      const g = await gorunenProfil(telefon, no);
      return g ? adlandir((await ozetler(g.p.telefon)).filter((x) => g.p.paylasilan?.includes(x.ozet.id)), g.ben) : [];
    },
    async aradakiMaclar(telefon, no) {
      const g = await gorunenProfil(telefon, no);
      if (!g || g.p.id === g.ben.id) return [];
      return (await ozetler(telefon)).filter((x) => x.ozet.onayli && x.rakip.telefon === g.p.telefon).map((x) => ({ ...x.ozet, rakip: kisaAd(g.p.ad) }));
    },
    async dereceler(telefon, no) {
      const g = await gorunenProfil(telefon, no);
      return g ? (await turnuvaDereceleri(g.p.telefon)).filter((d) => g.p.paylasilan?.includes(d.id)) : [];
    },
    async paylasilabilirDereceler(telefon) {
      const [ben, liste] = await Promise.all([kendi(telefon), turnuvaDereceleri(telefon)]);
      return liste.map((d) => ({ ...d, paylasildi: Boolean(ben?.paylasilan?.includes(d.id)) }));
    },
    sonucOzetleri: async (telefon, idler) => adlandir((await ozetler(telefon)).filter((x) => idler.includes(x.ozet.id)), await kendi(telefon)),
    async paylasilabilirMaclar(telefon) {
      const [ben, hepsi] = await Promise.all([kendi(telefon), ozetler(telefon)]);
      return hepsi.map((x) => ({ ...x.ozet, rakip: x.rakip.ad, paylasildi: Boolean(ben?.paylasilan?.includes(x.ozet.id)) }));
    },
    paylasimDegistir: (telefon, { ekle = [], cikar = [] }) =>
      sirayla(async () => {
        const [ben, hepsi, dereceler] = await Promise.all([kendi(telefon), ozetler(telefon), turnuvaDereceleri(telefon)]);
        if (!ben) throw hata('Maç paylaşabilmek için oyuncu profili oluşturmanız gerekmektedir.');
        if (!ekle.every((id) => hepsi.some((x) => x.ozet.id === id) || dereceler.some((x) => x.id === id))) throw hata('Seçtiğiniz maçlardan biri artık paylaşılamamaktadır. Lütfen listeyi kontrol ediniz.');
        const paylasilan = [...new Set([...(ben.paylasilan ?? []), ...ekle])].filter((id) => !cikar.includes(id));
        if (paylasilan.length > EN_COK_PAYLASIM && ekle.length > 0) throw new RezervasyonHatasi('sinir', `Profilinizde en fazla ${EN_COK_PAYLASIM} maç ve derece paylaşabilirsiniz.`);
        await profiller.yaz({ ...ben, paylasilan });
      }),
    engelle: (telefon, no) =>
      sirayla(async () => {
        const [ben, p] = await Promise.all([kendi(telefon), profiller.oku(no)]);
        if (!ben || !p || p.id === ben.id) throw hata('Bu oyuncu bulunamadı.');
        await profiller.yaz({ ...ben, engelli: [...new Set([...(ben.engelli ?? []), no])] });
        await kapat(ben.id, no);
      }),
    engelKaldir: (telefon, no) =>
      sirayla(async () => {
        const ben = await kendi(telefon);
        if (ben) await profiller.yaz({ ...ben, engelli: ben.engelli?.filter((x) => x !== no) });
      }),
    async engelliler(telefon) {
      const ben = await kendi(telefon);
      return (await Promise.all((ben?.engelli ?? []).map((no) => profiller.oku(no)))).filter((p) => p !== null).map((p) => ({ no: p.id, ad: kisaAd(p.ad) }));
    },

    teklifEt: (kisi, { rakipNo, secim, paylasim, mesaj }) =>
      sirayla(async () => {
        const [ben, rakip, hepsi] = await Promise.all([kendi(kisi.telefon), profiller.oku(rakipNo), teklifler.hepsi({ kisi: kisi.telefon })]);
        const ms = simdi();
        if (!ben) throw hata('Maç teklif edebilmek için oyuncu profili oluşturmanız gerekmektedir.');
        if (ben.yonetim?.tur === 'kapali') throw hata('Oyuncu profiliniz platform yönetimi tarafından kapatıldığı için maç teklif edemezsiniz.');
        if (!ben.gorunur) throw hata('Maç teklif edebilmek için profilinizin diğer oyunculara açık olması gerekmektedir.');
        if (!rakip || rakip.id === ben.id || !profilAcik(rakip) || engelVar(ben, rakip)) throw hata(ULASILAMAZ);
        if (!teklifEdilebilir(secim.gun, secim.saat, ms)) throw new RezervasyonHatasi('gecersiz', `Maç, en erken ${EN_ERKEN_SAAT} saat sonrası için teklif edilebilir.`);
        const acik = hepsi.filter(bekliyor);
        if (acik.some((t) => t.gonderen.no === ben.id && t.alan.no === rakipNo)) throw hata('Bu oyuncuya gönderdiğiniz bir teklif yanıt beklemektedir.');
        if (acik.filter((t) => t.gonderen.no === ben.id).length >= EN_COK_TEKLIF) throw new RezervasyonHatasi('sinir', `Aynı anda en fazla ${EN_COK_TEKLIF} teklifiniz yanıt bekleyebilir. Yeni teklif için bekleyen tekliflerinizden birini geri çekebilirsiniz.`);
        const { tesis, kort, tutar } = await kortDenetle(kisi, secim);
        const yanitlanan = acik.filter((t) => t.gonderen.no === rakipNo && t.alan.no === ben.id);
        for (const t of yanitlanan) await teklifler.yaz({ ...t, durum: 'karsi' });
        const { id } = await teklifler.ekle((no) => ({
          id: no,
          gonderen: { no: ben.id, telefon: kisi.telefon, ad: kisi.ad }, alan: { no: rakip.id, telefon: rakip.telefon, ad: rakip.ad },
          tesisId: tesis.id, tesisAd: tesis.ad, semt: tesis.semt, kortId: kort.id, kortAd: kort.ad, zemin: kort.zemin, kapali: kort.kapali,
          gun: secim.gun, saat: secim.saat, sure: secim.sure, tutar, paylasim, mesaj: mesaj.trim().replace(/\s+/g, ' ').slice(0, EN_UZUN_MESAJ),
          ...(yanitlanan.length > 0 && { karsiTeklif: true as const }),
          durum: 'bekliyor', sonYanit: teklifSonu(secim.gun, secim.saat, ms),
        }));
        return id;
      }),
    teklifler: async (telefon) => (await teklifler.hepsi({ kisi: telefon })).reverse().map((t) => gorunen(t, telefon)).filter((t) => t !== null),
    async teklif(telefon, id) {
      const t = await teklifler.oku(id);
      return t && gorunen(t, telefon);
    },
    geriCek: (telefon, id) =>
      sirayla(async () => {
        const t = await teklifler.oku(id);
        if (t?.gonderen.telefon !== telefon || !bekliyor(t)) throw hata('Bu teklif yanıtlanmış veya süresi dolmuştur.');
        await teklifler.yaz({ ...t, durum: 'geri' });
      }),
    yanitla: (telefon, id, yanit) =>
      sirayla(async () => {
        const t = await teklifler.oku(id);
        if (t?.alan.telefon !== telefon || !bekliyor(t)) throw hata('Bu teklif geri çekilmiş veya yanıt süresi dolmuştur.');
        if (yanit === 'ret') return teklifler.yaz({ ...t, durum: 'ret' });
        const { tesisId, kortId, gun, saat, sure, tutar, gonderen, alan } = t;
        const ayrilamadi = async (doluNedeni: DoluNedeni) => {
          await teklifler.yaz({ ...t, durum: 'dolu', doluNedeni });
          throw hata(`${DOLU_METNI[doluNedeni].gelen} Rakibinize farklı bir saat önerebilirsiniz.`);
        };
        // Gönderen, yanıt beklerken aynı saate başka bir kayıt açmış olabilir.
        if (await cakisir(gonderen.telefon, t)) return ayrilamadi('cakisma');
        let r: Rezervasyon;
        try {
          r = await kortAyir({ telefon: gonderen.telefon, ad: gonderen.ad }, { tesisId, kortId, gun, saat, sure, tutar });
        } catch (e) {
          if (!(e instanceof RezervasyonHatasi)) throw e;
          return ayrilamadi(NEDEN[e.tur] ?? 'kural');
        }
        await rakipEkle(r.id, { telefon: alan.telefon, ad: alan.ad });
        await teklifler.yaz({ ...t, durum: 'kabul', rezId: r.id });
        // İki oyuncunun aynı saat için gönderdiği diğer teklifler geçerliliğini yitirir.
        for (const x of await teklifler.hepsi({ no: [gonderen.no, alan.no] })) if (x.id !== id && bekliyor(x) && [gonderen.no, alan.no].includes(x.gonderen.no) && kesisir(x, t)) await teklifler.yaz({ ...x, durum: 'geri' });
      }),
  };
  return { servis, teklifleriKapat: (no) => kapat(no) };
}

const EKLENDI = 'profilornek_1';
/** Rakip listesi boş görünmesin diye uydurma oyuncular. Mert Can ve Deniz Korkmaz, örnek hesaplarla açılabilir. */
const ORNEK: [ad: string, telefon: string, ...Pick<Profil, 'seviye' | 'semtler' | 'vakitler' | 'tanitim'>[]][] = [
  ['Mert Can', '5337654321', { seviye: 3, semtler: ['Ataşehir', 'Maltepe'], vakitler: ['ici-aksam', 'sonu-gunduz'], tanitim: 'Haftada bir maç yapıyorum. Tek setlik maçları tercih ederim.' }],
  ['Deniz Korkmaz', '5441112233', { seviye: 4, semtler: ['Beykoz', 'Ataşehir'], vakitler: ['sonu-gunduz', 'sonu-aksam'], tanitim: 'Turnuvalara hazırlanıyorum, toprak kortta oynamayı seviyorum.' }],
  ['Burcu Tan', '5550000101', { seviye: 2, semtler: ['Maltepe'], vakitler: ['ici-gunduz', 'sonu-gunduz'], tanitim: 'Bir yıldır ders alıyorum, maç deneyimi kazanmak istiyorum.' }],
  ['Emir Sarı', '5550000102', { seviye: 3, semtler: ['Ataşehir'], vakitler: ['ici-aksam', 'sonu-aksam'], tanitim: '' }],
  ['Leyla Özer', '5550000103', { seviye: 1, semtler: ['Ataşehir', 'Beykoz'], vakitler: ['sonu-gunduz'], tanitim: 'Tenise yeni başladım.' }],
  ['Hakan Yücel', '5550000104', { seviye: 5, semtler: ['Beykoz'], vakitler: ['ici-gunduz', 'ici-aksam'], tanitim: 'Eski lisanslı sporcuyum.' }],
  ['Pelin Acar', '5550000105', { seviye: 3, semtler: ['Maltepe', 'Beykoz'], vakitler: ['ici-aksam'], tanitim: 'İş çıkışı oynuyorum.' }],
];
export async function ornekOyunculariEkle(depo: Depo): Promise<void> {
  if (await depo.oku(EKLENDI)) return;
  const profiller = koleksiyon<Profil>(depo, 'profil');
  const varolan = new Set((await profiller.hepsi()).map((p) => p.telefon));
  for (const [ad, telefon, bilgi] of ORNEK) if (!varolan.has(telefon)) await profiller.ekle((id) => ({ id, ad, telefon, ...bilgi, gorunur: true }));
  await depo.yaz(EKLENDI, '1');
}

const MAC_EKLENDI = 'profilornek_mac_1';
const RAKIPLER_KATILDI = 'profilornek_mac_2';
/** Mert Can'ın profilinde aynı gün oynanmış ve paylaşılmış üç uydurma maç. */
export async function ornekMaclariEkle(depo: Depo, ms: number): Promise<void> {
  if (await depo.oku(RAKIPLER_KATILDI)) return;
  const maclar = koleksiyon<Mac>(depo, 'mac');
  if (!(await depo.oku(MAC_EKLENDI))) await mertinMaclari(depo, maclar, ms);
  // Rakip, maçı kendi listesinde de görsün diye katılımcı olarak yazılır; ilk sürümde bu kayıt yoktu.
  for (const m of await maclar.hepsi()) if (m.rezId.startsWith('ornek-') && m.rakipTelefon) await depo.yaz(`mackatilan_${m.id}`, JSON.stringify([{ telefon: m.rakipTelefon, ad: m.rakip }]));
  await depo.yaz(RAKIPLER_KATILDI, '1');
}
async function mertinMaclari(depo: Depo, maclar: ReturnType<typeof koleksiyon<Mac>>, ms: number): Promise<void> {
  const profiller = koleksiyon<Profil>(depo, 'profil');
  const hepsi = await profiller.hepsi();
  const [mert, ...rakipler] = ['5337654321', '5550000102', '5550000105', '5441112233'].map((t) => hepsi.find((p) => p.telefon === t));
  if (mert && !mert.paylasilan) {
    const gun = gunEkle(trSimdi(ms).gun, -3);
    const paylasilan: string[] = [];
    const oyunlar = [[9, 5], [9, 7], [6, 9]];
    for (const [i, r] of rakipler.entries()) {
      if (!r) continue;
      const [a, b] = oyunlar[i];
      const [once, sonra] = a > b ? ['1111'.repeat(b), '0000'.repeat(a)] : ['0000'.repeat(a), '1111'.repeat(b)];
      const m = await maclar.ekle((id) => ({
        id, rezId: `ornek-${id}`, sahip: { telefon: mert.telefon, ad: mert.ad }, rakip: r.ad, rakipTelefon: r.telefon, format: 'dokuz', ilkServis: 0, sayilar: once + sonra, sonuc: 'onaylandi', kod: '', yetkili: null,
        yer: { tesisAd: 'Sahil Kort', kortAd: 'Kort 1', gun, saat: 18 }, sureSonu: baslangicMs(gun, 21),
      }));
      paylasilan.push(m.id);
    }
    await profiller.yaz({ ...mert, paylasilan });
  }
  await depo.yaz(MAC_EKLENDI, '1');
}
