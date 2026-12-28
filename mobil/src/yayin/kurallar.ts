import { SILINEN_AD } from '@/giris/hesap';
import { acikSetler, formatAdi, macDurumu, macSaati, skorHesapla, sonucDurumu, type Mac } from '@/mac/kurallar';
import { galip } from '@/mac/sirali';
import { kisaAd, profilAcik, profilIli, seviyeAdi, type ProfilBilgisi } from '@/rakip/kurallar';
import { RAKIP_GIZLI } from '@/rakip/paylasim';
import { gunParcala, saatYaz, trSimdi } from '@/tesis/saat';
import type { Gun, Tesis } from '@/tesis/tipler';
import { TURNUVA_DURUM_ADI, kategoriEtiketi, tarihYaz, turnuvaDurumu, type Basvuru, type Turnuva, type TurnuvaDurumu } from '@/turnuva/kurallar';
import { cikanSayisi, grupTablosu, macAdi, macBasi, macBicimi, macSuresi, turAdi, GRUP_HARFI, type TurnuvaMaci } from '@/turnuva/maclar';

const SAAT_MS = 3_600_000;
/** Sonuçlanan maç listede bu süre boyunca gösterilir. */
export const YAYIN_GUN = 7;
/** Sona eren turnuva listede bu süre boyunca gösterilir. */
export const TURNUVA_YAYIN_GUN = 30;
export const EN_COK_YAYIN = 60;

export type YayinDurumu = 'devam' | 'bitti' | 'sirada' | 'bekliyor';
export const YAYIN_DURUM_ADI: Record<YayinDurumu, string> = { devam: 'Oynanıyor', bitti: 'Sona erdi', sirada: 'Oynanacak', bekliyor: 'Sonuç bekleniyor' };

/** Web sitesinde ve uygulamada herkese açık gösterilen maç; numara ve tam ad bulunmaz. */
export type YayinMaci = {
  id: string;
  durum: YayinDurumu;
  oyuncular: [string, string];
  /** Skorunu kendisi yayınlayan ve profili açık olan oyuncunun profil numarası. */
  profiller?: [string | null, string | null];
  setler: [number, number][];
  /** Yalnızca sayı sayı takip edilen ve süren maçta. */
  puan: [string, string] | null;
  servis: 0 | 1 | null;
  kazanan: 0 | 1 | null;
  /** "9'luk set", "Final" */
  bicim: string;
  yer: string;
  gun: Gun;
  tarih: string;
  saat: string;
  /** Hükmen sonuç veya rakibin onayı. */
  not: string;
  turnuva?: { id: string; ad: string };
};
/** Web sitesinde herkese gösterilen profil; oynadığı ilçeler ve uygun olduğu zamanlar yalnızca uygulamada, diğer oyunculara gösterilir. */
export type YayinProfili = { no: string; ad: string; seviye: string; sehir: string; tanitim: string };
export type YayinTurnuvasi = { id: string; ad: string; tesisAd: string; sehir: string; tarih: string; durum: TurnuvaDurumu; durumAd: string; kategoriler: string[] };
export type YayinGrubu = { ad: string; tablo: { ad: string; oynanan: number; galibiyet: number; oyunFarki: number; cikar: boolean }[]; maclar: YayinMaci[] };
export type YayinTurnuvaAyrintisi = YayinTurnuvasi & { kategoriSonuclari: { ad: string; gruplar: YayinGrubu[]; eleme: { ad: string; maclar: YayinMaci[] }[] }[] };
export type YayinListesi = { zaman: number; maclar: YayinMaci[]; turnuvalar: YayinTurnuvasi[] };

const yayinAdi = (ad: string) => (ad === SILINEN_AD ? 'Oyuncu' : kisaAd(ad));

/** Maçta oynayan kişilerin numaraları; rakip uygulamada belirlenmediyse boştur. */
export const oynayanlar = (m: Pick<Mac, 'taraflar' | 'sahip' | 'rakipTelefon'>): [string | undefined, string | undefined] =>
  m.taraflar ? [m.taraflar[0].telefon, m.taraflar[1].telefon] : [m.sahip.telefon, m.rakipTelefon];

