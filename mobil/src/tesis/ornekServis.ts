import { ayniIl, ilBul } from '@/konum/iller';

import { bosSaatler, gunListesi, kiralanabilir } from './saat';
import type { AntrenorKaydi, Dogrulama, DoluSaatler, EnYakin, Gun, Tesis, TesisServisi } from './tipler';

export const ORTAK = { yanitDakika: 30, acikSinir: 2, enAzSure: 1, gunlukSinir: 3, iptalSaat: 0, dersIptalSaat: 6, paketGun: 90 };

/** Yetkilinin ve antrenörlerin numarası oyuncuya giden Tesis'te bulunmaz. */
export type TesisKaydi = Omit<Tesis, 'antrenorler'> & { antrenorler: AntrenorKaydi[]; yetkili?: { telefon: string; ad: string }; /** Örnek tesislerde bulunmaz; onlar yayındadır. */ dogrulama?: Dogrulama };
const yayinda = (t: TesisKaydi) => !t.dogrulama || t.dogrulama.durum === 'onayli';

/** Uydurma tesisler; sunucu gelince bu dosya kalkacak. */
export const ORNEK_TESISLER: TesisKaydi[] = [
  {
    id: 'cinaralti', ad: 'Çınaraltı Tenis', semt: 'Ataşehir', sehir: 'İstanbul', adres: 'Barbaros Mahallesi, Çınar Sokak No: 4', nokta: { enlem: 40.992, boylam: 29.124 }, iletisimAd: 'Selin Kaya', iletisimTelefon: '2160000001',
    acilis: 8, kapanis: 24, aksam: 18, onay: 'karisik', ...ORTAK,
    yetkili: { telefon: '5550000001', ad: 'Selin Kaya' },
    antrenorler: [{ id: 'a1', ad: 'Kerem Aslan', telefon: '5550000011' }, { id: 'a2', ad: 'Naz Ergin', telefon: '5550000012' }, { id: 'a3', ad: 'Ozan Tekin', telefon: '5550000013' }],
    paketler: [{ ders: 5, fiyat: 6500 }, { ders: 10, fiyat: 12000 }, { ders: 20, fiyat: 22000 }],
    kortlar: [
      { id: 'c1', ad: 'Kort 1', zemin: 'toprak', kapali: false, gunduzFiyat: 600, aksamFiyat: 800 },
      { id: 'c2', ad: 'Kort 2', zemin: 'sert', kapali: true, gunduzFiyat: 500, aksamFiyat: 700 },
      { id: 'c3', ad: 'Kort 3', zemin: 'toprak', kapali: false, gunduzFiyat: 600, aksamFiyat: 800 },
      { id: 'c4', ad: 'Kort 4', zemin: 'cim', kapali: false, gunduzFiyat: 900, aksamFiyat: 1200 },
    ],
  },
  {
    id: 'sahil', ad: 'Sahil Kort', semt: 'Maltepe', sehir: 'İstanbul', adres: 'Yalı Mahallesi, Sahil Yolu No: 18', nokta: { enlem: 40.921, boylam: 29.131 }, iletisimTelefon: '2160000002',
    acilis: 7, kapanis: 23, aksam: 18, onay: 'otomatik', ...ORTAK, antrenorler: [], paketler: [],
    kortlar: [
      { id: 's1', ad: 'Kort 1', zemin: 'sert', kapali: false, gunduzFiyat: 450, aksamFiyat: 650 },
      { id: 's2', ad: 'Kort 2', zemin: 'sert', kapali: false, gunduzFiyat: 450, aksamFiyat: 650 },
    ],
  },
  {
    id: 'koru', ad: 'Koru Spor Kompleksi', semt: 'Beykoz', sehir: 'İstanbul', adres: 'Kavacık Mahallesi, Koru Caddesi No: 7', nokta: { enlem: 41.09, boylam: 29.092 }, iletisimAd: 'Murat Şen', iletisimTelefon: '2160000003',
    acilis: 9, kapanis: 22, aksam: 17, onay: 'onayli', ...ORTAK,
    antrenorler: [{ id: 'a1', ad: 'Defne Uçar', telefon: '5550000021' }], paketler: [{ ders: 10, fiyat: 18000 }],
    kortlar: [
      { id: 'k1', ad: 'Merkez', zemin: 'cim', kapali: false, gunduzFiyat: 1100, aksamFiyat: 1500 },
      { id: 'k2', ad: 'Kort 2', zemin: 'cim', kapali: false, gunduzFiyat: 1000, aksamFiyat: 1400 },
      { id: 'k3', ad: 'Kort 3', zemin: 'toprak', kapali: false, gunduzFiyat: 900, aksamFiyat: 1200 },
      { id: 'k4', ad: 'Kort 4', zemin: 'sert', kapali: true, gunduzFiyat: 950, aksamFiyat: 1250 },
    ],
  },
  {
    id: 'seyhan', ad: 'Turunç Tenis', semt: 'Çukurova', sehir: 'Adana', adres: 'Göl Mahallesi, Turunç Caddesi No: 9', nokta: { enlem: 37.052, boylam: 35.283 }, iletisimTelefon: '3220000001',
    acilis: 7, kapanis: 24, aksam: 18, onay: 'otomatik', ...ORTAK, antrenorler: [], paketler: [],
    kortlar: [
      { id: 't1', ad: 'Kort 1', zemin: 'toprak', kapali: false, gunduzFiyat: 400, aksamFiyat: 550 },
      { id: 't2', ad: 'Kort 2', zemin: 'sert', kapali: false, gunduzFiyat: 350, aksamFiyat: 500 },
    ],
  },
];

