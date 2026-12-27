import { acikSetler, formatAdi, skorHesapla, sonucDurumu, type Format, type Mac } from '@/mac/kurallar';
import { galip } from '@/mac/sirali';
import { gunParcala } from '@/tesis/saat';
import type { Gun } from '@/tesis/tipler';
import { macAdi, macBicimi, turAdi, type TurnuvaMaci } from '@/turnuva/maclar';
import { kategoriEtiketi, type Basvuru, type Turnuva } from '@/turnuva/kurallar';

export type MacSonucu = 'galibiyet' | 'maglubiyet' | 'berabere';
export const SONUC_YAZISI: Record<MacSonucu, string> = { galibiyet: 'Kazandı', maglubiyet: 'Kaybetti', berabere: 'Berabere' };

/** Maçın tek oyuncu açısından özeti; setlerde önce o oyuncunun skoru yazılır. */
export type MacOzeti = { id: string; gun: Gun; saat: number; tesisAd: string; format: Format; setler: [number, number][]; sonuc: MacSonucu; /** Sonucu rakip onayladı; turnuvada tesis kaydetti. */ onayli: boolean; turnuva?: { id: string; ad: string; /** "A grubu", "Final" */ asama: string } };
export type PaylasilanMac = MacOzeti & { /** Rakibin adını yalnızca kendi oyuncu profili açıksa görürüz. */ rakip: string | null };
export type PaylasilabilirMac = MacOzeti & { rakip: string; paylasildi: boolean };

export const EN_COK_PAYLASIM = 50;
export const RAKIP_GIZLI = 'Rakip oyuncu';

/** Bitmemiş, itiraz edilmiş veya kişinin oynamadığı maç paylaşılamaz. */
export function macOzeti(m: Mac, telefon: string, ms: number): { ozet: MacOzeti; rakip: { telefon?: string; ad: string } } | null {
  const taraflar = m.taraflar ?? [m.sahip, { telefon: m.rakipTelefon, ad: m.rakip }];
  const ben = taraflar.findIndex((k) => k.telefon === telefon);
  const durum = sonucDurumu(m, ms);
  if (ben < 0 || durum === null || durum === 'itiraz') return null;
  const skor = skorHesapla(m.format, m.ilkServis, m.sayilar);
  const kazanan = galip(m);
  return {
    ozet: {
      id: m.id, gun: m.yer.gun, saat: m.yer.saat, tesisAd: m.yer.tesisAd, format: m.format,
      setler: acikSetler(skor).map((x) => [x[ben], x[1 - ben]]),
      sonuc: kazanan === null ? 'berabere' : kazanan === ben ? 'galibiyet' : 'maglubiyet',
      onayli: durum === 'onaylandi',
    },
    rakip: taraflar[1 - ben],
  };
}

/** Programı yayımlanmış turnuvada oynanıp sonuçlanan maç ve iki oyuncusunun kaydı. */
export type OynananTurnuvaMaci = { mac: TurnuvaMaci; turnuva: Turnuva; tesisAd: string; taraflar: [Basvuru, Basvuru] };
/** Hükmen sonuçlanan maçın skoru oynanarak alınmadığı için özet çıkarılmaz. */
export function turnuvaMaciOzeti({ mac: m, turnuva: t, tesisAd, taraflar }: OynananTurnuvaMaci, telefon: string): { ozet: MacOzeti; rakip: { telefon?: string; ad: string } } | null {
  const ben = taraflar.findIndex((k) => k.telefon === telefon);
  if (ben < 0 || !m.sonuc || m.sonuc.hukmen || m.sonuc.kazanan === null || !m.yer) return null;
  return {
    ozet: {
      id: m.id, gun: m.yer.gun, saat: m.yer.saat, tesisAd, format: macBicimi(t, m),
      setler: m.sonuc.setler.map((x) => [x[ben], x[1 - ben]]),
      sonuc: m.sonuc.kazanan === ben ? 'galibiyet' : 'maglubiyet',
      onayli: true,
      turnuva: { id: t.id, ad: t.ad, asama: m.tur === 0 ? macAdi(m) : turAdi(m.tur) },
    },
    rakip: taraflar[1 - ben],
  };
}