/** Yalnızca yayına izin veren oyuncunun adı yazılır; hiçbiri izin vermediyse maç yayınlanmaz. */
export function yayinMaci(m: Mac, ms: number, profilNo: (telefon: string) => string | null = () => null): YayinMaci | null {
  const numaralar = oynayanlar(m);
  const izin = numaralar.map((t) => Boolean(t && m.yayin?.includes(t)));
  if (!izin.some(Boolean)) return null;
  const durum = macDurumu(m, ms);
  const sonuc = sonucDurumu(m, ms);
  if (sonuc === 'itiraz' || (durum !== 'devam' && m.sayilar === '')) return null;
  if (durum !== 'devam' && ms > m.sureSonu + YAYIN_GUN * 24 * SAAT_MS) return null;
  const skor = skorHesapla(m.format, m.ilkServis, m.sayilar);
  const adlar = m.taraflar ? m.taraflar.map((k) => k.ad) : [m.sahip.ad, m.rakip];
  const devam = durum === 'devam';
  const profiller = numaralar.map((t, i) => (t && izin[i] ? profilNo(t) : null)) as [string | null, string | null];
  return {
    id: m.id, durum: devam ? 'devam' : 'bitti',
    oyuncular: adlar.map((ad, i) => (izin[i] ? yayinAdi(ad) : RAKIP_GIZLI)) as [string, string],
    ...(profiller.some(Boolean) ? { profiller } : {}),
    setler: acikSetler(skor), puan: devam ? skor.puan : null, servis: devam ? skor.servis : null, kazanan: devam ? null : galip(m),
    bicim: formatAdi(m.format),
    // Serbest maçın yerini oyuncu kendisi yazar; ev adresi olabileceği için yayınlanmaz.
    yer: m.basladi === undefined ? [m.yer.tesisAd, m.yer.kortAd].filter(Boolean).join(', ') : 'Serbest maç',
    gun: m.yer.gun, tarih: gunParcala(m.yer.gun).kisaTarih, saat: macSaati(m),
    not: devam ? '' : sonuc === 'onaylandi' ? 'Rakip onayladı' : 'Rakip onayı yok',
  };
}

export const yayinProfili = (p: ProfilBilgisi & { id: string; ad: string; yonetim?: Parameters<typeof profilAcik>[0]['yonetim'] }): YayinProfili | null =>
  profilAcik(p) ? { no: p.id, ad: yayinAdi(p.ad), seviye: seviyeAdi(p.seviye), sehir: profilIli(p), tanitim: p.tanitim } : null;

/** Tesisin yayınlamayı seçtiği, iptal edilmemiş turnuva. */
export const turnuvaYayinda = (t: Turnuva, tesis: Pick<Tesis, 'yayinda'> | null) => Boolean(t.webde && !t.iptal && tesis && tesis.yayinda !== false);

export function yayinTurnuvasi(t: Turnuva, tesis: Pick<Tesis, 'ad' | 'sehir'>, maclar: TurnuvaMaci[], ms: number): YayinTurnuvasi {
  const durum = turnuvaDurumu(t, ms, maclar);
  return { id: t.id, ad: t.ad, tesisAd: tesis.ad, sehir: tesis.sehir, tarih: tarihYaz(t), durum, durumAd: TURNUVA_DURUM_ADI[durum], kategoriler: t.kategoriler.map((k) => k.ad) };
}

