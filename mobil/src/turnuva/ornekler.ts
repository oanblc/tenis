import { HAFTA } from '@/ders/saatler';
import type { Depo } from '@/giris/sahteServis';
import { koleksiyon } from '@/rezervasyon/koleksiyon';
import { baslangicMs } from '@/rezervasyon/kurallar';
import { gunEkle, trSimdi } from '@/tesis/saat';
import type { TesisServisi } from '@/tesis/tipler';

import { VARSAYILAN, type Basvuru, type Musaitlik, type Turnuva } from './kurallar';
import { macBasi, macSuresi, type SetSkoru } from './maclar';
import { ornekTurnuva } from './ornekServis';

const TESIS = 'cinaralti';
const EKLENDI = 'turnuvaornek_2';
/** Maç tarihleri farklı olan ilk sürüm; bulunduğu cihazda yenisi onun yerine geçer. */
const ESKI = 'turnuvaornek_1';
const AD = { suren: 'Ataşehir Tenis Kupası', acik: 'Çınaraltı Açık Turnuvası' };
const SAAT_MS = 3_600_000;
const TAM: Musaitlik = { hafta: HAFTA.map(() => ({ bas: 9, bit: 23 })), kapaliGunler: [] };
const AKSAM: Musaitlik = { hafta: HAFTA.map((_, g) => (g === 0 || g === 6 ? { bas: 10, bit: 22 } : { bas: 17, bit: 23 })), kapaliGunler: [] };

/** Numarası boş olanlar yalnızca bu listede geçer; diğerleri uygulamadaki örnek hesaplardır. */
const KUPA_A = [['Ayşe Yılmaz', '5321234567'], ['Mert Can', '5337654321'], ['Deniz Korkmaz', '5441112233'], ['Selim Ateş', ''], ['Nehir Aksoy', ''], ['Barış Tunç', ''], ['Ece Duman', '5550000099'], ['Tolga Eren', '']];
const KUPA_B = [['Gizem Uslu', ''], ['Arda Kılıç', ''], ['Melis Taş', ''], ['Yiğit Sönmez', ''], ['İrem Bulut', ''], ['Koray Aslan', ''], ['Sude Karaca', ''], ['Volkan Er', '']];
const ACIK_A = [['Selim Ateş', ''], ['Nehir Aksoy', ''], ['Barış Tunç', ''], ['Tolga Eren', '']];
const ACIK_B = [['Gizem Uslu', ''], ['Arda Kılıç', ''], ['Melis Taş', '']];

/**
 * Turnuva ekranları boş görünmesin diye iki örnek ekler: kayıtları açık bir turnuva ve maçları süren bir turnuva.
 * Kura, program ve sonuçlar gerçek işlemlerle üretilir. Yarıda kalırsa hiçbir şey yazılmaz; ikinci kez eklenmez.
 */
