import { kimlikNo, metin, nesne, sayi } from './girdi.js';
import { Hata } from './hata.js';
import { EN_UZUN_VIDEO_SN, aniIslemleri } from './ortak.js';

/** Maçta çekilen fotoğraf ve videolar. Dosya medya deposunda, kime ait olduğu ve kimin görebileceği maç kaydında durur. */
export function anilar({ depo, simdi, sirayla, medya, mac, yaz = console.error }) {
  const kayitlar = depo.koleksiyon('ani');
  const silinen = [];
  const dosyaSil = (id) => { const is = medya.sil(id).catch((e) => yaz(`Anı dosyası kaldırılamadı: ${e.message}`)); silinen.push(is); void is.then(() => silinen.splice(silinen.indexOf(is), 1)); };
  const ani = aniIslemleri({ depo, simdi, sirayla: (is) => sirayla('ani', is), dosyaSil, maclar: () => mac });
  /** Dosya numarasının yerine kısa süre geçerli adresi yazılır. */
  const adresli = async (liste) => {
    const adresler = await medya.adresler(liste.flatMap((x) => x.anilar.map((a) => a.dosya)));
    return liste.map((x) => ({ ...x, anilar: x.anilar.flatMap((a) => (adresler.has(a.dosya) ? [{ ...a, dosya: adresler.get(a.dosya) }] : [])) }));
  };
  const kendiYuklemesi = async (kisi, id) => {
    const m = await medya.bekleyen(metin(60, 1)(id));
    if (m?.sahip !== kisi.telefon) throw new Hata(404, 'yok');
    return m;
  };
  return {
    dosyaSil,
    islemler: {
      'ani.mac': async (kisi, macId) => { const x = await ani.mac(kisi.telefon, kimlikNo(macId)); return x && (await adresli([x]))[0]; },
      'ani.liste': async (kisi) => adresli(await ani.liste(kisi.telefon)),
      async 'ani.baslat'(kisi, macId, v) {
        const { dosyaTuru, boyut } = nesne({ dosyaTuru: metin(40, 1), boyut: sayi(1, 1_000_000_000) })(v);
        const m = await ani.mac(kisi.telefon, kimlikNo(macId));
        if (!m || m.kalan === 0) throw new Hata(403, 'yetkisiz');
        return medya.baslat({ macId, dosyaTuru, boyut, sahip: kisi.telefon });
      },
      async 'ani.tamamla'(kisi, id, sure) {
        const m = await kendiYuklemesi(kisi, id);
        await medya.tamamla(id);
        try {
          return await ani.ekle({ telefon: kisi.telefon, ad: kisi.ad }, m.macId, { tur: m.tur, dosya: id, ...(sure === undefined ? {} : { sure: sayi(0, EN_UZUN_VIDEO_SN + 5)(sure) }) });
        } catch (e) {
          dosyaSil(id);
          throw e;
        }
      },
      'ani.vazgec': async (kisi, id) => { await kendiYuklemesi(kisi, id); await medya.sil(id); },
      'ani.sil': async (kisi, id) => { await ani.sil(kisi.telefon, kimlikNo(id)); await Promise.all(silinen); },
    },
    kayitlar,
  };
}
