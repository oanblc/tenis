import { davetliler } from '@/davet/ornekServis';
import { katilimBekler, paketDurumu, say, type AntrenorNotu, type Paket } from '@/ders/kurallar';
import type { Depo } from '@/giris/sahteServis';
import { telefonGecerli } from '@/giris/telefon';
import { ONAY_SURESI_SAAT, skorHesapla, skorYazisi, sonucDurumu, type Mac } from '@/mac/kurallar';
import { onaylayan } from '@/mac/ornekServis';
import { koleksiyon } from '@/rezervasyon/koleksiyon';
import { NEDENIYLE, baslangicMs, bitisi, durumu, yanitYarisi, type Kisi, type Rezervasyon } from '@/rezervasyon/kurallar';
import { DOLU_METNI, kisaAd, teklifDurumu } from '@/rakip/kurallar';
import type { Teklif } from '@/rakip/ornekServis';
import type { Sikayet } from '@/sikayet/ornekServis';
import { sunucuda } from '@/sunucu/kimlik';
import type { SaatTakibi } from '@/rezervasyon/takip';
import { ORNEK_TESISLER } from '@/tesis/ornekServis';
import { aralikYaz, gunEkle, gunParcala, saatYaz } from '@/tesis/saat';
import type { AntrenorKaydi, Gun, TesisServisi } from '@/tesis/tipler';
import { etkin, type Basvuru, type Turnuva } from '@/turnuva/kurallar';
import { macBasi, skorYazisi as turnuvaSkoru, turAdi, yani, type TurnuvaMaci } from '@/turnuva/maclar';
import type { TesisSahipligi } from '@/yonetim/ornekServis';

import { BILDIRIM, PAKET_HATIRLATMA_GUN, SAKLAMA_GUN, anYaz, birGunOnce, hatirlatmaZamani, oncekiAksam, saatDakika, sonYaz, type Bildirim, type BildirimAyari, type BildirimKodu, type BildirimServisi } from './kurallar';

type Kayitli = Bildirim & { /** Aynı olay ikinci kez yazılmaz. */ tekil?: string };
type Degisim = { eski: string | null; yeni: string };

const SAAT_MS = 3_600_000;
const DAKIKA_MS = 60_000;
const IZLENEN = /^(rez2|kapatma|paket|davet|teklif|sikayet|mac|turnuva|turnuvakayit|tesis)_t?\d+$|^tmac_\d+-\d+$|^dersnotu_\d+$|^hocalar_/;

/** Her işlemin değiştirdiği kayıtları toplar; bir işlemde iki kez yazılan kayıt tek değişikliktir. */
export function izlenenDepo(depo: Depo, islendi: (degisenler: Map<string, Degisim>, bitti: () => void) => void): Depo {
  let bekleyen: Map<string, Degisim> | null = null;
  return {
    oku: depo.oku,
    async yaz(anahtar, yeni) {
      if (IZLENEN.test(anahtar)) {
        const eski = await depo.oku(anahtar);
        if (!bekleyen) {
          bekleyen = new Map();
          islendi(bekleyen, () => (bekleyen = null));
        }
        bekleyen.set(anahtar, { eski: bekleyen.has(anahtar) ? bekleyen.get(anahtar)!.eski : eski, yeni });
      }
      await depo.yaz(anahtar, yeni);
    },
  };
}

/** Gönderim beklenmez; hata işlemi etkilemez. */
export type SmsGonder = (telefon: string, metin: string) => Promise<void>;

type Ic = {
  /** İzlenmeyen depo. */
  depo: Depo;
  simdi: () => number;
  sirayla<T>(is: () => Promise<T>): Promise<T>;
  tesisler: () => TesisServisi;
  hocalar(tesisId: string): Promise<AntrenorKaydi[]>;
  hocaDersleri(telefon: string): Promise<Rezervasyon[]>;
  /** Boşaldığı henüz bildirilmemiş takipler; verilen takip bir daha gelmez. */
  bosalanlar(): Promise<SaatTakibi[]>;
  sms?: SmsGonder;
};