export async function ornekTurnuvalariEkle(depo: Depo, tesisler: () => TesisServisi, simdi: number): Promise<void> {
  if (await depo.oku(EKLENDI)) return;
  if ((await depo.oku(ESKI)) && !(await eskiyiCikar(depo))) return;
  const yazilan = new Map<string, string>();
  let an = simdi;
  let tohum = 20261;
  const rastgele = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;
  const servis = ornekTurnuva({
    depo: { oku: async (a) => yazilan.get(a) ?? depo.oku(a), yaz: async (a, d) => void yazilan.set(a, d) },
    simdi: () => an,
    rastgele,
    sirayla: (is) => is(),
    mesgulSaatler: async () => new Map(),
    tesisler: () => ({
      ...tesisler(),
      async doluSaatler(tesisId, gun) {
        const [dolu, ornek] = await Promise.all([tesisler().doluSaatler(tesisId, gun), servis.kort.doluSaatler(tesisId, gun)]);
        return Object.fromEntries([...new Set([...Object.keys(dolu), ...Object.keys(ornek)])].map((k) => [k, [...(dolu[k] ?? []), ...(ornek[k] ?? [])]]));
      },
    }),
  });
  const { panel, oyuncu } = servis;
  const bugun = trSimdi(simdi).gun;
  const ekle = async (id: string, kategoriId: string, liste: string[][]) => {
    for (const [i, [ad, telefon]] of liste.entries()) await panel.oyuncuEkle(TESIS, id, { ad, telefon }, { kategoriId, musaitlik: i % 3 === 2 ? AKSAM : TAM });
  };

  // Grup maçlarının ikinci turu bugünün çevresine denk gelir.
  const bas = gunEkle(bugun, -12);
  an = baslangicMs(gunEkle(bas, -14), 12);
  const kupa = await panel.kaydet(TESIS, null, {
    ...VARSAYILAN, ad: AD.suren, sonKayit: gunEkle(bas, -3), bas, bit: gunEkle(bugun, 14),
    kategoriler: [{ id: '1', ad: 'A', grup: 2 }, { id: '2', ad: 'B', grup: 2 }],
  });
  await ekle(kupa, '1', KUPA_A);
  await ekle(kupa, '2', KUPA_B);
  an = baslangicMs(gunEkle(bas, -2), 12);
  await panel.kuraCek(TESIS, kupa, []);
  await panel.yayimla(TESIS, kupa);
  const { turnuva, maclar } = (await panel.getir(TESIS, kupa))!;
  const bitis = (m: (typeof maclar)[number]) => macBasi(m)! + macSuresi(turnuva, m) * SAAT_MS;
  for (const m of maclar.filter((x) => x.yer && bitis(x) <= simdi).sort((a, b) => bitis(a) - bitis(b))) {
    an = bitis(m);
    const kaybeden = 2 + Math.floor(rastgele() * 7);
    const skor: SetSkoru = rastgele() < 0.5 ? [9, kaybeden] : [kaybeden, 9];
    await panel.skorKaydet(TESIS, kupa, m.id, [skor]);
  }

  an = simdi;
  const acik = await panel.kaydet(TESIS, null, {
    ...VARSAYILAN, ad: AD.acik, sonKayit: gunEkle(bugun, 10), bas: gunEkle(bugun, 14), bit: gunEkle(bugun, 28), ucret: 500,
    kategoriler: [{ id: '1', ad: 'A', grup: 2 }, { id: '2', ad: 'B', grup: 2 }],
    ekKural: 'Maçlarda tenis ayakkabısı giyilmesi zorunludur.',
  });
  await ekle(acik, '1', ACIK_A);
  await ekle(acik, '2', ACIK_B);
  await oyuncu.kaydol({ ad: 'Defne Uçar', telefon: '5550000021' }, acik, { kategoriId: '1', musaitlik: TAM });

  // Dizin en son yazılır; uygulama yazma sırasında kapanırsa yarım turnuva listede görünmez.
  const dizin = (a: string) => Number(a.endsWith('_dizin'));
  for (const [a, d] of [...yazilan].sort(([a], [b]) => dizin(a) - dizin(b))) await depo.yaz(a, d);
  await depo.yaz(EKLENDI, '1');
}

/** İlk sürümün örneklerini listeden çıkarır. Sonrasında turnuva veya kayıt eklendiyse hiçbir şeye dokunmaz. */
async function eskiyiCikar(depo: Depo): Promise<boolean> {
  const [turnuvalar, kayitlar] = await Promise.all([koleksiyon<Turnuva>(depo, 'turnuva').hepsi(), koleksiyon<Basvuru>(depo, 'turnuvakayit').hepsi()]);
  const eski = turnuvalar.slice(-2);
  const adet = KUPA_A.length + KUPA_B.length + ACIK_A.length + ACIK_B.length + 1;
  const kalan = kayitlar.slice(0, -adet);
  const bizim = (b: Basvuru) => eski.some((t) => t.id === b.turnuvaId);
  if (eski.map((t) => t.ad).join() !== [AD.suren, AD.acik].join() || kalan.some(bizim) || !kayitlar.slice(-adet).every(bizim)) return false;
  await depo.yaz('turnuva_dizin', JSON.stringify(turnuvalar.slice(0, -2).map((t) => t.id)));
  await depo.yaz('turnuvakayit_dizin', JSON.stringify(kalan.map((b) => b.id)));
  await depo.yaz(ESKI, '');
  return true;
}