const HUKMEN = 'Hükmen';
export function yayinTurnuvaMaci(t: Turnuva, tesis: Pick<Tesis, 'ad'>, m: TurnuvaMaci, kayitlar: Pick<Basvuru, 'id' | 'ad'>[], ms: number): YayinMaci {
  const bas = macBasi(m);
  const durum: YayinDurumu = m.sonuc ? 'bitti' : bas === null || ms < bas ? 'sirada' : ms < bas + macSuresi(t, m) * SAAT_MS ? 'devam' : 'bekliyor';
  const kategori = t.kategoriler.find((k) => k.id === m.kategoriId)?.ad ?? '';
  return {
    id: m.id, durum,
    oyuncular: m.oyuncular.map((id) => { const b = kayitlar.find((k) => k.id === id); return b ? yayinAdi(b.ad) : 'Belirlenecek'; }) as [string, string],
    setler: m.sonuc?.setler ?? [], puan: null, servis: null, kazanan: m.sonuc?.kazanan ?? null,
    bicim: `${kategoriEtiketi(kategori)}, ${m.tur === 0 ? macAdi(m) : turAdi(m.tur)}`,
    yer: [tesis.ad, m.yer?.kortAd].filter(Boolean).join(', '),
    gun: m.yer?.gun ?? t.bas, tarih: m.yer ? gunParcala(m.yer.gun).kisaTarih : 'Tarih belirlenecek', saat: m.yer ? saatYaz(m.yer.saat) : '',
    not: m.sonuc?.hukmen ? HUKMEN : '',
    turnuva: { id: t.id, ad: t.ad },
  };
}

/** Program yayımlanana kadar maç ve oyuncu bilgisi bulunmaz. */
export function yayinAyrintisi(t: Turnuva, tesis: Pick<Tesis, 'ad' | 'sehir'>, maclar: TurnuvaMaci[], kayitlar: Basvuru[], ms: number): YayinTurnuvaAyrintisi {
  const acik = t.program === 'yayinda' ? maclar : [];
  const cekilen = kayitlar.filter((b) => b.durum === 'cekildi').map((b) => b.id);
  const goster = (liste: TurnuvaMaci[]) => [...liste].sort((a, b) => (macBasi(a) ?? Infinity) - (macBasi(b) ?? Infinity) || a.sira - b.sira).map((m) => yayinTurnuvaMaci(t, tesis, m, kayitlar, ms));
  return {
    ...yayinTurnuvasi(t, tesis, acik, ms),
    kategoriSonuclari: t.kategoriler.map((k) => {
      const kendi = acik.filter((m) => m.kategoriId === k.id);
      const grupMaclari = kendi.filter((m) => m.tur === 0);
      const grup = Math.max(-1, ...grupMaclari.map((m) => m.grup)) + 1;
      return {
        ad: kategoriEtiketi(k.ad),
        gruplar: Array.from({ length: grup }, (_, g) => {
          const buGrup = grupMaclari.filter((m) => m.grup === g);
          return {
            ad: `${GRUP_HARFI[g]} grubu`,
            tablo: grupTablosu(buGrup, cekilen).map((x, i) => ({ ad: yayinAdi(kayitlar.find((b) => b.id === x.id)?.ad ?? SILINEN_AD), oynanan: x.oynanan, galibiyet: x.galibiyet, oyunFarki: x.oyunFarki, cikar: i < cikanSayisi(t, grup) && !cekilen.includes(x.id) })),
            maclar: goster(buGrup),
          };
        }),
        eleme: [16, 8, 4, 2].filter((tur) => kendi.some((m) => m.tur === tur)).map((tur) => ({ ad: turAdi(tur), maclar: goster(kendi.filter((m) => m.tur === tur)) })),
      };
    }).filter((k) => k.gruplar.length + k.eleme.length > 0),
  };
}

/** Listede oynanan maçlar, sonra bugün oynanacaklar, sonra yeniden eskiye sonuçlar yer alır. */
export function yayinSirala(maclar: YayinMaci[], ms: number): YayinMaci[] {
  const bugun = trSimdi(ms).gun;
  const sira = { devam: 0, bekliyor: 1, sirada: 2, bitti: 3 };
  const an = (m: YayinMaci) => `${m.gun} ${m.saat}`;
  return maclar
    .filter((m) => m.durum === 'devam' || m.durum === 'bitti' || m.gun === bugun)
    .sort((a, b) => sira[a.durum] - sira[b.durum] || (a.durum === 'sirada' ? 1 : -1) * an(a).localeCompare(an(b)))
    .slice(0, EN_COK_YAYIN);
}
