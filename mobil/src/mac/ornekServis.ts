import { davetliler } from '@/davet/ornekServis';
import { koleksiyon, type Koleksiyon } from '@/rezervasyon/koleksiyon';
import type { Depo } from '@/giris/sahteServis';
import { RezervasyonHatasi, acik, baslangicMs, bitisi, type Kisi, type Rezervasyon } from '@/rezervasyon/kurallar';

import { trSimdi } from '@/tesis/saat';
import { oynayanlar } from '@/yayin/kurallar';

import { SERBEST_MS, YER_YOK, macBaslatilabilir, macDurumu, sonucDurumu, type Mac, type MacGorunumu, type MacServisi } from './kurallar';
import { EN_AZ_OYUNCU, bekleyenler, galip, siradaki, tablo, type SiraliAyar } from './sirali';

type Ic = { depo: Depo; simdi: () => number; rastgele: () => number; sirayla<T>(is: () => Promise<T>): Promise<T>; rezler: Koleksiyon<Rezervasyon> };

type Sirali = Omit<SiraliAyar, 'oyuncular'> & { oyuncular: Kisi[] };

const EN_COK_KATILAN = 20;
const EN_COK_SAYI = 1000;
const SAAT_HATASI = 'Maç, yalnızca onaylanmış kort rezervasyonunuzun saatinde başlatılabilir.';
const hata = (metin: string) => new RezervasyonHatasi('degistirilemez', metin);

const ayniAd = (a: string, b: string) => a.toLocaleLowerCase('tr') === b.toLocaleLowerCase('tr');
/** Çiftler maçında iki kişinin adı birlikte yazılır. */
const CIFT = /[/,&+]|\s(ve|ile)\s/i;
/** Rakip, katılanlardan seçilince kayıtlı adıyla gösterilir; çift adı korunur. */
const rakipli = (m: Mac, kisi: Kisi | null): Mac => {
  const yazilan = m.rakipYazilan ?? m.rakip;
  return { ...m, rakipTelefon: kisi?.telefon, rakip: kisi && !CIFT.test(yazilan) ? kisi.ad : yazilan, rakipYazilan: kisi ? yazilan : undefined };
};
const rakipAdi = (rakip: string) => {
  const ad = rakip.trim().replace(/\s+/g, ' ');
  if (ad.length < 2 || ad.length > 40) throw new RezervasyonHatasi('gecersiz', 'Rakibin adı belirtilmelidir.');
  return ad;
};

/** Rakip maç bittikten sonra da katılıp sonucu onaylayabilir. */
const katilinabilir = (m: Mac, ms: number) => macDurumu(m, ms) === 'devam' || sonucDurumu(m, ms) === 'bekliyor';

/** Sonucu onaylayan: sıralı maçta kaybeden (beraberlikte ikinci sıradaki) oyuncu, diğerlerinde maçı başlatanın belirlediği rakip. */
export const onaylayan = (m: Mac) => (m.taraflar ? m.taraflar[galip(m) === 1 ? 0 : 1].telefon : m.rakipTelefon);

