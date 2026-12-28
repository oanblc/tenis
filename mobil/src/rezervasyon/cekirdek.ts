import type { Paket } from '@/ders/kurallar';
import { donemGunleri, ozetHesapla } from '@/panel/ozet';
import { bosSaatler, fiyat, gunEkle, saatUcretleri, tl, topla } from '@/tesis/saat';
import type { DoluSaatler, Gun, Kort, Tesis } from '@/tesis/tipler';

import {
  RezervasyonHatasi, acik, aralikUygun, ayarHatasi, ayrilanSaat, baslangicMs, bitisi, durumu, iptalEdilebilir, kapatmaAraliklari, kayitSaatleri, musteriIptali, onayBekler, saatleri, sonYanitMs, suresi,
  type Kapatma, type KapatmaIstegi, type KapatmaNedeni, type Kisi, type PanelServisi, type PlanSatiri, type Rezervasyon, type RezervasyonServisi, type Secim, type TakvimKaydi,
} from './kurallar';

/** Turnuva maçlarının kortlardaki yeri. */
type TurnuvaKortlari = {
  etkilenen(tesisId: string, gun: Gun, kortIdler: string[], bas: number, bit: number): Promise<{ id: string; ad: string; saatler: number[]; kortAd: string; basladi: boolean }[]>;
  takvim(tesisId: string, gun: Gun): Promise<{ macId: string; kortId: string; saat: number; ad: string; bitti: boolean }[]>;
  bekleyenMacKortu(tesisId: string, kortlar: Set<string>): Promise<string | null | undefined>;
  yaklasan(tesisId: string): Promise<{ ad: string; kortAd: string; gun: Gun; saat: number; sure?: number }[]>;
  kortDegistir(id: string, kort: { id: string; ad: string } | null, neden: KapatmaNedeni): Promise<unknown>;
  doluSaatler(tesisId: string, gun: Gun): Promise<DoluSaatler>;
  araliktaki(tesisId: string, bas: Gun, bit: Gun): Promise<{ gun: Gun; kortId: string; saat: number }[]>;
};

/** Kayıtların nerede durduğu: örnek veride telefon, gerçek veride sunucunun veritabanı. */
export type RezervasyonVerisi = {
  simdi(): number;
  tesis(id: string): Promise<Tesis | null>;
  doluSaatler(tesisId: string, gun: Gun): Promise<DoluSaatler>;
  oku(id: string): Promise<Rezervasyon | null>;
  yaz(yeni: Rezervasyon, eski: Rezervasyon): Promise<unknown>;
  ekle(kur: (id: string) => Rezervasyon): Promise<Rezervasyon>;
  kodUret(tesisId: string): Promise<string>;
  kisinin(telefon: string): Promise<Rezervasyon[]>;
  /** Gün verilmezse en az bugünün ve sonrasının kayıtları. */
  tesisin(tesisId: string, gun?: Gun): Promise<Rezervasyon[]>;
  kapatmalar: {
    gunun(tesisId: string, gun: Gun): Promise<Kapatma[]>;
    oku(id: string): Promise<Kapatma | null>;
    yaz(k: Kapatma): Promise<unknown>;
    ekle(kur: (id: string) => Kapatma): Promise<unknown>;
  };
  /** İki gün arasındaki (dahil) kayıtlar ve tesisin paketleri; özet için okunur. */
  ozet: {
    rezervasyonlar(tesisId: string, bas: Gun, bit: Gun): Promise<Rezervasyon[]>;
    kapatmalar(tesisId: string, bas: Gun, bit: Gun): Promise<Kapatma[]>;
    paketler(tesisId: string): Promise<Paket[]>;
    kayitGunu(tesisId: string): Promise<Gun | null>;
  };
  turnuva?: TurnuvaKortlari;
  /** Yalnızca örnek tesislerde: üretilen dolu saatin takvimdeki adı. */
  uydurmaAd?(kortId: string, gun: Gun, saat: number): string;
  /** Aynı tesisteki işlemler birbirini beklesin diye sıraya alır. */
  sirayla<T>(tesisId: string, is: () => Promise<T>): Promise<T>;
};

