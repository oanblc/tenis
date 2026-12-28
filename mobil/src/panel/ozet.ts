import type { Paket } from '@/ders/kurallar';
import { baslangicMs, durumu, saatleri, suresi, type Kapatma, type Rezervasyon } from '@/rezervasyon/kurallar';
import { gunEkle, trSimdi } from '@/tesis/saat';
import type { Gun, Tesis } from '@/tesis/tipler';

export type OzetDonemi = 'gecen7' | 'gecen30' | 'gelecek7';
export type Doluluk = { dolu: number; kapasite: number };
export type TesisOzeti = {
  bas: Gun;
  bit: Gun;
  toplam: Doluluk;
  /** Hemen önceki aynı uzunluktaki dönem; tesis o dönemin tamamında kayıtlı değilse null. */
  onceki: Doluluk | null;
  /** Kortlarda dolu geçen saatlerin dağılımı. */
  kullanim: { kiralama: number; ders: number; turnuva: number };
  rezervasyon: number;
  iptal: number;
  yanitsiz: number;
  kortTutari: number;
  paketTutari: number;
  paketAdet: number;
  /** Dönemden bağımsız olarak, kullanımda olup ödemesi alınmamış paketlerin tutarı. */
  odenmeyen: number;
  saatler: (Doluluk & { saat: number })[];
  /** Pazartesiden pazara. */
  gunler: Doluluk[];
  kortlar: (Doluluk & { id: string; ad: string; tutar: number })[];
};

const GUN_SAYISI: Record<OzetDonemi, number> = { gecen7: 7, gecen30: 30, gelecek7: 7 };

/** Dönemin ilk ve son günü (dahil); bugün her iki yönde de döneme girer. */
export function donemGunleri(donem: OzetDonemi, ms: number): { bas: Gun; bit: Gun; oncekiBas: Gun | null } {
  const bugun = trSimdi(ms).gun;
  const n = GUN_SAYISI[donem];
  return donem === 'gelecek7' ? { bas: bugun, bit: gunEkle(bugun, n - 1), oncekiBas: null } : { bas: gunEkle(bugun, 1 - n), bit: bugun, oncekiBas: gunEkle(bugun, 1 - 2 * n) };
}

export type OzetVerisi = {
  tesis: Tesis;
  rezervasyonlar: Rezervasyon[];
  kapatmalar: Kapatma[];
  /** Turnuva maçlarının tuttuğu saatler. */
  maclar: { gun: Gun; kortId: string; saat: number }[];
  paketler: Paket[];
  /** Tesisin kaydedildiği gün; bilinmiyorsa null. */
  kayitGunu: Gun | null;
};

export const yuzde = ({ dolu, kapasite }: Doluluk) => (kapasite === 0 ? 0 : Math.round((dolu / kapasite) * 100));

type Dolu = { gun: Gun; kortId: string; saat: number; tur: 'kiralama' | 'ders' | 'turnuva'; tutar: number; kortAd?: string };