export function ornekMac({ depo, simdi, rastgele, sirayla, rezler }: Ic): MacServisi {
  const maclar = koleksiyon<Mac>(depo, 'mac');
  const katilanAnahtari = (id: string) => `mackatilan_${id}`;
  const katilanlar = async (id: string) => JSON.parse((await depo.oku(katilanAnahtari(id))) ?? '[]') as Kisi[];

  const gorunen = async (m: Mac, telefon: string): Promise<MacGorunumu | null> => {
    const liste = await katilanlar(m.id);
    const sahibi = m.sahip.telefon === telefon;
    if (!sahibi && !liste.some((k) => k.telefon === telefon)) return null;
    const girenNo = liste.findIndex((k) => k.telefon === m.yetkili);
    const { id, format, ilkServis, sayilar, bitirildi, acildi, sonuc, yer, sureSonu, basladi } = m;
    const onay = onaylayan(m);
    const rakipNo = m.rakipTelefon ? liste.findIndex((k) => k.telefon === m.rakipTelefon) : -1;
    const oyuncu = [m.sahip.telefon, m.rakipTelefon, ...(m.taraflar ?? []).map((k) => k.telefon)].includes(telefon) || (!m.basladi && (await davetliler(depo)(m.rezId)).some((k) => k.telefon === telefon));
    return {
      id, format, ilkServis, sayilar, bitirildi, acildi, sonuc, yer, sureSonu, basladi, sahibi, oyuncu,
      rakibi: onay === telefon,
      rakipBelirli: Boolean(onay),
      sirali: m.taraflar ? m.rezId : null,
      onaylayanAd: m.taraflar?.find((k) => k.telefon === onay)?.ad ?? null,
      oyuncular: m.taraflar ? [m.taraflar[0].ad, m.taraflar[1].ad] : [m.sahip.ad, m.rakip],
      giriyor: (m.yetkili ?? m.sahip.telefon) === telefon,
      girenAd: liste[girenNo]?.ad ?? m.sahip.ad,
      yayin: oynayanlar(m).includes(telefon) ? { ben: Boolean(m.yayin?.includes(telefon)), diger: oynayanlar(m).some((t) => t && t !== telefon && m.yayin?.includes(t)) } : null,
      yonetim: sahibi ? { kod: m.kod, katilanlar: liste.map((k, no) => ({ no, ad: k.ad })), girenNo: girenNo < 0 ? null : girenNo, rakipNo: rakipNo < 0 ? null : rakipNo } : null,
    };
  };
  const sahibininki = async (telefon: string, id: string) => {
    const m = await maclar.oku(id);
    if (m?.sahip.telefon !== telefon) throw hata('Bu işlemi yalnızca maçı başlatan kişi yapabilir.');
    if (macDurumu(m, simdi()) !== 'devam') throw hata('Bu maç sona ermiştir.');
    return m;
  };

  /** Süren maçların kodundan farklı bir kod. */
  const yeniKod = async (ms: number) => {
    let no = Math.floor(rastgele() * 1_000_000);
    const kod = () => String(no % 1_000_000).padStart(6, '0');
    while ((await maclar.hepsi({ kod: kod() })).some((m) => m.kod === kod() && katilinabilir(m, ms))) no += 1;
    return kod();
  };

  /** Rezervasyonun saatinde ve başka maç sürmüyorsa yeni maç açar. */
  const macEkle = async (r: Rezervasyon, alanlar: Pick<Mac, 'sahip' | 'rakip' | 'taraflar' | 'format' | 'ilkServis' | 'yetkili' | 'baslatan'>) => {
    const [hepsi, kayitlar] = await Promise.all([maclar.hepsi({ rezId: r.id }), rezler.hepsi({ kisi: r.telefon })]);
    const ms = simdi();
    if (!macBaslatilabilir(r, ms)) throw hata(SAAT_HATASI);
    if (hepsi.some((m) => m.rezId === r.id && macDurumu(m, ms) === 'devam')) throw hata('Bu rezervasyon için devam eden bir maç bulunmaktadır.');
    // Aynı kort art arda ayrıldıysa süre son saatin bitişidir.
    let son = bitisi(r);
    const devami = () => kayitlar.find((x) => x.telefon === r.telefon && x.tesisId === r.tesisId && x.kortId === r.kortId && x.gun === r.gun && x.saat === son && x.kayit === 'onayli' && !x.ders);
    for (let x = devami(); x; x = devami()) son = bitisi(x);
    const kod = await yeniKod(ms);
    const m = await maclar.ekle((id) => ({
      id, rezId: r.id, ...alanlar, sayilar: '', kod,
      yer: { tesisAd: r.tesisAd, kortAd: r.kortAd, gun: r.gun, saat: r.saat }, sureSonu: baslangicMs(r.gun, son),
    }));
    return m.id;
  };

  const siraliAnahtari = (rezId: string) => `sirali_${rezId}`;
  const siraliMaclar = async (rezId: string) => (await maclar.hepsi({ rezId })).filter((m) => m.rezId === rezId && m.taraflar);
  /** Rezervasyondan ayrılan davetli sıraya girmez; hiç sayı girilmeden bitirilen maç oynanmamış sayılır. */
  const siraliOku = async (rezId: string) => {
    const [r, metin, davetli, hepsi] = await Promise.all([rezler.oku(rezId), depo.oku(siraliAnahtari(rezId)), davetliler(depo)(rezId), siraliMaclar(rezId)]);
    if (!r || !metin) return null;
    const s = JSON.parse(metin) as Sirali;
    const etkin = s.oyuncular.filter((k) => k.telefon === r.telefon || davetli.some((d) => d.telefon === k.telefon));
    const bitenler = hepsi.filter((m) => m.sayilar !== '' && macDurumu(m, simdi()) !== 'devam');
    const gecmis = bitenler.map((m) => ({ taraflar: m.taraflar!.map((k) => k.telefon) as [string, string], galip: galip(m) }));
    const nolar = etkin.map((k) => k.telefon);
    const kisi = (telefon: string) => etkin.find((k) => k.telefon === telefon)!;
    const cift = siradaki(s.yontem, nolar, gecmis);
    const sira = cift && {
      taraflar: [kisi(cift[0]), kisi(cift[1])] as [Kisi, Kisi],
      bekleyen: bekleyenler(nolar, gecmis).filter((x) => !cift.includes(x)).map(kisi),
    };
    return { r, s, davetli, etkin, bitenler, sira };
  };

  return {
    baslat: (kisi, rezId, { rakip, format, ilkServis }) =>
      sirayla(async () => {
        const r = await rezler.oku(rezId);
        if (r?.telefon !== kisi.telefon) throw hata(SAAT_HATASI);
        const ad = rakipAdi(rakip);
        const id = await macEkle(r, { sahip: { telefon: kisi.telefon, ad: kisi.ad }, rakip: ad, format, ilkServis, yetkili: null });
        // Rezervasyonda yer alan rakip, kod girmeden maça katılır ve sonucu onaylar.
        const eslesen = (await davetliler(depo)(rezId)).filter((k) => k.ad === ad);
        if (eslesen.length === 1) {
          await depo.yaz(katilanAnahtari(id), JSON.stringify([{ telefon: eslesen[0].telefon, ad }]));
          await maclar.yaz({ ...(await maclar.oku(id))!, rakipTelefon: eslesen[0].telefon });
        }
        return id;
      }),
    serbestBaslat: (kisi, { rakip, format, ilkServis, yer }) =>
      sirayla(async () => {
        const [ad, tesisAd, hepsi, ms] = [rakipAdi(rakip), yer.trim().replace(/\s+/g, ' '), await maclar.hepsi({ kisi: kisi.telefon }), simdi()];
        if (tesisAd.length > 40) throw new RezervasyonHatasi('gecersiz', 'Yer bilgisi en fazla 40 karakter olabilir.');
        if (hepsi.some((m) => m.basladi && m.sahip.telefon === kisi.telefon && macDurumu(m, ms) === 'devam')) throw hata('Devam eden bir maçınız bulunmaktadır. Yeni bir maç başlatmak için önce o maçı bitiriniz.');
        const kod = await yeniKod(ms);
        const m = await maclar.ekle((id) => ({
          id, rezId: `serbest-${id}`, sahip: { telefon: kisi.telefon, ad: kisi.ad }, rakip: ad, format, ilkServis, yetkili: null, sayilar: '', kod,
          yer: { tesisAd: tesisAd || YER_YOK, kortAd: '', ...trSimdi(ms) }, sureSonu: ms + SERBEST_MS, basladi: ms,
        }));
        return m.id;
      }),
    katil: (kisi, kod) =>
      sirayla(async () => {
        const m = (await maclar.hepsi({ kod })).find((x) => x.kod === kod && katilinabilir(x, simdi()));
        if (!m) throw new RezervasyonHatasi('gecersiz', 'Bu koda ait bir maç bulunamadı. Lütfen kodu kontrol ediniz.');
        const liste = await katilanlar(m.id);
        if (m.sahip.telefon !== kisi.telefon && !liste.some((k) => k.telefon === kisi.telefon)) {
          if (liste.length >= EN_COK_KATILAN) throw new RezervasyonHatasi('sinir', 'Bu maç için katılımcı sınırına ulaşılmıştır.');
          await depo.yaz(katilanAnahtari(m.id), JSON.stringify([...liste, { telefon: kisi.telefon, ad: kisi.ad }]));
          // Maçı başlatan adını yazdıysa rakip ayrıca seçilmez; başlatan bunu değiştirebilir.
          if (m.basladi && !m.rakipTelefon && !m.sonuc && ayniAd(m.rakip, kisi.ad)) await maclar.yaz(rakipli(m, kisi));
        }
        return m.id;
      }),
    async mac(telefon, id) {
      const m = await maclar.oku(id);
      return m && gorunen(m, telefon);
    },
    maclar: async (telefon) => (await Promise.all((await maclar.hepsi({ kisi: telefon })).reverse().map((m) => gorunen(m, telefon)))).filter((m) => m !== null),
    async rezervasyonMaci(telefon, rezId) {
      // Davetli, yalnızca katıldığı maçı görür.
      const liste = await Promise.all((await maclar.hepsi({ rezId })).filter((x) => x.rezId === rezId).map((x) => gorunen(x, telefon)));
      return liste.findLast((x) => x !== null) ?? null;
    },
    skorYaz: (telefon, id, onceki, yeni) =>
      sirayla(async () => {
        const m = await maclar.oku(id);
        if (!m || (m.yetkili ?? m.sahip.telefon) !== telefon) throw hata('Skor girme yetkiniz bulunmamaktadır.');
        const ekleme = yeni.length === onceki.length + 1 && yeni.startsWith(onceki) && /[01]$/.test(yeni);
        const silme = onceki.length > 0 && yeni === onceki.slice(0, -1);
        if (m.sayilar !== onceki || !(ekleme || silme)) throw hata('Skor bu sırada güncellenmiştir. Lütfen güncel skoru kontrol ediniz.');
        const durum = macDurumu(m, simdi());
        // Son sayı yanlış girildiyse biten maçta da geri alınabilir.
        if (durum !== 'devam' && !(silme && durum === 'tamamlandi')) throw hata('Bu maç sona ermiştir.');
        if (durum !== 'devam' && sonucDurumu(m, simdi()) === 'onaysiz') throw hata('Bu maç sona ermiştir.');
        if (m.sonuc === 'onaylandi') throw hata('Rakibin onayladığı sonuç değiştirilemez.');
        if (yeni.length > EN_COK_SAYI) throw hata('Bu maç için girilebilecek sayı sınırına ulaşılmıştır.');
        // Sonraki maçın eşleşmesi bu sonuca göre kurulmuş olabilir.
        if (durum !== 'devam' && m.taraflar && (await siraliMaclar(m.rezId)).at(-1)?.id !== id) throw hata('Sonraki maç başlatıldığı için bu sonuç değiştirilemez.');
        await maclar.yaz({ ...m, sayilar: yeni, sonuc: undefined, ...(durum !== 'devam' && { acildi: simdi() }) });
      }),
    yetkiVer: (telefon, id, no) =>
      sirayla(async () => {
        const m = await sahibininki(telefon, id);
        const kisi = no === null ? null : (await katilanlar(id))[no];
        if (kisi === undefined) throw new RezervasyonHatasi('gecersiz', 'Yetki verilecek kişi bulunamadı.');
        await maclar.yaz({ ...m, yetkili: kisi?.telefon ?? null });
      }),
    rakipBelirle: (telefon, id, no) =>
      sirayla(async () => {
        const m = await maclar.oku(id);
        if (m?.sahip.telefon !== telefon) throw hata('Bu işlemi yalnızca maçı başlatan kişi yapabilir.');
        if (m.taraflar || m.sonuc || !katilinabilir(m, simdi())) throw hata('Bu maç için rakip bilgisi artık değiştirilemez.');
        const kisi = no === null ? null : (await katilanlar(id))[no];
        if (kisi === undefined) throw new RezervasyonHatasi('gecersiz', 'Rakip olarak belirlenecek kişi bulunamadı.');
        await maclar.yaz(rakipli(m, kisi));
      }),
    sonucYanitla: (telefon, id, gorulen, yanit) =>
      sirayla(async () => {
        const m = await maclar.oku(id);
        if (!m || onaylayan(m) !== telefon) throw hata(m?.taraflar ? 'Sonucu yalnızca onayı beklenen oyuncu yanıtlayabilir.' : 'Sonucu yalnızca rakip olarak belirlenen kişi yanıtlayabilir.');
        const durum = sonucDurumu(m, simdi());
        if (m.sayilar !== gorulen) throw hata('Sonuç bu sırada güncellenmiştir. Lütfen güncel sonucu kontrol ediniz.');
        if (durum !== 'bekliyor' && !(durum === 'itiraz' && yanit === 'onaylandi')) throw hata('Bu maçın sonucu artık yanıtlanamaz.');
        await maclar.yaz({ ...m, sonuc: yanit });
      }),
    bitir: (telefon, id) =>
      sirayla(async () => {
        const m = await maclar.oku(id);
        // Sıralı maçta rezervasyon sahibi kortta olabilir; skoru giren de bitirebilir.
        const giren = m?.taraflar && m.yetkili === telefon;
        await maclar.yaz({ ...(await sahibininki(giren ? m.sahip.telefon : telefon, id)), bitirildi: true });
      }),
    yayinla: (telefon, id, acik) =>
      sirayla(async () => {
        const m = await maclar.oku(id);
        if (!m || !oynayanlar(m).includes(telefon)) throw hata('Skoru yalnızca maçta oynayan kişiler yayınlayabilir.');
        const diger = (m.yayin ?? []).filter((t) => t !== telefon);
        await maclar.yaz({ ...m, yayin: acik ? [...diger, telefon] : diger });
      }),
    yenidenAc: (telefon, id) =>
      sirayla(async () => {
        const [m, ms] = [await maclar.oku(id), simdi()];
        if (!m || (m.sahip.telefon !== telefon && !(m.taraflar && m.yetkili === telefon))) throw hata('Bu işlemi yalnızca maçı başlatan kişi yapabilir.');
        if (!['bekliyor', 'itiraz'].includes(sonucDurumu(m, ms) ?? '')) throw hata('Bu maçın skoru artık düzeltilemez.');
        if (m.taraflar && (await siraliMaclar(m.rezId)).at(-1)?.id !== id) throw hata('Sonraki maç başlatıldığı için bu sonuç değiştirilemez.');
        if ((await maclar.hepsi(m.basladi ? { kisi: m.sahip.telefon } : { rezId: m.rezId })).some((x) => (m.basladi ? x.basladi && x.sahip.telefon === m.sahip.telefon : x.rezId === m.rezId) && macDurumu(x, ms) === 'devam')) throw hata(`${m.basladi ? 'Devam eden başka bir maçınız' : 'Bu rezervasyon için devam eden bir maç'} bulunmaktadır. Önce o maçı bitiriniz.`);
        await maclar.yaz({ ...m, sayilar: macDurumu(m, ms) === 'tamamlandi' ? m.sayilar.slice(0, -1) : m.sayilar, bitirildi: undefined, sonuc: undefined, acildi: ms });
      }),
    siraliKaydet: (telefon, rezId, { yontem, format, oyuncular }) =>
      sirayla(async () => {
        const r = await rezler.oku(rezId);
        if (r?.telefon !== telefon) throw hata('Sıralamayı yalnızca rezervasyonun sahibi düzenleyebilir.');
        if (r.ders || !acik(r, simdi())) throw hata('Bu rezervasyon için sıralama artık düzenlenemez.');
        const secilen = (await davetliler(depo)(rezId)).filter((k) => oyuncular.includes(k.no));
        if (secilen.length + 1 < EN_AZ_OYUNCU) throw new RezervasyonHatasi('gecersiz', `Sıralı maç için sizinle birlikte en az ${EN_AZ_OYUNCU} oyuncu gerekmektedir.`);
        const s: Sirali = { yontem, format, oyuncular: [{ telefon, ad: r.ad }, ...secilen.map((k) => ({ telefon: k.telefon, ad: k.ad }))] };
        await depo.yaz(siraliAnahtari(rezId), JSON.stringify(s));
      }),
    async sirali(telefon, rezId) {
      const x = await siraliOku(rezId);
      if (!x) return null;
      const { r, s, davetli, etkin, bitenler, sira } = x;
      const sahibi = r.telefon === telefon;
      if (!sahibi && !davetli.some((k) => k.telefon === telefon)) return null;
      const acikMac = (await siraliMaclar(rezId)).find((m) => macDurumu(m, simdi()) === 'devam');
      // Listeden çıkarılan oyuncunun oynadığı maçlar tabloda kalır.
      const kisiler = new Map([...s.oyuncular, ...bitenler.flatMap((m) => m.taraflar!)].map((k) => [k.telefon, k]));
      const oynayan = [...kisiler.values()].filter((k) => etkin.some((e) => e.telefon === k.telefon) || bitenler.some((m) => m.taraflar!.some((t) => t.telefon === k.telefon)));
      // Sonradan katılan davetli, kendisinden önce oynanan maçların ayrıntısını görmez.
      const gor = async (liste: Mac[]) => (await Promise.all(liste.map((m) => gorunen(m, telefon)))).filter((m) => m !== null);
      return {
        yontem: s.yontem,
        format: s.format,
        oyuncular: davetli.filter((k) => s.oyuncular.some((o) => o.telefon === k.telefon)).map((k) => k.no),
        sahibi,
        baslatabilir: sahibi || etkin.some((k) => k.telefon === telefon),
        aralik: r.kayit === 'onayli' ? [baslangicMs(r.gun, r.saat), baslangicMs(r.gun, bitisi(r))] : null,
        acikMac: acikMac ? await gorunen(acikMac, telefon) : null,
        siradaki: acikMac || !sira ? null : { taraflar: [sira.taraflar[0].ad, sira.taraflar[1].ad], bekleyenler: sira.bekleyen.map((k) => k.ad), girenAd: (sira.bekleyen[0] ?? { ad: r.ad }).ad },
        tablo: tablo(oynayan, bitenler.filter((m) => m.sonuc !== 'itiraz')),
        maclar: await gor([...bitenler].reverse()),
      };
    },
    siradakiniBaslat: (telefon, rezId, gorulen, ilkServis) =>
      sirayla(async () => {
        const x = await siraliOku(rezId);
        if (!x || (x.r.telefon !== telefon && !x.etkin.some((k) => k.telefon === telefon))) throw hata('Maçı yalnızca sıralamadaki oyuncular başlatabilir.');
        const { r, s, sira, davetli } = x;
        if (!sira) throw hata('Sıradaki maç için yeterli oyuncu bulunmamaktadır.');
        const { taraflar, bekleyen } = sira;
        if (taraflar.some((k, i) => k.ad !== gorulen[i])) throw hata('Sıradaki maç bu sırada değişmiştir. Lütfen güncel sıralamayı kontrol ediniz.');
        const giren = bekleyen[0]?.telefon;
        const id = await macEkle(r, { sahip: { telefon: r.telefon, ad: r.ad }, rakip: taraflar[1].ad, taraflar, format: s.format, ilkServis, yetkili: giren && giren !== r.telefon ? giren : null, baslatan: telefon });
        await depo.yaz(katilanAnahtari(id), JSON.stringify(davetli.map((k) => ({ telefon: k.telefon, ad: k.ad }))));
        return id;
      }),
  };
}