/** Açık rezervasyonların ve kapatmaların kapladığı saatler. */
export function doluluk(kayitlar: Rezervasyon[], kapatmalar: Kapatma[], ms: number, sonuc: DoluSaatler = {}): DoluSaatler {
  for (const r of kayitlar) if (acik(r, ms)) (sonuc[r.kortId] ??= []).push(...saatleri(r));
  for (const k of kapatmalar) for (const kortId of k.kortIdler) for (let x = k.bas; x < k.bit; x++) (sonuc[kortId] ??= []).push(x);
  return sonuc;
}

type OyuncuIslemleri = Omit<RezervasyonServisi, 'cakisanlar'>;
type PanelIslemleri = Pick<PanelServisi, 'takvim' | 'ozet' | 'talepler' | 'getir' | 'yanitla' | 'kaydet' | 'iptal' | 'kapatmalar' | 'kapatmaPlani' | 'saatDisi' | 'kapat' | 'kortAc'>;

/** Rezervasyon kurallarını uygular. Örnek veri ve sunucu aynı kodu kullanır. */
export function rezervasyonCekirdegi(v: RezervasyonVerisi) {
  const { simdi, turnuva } = v;
  const dolu = () => new RezervasyonHatasi('dolu', 'Seçtiğiniz saat artık uygun değildir. Lütfen farklı bir saat seçiniz.');

  async function ekle(tesis: Tesis, kort: Kort, kisi: Kisi, { gun, saat, sure = 1 }: Pick<Secim, 'gun' | 'saat' | 'sure'>, ek: Pick<Rezervasyon, 'kaynak' | 'kayit' | 'sonYanit' | 'iptalSaat' | 'ders'>) {
    const ucretler = saatUcretleri(tesis, kort, saat, sure);
    const kod = await v.kodUret(tesis.id);
    return v.ekle((id) => ({
      id,
      telefon: kisi.telefon, ad: kisi.ad,
      tesisId: tesis.id, tesisAd: tesis.ad, semt: tesis.semt,
      kortId: kort.id, kortAd: kort.ad, zemin: kort.zemin, kapali: kort.kapali,
      gun, saat, sure, ...(ek.ders ? { tutar: 0 } : { tutar: topla(ucretler), ucretler }),
      kod,
      ...ek,
    }));
  }

  async function iptalEt(r: Rezervasyon | null, iptalEden: 'musteri' | 'tesis') {
    const sonuc = !r ? 'kapali' : iptalEden === 'musteri' ? musteriIptali(r, simdi()) : iptalEdilebilir(r, simdi()) ? 'serbest' : 'kapali';
    if (!r || sonuc === 'kapali') {
      throw new RezervasyonHatasi(
        'degistirilemez',
        iptalEden === 'musteri'
          ? 'Bu rezervasyon artık iptal edilememektedir. Ayrıntılı bilgi için tesisle iletişime geçebilirsiniz.'
          : 'Bu rezervasyon artık iptal edilememektedir.',
      );
    }
    const yeni: Rezervasyon = { ...r, kayit: 'iptal', iptalEden, ...(r.ders && sonuc === 'ders-duser' ? { ders: { ...r.ders, gecIptal: true } } : {}) };
    await v.yaz(yeni, r);
    return yeni;
  }

  /** Oyuncunun seçtiği saatlerin uygunluğunu, tesis sınırlarını ve ücreti denetler. */
  async function kortDenetle(kisi: Kisi, secim: Secim) {
    const { tesisId, kortId, gun, saat, sure = 1 } = secim;
    const [tesis, doluSaatler, kisininkiler] = await Promise.all([v.tesis(tesisId), v.doluSaatler(tesisId, gun), v.kisinin(kisi.telefon)]);
    const kort = tesis?.kortlar.find((k) => k.id === kortId);
    const ms = simdi();
    if (tesis?.yayinda === false) throw new RezervasyonHatasi('gecersiz', 'Bu tesis şu anda rezervasyon almamaktadır.');
    if (!tesis || !kort || !aralikUygun(secim, bosSaatler(tesis, kortId, gun, doluSaatler, ms))) throw dolu();
    if (sure < tesis.enAzSure) throw new RezervasyonHatasi('gecersiz', `Bu tesiste en az ${tesis.enAzSure} saat kiralama yapılabilir.`);
    if (kisininkiler.filter((r) => r.tesisId === tesisId && r.kaynak === 'uygulama' && !r.ders && acik(r, ms)).length >= tesis.acikSinir) {
      throw new RezervasyonHatasi('sinir', `Aynı tesiste en fazla ${tesis.acikSinir} açık rezervasyonunuz bulunabilir. Yeni rezervasyon için mevcut rezervasyonlarınızdan birini iptal edebilirsiniz.`);
    }
    const kalan = tesis.gunlukSinir - ayrilanSaat(kisininkiler, tesisId, gun, ms);
    if (sure > kalan) {
      throw new RezervasyonHatasi('sinir', `Bu tesiste aynı gün için en fazla ${tesis.gunlukSinir} saat ayırabilirsiniz.${kalan > 0 ? ` Seçtiğiniz gün için kalan süreniz ${kalan} saattir.` : ''}`);
    }
    const tutar = topla(saatUcretleri(tesis, kort, saat, sure));
    if (secim.tutar !== undefined && secim.tutar !== tutar) throw new RezervasyonHatasi('ucret-degisti', `Tesis ücretini güncellemiştir. Yeni ücret ${tl(tutar)}. Onaylıyorsanız işleme devam ediniz.`);
    return { tesis, kort, tutar };
  }
  async function kortAyir(kisi: Kisi, secim: Secim) {
    const { tesis, kort } = await kortDenetle(kisi, secim);
    const { gun, saat, sure = 1 } = secim;
    const ms = simdi();
    const onay = onayBekler(tesis, gun, saat, ms, sure);
    return ekle(tesis, kort, kisi, secim, { kaynak: 'uygulama', kayit: onay ? 'bekliyor' : 'onayli', sonYanit: onay ? sonYanitMs(tesis, gun, saat, ms) : null, iptalSaat: tesis.iptalSaat });
  }

  const oyuncununki = async (telefon: string, id: string) => {
    const r = await v.oku(id);
    return r?.telefon === telefon ? r : null;
  };
  const tesisinki = async (tesisId: string, id: string) => {
    const r = await v.oku(id);
    return r?.tesisId === tesisId ? r : null;
  };

  // Çalışma saatleri kısaltılmış olabilir; dışarıda kalan rezervasyonların saatleri de kapatılabilir.
  /** Yağmurda yalnızca kapalı kortlara, diğer nedenlerde uygun olan her korta taşır. */
  async function planla({ tesisId, gun, bas, bit, kortIdler, neden }: KapatmaIstegi): Promise<PlanSatiri[]> {
    const [tesis, doluSaatler, kayitlar] = await Promise.all([v.tesis(tesisId), v.doluSaatler(tesisId, gun), v.tesisin(tesisId, gun)]);
    const ms = simdi();
    if (!tesis || kortIdler.length === 0 || bas >= bit || bas < 0 || bit > 24 || ms >= baslangicMs(gun, bas)) {
      throw new RezervasyonHatasi('gecersiz', 'Kapatılacak kortları ve başlamamış bir saat aralığını seçiniz.');
    }
    const alinmis = new Set(Object.entries(doluSaatler).flatMap(([k, saatler]) => saatler.map((x) => `${k}|${x}`)));
    const hedefler = tesis.kortlar.filter((k) => !kortIdler.includes(k.id) && (neden !== 'yagmur' || k.kapali));
    const yeniKort = (saatler: number[]) => {
      const kort = hedefler.find((k) => saatler.every((x) => !alinmis.has(`${k.id}|${x}`)));
      if (kort) for (const x of saatler) alinmis.add(`${kort.id}|${x}`);
      return kort ? { id: kort.id, ad: kort.ad } : null;
    };
    const rezervasyonlar = kayitlar
      .filter((r) => r.tesisId === tesisId && r.gun === gun && kortIdler.includes(r.kortId) && r.saat < bit && bitisi(r) > bas && acik(r, ms))
      .sort((a, b) => a.saat - b.saat || a.id.localeCompare(b.id, 'tr', { numeric: true }))
      .map((r) => {
        const kisalir = ms >= baslangicMs(gun, r.saat);
        return { id: r.id, ad: r.ad, saat: r.saat, bit: bitisi(r), kortAd: r.kortAd, ders: Boolean(r.ders), kisalir, yeniKort: kisalir ? null : yeniKort(saatleri(r)) };
      });
    const maclar = ((await turnuva?.etkilenen(tesisId, gun, kortIdler, bas, bit)) ?? []).map((m): PlanSatiri => (
      { id: m.id, ad: m.ad, saat: m.saatler[0], bit: m.saatler.at(-1)! + 1, kortAd: m.kortAd, ders: false, kisalir: false, turnuva: true, yeniKort: m.basladi ? null : yeniKort(m.saatler) }));
    return [...rezervasyonlar, ...maclar];
  }

  /** Örnek tesislerde üretilen dolu saatlerin özetteki karşılığı. */
  async function uydurulanlar(tesis: Tesis, kendi: Rezervasyon[], maclar: { gun: Gun; kortId: string; saat: number }[], bas: Gun, bit: Gun): Promise<Rezervasyon[]> {
    const gunler: Gun[] = [];
    for (let g = bas; g <= bit; g = gunEkle(g, 1)) gunler.push(g);
    const alinmis = new Set([...kendi.filter((r) => r.kayit === 'onayli' || r.kayit === 'bekliyor').flatMap((r) => saatleri(r).map((x) => `${r.gun}|${r.kortId}|${x}`)), ...maclar.map((m) => `${m.gun}|${m.kortId}|${m.saat}`)]);
    return (await Promise.all(gunler.map(async (gun) => {
      const [doluSaatler, kapali] = await Promise.all([v.doluSaatler(tesis.id, gun), v.kapatmalar.gunun(tesis.id, gun)]);
      return tesis.kortlar.flatMap((k) => [...new Set(doluSaatler[k.id] ?? [])]
        .filter((saat) => !alinmis.has(`${gun}|${k.id}|${saat}`) && !kapali.some((x) => x.kortIdler.includes(k.id) && saat >= x.bas && saat < x.bit))
        .map((saat): Rezervasyon => ({ id: `ornek-${gun}-${k.id}-${saat}`, telefon: '', ad: '', kaynak: 'uygulama', tesisId: tesis.id, tesisAd: tesis.ad, semt: tesis.semt, kortId: k.id, kortAd: k.ad, zemin: k.zemin, kapali: k.kapali, gun, saat, tutar: fiyat(tesis, k, saat), kayit: 'onayli', sonYanit: null, kod: '' })));
    }))).flat();
  }

  const oyuncu: OyuncuIslemleri = {
    olustur: (kisi, secim) => v.sirayla(secim.tesisId, () => kortAyir(kisi, secim)),
    listele: v.kisinin,
    getir: oyuncununki,
    iptal: async (telefon, id) => {
      const tesisId = (await oyuncununki(telefon, id))?.tesisId ?? '';
      return v.sirayla(tesisId, async () => iptalEt(await oyuncununki(telefon, id), 'musteri'));
    },
  };

  const panel: PanelIslemleri = {
    async takvim(tesisId, gun) {
      const ms = simdi();
      const kendi = (await v.tesisin(tesisId, gun))
        .filter((r) => r.gun === gun)
        .flatMap((r) => saatleri(r).map((saat): TakvimKaydi => ({ id: r.id, kortId: r.kortId, saat, ad: r.ad, durum: durumu(r, ms), kaynak: r.kaynak, ders: Boolean(r.ders), tasindi: Boolean(r.tasima) })))
        .filter((k) => k.durum === 'bekliyor' || k.durum === 'onayli' || k.durum === 'tamamlandi');
      const maclar = ((await turnuva?.takvim(tesisId, gun)) ?? []).map((m): TakvimKaydi => (
        { id: null, kortId: m.kortId, saat: m.saat, ad: m.ad, durum: m.bitti || ms >= baslangicMs(gun, m.saat + 1) ? 'tamamlandi' : 'onayli', kaynak: 'uygulama', turnuvaMac: m.macId }));
      const { uydurmaAd } = v;
      if (!uydurmaAd) return [...kendi, ...maclar];
      const alinmis = new Set([...kendi, ...maclar].map((k) => `${k.kortId}|${k.saat}`));
      for (const k of await v.kapatmalar.gunun(tesisId, gun)) for (const kortId of k.kortIdler) for (let x = k.bas; x < k.bit; x++) alinmis.add(`${kortId}|${x}`);
      const ornek = Object.entries(await v.doluSaatler(tesisId, gun)).flatMap(([kortId, saatler]) =>
        saatler
          .filter((saat) => !alinmis.has(`${kortId}|${saat}`))
          .map((saat): TakvimKaydi => ({
            id: null, kortId, saat, ad: uydurmaAd(kortId, gun, saat), kaynak: 'uygulama',
            durum: ms >= baslangicMs(gun, saat + 1) ? 'tamamlandi' : 'onayli',
          })),
      );
      return [...kendi, ...maclar, ...ornek];
    },
    async ozet(tesisId, donem) {
      const ms = simdi();
      const { bas, bit, oncekiBas } = donemGunleri(donem, ms);
      const ilk = oncekiBas ?? bas;
      const [tesis, rezervasyonlar, kapatmalar, maclar, paketler, kayitGunu] = await Promise.all([
        v.tesis(tesisId), v.ozet.rezervasyonlar(tesisId, ilk, bit), v.ozet.kapatmalar(tesisId, ilk, bit), turnuva?.araliktaki(tesisId, ilk, bit) ?? [], v.ozet.paketler(tesisId), v.ozet.kayitGunu(tesisId),
      ]);
      if (!tesis) throw new RezervasyonHatasi('gecersiz', 'Tesis bulunamadı.');
      return ozetHesapla({ tesis, rezervasyonlar: v.uydurmaAd ? [...rezervasyonlar, ...(await uydurulanlar(tesis, rezervasyonlar, maclar, ilk, bit))] : rezervasyonlar, kapatmalar, maclar, paketler, kayitGunu }, donem, ms);
    },
    talepler: async (tesisId) => (await v.tesisin(tesisId)).filter((r) => durumu(r, simdi()) === 'bekliyor').sort((a, b) => (a.sonYanit ?? 0) - (b.sonYanit ?? 0)),
    getir: tesisinki,
    yanitla: (tesisId, id, yanit) =>
      v.sirayla(tesisId, async () => {
        const r = await tesisinki(tesisId, id);
        if (!r || durumu(r, simdi()) !== 'bekliyor') {
          throw new RezervasyonHatasi('degistirilemez', 'Bu talep geri çekilmiş veya yanıt süresi dolmuştur.');
        }
        await v.yaz({ ...r, kayit: yanit }, r);
      }),
    // Tesisin kendi kaydı onay ve kişi sınırına takılmaz; başlamış saate de kayıt açılabilir.
    kaydet: (kisi, secim) =>
      v.sirayla(secim.tesisId, async () => {
        const { tesisId, kortId, gun } = secim;
        const [tesis, doluSaatler] = await Promise.all([v.tesis(tesisId), v.doluSaatler(tesisId, gun)]);
        const kort = tesis?.kortlar.find((k) => k.id === kortId);
        if (!tesis || !kort || !aralikUygun(secim, kayitSaatleri(tesis, kortId, gun, doluSaatler, simdi()))) throw dolu();
        return ekle(tesis, kort, kisi, secim, { kaynak: 'telefon', kayit: 'onayli', sonYanit: null, iptalSaat: tesis.iptalSaat });
      }),
    iptal: (tesisId, id) => v.sirayla(tesisId, async () => void (await iptalEt(await tesisinki(tesisId, id), 'tesis'))),
    kapatmalar: v.kapatmalar.gunun,
    kapatmaPlani: planla,
    async saatDisi(tesisId, acilis, kapanis) {
      const [tesis, kayitlar, maclar] = await Promise.all([v.tesis(tesisId), v.tesisin(tesisId), turnuva?.yaklasan(tesisId)]);
      if (!tesis) return [];
      const disinda = (x: { saat: number; sure?: number }, bas: number, bit: number) => x.saat < bas || bitisi(x) > bit;
      return [...kayitlar.filter((r) => acik(r, simdi())), ...(maclar ?? [])]
        .filter((x) => disinda(x, acilis, kapanis) && !disinda(x, tesis.acilis, tesis.kapanis))
        .map((x) => ({ ad: x.ad, kortAd: x.kortAd, gun: x.gun, saat: x.saat, sure: suresi(x) }))
        .sort((a, b) => baslangicMs(a.gun, a.saat) - baslangicMs(b.gun, b.saat));
    },
    kapat: (istek, gorulen) =>
      v.sirayla(istek.tesisId, async () => {
        const plan = await planla(istek);
        if (JSON.stringify(plan) !== JSON.stringify(gorulen)) {
          throw new RezervasyonHatasi('plan-degisti', 'Etkilenen rezervasyonlar değişmiştir. Lütfen güncel listeyi kontrol ederek yeniden onaylayınız.');
        }
        const [tesis, onceki] = await Promise.all([v.tesis(istek.tesisId), v.kapatmalar.gunun(istek.tesisId, istek.gun)]);
        const yeniler = kapatmaAraliklari(istek, onceki);
        if (yeniler.length === 0) throw new RezervasyonHatasi('gecersiz', 'Seçtiğiniz kortlar bu saatlerde zaten kapalıdır.');
        for (const satir of plan) {
          if (satir.turnuva) {
            await turnuva?.kortDegistir(satir.id, satir.yeniKort, istek.neden);
            continue;
          }
          const r = await v.oku(satir.id);
          const kort = tesis?.kortlar.find((k) => k.id === satir.yeniKort?.id);
          if (!r) continue;
          const { ucretler } = r;
          await v.yaz(
            satir.kisalir
              ? { ...r, sure: istek.bas - r.saat, kisaltma: { eskiBitis: bitisi(r), neden: istek.neden }, ...(ucretler ? { ucretler: ucretler.slice(0, istek.bas - r.saat), tutar: topla(ucretler.slice(0, istek.bas - r.saat)) } : {}) }
            : kort
              ? { ...r, kortId: kort.id, kortAd: kort.ad, zemin: kort.zemin, kapali: kort.kapali, tasima: { eskiKortAd: r.kortAd, neden: istek.neden } }
              : { ...r, kayit: 'iptal', iptalEden: 'tesis', iptalNedeni: istek.neden },
            r,
          );
        }
        for (const y of yeniler) await v.kapatmalar.ekle((id) => ({ id, ...istek, ...y }));
      }),
    kortAc: (tesisId, id) =>
      v.sirayla(tesisId, async () => {
        const k = await v.kapatmalar.oku(id);
        if (k?.tesisId === tesisId) await v.kapatmalar.yaz({ ...k, acildi: true });
      }),
  };

  return {
    oyuncu,
    panel,
    kortDenetle,
    kortAyir,
    ekle,
    /** Tesisin yeni ayarlarını denetler; kaydedilecek tesisi döner. Sıradaki bir işin içinden çağrılır. */
    async ayarDenetle(tesisId: string, degisen: Partial<Tesis>): Promise<Tesis> {
      const tesis = await v.tesis(tesisId);
      if (!tesis) throw new RezervasyonHatasi('gecersiz', 'Tesis bulunamadı.');
      const yeni = { ...tesis, ...degisen };
      const sorun = ayarHatasi(yeni);
      if (sorun) throw new RezervasyonHatasi('gecersiz', sorun);
      const kortVar = new Set(yeni.kortlar.map((k) => k.id));
      const engel = (await v.tesisin(tesisId)).find((r) => !kortVar.has(r.kortId) && acik(r, simdi()));
      if (engel) throw new RezervasyonHatasi('gecersiz', `${engel.kortAd} için yaklaşan rezervasyon bulunduğundan bu kort kaldırılamaz.`);
      const macKortu = await turnuva?.bekleyenMacKortu(tesisId, kortVar);
      if (macKortu) throw new RezervasyonHatasi('gecersiz', `${macKortu} için yaklaşan turnuva maçı bulunduğundan bu kort kaldırılamaz.`);
      return yeni;
    },
    async doluSaatler(tesisId: string, gun: Gun): Promise<DoluSaatler> {
      const [maclar, kayitlar, kapatmalar] = await Promise.all([turnuva?.doluSaatler(tesisId, gun), v.tesisin(tesisId, gun), v.kapatmalar.gunun(tesisId, gun)]);
      return doluluk(kayitlar.filter((r) => r.gun === gun), kapatmalar, simdi(), maclar);
    },
  };
}