export type Derece = 'sampiyon' | 'finalist' | 'yari-finalist';
export const DERECE_ADI: Record<Derece, string> = { sampiyon: 'Şampiyon', finalist: 'Finalist', 'yari-finalist': 'Yarı finalist' };
/** Oyuncunun bir turnuvada ulaştığı derece; kimliği belirleyici maçınkinden gelir ("d3-12"). */
export type TurnuvaDerecesi = { id: string; derece: Derece; turnuva: string; kategori: string; tesisAd: string; gun: Gun };
export type PaylasilabilirDerece = TurnuvaDerecesi & { paylasildi: boolean };
export const dereceNotu = (d: TurnuvaDerecesi) => `${d.turnuva}, ${kategoriEtiketi(d.kategori)}`;
/** Final kazananı şampiyon, kaybedeni finalisttir; yarı finali kaybeden yarı finalist olur. Hükmen sonuç da dereceyi belirler. */
export function dereceBul(m: TurnuvaMaci, kayitId: string): Derece | null {
  const ben = m.oyuncular.indexOf(kayitId);
  if (ben < 0 || !m.sonuc || m.sonuc.kazanan === null) return null;
  if (m.tur === 2) return m.sonuc.kazanan === ben ? 'sampiyon' : 'finalist';
  return m.tur === 4 && m.sonuc.kazanan !== ben ? 'yari-finalist' : null;
}

/** İki oyuncunun onaylanmış maçları, bakan oyuncunun gözünden. */
export function gecmisOzeti(maclar: MacOzeti[]): { mac: number; galibiyet: number; maglubiyet: number; berabere: number } {
  const say = (s: MacSonucu) => maclar.filter((m) => m.sonuc === s).length;
  return { mac: maclar.length, galibiyet: say('galibiyet'), maglubiyet: say('maglubiyet'), berabere: say('berabere') };
}

export const setYazisi = (m: MacOzeti) => m.setler.map((x) => x.join('-')).join(', ');
export const macNotu = (m: MacOzeti) => m.turnuva ? `${m.turnuva.asama}, ${gunParcala(m.gun).kisaTarih}` : `${formatAdi(m.format)}, ${m.onayli ? 'rakip onayladı' : 'rakip onayı yok'}`;

export type MacGrubu<T> = { anahtar: string; /** Gruptaki son maçın günü. */ gun: Gun; tesisAd: string; turnuva?: string; maclar: T[] };
/** Aynı gün aynı tesiste oynanan maçlar birlikte, turnuva maçları turnuva başına tek grupta gösterilir; en yeni başta. */
export function gunlereAyir<T extends MacOzeti>(liste: T[]): MacGrubu<T>[] {
  const gruplar = new Map<string, MacGrubu<T>>();
  for (const m of liste) {
    const anahtar = m.turnuva ? `t|${m.turnuva.id}` : `${m.gun}|${m.tesisAd}`;
    const g = gruplar.get(anahtar) ?? { anahtar, gun: m.gun, tesisAd: m.tesisAd, turnuva: m.turnuva?.ad, maclar: [] };
    g.maclar.push(m);
    if (m.gun > g.gun) g.gun = m.gun;
    gruplar.set(anahtar, g);
  }
  return [...gruplar.values()].sort((a, b) => b.gun.localeCompare(a.gun));
}
/** "3 maç, 3 galibiyet" */
export function gunOzeti(maclar: MacOzeti[]): string {
  const g = maclar.filter((m) => m.sonuc === 'galibiyet').length;
  return `${maclar.length} maç${g > 0 ? `, ${g} galibiyet` : ''}`;
}
