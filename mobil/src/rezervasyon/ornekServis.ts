import { ilBul } from '@/konum/iller';
import type { BildirimServisi } from '@/bildirim/kurallar';
import { izlenenDepo, ornekBildirim, type SmsGonder } from '@/bildirim/ornekServis';
import type { Depo } from '@/giris/sahteServis';
import { ornekAntrenor } from '@/ders/antrenorServis';
import { paketDurumu, say, type AntrenorServisi, type DersPaneli, type DersServisi, type Hocalik, type KayitliNot, type Paket } from '@/ders/kurallar';
import type { Izin } from '@/ders/izinler';
import type { HaftaSaatleri } from '@/ders/saatler';
import { ornekHesap, type HesapServisi } from '@/giris/hesap';
import type { Roller } from '@/giris/servis';
import type { DavetServisi } from '@/davet/kurallar';
import { davetliler, ornekDavet } from '@/davet/ornekServis';
import type { MacServisi } from '@/mac/kurallar';
import { ornekMac } from '@/mac/ornekServis';
import type { AniServisi } from '@/ani/kurallar';
import { ornekAni } from '@/ani/ornekServis';
import type { RakipServisi } from '@/rakip/kurallar';
import { ornekMaclariEkle, ornekOyunculariEkle, ornekRakip } from '@/rakip/ornekServis';
import type { TurnuvaPaneli, TurnuvaServisi } from '@/turnuva/kurallar';
import { ornekTurnuvalariEkle } from '@/turnuva/ornekler';
import { ornekTurnuva } from '@/turnuva/ornekServis';
import { ornekSikayet, ornekSikayetEkle } from '@/sikayet/ornekServis';
import type { SikayetPaneli, SikayetServisi } from '@/sikayet/kurallar';
import type { YonetimServisi } from '@/yonetim/kurallar';
import { YONETICI, ornekYonetim, type TesisSahipligi } from '@/yonetim/ornekServis';
import { ornekDers } from '@/ders/ornekServis';
import { ORNEK_TESISLER, ornekAd, type TesisKaydi } from '@/tesis/ornekServis';
import { ORTAK } from '@/tesis/varsayilan';
import { trSimdi } from '@/tesis/saat';
import type { AntrenorKaydi, DoluSaatler, Gun, Kort, Tesis, TesisBilgisi, TesisServisi } from '@/tesis/tipler';

import { rezervasyonCekirdegi } from './cekirdek';
import {
  EN_AZ_DERS_IPTAL, RezervasyonHatasi, acik, antrenorHatasi, ayarHatasi, bilgiHatasi, bitisi, saatleri, suresi,
  type Kapatma, type PanelServisi, type Rezervasyon, type RezervasyonServisi,
} from './kurallar';
import { koleksiyon } from './koleksiyon';
import { ornekTakip, type TakipServisi } from './takip';

const ayarAnahtari = (tesisId: string) => `ayar_${tesisId}`;
const kortAnahtari = (tesisId: string) => `kortlar_${tesisId}`;
const bilgiSade = (b: TesisBilgisi): TesisBilgisi => ({ ad: b.ad.trim(), semt: b.semt.trim(), sehir: ilBul(b.sehir) ?? b.sehir.trim(), adres: b.adres.trim(), iletisimAd: b.iletisimAd?.trim() ?? '', iletisimTelefon: b.iletisimTelefon ?? '', nokta: b.nokta });
const bilgiAnahtari = (tesisId: string) => `bilgi_${tesisId}`;
const hocaAnahtari = (tesisId: string) => `hocalar_${tesisId}`;
const calismaAnahtari = (tesisId: string, antrenorId: string) => `hocasaat_${tesisId}_${antrenorId}`;
const izinAnahtari = (telefon: string) => `izin_${telefon}`;
const notAnahtari = (dersId: string) => `dersnotu_${dersId}`;