/** Sunucunun yapacağı işi taklit eder: kayıtlardaki değişikliklerden ve saati gelen hatırlatmalardan bildirim üretir. Telefona gönderim yapmaz. */
export function ornekBildirim({ depo, simdi, sirayla, tesisler, hocalar, hocaDersleri, bosalanlar, sms }: Ic) {
  const rezler = koleksiyon<Rezervasyon>(depo, 'rez2');
  const paketler = koleksiyon<Paket>(depo, 'paket');
  const maclar = koleksiyon<Mac>(depo, 'mac');
  const teklifler = koleksiyon<Teklif>(depo, 'teklif');
  const turnuvalar = koleksiyon<Turnuva>(depo, 'turnuva');
  const basvurular = koleksiyon<Basvuru>(depo, 'turnuvakayit');
  const kutu = (hedef: string) => koleksiyon<Kayitli>(depo, `bil_${hedef}`);
  const json = async <T,>(anahtar: string): Promise<T | null> => JSON.parse((await depo.oku(anahtar)) ?? 'null') as T | null;
  const oyuncu = (telefon: string) => (telefon ? `o_${telefon}` : null);
  const tesisAdi = async (id: string) => (await tesisler().tesis(id))?.ad ?? '';

  async function ekle<K extends BildirimKodu>(hedef: string | null, kod: K, p: Parameters<(typeof BILDIRIM)[K]['yaz']>[0], yol: string, zaman: number, tekil?: string) {
    if (!hedef) return;
    if (tekil && (await kutu(hedef).hepsi({ tekil })).some((b) => b.tekil === tekil)) return;
    const [baslik, metin] = (BILDIRIM[kod].yaz as (x: typeof p) => [string, string])(p);
    await kutu(hedef).ekle((id) => ({ id, kod, baslik, metin, yol, zaman, okundu: false, ...(tekil ? { tekil } : {}) }));
  }

  /** Tesisin iptal ve değişiklikleri: bildirim izni vermeyen veya uygulama hesabı olmayan oyuncuya SMS de gönderilir. */
  async function tesisDegistirdi<K extends 'rezIptal' | 'rezKort' | 'rezKisa' | 'dersIptal' | 'paketIptal'>(telefon: string, tesisAd: string, kod: K, p: Parameters<(typeof BILDIRIM)[K]['yaz']>[0], yol: string, ms: number) {
    await ekle(oyuncu(telefon), kod, p, yol, ms);
    // Hesabı olmayan kişinin izin kaydı da yoktur.
    // Sunucudaki rezervasyonun SMS'ini sunucu gönderir.
    if (!sms || sunucuda(yol.split('/').at(-1)) || !telefonGecerli(telefon) || (await ayar(telefon)).izin === 'verildi') return;
    const metin = (BILDIRIM[kod].yaz as (x: typeof p) => [string, string])(p)[1];
    void sms(telefon, metin.startsWith(tesisAd) ? metin : `${tesisAd}: ${metin}`).catch(() => {});
  }

  /** Hatırlatma, kaydın son planlandığı andan önceye denk geliyorsa gönderilmez. */
  const planYaz = (anahtar: string, ms: number) => depo.yaz(`bilplan_${anahtar}`, String(ms));
  const planOku = async (anahtar: string) => Number((await depo.oku(`bilplan_${anahtar}`)) ?? 0);

  const kalanDers = async (paketId: string) => {
    const p = await paketler.oku(paketId);
    return p ? say(p, await rezler.hepsi({ paketId })).kalan : 0;
  };
  const hocaHedefi = async (tesisId: string, antrenorId: string) => {
    const hoca = (await hocalar(tesisId)).find((h) => h.id === antrenorId);
    return hoca ? `a_${hoca.telefon}` : null;
  };

  async function rezervasyon(e: Rezervasyon | null, r: Rezervasyon, ms: number) {
    const an = anYaz(r.gun, r.saat);
    const yol = `/rezervasyon/${r.id}`;
    const tesis = `t_${r.tesisId}`;
    const panelYolu = `/panel/rezervasyon/${r.id}`;
    const sahip = oyuncu(r.telefon);
    const hoca = r.ders ? await hocaHedefi(r.tesisId, r.ders.antrenorId) : null;
    const davetli = await davetliler(depo)(r.id);
    /** Rezervasyondaki bütün oyuncular; davetli kendi sayfasını açar. */
    const oyuncular = [{ telefon: r.telefon, yol }, ...davetli.map((d) => ({ telefon: d.telefon, yol: `/davet/${r.id}` }))];
    if (r.kayit === 'onayli' && e?.kayit !== 'onayli') await planYaz(`rez2_${r.id}`, ms);
    if (!e) {
      if (r.kayit === 'bekliyor') {
        const t = await tesisler().tesis(r.tesisId);
        if (t && r.sonYanit) await planYaz(`talepuyari_${r.id}`, yanitYarisi(t, r.sonYanit, ms));
        await ekle(tesis, 'talep', { ad: r.ad, kort: r.kortAd, an, son: sonYaz(r.sonYanit ?? ms) }, panelYolu, ms);
      } else if (r.kaynak === 'telefon') await ekle(sahip, 'rezAdiniza', { tesis: r.tesisAd, kort: r.kortAd, an }, yol, ms);
      if (r.ders) await ekle(hoca, 'hocaDers', { ad: r.ad, an, tesis: r.tesisAd, kort: r.kortAd }, `/antrenor/ders/${r.id}`, ms);
      return;
    }
    if (e.kayit !== r.kayit) {
      if (r.kayit === 'onayli') await ekle(sahip, 'rezOnay', { tesis: r.tesisAd, kort: r.kortAd, an }, yol, ms);
      if (r.kayit === 'reddedildi') await ekle(sahip, 'rezRet', { tesis: r.tesisAd, an }, yol, ms);
      if (r.kayit === 'onayli') for (const d of davetli) await ekle(oyuncu(d.telefon), 'davetOnay', { tesis: r.tesisAd, kort: r.kortAd, an }, `/davet/${r.id}`, ms);
      if (r.kayit === 'reddedildi') for (const d of davetli) await ekle(oyuncu(d.telefon), 'davetRet', { tesis: r.tesisAd, an }, `/davet/${r.id}`, ms);
      if (r.kayit === 'iptal') {
        if (r.iptalEden === 'tesis') {
          // Paket iptalinde öğrenci tek bildirim alır.
          if (r.ders) { if ((await paketler.oku(r.ders.paketId))?.kayit !== 'iptal') await tesisDegistirdi(r.telefon, r.tesisAd, 'dersIptal', { an }, yol, ms); }
          else for (const o of oyuncular) await tesisDegistirdi(o.telefon, r.tesisAd, 'rezIptal', { an, nedeniyle: r.iptalNedeni && NEDENIYLE[r.iptalNedeni] }, o.yol, ms);
        } else {
          for (const d of davetli) await ekle(oyuncu(d.telefon), 'davetIptal', { ad: r.ad, an }, '/rezervasyonlar', ms);
          if (e.kayit === 'onayli') await ekle(tesis, 'oyuncuIptal', { ad: r.ad, kort: r.kortAd, an }, panelYolu, ms);
        }
        if (r.ders) await ekle(hoca, 'hocaIptal', { ad: r.ad, an }, '/antrenor', ms);
      }
      return;
    }
    if (r.ders && e.ders && r.ders.antrenorId !== e.ders.antrenorId) {
      await ekle(hoca, 'hocaDers', { ad: r.ad, an, tesis: r.tesisAd, kort: r.kortAd }, `/antrenor/ders/${r.id}`, ms);
      await ekle(await hocaHedefi(r.tesisId, e.ders.antrenorId), 'hocaAktarildi', { ad: r.ad, an }, '/antrenor', ms);
    }
    if (r.tasima && e.kortId !== r.kortId) {
      for (const o of oyuncular) await tesisDegistirdi(o.telefon, r.tesisAd, 'rezKort', { an, nedeniyle: NEDENIYLE[r.tasima.neden], kort: r.kortAd, ders: Boolean(r.ders) }, o.yol, ms);
      if (r.ders) await ekle(hoca, 'hocaKort', { ad: r.ad, an, kort: r.kortAd }, `/antrenor/ders/${r.id}`, ms);
    }
    if (r.kisaltma && !e.kisaltma) for (const o of oyuncular) await tesisDegistirdi(o.telefon, r.tesisAd, 'rezKisa', { kort: r.kortAd, nedeniyle: NEDENIYLE[r.kisaltma.neden], aralik: aralikYaz(r.saat, bitisi(r)) }, o.yol, ms);
    if (r.ders?.katilim && !e.ders?.katilim) await ekle(sahip, r.ders.katilim === 'geldi' ? 'dersDustu' : 'dersGelmedi', { an, kalan: await kalanDers(r.ders.paketId) }, yol, ms);
    if (r.ders?.iade && !e.ders?.iade) await ekle(sahip, 'dersIade', { an, kalan: await kalanDers(r.ders.paketId) }, `/paket/${r.ders.paketId}`, ms);
  }

  async function paket(e: Paket | null, p: Paket, ms: number) {
    const sahip = oyuncu(p.telefon);
    const tesis = `t_${p.tesisId}`;
    const yol = `/paket/${p.id}`;
    const tarih = p.sonGun ? gunParcala(p.sonGun).kisaTarih : '';
    if (p.sonGun && p.sonGun !== e?.sonGun) await planYaz(`paket_${p.id}`, ms);
    if (e?.kayit !== p.kayit) {
      if (p.kayit === 'talep') await ekle(tesis, 'paketTalep', { ad: p.ad, antrenor: p.antrenorAd, ders: p.ders }, `/panel${yol}`, ms);
      if (p.kayit === 'aktif') await ekle(sahip, 'paketOnay', { ders: p.ders, antrenor: p.antrenorAd }, yol, ms);
      if (p.kayit === 'iptal') await tesisDegistirdi(p.telefon, p.tesisAd, 'paketIptal', { tesis: p.tesisAd, ders: p.ders }, yol, ms);
      if (p.kayit === 'reddedildi') await ekle(sahip, 'paketRet', { tesis: p.tesisAd, ders: p.ders }, '/dersler', ms);
      return;
    }
    if (p.antrenorId !== e.antrenorId) await ekle(sahip, 'paketHoca', { antrenor: p.antrenorAd }, yol, ms);
    if (p.uzatma === 'istendi' && !e.uzatma) await ekle(tesis, 'uzatmaTalep', { ad: p.ad, kalan: await kalanDers(p.id) }, `/panel${yol}`, ms);
    if (p.uzatma === 'reddedildi' && e.uzatma !== 'reddedildi') await ekle(sahip, 'paketUzamadi', { tarih }, yol, ms);
    if (e.sonGun !== p.sonGun) await ekle(sahip, 'paketUzadi', { tarih }, yol, ms);
  }

  type Davet = { kod: string; oyuncular: (Kisi & { no: number })[] };
  async function davet(rezId: string, e: Davet | null, d: Davet, ms: number) {
    for (const o of d.oyuncular) if (!e?.oyuncular.some((x) => x.telefon === o.telefon)) await planYaz(`davetli_${rezId}_${o.telefon}`, ms);
    const r = await rezler.oku(rezId);
    if (!r || !e) return;
    const an = anYaz(r.gun, r.saat);
    const yol = `/davet-yonet/${rezId}`;
    const var_ = (x: Davet, telefon: string) => x.oyuncular.some((o) => o.telefon === telefon);
    for (const o of d.oyuncular.filter((x) => !var_(e, x.telefon))) await ekle(oyuncu(r.telefon), 'davetKabul', { ad: o.ad, an }, yol, ms);
    for (const o of e.oyuncular.filter((x) => !var_(d, x.telefon))) {
      // Sahibi birini çıkardığında davet kodu yenilenir; kendi ayrılanda aynı kalır.
      if (e.kod !== d.kod) await ekle(oyuncu(o.telefon), 'davetCikarildi', { ad: r.ad, an }, '/rezervasyonlar', ms);
      else await ekle(oyuncu(r.telefon), 'davetAyrildi', { ad: o.ad, tesis: r.tesisAd, an }, yol, ms);
    }
  }

  async function teklif(e: Teklif | null, t: Teklif, ms: number) {
    if (e?.durum === t.durum) return;
    const an = anYaz(t.gun, t.saat);
    const yol = `/teklif/${t.id}`;
    const [gonderen, alan] = [oyuncu(t.gonderen.telefon), oyuncu(t.alan.telefon)];
    if (t.durum === 'bekliyor') await ekle(alan, 'teklifGeldi', { ad: kisaAd(t.gonderen.ad), tesis: t.tesisAd, an, son: sonYaz(t.sonYanit), karsi: t.karsiTeklif }, yol, ms);
    if (t.durum === 'kabul') await ekle(gonderen, 'teklifKabul', { ad: t.alan.ad, tesis: t.tesisAd, kort: t.kortAd, an, onay: (await rezler.oku(t.rezId!))?.kayit === 'bekliyor' }, `/rezervasyon/${t.rezId}`, ms);
    if (t.durum === 'ret') await ekle(gonderen, 'teklifRet', { ad: kisaAd(t.alan.ad), an }, yol, ms);
    if (t.durum === 'geri') await ekle(alan, 'teklifGeri', { ad: kisaAd(t.gonderen.ad), an }, yol, ms);
    if (t.durum === 'dolu') await ekle(gonderen, 'teklifDolu', { ad: kisaAd(t.alan.ad), tesis: t.tesisAd, an, neden: t.doluNedeni && DOLU_METNI[t.doluNedeni].bildirim }, yol, ms);
  }

  async function sikayet(e: Sikayet | null, s: Sikayet, ms: number) {
    if (!e) await ekle('y', 'sikayetGeldi', { ad: s.edilen.ad }, `/yonetim/sikayet/${s.id}`, ms);
    const edilen = oyuncu(s.edilen.telefon);
    if (s.karar && !e?.karar) {
      await ekle(oyuncu(s.sikayetci.telefon), 'sikayetSonuc', { ad: kisaAd(s.edilen.ad) }, '/rakip-bul', ms);
      if (s.karar.tur !== 'gecersiz') await ekle(edilen, s.karar.tur === 'uyari' ? 'oyuncuUyari' : 'profilKapandi', {}, '/oyuncu-profili', ms);
    }
    if (s.acildi && s.acildi !== e?.acildi) await ekle(edilen, 'profilAcildi', {}, '/rakip-bul', ms);
  }

  const macOyunculari = (m: Mac) => (m.taraflar ? m.taraflar.map((k) => k.ad) : [m.sahip.ad, m.rakip]).join(' - ');
  const onayBekleyen = (m: Mac | null, ms: number) => (m && sonucDurumu(m, ms) === 'bekliyor' ? (onaylayan(m) ?? null) : null);
  async function mac(e: Mac | null, m: Mac, ms: number) {
    const yol = `/mac/${m.id}`;
    const oyuncular = macOyunculari(m);
    const skor = skorYazisi(skorHesapla(m.format, m.ilkServis, m.sayilar));
    if (m.yetkili && m.yetkili !== e?.yetkili && m.yetkili !== m.baslatan) await ekle(oyuncu(m.yetkili), 'macYetki', { oyuncular }, yol, ms);
    const bekleyen = onayBekleyen(m, ms);
    // Son sayıyı kendisi giren rakip, sonucu zaten ekranında görür.
    const kendiGirdi = m.yetkili === bekleyen && e?.sayilar !== m.sayilar;
    if (bekleyen && bekleyen !== onayBekleyen(e, ms) && !kendiGirdi) await ekle(oyuncu(bekleyen), 'macOnayBekler', { oyuncular, skor }, yol, ms, `sonuc:${m.id}:${m.sayilar}`);
    if (m.sonuc && m.sonuc !== e?.sonuc) {
      const yanitlayan = onaylayan(m);
      const digeri = m.taraflar?.find((k) => k.telefon !== yanitlayan)?.telefon ?? m.sahip.telefon;
      const ad = m.taraflar?.find((k) => k.telefon === yanitlayan)?.ad ?? m.rakip;
      await ekle(oyuncu(digeri), m.sonuc === 'onaylandi' ? 'macOnaylandi' : 'macItiraz', { skor, ad }, yol, ms);
    }
  }

  const kayitlari = async (turnuvaId: string) => (await basvurular.hepsi({ turnuvaId })).filter((b) => b.turnuvaId === turnuvaId);
  const turnuvaMaclari = async (id: string) => {
    if (depo.turnuvaMaclari) return depo.turnuvaMaclari(id);
    const adet = Number((await depo.oku(`tmac_${id}_adet`)) ?? 0);
    return (await Promise.all(Array.from({ length: adet }, (_, i) => json<TurnuvaMaci>(`tmac_${id}-${i + 1}`)))).filter((m) => m !== null);
  };
  const macAni = (m: TurnuvaMaci) => (m.yer ? anYaz(m.yer.gun, m.yer.saat) : undefined);
  const sirali = (l: TurnuvaMaci[]) => l.filter((m) => m.yer && !m.sonuc).sort((a, b) => macBasi(a)! - macBasi(b)!);

  async function turnuva(e: Turnuva | null, t: Turnuva, ms: number) {
    const yayimlandi = t.program === 'yayinda' && e?.program !== 'yayinda';
    const iptal = t.iptal && !e?.iptal;
    const uzadi = !yayimlandi && !iptal && e?.program === 'yayinda' && e.bit !== t.bit;
    if (!yayimlandi && !iptal && !uzadi) return;
    const kayitlar = await kayitlari(t.id);
    if (uzadi) {
      for (const b of kayitlar.filter((x) => x.durum === 'onayli')) await ekle(oyuncu(b.telefon), 'turnuvaUzadi', { turnuva: t.ad, tarih: gunParcala(t.bit).kisaTarih }, `/turnuva/${t.id}`, ms);
      return;
    }
    if (iptal) {
      const tesis = await tesisAdi(t.tesisId);
      for (const b of kayitlar.filter(etkin)) await ekle(oyuncu(b.telefon), 'turnuvaIptal', { turnuva: t.ad, tesis }, `/turnuva/${t.id}`, ms);
      return;
    }
    const liste = await turnuvaMaclari(t.id);
    await planYaz(`turnuva_${t.id}`, ms);
    for (const b of kayitlar.filter((x) => x.durum === 'onayli')) {
      const ilk = sirali(liste.filter((m) => yani(m, b.id) !== null))[0];
      const rakip = ilk && kayitlar.find((x) => x.id === ilk.oyuncular[1 - yani(ilk, b.id)!])?.ad;
      await ekle(oyuncu(b.telefon), 'programYayin', { turnuva: t.ad, ...(rakip ? { mac: { an: macAni(ilk)!, rakip } } : {}) }, rakip ? `/turnuva-maci/${ilk.id}` : `/turnuva-program/${t.id}`, ms);
    }
  }

  async function basvuru(e: Basvuru | null, b: Basvuru, ms: number) {
    const t = await turnuvalar.oku(b.turnuvaId);
    if (!t || (e?.durum === b.durum && e.kategoriId === b.kategoriId)) return;
    const p = { turnuva: t.ad, kategori: t.kategoriler.find((k) => k.id === b.kategoriId)?.ad ?? '' };
    const yol = `/turnuva/${t.id}`;
    const sahip = oyuncu(b.telefon);
    if (b.durum === 'bekliyor') await ekle(`t_${t.tesisId}`, 'turnuvaKaydi', { ad: b.ad, ...p }, `/panel/turnuva/basvuru/${b.id}?turnuva=${t.id}`, ms);
    if (b.durum === 'onayli') await ekle(sahip, 'kayitOnay', p, yol, ms);
    if (b.durum === 'yedek') await ekle(sahip, 'kayitYedek', p, yol, ms);
    if (b.durum === 'reddedildi') await ekle(sahip, 'kayitRet', p, yol, ms);
    if (b.durum === 'cekildi') {
      if (b.cikaran === 'tesis') await ekle(sahip, 'kayitSon', p, yol, ms);
      else await ekle(`t_${t.tesisId}`, 'turnuvaCekildi', { ad: b.ad, turnuva: t.ad }, `/panel/turnuva${t.program ? '/program' : ''}/${t.id}`, ms);
    }
  }

  /** Bir turnuvanın aynı işlemde değişen maçları. */
  async function turnuvaMaci(turnuvaId: string, degisen: { e: TurnuvaMaci | null; m: TurnuvaMaci }[], ms: number) {
    const t = await turnuvalar.oku(turnuvaId);
    for (const { e, m } of degisen) if (m.yer && (e?.yer?.gun !== m.yer.gun || e.yer.saat !== m.yer.saat)) await planYaz(`tmac_${m.id}`, ms);
    // Taslağı yalnızca tesis görür.
    if (t?.program !== 'yayinda' || t.iptal) return;
    const kayitlar = await kayitlari(turnuvaId);
    const kisi = (id: string | null) => kayitlar.find((b) => b.id === id);
    const elemede = new Set<string>();
    for (const { e, m } of degisen) {
      const yol = `/turnuva-maci/${m.id}`;
      const an = macAni(m);
      const oyuncular = m.oyuncular.map((o) => kisi(o)?.ad ?? '').join(' - ');
      if (m.yer && m.degisiklik?.kendisi && JSON.stringify(m.degisiklik) !== JSON.stringify(e?.degisiklik)) await ekle(`t_${t.tesisId}`, 'macErtelendi', { oyuncular, an: an!, kort: m.yer.kortAd }, `/panel/turnuva/mac/${m.id}`, ms);
      for (const yan of [0, 1] as const) {
        const b = kisi(m.oyuncular[yan]);
        const digeri = kisi(m.oyuncular[1 - yan]);
        if (!b || b.durum === 'cekildi') continue;
        const hedef = oyuncu(b.telefon);
        if (!e) {
          if (elemede.has(b.id)) continue;
          elemede.add(b.id);
          await ekle(hedef, 'eleme', { turnuva: t.ad, tur: turAdi(m.tur), rakip: digeri?.ad, an }, yol, ms);
          continue;
        }
        if (m.sonuc) {
          if (JSON.stringify(m.sonuc) !== JSON.stringify(e.sonuc)) await ekle(hedef, 'macSonuc', { oyuncular, skor: turnuvaSkoru(m.sonuc) }, yol, ms);
          continue;
        }
        // Yedekten gelen oyuncu bütün maçları için tek bildirim, kayıt onayını alır.
        if (!digeri || (m.tur === 0 && e.oyuncular[yan] !== b.id)) continue;
        const onceki = e.oyuncular[1 - yan];
        const yeriDegisti = JSON.stringify(e.yer) !== JSON.stringify(m.yer);
        if (e.oyuncular[yan] === b.id && onceki && onceki !== digeri.id) await ekle(hedef, 'rakipDegisti', { turnuva: t.ad, rakip: digeri.ad, an }, yol, ms);
        else if (m.yer && (!e.yer || e.oyuncular[yan] !== b.id)) await ekle(hedef, 'macBelirlendi', { rakip: digeri.ad, an: an!, kort: m.yer.kortAd }, yol, ms);
        else if (m.yer && yeriDegisti) {
          if (!(m.degisiklik?.kendisi && m.degisiklik.kim === b.id)) await ekle(hedef, 'macSaati', { rakip: digeri.ad, an: an!, kort: m.yer.kortAd }, yol, ms);
        } else if (!m.yer && yeriDegisti) {
          await ekle(hedef, 'macSaatsiz', { rakip: digeri.ad, nedeniyle: Object.values(NEDENIYLE).find((n) => m.degisiklik?.aciklama?.includes(n)) }, yol, ms);
        }
      }
    }
  }

  async function tesis(e: TesisSahipligi | null, k: TesisSahipligi, ms: number) {
    const [onceki, durum] = [e?.dogrulama?.durum, k.dogrulama?.durum];
    if (onceki === durum) return;
    const t = await tesisler().tesis(k.id);
    if (!t) return;
    const yol = `/yonetim/tesis/${k.id}`;
    if (durum === 'bekliyor') await (e ? ekle('y', 'yenidenIncele', { tesis: t.ad }, yol, ms) : ekle('y', 'incele', { tesis: t.ad, semt: t.semt }, yol, ms));
    if (durum === 'onayli') await ekle(`t_${k.id}`, 'tesisYayin', { tesis: t.ad }, '/panel', ms);
    if (durum === 'duzeltme') await ekle(`t_${k.id}`, 'tesisDuzeltme', { tesis: t.ad }, '/panel', ms);
  }

  async function bosalaniBildir(ms: number) {
    for (const t of await bosalanlar()) {
      const yol = `/tesis/${t.tesisId}?kort=${t.kortId}&gun=${t.gun}&saat=${t.saat}`;
      await ekle(oyuncu(t.telefon), 'saatBosaldi', { tesis: t.tesisAd, kort: t.kortAd, an: anYaz(t.gun, t.saat) }, yol, ms);
    }
  }

  async function uret(degisenler: Map<string, Degisim>, ms: number) {
    const tmaclar = new Map<string, { e: TurnuvaMaci | null; m: TurnuvaMaci }[]>();
    for (const [anahtar, { eski, yeni }] of degisenler) {
      if (eski === yeni) continue;
      const [tur, no] = [anahtar.slice(0, anahtar.indexOf('_')), anahtar.slice(anahtar.indexOf('_') + 1)];
      const [e, y] = [JSON.parse(eski ?? 'null'), JSON.parse(yeni)];
      if (tur === 'rez2') await rezervasyon(e, y, ms);
      if (tur === 'paket') await paket(e, y, ms);
      if (tur === 'davet') await davet(no, e, y, ms);
      if (tur === 'teklif') await teklif(e, y, ms);
      if (tur === 'sikayet') await sikayet(e, y, ms);
      if (tur === 'mac') await mac(e, y, ms);
      if (tur === 'turnuva') await turnuva(e, y, ms);
      if (tur === 'turnuvakayit') await basvuru(e, y, ms);
      if (tur === 'tesis') await tesis(e, y, ms);
      if (tur === 'tmac') {
        // Silinen taslağın numarası yeniden kullanılmış olabilir.
        const ayni = e && (['kategoriId', 'tur', 'grup', 'sira'] as const).every((a) => e[a] === y[a]);
        tmaclar.set(y.turnuvaId, [...(tmaclar.get(y.turnuvaId) ?? []), { e: ayni ? e : null, m: y }]);
      }
      if (tur === 'dersnotu' && (y as AntrenorNotu).paylasildi && !(e as AntrenorNotu | null)?.paylasildi) {
        const r = await rezler.oku(no);
        if (r?.ders) await ekle(oyuncu(r.telefon), 'dersNot', { antrenor: r.ders.antrenorAd, gun: gunParcala(r.gun).uzun }, `/rezervasyon/${no}`, ms);
      }
      if (tur === 'hocalar') {
        const onceki: AntrenorKaydi[] = e ?? ORNEK_TESISLER.find((x) => x.id === no)?.antrenorler ?? [];
        const yeniler = (y as AntrenorKaydi[]).filter((h) => !onceki.some((o) => o.telefon === h.telefon));
        if (yeniler.length > 0) for (const h of yeniler) await ekle(`a_${h.telefon}`, 'hocaEklendi', { tesis: await tesisAdi(no) }, `/antrenor/saatler/${no}`, ms);
      }
    }
    for (const [id, liste] of tmaclar) await turnuvaMaci(id, liste, ms);
    // Skor, davet ve teklif değişikliği kortların doluluğunu etkilemez.
    if ([...degisenler.keys()].some((k) => !/^(mac|davet|teklif|sikayet)_/.test(k))) await bosalaniBildir(ms);
  }

  /** Saati gelmiş hatırlatmaları kutuya ekler. Sunucuda zamanlanmış iş olarak çalışacaktır. */
  async function hatirlat(hedef: string) {
    const ms = simdi();
    const [tur, no] = [hedef[0], hedef.slice(2)];
    const geldi = (zaman: number, plan = 0) => zaman <= ms && zaman > plan && ms - zaman < SAKLAMA_GUN * 24 * SAAT_MS;
    const kayitlar = tur === 'o' ? await rezler.hepsi({ kisi: no }) : tur === 't' ? await rezler.hepsi({ tesisId: no }) : [];
    if (tur === 'o') {
      // Yanıt süresi dolan talebin saati, bir işlem yapılmadan da boşalır.
      await bosalaniBildir(ms);
      for (const r of kayitlar.filter((x) => x.telefon === no)) {
        const bas = baslangicMs(r.gun, r.saat);
        const yol = `/rezervasyon/${r.id}`;
        if (durumu(r, ms) === 'suresi-doldu' && geldi(r.sonYanit!)) await ekle(hedef, 'rezSure', { tesis: r.tesisAd, an: anYaz(r.gun, r.saat) }, yol, r.sonYanit!, `sure:${r.id}`);
        if (r.kayit !== 'onayli') continue;
        const plan = await planOku(`rez2_${r.id}`);
        const son = bas - (r.iptalSaat ?? 0) * SAAT_MS;
        const zaman = hatirlatmaZamani(r.ders ? son - 3 * SAAT_MS : bas - 2 * SAAT_MS);
        if (!geldi(zaman, plan)) continue;
        if (r.ders) await ekle(hedef, 'dersHatirlat', { an: anYaz(r.gun, r.saat), antrenor: r.ders.antrenorAd, son: sonYaz(son) }, yol, zaman, `rez:${r.id}`);
        else await ekle(hedef, 'rezHatirlat', { tesis: r.tesisAd, kort: r.kortAd, saat: saatYaz(r.saat), yarin: zaman < baslangicMs(r.gun, 0) }, yol, zaman, `rez:${r.id}`);
      }
      for (const r of kayitlar.filter((x) => x.telefon !== no && (x.kayit === 'onayli' || durumu(x, ms) === 'suresi-doldu'))) {
        if (!(await davetliler(depo)(r.id)).some((d) => d.telefon === no)) continue;
        const yol = `/davet/${r.id}`;
        if (r.kayit !== 'onayli') {
          if (geldi(r.sonYanit!)) await ekle(hedef, 'davetRet', { tesis: r.tesisAd, an: anYaz(r.gun, r.saat) }, yol, r.sonYanit!, `sure:${r.id}`);
          continue;
        }
        const zaman = hatirlatmaZamani(baslangicMs(r.gun, r.saat) - 2 * SAAT_MS);
        const plan = Math.max(await planOku(`rez2_${r.id}`), await planOku(`davetli_${r.id}_${no}`));
        if (geldi(zaman, plan)) await ekle(hedef, 'rezHatirlat', { tesis: r.tesisAd, kort: r.kortAd, saat: saatYaz(r.saat), yarin: zaman < baslangicMs(r.gun, 0) }, yol, zaman, `rez:${r.id}`);
      }
      for (const t of (await teklifler.hepsi({ kisi: no })).filter((x) => x.gonderen.telefon === no && teklifDurumu(x, ms) === 'suresi-doldu')) {
        if (geldi(t.sonYanit)) await ekle(hedef, 'teklifSure', { ad: kisaAd(t.alan.ad), an: anYaz(t.gun, t.saat) }, `/teklif/${t.id}`, t.sonYanit, `teklif:${t.id}`);
      }
      for (const p of (await paketler.hepsi({ kisi: no })).filter((x) => x.telefon === no && x.sonGun)) {
        const ozet = { paket: p, sayim: say(p, kayitlar) };
        if (paketDurumu(ozet, ms) !== 'aktif') continue;
        const plan = await planOku(`paket_${p.id}`);
        for (const once of PAKET_HATIRLATMA_GUN) {
          const zaman = baslangicMs(gunEkle(p.sonGun!, -once), 10);
          if (geldi(zaman, plan)) await ekle(hedef, 'paketHatirlat', { kalan: ozet.sayim.kalan, tarih: gunParcala(p.sonGun!).kisaTarih }, `/paket/${p.id}`, zaman, `paket:${p.id}:${p.sonGun}:${once}`);
        }
      }
      for (const m of (await maclar.hepsi({ kisi: no })).filter((x) => onayBekleyen(x, ms) === no)) {
        const zaman = hatirlatmaZamani(m.sureSonu + (ONAY_SURESI_SAAT - 12) * SAAT_MS);
        if (geldi(zaman)) await ekle(hedef, 'macSon12', { oyuncular: macOyunculari(m) }, `/mac/${m.id}`, zaman, `son12:${m.id}`);
      }
      for (const b of (await basvurular.hepsi({ kisi: no })).filter((x) => x.telefon === no && x.durum === 'onayli')) {
        const t = await turnuvalar.oku(b.turnuvaId);
        if (t?.program !== 'yayinda' || t.iptal) continue;
        const kisiler = await kayitlari(t.id);
        for (const m of sirali(await turnuvaMaclari(t.id)).filter((x) => yani(x, b.id) !== null)) {
          const bas = macBasi(m)!;
          const rakip = kisiler.find((x) => x.id === m.oyuncular[1 - yani(m, b.id)!])?.ad;
          if (!rakip) continue;
          const plan = Math.max(await planOku(`tmac_${m.id}`), await planOku(`turnuva_${t.id}`));
          const yol = `/turnuva-maci/${m.id}`;
          const yarin = birGunOnce(bas);
          const yakin = hatirlatmaZamani(bas - 2 * SAAT_MS);
          const ayniGun = yakin >= baslangicMs(m.yer!.gun, 0);
          const p = { an: macAni(m)!, kort: m.yer!.kortAd, rakip, gelis: saatDakika(bas - t.varisDakika * DAKIKA_MS) };
          // Sabah maçının ikinci hatırlatması da önceki akşama kalır; ilki gönderildiyse yinelenmez.
          const aksam = geldi(yarin, plan) ? yarin : !ayniGun && geldi(yakin, plan) ? yakin : null;
          if (aksam !== null) await ekle(hedef, 'macYarin', p, yol, aksam, `yarin:${m.id}:${bas}`);
          if (ayniGun && geldi(yakin, plan)) await ekle(hedef, 'macHatirlat', { rakip, saat: saatYaz(m.yer!.saat), kort: m.yer!.kortAd }, yol, yakin, `yakin:${m.id}:${bas}`);
        }
      }
    }
    if (tur === 't') {
      const kendi = kayitlar.filter((r) => r.tesisId === no);
      for (const r of kendi.filter((x) => x.kayit === 'bekliyor' && x.sonYanit)) {
        const zaman = await planOku(`talepuyari_${r.id}`);
        if (geldi(zaman)) await ekle(hedef, 'talepSure', { ad: r.ad, an: anYaz(r.gun, r.saat), son: sonYaz(r.sonYanit!) }, `/panel/rezervasyon/${r.id}`, zaman, `sure:${r.id}`);
      }
      const bekleyen = kendi.filter((r) => katilimBekler(r, ms));
      const kapanis = bekleyen.length > 0 ? (await tesisler().tesis(no))?.kapanis : undefined;
      for (const gun of kapanis ? new Set(bekleyen.map((r) => r.gun)) : []) {
        const zaman = baslangicMs(gun, kapanis!);
        if (geldi(zaman)) await ekle(hedef, 'katilimlar', { sayi: bekleyen.filter((r) => r.gun === gun).length }, '/panel/dersler', zaman, `katilim:${gun}`);
      }
    }
    if (tur === 'a') {
      const gunler = new Map<Gun, Rezervasyon[]>();
      for (const r of (await hocaDersleri(no)).filter((x) => x.kayit === 'onayli').sort((a, b) => a.saat - b.saat)) {
        const bitis = baslangicMs(r.gun, bitisi(r));
        if (katilimBekler(r, ms) && geldi(bitis)) await ekle(hedef, 'hocaKatilim', { ad: r.ad, saat: saatYaz(r.saat) }, `/antrenor/ders/${r.id}`, bitis, `katilim:${r.id}`);
        gunler.set(r.gun, [...(gunler.get(r.gun) ?? []), r]);
      }
      for (const [gun, liste] of gunler) {
        const zaman = oncekiAksam(gun);
        const bilinen: Rezervasyon[] = [];
        for (const r of liste) if (geldi(zaman, await planOku(`rez2_${r.id}`))) bilinen.push(r);
        if (bilinen.length > 0) await ekle(hedef, 'hocaGun', { sayi: bilinen.length, saat: saatYaz(bilinen[0].saat), ad: bilinen[0].ad, kort: bilinen[0].kortAd }, '/antrenor', zaman, `gun:${gun}`);
      }
    }
  }

  const ayarAnahtari = (telefon: string) => `bilayar_${telefon}`;
  const ayar = async (telefon: string): Promise<BildirimAyari> => (await json<BildirimAyari>(ayarAnahtari(telefon))) ?? { izin: null, kapali: [] };
  const ayarYaz = (telefon: string, degisen: (a: BildirimAyari) => Partial<BildirimAyari>) =>
    sirayla(async () => {
      const a = await ayar(telefon);
      await depo.yaz(ayarAnahtari(telefon), JSON.stringify({ ...a, ...degisen(a) }));
    });

  const servis: BildirimServisi = {
    liste: (hedef) =>
      sirayla(async () => {
        await hatirlat(hedef);
        const ms = simdi();
        return (await kutu(hedef).hepsi())
          .filter((b) => b.zaman <= ms && ms - b.zaman < SAKLAMA_GUN * 24 * SAAT_MS)
          .reverse()
          .sort((a, b) => b.zaman - a.zaman)
          .map(({ tekil: _, ...b }) => b);
      }),
    okundu: (hedef, id) =>
      sirayla(async () => {
        const b = await kutu(hedef).oku(id);
        if (b && !b.okundu) await kutu(hedef).yaz({ ...b, okundu: true });
      }),
    hepsiOkundu: (hedef) =>
      sirayla(async () => {
        for (const b of await kutu(hedef).hepsi()) if (!b.okundu) await kutu(hedef).yaz({ ...b, okundu: true });
      }),
    ayar,
    izinYaz: (telefon, izin) => ayarYaz(telefon, () => ({ izin })),
    iletisimYaz: (telefon, onay) => ayarYaz(telefon, () => ({ iletisim: { onay, zaman: simdi() } })),
    grupYaz: (telefon, grup, acik) => ayarYaz(telefon, ({ kapali }) => ({ kapali: acik ? kapali.filter((g) => g !== grup) : [...new Set([...kapali, grup])] })),
  };
  return {
    servis,
    uret,
    hatirlat,
    bosalaniBildir,
    /** Bildirimler, işlem tamamlandıktan sonra sıradaki iş olarak üretilir. */
    islendi(degisenler: Map<string, Degisim>, bitti: () => void) {
      const ms = simdi();
      sirayla(async () => {
        bitti();
        await uret(degisenler, ms);
      }).catch(() => {}); // Bildirim üretilemezse işlemin kendisi etkilenmez.
    },
  };
}