/** Aynı kort, gün ve saat her açılışta aynı sonucu versin diye metinden sayı üretir. */
function karma(metin: string): number {
  let h = 2166136261;
  for (let i = 0; i < metin.length; i++) h = Math.imul(h ^ metin.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
}

function doluUret(t: Pick<Tesis, 'kortlar' | 'acilis' | 'kapanis' | 'aksam'>, gun: Gun): DoluSaatler {
  return Object.fromEntries(
    t.kortlar.map((k) => {
      const saatler = Array.from({ length: t.kapanis - t.acilis }, (_, i) => t.acilis + i);
      return [k.id, saatler.filter((s) => karma(`${k.id}|${gun}|${s}`) % 100 < (s >= t.aksam ? 60 : 30))];
    }),
  );
}

const ADLAR = ['Burak Demir', 'Elif Şahin', 'Can Aydın', 'Zeynep Koç', 'Emre Arslan', 'Derya Öztürk', 'Kerem Çelik', 'Seda Yıldız', 'Onur Polat', 'İpek Güneş'];
/** Üretilen dolu saatlerin tesis takvimindeki adı. */
export const ornekAd = (kortId: string, gun: Gun, saat: number) => ADLAR[karma(`${saat}|${kortId}|${gun}`) % ADLAR.length];

type EkDolu = (tesisId: string, gun: Gun) => Promise<DoluSaatler>;
type EkAyar = (tesisId: string) => Promise<Partial<Tesis>>;

export function ornekServis(simdi: () => number = Date.now, gecikmeMs = 350, ekDolu: EkDolu = async () => ({}), ekAyar: EkAyar = async () => ({}), eklenen: () => Promise<TesisKaydi[]> = async () => []): TesisServisi {
  const bekle = () => new Promise<void>((bitti) => setTimeout(bitti, gecikmeMs));
  const hepsi = async () => [...(await eklenen()), ...ORNEK_TESISLER];
  const guncelle = async ({ yetkili: _, dogrulama, ...t }: TesisKaydi): Promise<Tesis> => {
    const son = { ...t, ...(await ekAyar(t.id)) };
    return { ...son, antrenorler: son.antrenorler.map(({ id, ad }) => ({ id, ad })), ...(yayinda({ ...t, dogrulama }) ? {} : { yayinda: false }) };
  };
  const bul = async (id: string) => {
    const t = (await hepsi()).find((x) => x.id === id);
    return t ? guncelle(t) : null;
  };
  const doluluk = async (t: Tesis, gun: Gun): Promise<DoluSaatler> => {
    // Kullanıcının eklediği tesiste uydurma doluluk olmaz.
    const ornekTesis = ORNEK_TESISLER.find((x) => x.id === t.id);
    const [ornek, ek] = [ornekTesis ? doluUret(ornekTesis, gun) : {}, await ekDolu(t.id, gun)];
    return Object.fromEntries(t.kortlar.map((k) => [k.id, [...(ornek[k.id] ?? []).filter((s) => s >= t.acilis && s < t.kapanis), ...(ek[k.id] ?? [])]]));
  };
  const enYakinBos = async (t: Tesis, ms: number, enErken: number): Promise<EnYakin> => {
    for (const gun of gunListesi(ms)) {
      const dolu = await doluluk(t, gun);
      const bos = t.kortlar.flatMap((k) => kiralanabilir(bosSaatler(t, k.id, gun, dolu, enErken > 0 ? ms + enErken * 3_600_000 - 1 : ms), t.enAzSure));
      if (bos.length > 0) return { gun, saat: Math.min(...bos) };
    }
    return null;
  };
  return {
    async tesisler(enErken = 0, il) {
      await bekle();
      return Promise.all(
        (await Promise.all((await hepsi()).filter(yayinda).map(guncelle)))
          .filter((t) => !il || ayniIl(t.sehir, il))
          .map(async (tesis) => ({ tesis, enYakin: await enYakinBos(tesis, simdi(), enErken) })),
      );
    },
    async iller() {
      await bekle();
      const adet = new Map<string, number>();
      for (const t of await Promise.all((await hepsi()).filter(yayinda).map(guncelle))) {
        const il = ilBul(t.sehir);
        if (il) adet.set(il, (adet.get(il) ?? 0) + 1);
      }
      return [...adet].map(([il, n]) => ({ il, adet: n }));
    },
    async tesis(id) {
      await bekle();
      return bul(id);
    },
    async doluSaatler(tesisId, gun) {
      await bekle();
      const t = await bul(tesisId);
      if (!t) throw new Error('Tesis bulunamadı');
      return doluluk(t, gun);
    },
  };
}