export type OrnekRezervasyonlar = {
  oyuncu: RezervasyonServisi;
  takip: TakipServisi;
  panel: PanelServisi;
  ders: DersServisi;
  dersPanel: DersPaneli;
  antrenor: AntrenorServisi;
  mac: MacServisi;
  ani: AniServisi;
  davet: DavetServisi;
  rakip: RakipServisi & { /** Örnek oyuncu profillerini ve bir örnek şikâyeti bir kez ekler. */ ornekleriEkle(): Promise<void> };
  turnuva: { oyuncu: TurnuvaServisi; panel: TurnuvaPaneli; /** İki örnek turnuvayı bir kez ekler. */ ornekleriEkle(): Promise<void> };
  sikayet: { oyuncu: SikayetServisi; panel: SikayetPaneli };
  yonetim: YonetimServisi;
  bildirim: BildirimServisi;
  hesap: HesapServisi;
  ayar(tesisId: string): Promise<Partial<Tesis>>;
  eklenenTesisler(): Promise<TesisKaydi[]>;
  /** Numaranın tesis yetkilisi ya da antrenör olarak tanımlı olup olmadığı. */
  roller(telefon: string): Promise<Roller>;
  /** Açık rezervasyonlar ve kapalı saatler tesisin doluluğuna eklenir. */
  doluSaatler(tesisId: string, gun: Gun): Promise<DoluSaatler>;
  /** Sunucudaki rezervasyonların telefondaki kopyası; değişenler bildirim üretir. */
  yansit(liste: Rezervasyon[]): Promise<void>;
};