/** Geçmiş dönemde yalnızca başlamış, gelecek dönemde yalnızca başlamamış saatler sayılır. */
export function ozetHesapla({ tesis, rezervasyonlar, kapatmalar, maclar, paketler, kayitGunu }: OzetVerisi, donem: OzetDonemi, ms: number): TesisOzeti {
  const { bas, bit, oncekiBas } = donemGunleri(donem, ms);
  const gelecek = donem === 'gelecek7';
  const sayilir = (gun: Gun, saat: number) => ms < baslangicMs(gun, saat) === gelecek;
  const anahtar = (x: { gun: Gun; kortId: string; saat: number }) => `${x.gun}|${x.kortId}|${x.saat}`;
  const kapali = new Set(kapatmalar.filter((k) => !k.acildi).flatMap((k) => k.kortIdler.flatMap((kortId) => Array.from({ length: k.bit - k.bas }, (_, i) => anahtar({ gun: k.gun, kortId, saat: k.bas + i })))));

  function topla(ilk: Gun, son: Gun) {
    const icinde = (x: { gun: Gun; saat: number }) => x.gun >= ilk && x.gun <= son && sayilir(x.gun, x.saat);
    const dolu = new Map<string, Dolu>();
    for (const m of maclar) if (icinde(m)) dolu.set(anahtar(m), { ...m, tur: 'turnuva', tutar: 0 });
    for (const r of rezervasyonlar) {
      if (r.kayit !== 'onayli') continue;
      saatleri(r).forEach((saat, i) => {
        const x: Dolu = { gun: r.gun, kortId: r.kortId, kortAd: r.kortAd, saat, tur: r.ders ? 'ders' : 'kiralama', tutar: r.ucretler?.[i] ?? r.tutar / suresi(r) };
        if (icinde(x)) dolu.set(anahtar(x), x);
      });
    }
    // Kaldırılmış kortta veya eski çalışma saatinde kalan kayıtlar da kapasiteye eklenir; oran yüzde 100'ü aşmaz.
    const yerler = new Map<string, { gun: Gun; kortId: string; saat: number }>([...dolu].map(([a, x]) => [a, x]));
    for (let gun = kayitGunu && kayitGunu > ilk ? kayitGunu : ilk; gun <= son; gun = gunEkle(gun, 1)) {
      for (const k of tesis.kortlar) for (let saat = tesis.acilis; saat < tesis.kapanis; saat++) {
        const x = { gun, kortId: k.id, saat };
        if (sayilir(gun, saat) && !kapali.has(anahtar(x))) yerler.set(anahtar(x), x);
      }
    }
    return { dolu, yerler };
  }

  const { dolu, yerler } = topla(bas, bit);
  const say = (uyar: (x: { gun: Gun; kortId: string; saat: number }) => boolean): Doluluk => ({ dolu: [...dolu.values()].filter(uyar).length, kapasite: [...yerler.values()].filter(uyar).length });
  const doluListe = [...dolu.values()];
  const tutar = (l: Dolu[]) => Math.round(l.reduce((n, x) => n + x.tutar, 0));
  const turSay = (tur: Dolu['tur']) => doluListe.filter((x) => x.tur === tur).length;

  const kendi = rezervasyonlar.filter((r) => r.gun >= bas && r.gun <= bit && sayilir(r.gun, r.saat));
  const satilan = gelecek ? [] : paketler.filter((p) => p.kayit === 'aktif' && p.satis !== undefined && p.satis >= bas && p.satis <= bit);
  const kaldirilan = new Map(doluListe.filter((x) => !tesis.kortlar.some((k) => k.id === x.kortId)).map((x) => [x.kortId, x.kortAd ?? 'Kaldırılan kort']));
  const onceki = oncekiBas && !(kayitGunu && kayitGunu > oncekiBas) ? topla(oncekiBas, gunEkle(bas, -1)) : null;
  return {
    bas, bit,
    toplam: { dolu: dolu.size, kapasite: yerler.size },
    onceki: onceki && { dolu: onceki.dolu.size, kapasite: onceki.yerler.size },
    kullanim: { kiralama: turSay('kiralama'), ders: turSay('ders'), turnuva: turSay('turnuva') },
    rezervasyon: kendi.filter((r) => r.kayit === 'onayli' && !r.ders).length,
    iptal: kendi.filter((r) => r.kayit === 'iptal').length,
    yanitsiz: kendi.filter((r) => durumu(r, ms) === 'suresi-doldu').length,
    kortTutari: tutar(doluListe),
    paketTutari: satilan.reduce((n, p) => n + p.fiyat, 0),
    paketAdet: satilan.length,
    odenmeyen: paketler.filter((p) => p.kayit === 'aktif' && p.odeme === null).reduce((n, p) => n + p.fiyat, 0),
    saatler: [...new Set([...yerler.values()].map((x) => x.saat))].sort((a, b) => a - b).map((saat) => ({ saat, ...say((x) => x.saat === saat) })),
    gunler: Array.from({ length: 7 }, (_, i) => say((x) => (new Date(`${x.gun}T00:00:00Z`).getUTCDay() + 6) % 7 === i)),
    kortlar: [...tesis.kortlar, ...[...kaldirilan].map(([id, ad]) => ({ id, ad }))].map(({ id, ad }) => ({ id, ad, ...say((x) => x.kortId === id), tutar: tutar(doluListe.filter((x) => x.kortId === id)) })),
  };
}