/** Sunucu yokken geliştirme içindir; kayıtlar yalnızca bu cihazda durur. */
export function ornekRezervasyon(hamDepo: Depo, tesisler: () => TesisServisi, simdi: () => number = Date.now, rastgele: () => number = Math.random, sms?: SmsGonder, /** Silinen anının telefondaki dosyasını kaldırır. */ dosyaSil: (dosya: string) => void = () => {}): OrnekRezervasyonlar {
  let sira: Promise<unknown> = Promise.resolve();
  /** İki işlem aynı anda gelirse ikincisi birincinin sonucunu görsün diye sıraya alır. */
  function sirayla<T>(is: () => Promise<T>): Promise<T> {
    const sonuc = sira.then(is);
    sira = sonuc.catch(() => {});
    return sonuc;
  }

  const depo = izlenenDepo(hamDepo, (degisenler, bitti) => bildirim.islendi(degisenler, bitti));
  const rezler = koleksiyon<Rezervasyon>(depo, 'rez2');
  const kapatmaKaydi = koleksiyon<Kapatma>(depo, 'kapatma');
  const paketler = koleksiyon<Paket>(depo, 'paket');
  const { oku, yaz, hepsi } = rezler;
  const tesisKaydi = koleksiyon<TesisSahipligi>(depo, 'tesis');
  const json = async <T,>(anahtar: string): Promise<T | null> => {
    const kayit = await depo.oku(anahtar);
    return kayit ? (JSON.parse(kayit) as T) : null;
  };
  const yazJson = (anahtar: string, deger: unknown) => depo.yaz(anahtar, JSON.stringify(deger));

  const hocalar = async (tesisId: string) => (await json<AntrenorKaydi[]>(hocaAnahtari(tesisId))) ?? ORNEK_TESISLER.find((t) => t.id === tesisId)?.antrenorler ?? [];
  const calisma = (tesisId: string, antrenorId: string) => json<HaftaSaatleri>(calismaAnahtari(tesisId, antrenorId));
  const calismaYaz = (tesisId: string, antrenorId: string, h: HaftaSaatleri) => yazJson(calismaAnahtari(tesisId, antrenorId), h);
  const izinOku = async (telefon: string) => ((await json<Izin[]>(izinAnahtari(telefon))) ?? []).filter((i) => i.bit >= trSimdi(simdi()).gun);
  const izinYaz = (telefon: string, izinler: Izin[]) => yazJson(izinAnahtari(telefon), izinler);
  const antrenorIzinleri = async (tesisId: string, antrenorId: string) => {
    const hoca = (await hocalar(tesisId)).find((h) => h.id === antrenorId);
    return hoca ? izinOku(hoca.telefon) : [];
  };
  const ayar = async (tesisId: string): Promise<Partial<Tesis>> => {
    const [kurallar, kortlar, bilgi, antrenorler] = await Promise.all([
      json<Partial<Tesis>>(ayarAnahtari(tesisId)), json<Kort[]>(kortAnahtari(tesisId)), json<TesisBilgisi>(bilgiAnahtari(tesisId)), hocalar(tesisId),
    ]);
    // Alt sınır konmadan önce kaydedilmiş kısa süreler de sınıra yükseltilir.
    const dersIptalSaat = Math.max(kurallar?.dersIptalSaat ?? ORTAK.dersIptalSaat, EN_AZ_DERS_IPTAL);
    return { ...kurallar, dersIptalSaat, ...bilgi, ...(kortlar ? { kortlar } : {}), antrenorler };
  };
  const eklenenTesisler = async (): Promise<TesisKaydi[]> =>
    (await tesisKaydi.hepsi()).reverse().map((t) => ({ ad: '', semt: '', sehir: '', acilis: 8, kapanis: 23, aksam: 18, onay: 'otomatik', ...ORTAK, antrenorler: [], paketler: [], kortlar: [], dogrulama: { durum: 'bekliyor' }, ...t }));
  const tumTesisler = async () => [...(await eklenenTesisler()), ...ORNEK_TESISLER];
  const kadro = async () =>
    (await Promise.all((await tumTesisler()).map(async (t) => {
      const tesisAd = (await json<TesisBilgisi>(bilgiAnahtari(t.id)))?.ad ?? t.ad;
      return (await hocalar(t.id)).map((h) => ({ telefon: h.telefon, ad: h.ad, yer: { tesisId: t.id, tesisAd, antrenorId: h.id } }));
    }))).flat();
  const hocaliklar = async (telefon: string): Promise<Hocalik[]> => (await kadro()).filter((h) => h.telefon === telefon).map((h) => h.yer);
  const ayniHoca = async (tesisId: string, antrenorId: string) => {
    const liste = await kadro();
    const kisi = liste.find((h) => h.yer.tesisId === tesisId && h.yer.antrenorId === antrenorId);
    return liste.filter((h) => h.telefon === kisi?.telefon).map((h) => h.yer);
  };
  const roller = async (telefon: string): Promise<Roller> => {
    const tesis = (await tumTesisler()).find((t) => t.yetkili?.telefon === telefon);
    const hoca = (await kadro()).find((h) => h.telefon === telefon);
    const yonetici = telefon === YONETICI.telefon;
    const ad = tesis?.yetkili?.ad ?? hoca?.ad ?? (yonetici ? YONETICI.ad : undefined);
    return { ...(ad ? { ad } : {}), ...(tesis ? { tesisId: tesis.id } : {}), ...(hoca ? { antrenor: true } : {}), ...(yonetici ? { yonetici: true } : {}) };
  };
  const notOku = async (dersId: string) => {
    const not = await json<KayitliNot>(notAnahtari(dersId));
    return not?.metin ? not : null;
  };
  const notYaz = (dersId: string, not: KayitliNot) => yazJson(notAnahtari(dersId), not);
  const gecersiz = (sorun: string | null) => {
    if (sorun) throw new RezervasyonHatasi('gecersiz', sorun);
  };

  const takip = ornekTakip({ depo: hamDepo, simdi, sirayla, tesisler, rezler });
  const bildirim = ornekBildirim({
    depo: hamDepo, simdi, sirayla, tesisler, hocalar, sms, bosalanlar: takip.bosalanlar,
    hocaDersleri: async (telefon) => {
      const [yerler, kayitlar] = await Promise.all([hocaliklar(telefon), hepsi()]);
      return kayitlar.filter((r) => yerler.some((y) => y.tesisId === r.tesisId && y.antrenorId === r.ders?.antrenorId));
    },
  });
  /** Açık rezervasyon, ders ve davetler; ekranda gösterilmez, yalnızca maç saati seçilirken kullanılır. */
  const mesgulSaatler = async (telefonlar: string[]) => {
    const sonuc = new Map(telefonlar.map((t) => [t, new Set<string>()]));
    for (const r of await hepsi()) {
      if (!acik(r, simdi())) continue;
      for (const telefon of [r.telefon, ...(await davetliler(depo)(r.id)).map((k) => k.telefon)]) for (const x of saatleri(r)) sonuc.get(telefon)?.add(`${r.gun}|${x}`);
    }
    return sonuc;
  };
  const turnuva = ornekTurnuva({ depo, simdi, rastgele, sirayla, tesisler, mesgulSaatler });
  const cekirdek = rezervasyonCekirdegi({
    simdi, sirayla: (_, is) => sirayla(is), turnuva: turnuva.kort, uydurmaAd: ornekAd,
    tesis: (id) => tesisler().tesis(id),
    doluSaatler: (id, gun) => tesisler().doluSaatler(id, gun),
    oku, yaz, ekle: rezler.ekle,
    kodUret: async () => `TN ${String(Math.floor(rastgele() * 10_000)).padStart(4, '0')}`,
    kisinin: async (telefon) => (await hepsi()).filter((r) => r.telefon === telefon),
    tesisin: async (tesisId, gun) => (await hepsi()).filter((r) => r.tesisId === tesisId && (!gun || r.gun === gun)),
    kapatmalar: { ...kapatmaKaydi, gunun: async (tesisId, gun) => (await kapatmaKaydi.hepsi()).filter((k) => k.tesisId === tesisId && k.gun === gun && !k.acildi) },
  });
  const { kortDenetle, kortAyir, ekle } = cekirdek;
  // Örnekler eklenirken açılan turnuva listesi, ekleme bitince yanıtlanır.
  let orneklerHazir: Promise<void> = Promise.resolve();
  const ders = ornekDers({ tesisler, simdi, sirayla, rezler, paketler, notOku, ayniHoca, calisma, antrenorIzinleri, ekle });

  const davet = ornekDavet({ depo, simdi, rastgele, sirayla, rezler });
  const { servis: rakip, teklifleriKapat } = ornekRakip({ depo, simdi, sirayla, kortDenetle, kortAyir, rakipEkle: davet.rakipEkle, cakisir: async (telefon, secim) => (await cakisanlar(telefon, secim)).length > 0, turnuvaMaclari: turnuva.oynananlar, turnuvaDereceleri: turnuva.dereceler });

  const cakisanlar: RezervasyonServisi['cakisanlar'] = async (telefon, { gun, saat, sure = 1 }) => {
    const ms = simdi();
    const kesisir = (x: { saat: number; sure?: number }) => x.saat < saat + sure && bitisi(x) > saat;
    const [kendi, davetli, maclar] = await Promise.all([hepsi(), davet.listele(telefon), turnuva.kort.oyuncuMaclari(telefon, gun)]);
    return [
      ...[...kendi.filter((r) => r.telefon === telefon), ...davetli]
        .filter((r) => r.gun === gun && acik(r, ms))
        .map((r) => ({ ad: r.ders ? `${r.ders.antrenorAd} ile ders` : r.kortAd, yer: r.tesisAd, saat: r.saat, sure: suresi(r) })),
      ...maclar.map((m) => ({ ad: m.ad, yer: m.yer, saat: m.saatler[0], sure: m.saatler.length })),
    ].filter(kesisir).sort((a, b) => a.saat - b.saat);
  };

  const servis: Omit<OrnekRezervasyonlar, 'hesap'> = {
    oyuncu: { ...cekirdek.oyuncu, cakisanlar },

    panel: {
      ...cekirdek.panel,
      ayarKaydet: (tesisId, degisen) =>
        sirayla(async () => {
          const yeni = await cekirdek.ayarDenetle(tesisId, degisen);
          const { kortlar, id: _id, ad: _ad, semt: _semt, sehir: _sehir, adres: _adres, iletisimAd: _iletisimAd, iletisimTelefon: _iletisimTelefon, antrenorler: _antrenorler, yayinda: _yayinda, ...kurallar } = yeni;
          await yazJson(kortAnahtari(tesisId), kortlar);
          await yazJson(ayarAnahtari(tesisId), kurallar);
        }),
      bilgiKaydet: (tesisId, bilgi) =>
        sirayla(async () => {
          const onceki = (await json<TesisBilgisi>(bilgiAnahtari(tesisId))) ?? (await tumTesisler()).find((t) => t.id === tesisId);
          gecersiz(bilgiHatasi(bilgi) ?? (onceki?.nokta && !bilgi.nokta ? 'Lütfen tesisinizin haritadaki yerini doğrulayınız.' : null));
          await yazJson(bilgiAnahtari(tesisId), bilgiSade(bilgi));
        }),
      tesisEkle: (kisi, { ad, semt, sehir, adres, iletisimAd, iletisimTelefon, nokta, kortlar, antrenorler, ...saatler }) =>
        sirayla(async () => {
          if ((await roller(kisi.telefon)).tesisId) throw new RezervasyonHatasi('gecersiz', 'Telefon numaranız başka bir tesisin yetkilisi olarak tanımlıdır.');
          const bilgi = { ad, semt, sehir, adres, iletisimAd, iletisimTelefon, nokta };
          const kurallar = { ...saatler, ...ORTAK, paketler: [] };
          gecersiz(bilgiHatasi(bilgi) ?? ayarHatasi({ ...kurallar, kortlar, antrenorler: [] }) ?? antrenorHatasi(antrenorler));
          const { id } = await tesisKaydi.ekle((no) => ({ id: `t${no}`, yetkili: kisi, dogrulama: { durum: 'bekliyor' } }));
          await Promise.all([
            yazJson(bilgiAnahtari(id), bilgiSade(bilgi)),
            yazJson(kortAnahtari(id), kortlar),
            yazJson(ayarAnahtari(id), kurallar),
            yazJson(hocaAnahtari(id), antrenorler.map((a, i) => ({ id: `a${i + 1}`, ad: a.ad, telefon: a.telefon }))),
          ]);
          return id;
        }),
      dogrulama: async (tesisId) => {
        const k = await tesisKaydi.oku(tesisId);
        return k ? (k.dogrulama ?? { durum: 'bekliyor' }) : { durum: 'onayli' };
      },
      incelemeyeGonder: (tesisId) =>
        sirayla(async () => {
          const k = await tesisKaydi.oku(tesisId);
          if (k?.dogrulama?.durum !== 'duzeltme') throw new RezervasyonHatasi('degistirilemez', 'Tesisiniz için bekleyen bir düzeltme talebi bulunmamaktadır.');
          await tesisKaydi.yaz({ ...k, dogrulama: { durum: 'bekliyor' } });
        }),
      antrenorler: async (tesisId) => Promise.all((await hocalar(tesisId)).map(async (a) => ({ ...a, saatler: await calisma(tesisId, a.id), izinler: await izinOku(a.telefon) }))),
      antrenorKaydet: (tesisId, { id, ad, telefon }) =>
        sirayla(async () => {
          const liste = await hocalar(tesisId);
          const yeni = { id: id ?? `a${simdi()}`, ad, telefon };
          const eski = liste.find((a) => a.id === id);
          const son = id ? liste.map((a) => (a.id === id ? yeni : a)) : [...liste, yeni];
          gecersiz(antrenorHatasi(son));
          // Dersler numarayla görüldüğü için kayıt başka bir kişiye devredilemez.
          if (eski && eski.telefon !== telefon && eski.ad !== ad) throw new RezervasyonHatasi('gecersiz', 'Ad ve numara birlikte değiştirilemez. Farklı bir antrenör için yeni kayıt ekleyiniz.');
          if (eski && eski.telefon !== telefon && (await izinOku(telefon)).length === 0) await izinYaz(telefon, await izinOku(eski.telefon));
          await yazJson(hocaAnahtari(tesisId), son);
        }),
      antrenorCikar: (tesisId, id) =>
        sirayla(async () => {
          const [liste, kayitlar] = await Promise.all([paketler.hepsi(), rezler.hepsi()]);
          // Tamamlanan veya süresi dolan paketler engel değildir; süre uzatma talebi bekleyenler engeldir.
          const engel = liste.find((p) => {
            if (p.tesisId !== tesisId || p.antrenorId !== id) return false;
            const durum = paketDurumu({ paket: p, sayim: say(p, kayitlar) }, simdi());
            return durum === 'talep' || durum === 'aktif' || (durum === 'suresi-doldu' && p.uzatma === 'istendi');
          });
          if (engel) throw new RezervasyonHatasi('gecersiz', engel.kayit === 'talep' ? `${engel.ad} tarafından gönderilen paket talebi yanıtlanmadan bu antrenör çıkarılamaz.` : `Kullanımda olan paketi bulunan antrenör çıkarılamaz. Önce ${engel.ad} adına tanımlı paketi başka bir antrenöre aktarınız veya iptal ediniz.`);
          const son = (await hocalar(tesisId)).filter((a) => a.id !== id);
          const tesis = await tesisler().tesis(tesisId);
          if (tesis) gecersiz(ayarHatasi({ ...tesis, antrenorler: son }));
          await yazJson(hocaAnahtari(tesisId), son);
        }),
    },

    takip: takip.servis,
    ders: ders.oyuncu,
    dersPanel: ders.panel,
    antrenor: ornekAntrenor({ simdi, sirayla, rezler, paketler, hocaliklar, notOku, notYaz, calisma, calismaYaz, izinOku, izinYaz }),
    mac: ornekMac({ depo, simdi, rastgele, sirayla, rezler }),
    ani: ornekAni({ depo, simdi, sirayla, dosyaSil }),
    davet,
    rakip: { ...rakip, ornekleriEkle: () => sirayla(async () => { await ornekOyunculariEkle(hamDepo); await ornekMaclariEkle(hamDepo, simdi()); await ornekSikayetEkle(hamDepo, simdi()); }).catch((e) => console.warn('Örnek oyuncular eklenemedi', e)) },
    turnuva: {
      oyuncu: { ...turnuva.oyuncu, listele: (telefon) => orneklerHazir.then(() => turnuva.oyuncu.listele(telefon)) },
      panel: { ...turnuva.panel, listele: (tesisId) => orneklerHazir.then(() => turnuva.panel.listele(tesisId)) },
      // Doğrudan depoya yazılır; geçmiş maçlar için bildirim oluşmaz.
      ornekleriEkle: () => (orneklerHazir = sirayla(() => ornekTurnuvalariEkle(hamDepo, tesisler, simdi())).catch((e) => console.warn('Örnek turnuvalar eklenemedi', e))),
    },
    sikayet: ornekSikayet({ depo, simdi, sirayla, engelle: rakip.engelle, teklifleriKapat }),
    yonetim: ornekYonetim({ tesisler, sirayla, kayitlar: tesisKaydi }),
    bildirim: bildirim.servis,
    ayar,
    eklenenTesisler,
    roller,

    doluSaatler: cekirdek.doluSaatler,
    yansit: (liste) =>
      sirayla(async () => {
        for (const r of liste) if (JSON.stringify(await oku(r.id)) !== JSON.stringify(r)) await rezler.aktar(r);
      }),
  };
  return { ...servis, hesap: ornekHesap({ depo: hamDepo, simdi, sirayla, roller, oyuncu: servis.oyuncu, ders: servis.ders, davet, rakip, turnuva: servis.turnuva.oyuncu, takip: takip.servis, dosyaSil }) };
}
