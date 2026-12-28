import type { Bildirim, BildirimServisi } from '@/bildirim/kurallar';
import type { DavetServisi } from '@/davet/kurallar';
import type { AntrenorServisi, DersPaneli, DersServisi } from '@/ders/kurallar';
import type { Izin } from '@/ders/izinler';
import { GirisHatasi } from '@/giris/servis';
import type { MacServisi } from '@/mac/kurallar';
import type { RakipServisi } from '@/rakip/kurallar';
import { RezervasyonHatasi, baslangicMs, type PanelServisi, type Rezervasyon, type RezervasyonServisi } from '@/rezervasyon/kurallar';
import type { TakipServisi } from '@/rezervasyon/takip';
import type { SikayetServisi } from '@/sikayet/kurallar';
import type { TesisServisi } from '@/tesis/tipler';
import type { TurnuvaPaneli, TurnuvaServisi } from '@/turnuva/kurallar';
import { yayinSirala } from '@/yayin/kurallar';
import type { YayinServisi } from '@/yayin/servis';
import type { YonetimServisi } from '@/yonetim/kurallar';

import type { Istemci } from './istemci';
import { sunucuda } from './kimlik';

export type Yerel = {
  tesis: TesisServisi;
  rezervasyon: RezervasyonServisi;
  panel: PanelServisi;
  yonetim: YonetimServisi;
  bildirim: BildirimServisi;
  mac: MacServisi;
  davet: DavetServisi;
  rakip: RakipServisi;
  takip: TakipServisi;
  sikayet: { oyuncu: SikayetServisi };
  ders: DersServisi;
  dersPanel: DersPaneli;
  antrenor: AntrenorServisi;
  turnuva: { oyuncu: TurnuvaServisi; panel: TurnuvaPaneli };
  yayin: YayinServisi;
};

/** Sunucudaki tesislerin işlemlerini sunucuya, örnek tesislerinkini telefondaki örnek veriye yönlendirir. yerel yalnızca geliştirmede verilir. */
export function birlesikServisler({ acik, islem, canli }: Istemci, yerel: Yerel | null) {
  const ornek = <T,>(is: (y: Yerel) => Promise<T>): Promise<T> => (yerel ? is(yerel) : Promise.reject(new RezervasyonHatasi('gecersiz', 'Bu kayıt bulunamadı.')));
  const birlestir = async <T,>(uzak: () => Promise<T[]>, ornekler: (y: Yerel) => Promise<T[]>): Promise<T[]> =>
    (await Promise.all([acik().then((a) => (a ? uzak() : [])), yerel ? ornekler(yerel) : []])).flat();
  /** Tesise göre yönlendirilen panel işlemi. */
  const p = <T,>(tesisId: string, ad: string, args: unknown[], is: (y: Yerel) => Promise<T>) => (sunucuda(tesisId) ? islem<T>(`panel.${ad}`, ...args) : ornek(is));

  const tesis: TesisServisi = {
    tesisler: (enErken = 0, il) => birlestir(() => islem('tesis.tesisler', enErken, il ?? null), (y) => y.tesis.tesisler(enErken, il)),
    async iller() {
      const adet = new Map<string, number>();
      for (const { il, adet: n } of await birlestir(() => islem<{ il: string; adet: number }[]>('tesis.iller'), (y) => y.tesis.iller())) adet.set(il, (adet.get(il) ?? 0) + n);
      return [...adet].map(([il, n]) => ({ il, adet: n }));
    },
    tesis: (id) => (sunucuda(id) ? islem('tesis.tesis', id) : yerel ? yerel.tesis.tesis(id) : Promise.resolve(null)),
    doluSaatler: (id, gun) => (sunucuda(id) ? islem('tesis.doluSaatler', id, gun) : ornek((y) => y.tesis.doluSaatler(id, gun))),
  };

  const rezervasyon: RezervasyonServisi = {
    olustur: (kisi, secim) => (sunucuda(secim.tesisId) ? islem('rezervasyon.olustur', secim) : ornek((y) => y.rezervasyon.olustur(kisi, secim))),
    // Önceki sürümün telefonda bıraktığı sunucu kopyaları gösterilmez.
    listele: (telefon) => birlestir<Rezervasyon>(() => islem('rezervasyon.listele'), async (y) => (await y.rezervasyon.listele(telefon)).filter((r) => !sunucuda(r.id))),
    getir: (telefon, id) => (sunucuda(id) ? islem('rezervasyon.getir', id) : ornek((y) => y.rezervasyon.getir(telefon, id))),
    iptal: (telefon, id) => (sunucuda(id) ? islem('rezervasyon.iptal', id) : ornek((y) => y.rezervasyon.iptal(telefon, id))),
    cakisanlar: async (telefon, { gun, saat, sure }) => (await birlestir(() => islem<Awaited<ReturnType<RezervasyonServisi['cakisanlar']>>>('rezervasyon.cakisanlar', { gun, saat, sure }), (y) => y.rezervasyon.cakisanlar(telefon, { gun, saat, sure }))).sort((a, b) => a.saat - b.saat),
  };

  const panel: PanelServisi = {
    takvim: (t, gun) => p(t, 'takvim', [t, gun], (y) => y.panel.takvim(t, gun)),
    ozet: (t, donem) => p(t, 'ozet', [t, donem], (y) => y.panel.ozet(t, donem)),
    talepler: (t) => p(t, 'talepler', [t], (y) => y.panel.talepler(t)),
    getir: (t, id) => p(t, 'getir', [t, id], (y) => y.panel.getir(t, id)),
    yanitla: (t, id, yanit) => p(t, 'yanitla', [t, id, yanit], (y) => y.panel.yanitla(t, id, yanit)),
    kaydet: (kisi, s) => p(s.tesisId, 'kaydet', [kisi, s], (y) => y.panel.kaydet(kisi, s)),
    iptal: (t, id) => p(t, 'iptal', [t, id], (y) => y.panel.iptal(t, id)),
    ayarKaydet: (t, ayar) => p(t, 'ayarKaydet', [t, ayar], (y) => y.panel.ayarKaydet(t, ayar)),
    bilgiKaydet: (t, b) => p(t, 'bilgiKaydet', [t, b], (y) => y.panel.bilgiKaydet(t, b)),
    tesisEkle: async (kisi, t) => ((await acik()) ? islem('panel.tesisEkle', t) : ornek((y) => y.panel.tesisEkle(kisi, t))),
    dogrulama: (t) => p(t, 'dogrulama', [t], (y) => y.panel.dogrulama(t)),
    incelemeyeGonder: (t) => p(t, 'incelemeyeGonder', [t], (y) => y.panel.incelemeyeGonder(t)),
    antrenorler: (t) => p(t, 'antrenorler', [t], (y) => y.panel.antrenorler(t)),
    antrenorKaydet: (t, a) => p(t, 'antrenorKaydet', [t, a], (y) => y.panel.antrenorKaydet(t, a)),
    antrenorCikar: (t, id) => p(t, 'antrenorCikar', [t, id], (y) => y.panel.antrenorCikar(t, id)),
    kapatmalar: (t, gun) => p(t, 'kapatmalar', [t, gun], (y) => y.panel.kapatmalar(t, gun)),
    kapatmaPlani: (k) => p(k.tesisId, 'kapatmaPlani', [k], (y) => y.panel.kapatmaPlani(k)),
    saatDisi: (t, a, k) => p(t, 'saatDisi', [t, a, k], (y) => y.panel.saatDisi(t, a, k)),
    kapat: (k, plan) => p(k.tesisId, 'kapat', [k, plan], (y) => y.panel.kapat(k, plan)),
    kortAc: (t, id) => p(t, 'kortAc', [t, id], (y) => y.panel.kortAc(t, id)),
  };

  const yonetim: YonetimServisi = {
    basvurular: async (telefon) => ((await acik()) ? islem('yonetim.basvurular') : ornek((y) => y.yonetim.basvurular(telefon))),
    basvuru: (telefon, id) => (sunucuda(id) ? islem('yonetim.basvuru', id) : ornek((y) => y.yonetim.basvuru(telefon, id))),
    onayla: (telefon, id) => (sunucuda(id) ? islem('yonetim.onayla', id) : ornek((y) => y.yonetim.onayla(telefon, id))),
    duzeltmeIste: (telefon, id, neden) => (sunucuda(id) ? islem('yonetim.duzeltmeIste', id, neden) : ornek((y) => y.yonetim.duzeltmeIste(telefon, id, neden))),
  };

  /** Kaydın numarasına göre yönlendirir; sunucu kişiyi oturumdan tanıdığı için numarası gönderilmez. */
  const yon = <T,>(id: string, ad: string, args: unknown[], is: (y: Yerel) => Promise<T>) => (sunucuda(id) ? islem<T>(ad, ...args) : ornek(is));
  const uzakVarsa = async <T,>(ad: string, args: unknown[], is: (y: Yerel) => Promise<T>) => ((await acik()) ? islem<T>(ad, ...args) : ornek(is));
  /** Kod önce sunucuda, bulunamazsa geliştirme sürümünde telefondaki örneklerde aranır. */
  const kodla = async <T,>(ad: string, kod: string, is: (y: Yerel) => Promise<T>): Promise<T> => {
    if (!(await acik())) return ornek(is);
    try {
      return await islem<T>(ad, kod);
    } catch (e) {
      if (yerel && e instanceof RezervasyonHatasi && e.tur === 'gecersiz') return is(yerel);
      throw e;
    }
  };
  const uzaklar = (idler: string[] = []) => idler.filter(sunucuda);
  const yerliler = (idler: string[] = []) => idler.filter((id) => !sunucuda(id));

  const mac: MacServisi = {
    baslat: (kisi, rezId, a) => yon(rezId, 'mac.baslat', [rezId, a], (y) => y.mac.baslat(kisi, rezId, a)),
    serbestBaslat: (kisi, a) => uzakVarsa('mac.serbestBaslat', [a], (y) => y.mac.serbestBaslat(kisi, a)),
    katil: (kisi, kod) => kodla('mac.katil', kod, (y) => y.mac.katil(kisi, kod)),
    mac: (telefon, id) => yon(id, 'mac.mac', [id], (y) => y.mac.mac(telefon, id)),
    maclar: async (telefon) => (await birlestir(() => islem<Awaited<ReturnType<MacServisi['maclar']>>>('mac.maclar'), (y) => y.mac.maclar(telefon))).sort((a, b) => baslangicMs(b.yer.gun, b.yer.saat) - baslangicMs(a.yer.gun, a.yer.saat)),
    rezervasyonMaci: (telefon, rezId) => yon(rezId, 'mac.rezervasyonMaci', [rezId], (y) => y.mac.rezervasyonMaci(telefon, rezId)),
    skorYaz: (telefon, id, onceki, yeni) => yon(id, 'mac.skorYaz', [id, onceki, yeni], (y) => y.mac.skorYaz(telefon, id, onceki, yeni)),
    yetkiVer: (telefon, id, no) => yon(id, 'mac.yetkiVer', [id, no], (y) => y.mac.yetkiVer(telefon, id, no)),
    rakipBelirle: (telefon, id, no) => yon(id, 'mac.rakipBelirle', [id, no], (y) => y.mac.rakipBelirle(telefon, id, no)),
    sonucYanitla: (telefon, id, gorulen, yanit) => yon(id, 'mac.sonucYanitla', [id, gorulen, yanit], (y) => y.mac.sonucYanitla(telefon, id, gorulen, yanit)),
    bitir: (telefon, id) => yon(id, 'mac.bitir', [id], (y) => y.mac.bitir(telefon, id)),
    yayinla: (telefon, id, a) => yon(id, 'mac.yayinla', [id, a], (y) => y.mac.yayinla(telefon, id, a)),
    yenidenAc: (telefon, id) => yon(id, 'mac.yenidenAc', [id], (y) => y.mac.yenidenAc(telefon, id)),
    siraliKaydet: (telefon, rezId, a) => yon(rezId, 'mac.siraliKaydet', [rezId, a], (y) => y.mac.siraliKaydet(telefon, rezId, a)),
    sirali: (telefon, rezId) => yon(rezId, 'mac.sirali', [rezId], (y) => y.mac.sirali(telefon, rezId)),
    siradakiniBaslat: (telefon, rezId, gorulen, servis) => yon(rezId, 'mac.siradakiniBaslat', [rezId, gorulen, servis], (y) => y.mac.siradakiniBaslat(telefon, rezId, gorulen, servis)),
  };

  const davet: DavetServisi = {
    durum: (telefon, id) => yon(id, 'davet.durum', [id], (y) => y.davet.durum(telefon, id)),
    olustur: (telefon, id) => yon(id, 'davet.olustur', [id], (y) => y.davet.olustur(telefon, id)),
    cikar: (telefon, id, no) => yon(id, 'davet.cikar', [id, no], (y) => y.davet.cikar(telefon, id, no)),
    bul: (kod) => kodla('davet.bul', kod, (y) => y.davet.bul(kod)),
    kabulEt: (kisi, kod) => kodla('davet.kabulEt', kod, (y) => y.davet.kabulEt(kisi, kod)),
    ayril: (telefon, id) => yon(id, 'davet.ayril', [id], (y) => y.davet.ayril(telefon, id)),
    listele: (telefon) => birlestir(() => islem<Awaited<ReturnType<DavetServisi['listele']>>>('davet.listele'), async (y) => (await y.davet.listele(telefon)).filter((r) => !sunucuda(r.id))),
    getir: (telefon, id) => yon(id, 'davet.getir', [id], (y) => y.davet.getir(telefon, id)),
  };

  /** Kişi sunucudaki profiline baktığında telefondaki örnek maçlarının paylaşımı da gösterilir. */
  const ornekProfil = async <T,>(telefon: string, no: string, is: (y: Yerel, yerelNo: string) => Promise<T[]>): Promise<T[]> => {
    if (!yerel || !sunucuda(no)) return [];
    const [uzak, kendi] = await Promise.all([rakip.profil(telefon), yerel.rakip.profil(telefon)]);
    return uzak?.no === no && kendi ? is(yerel, kendi.no) : [];
  };
  const rakip: RakipServisi = {
    profil: (telefon) => uzakVarsa('rakip.profil', [], (y) => y.rakip.profil(telefon)),
    async profilKaydet(kisi, bilgi) {
      await uzakVarsa('rakip.profilKaydet', [bilgi], (y) => y.rakip.profilKaydet(kisi, bilgi));
      // Örnek oyuncular, kişinin telefondaki profiline göre listelenir.
      if (await acik()) await yerel?.rakip.profilKaydet(kisi, bilgi);
    },
    oyuncular: (telefon) => birlestir(() => islem<Awaited<ReturnType<RakipServisi['oyuncular']>>>('rakip.oyuncular'), (y) => y.rakip.oyuncular(telefon)),
    oyuncu: (telefon, no) => yon(no, 'rakip.oyuncu', [no], (y) => y.rakip.oyuncu(telefon, no)),
    paylasilanMaclar: async (telefon, no) => (await Promise.all([yon(no, 'rakip.paylasilanMaclar', [no], (y) => y.rakip.paylasilanMaclar(telefon, no)), ornekProfil(telefon, no, (y, n) => y.rakip.paylasilanMaclar(telefon, n))])).flat(),
    paylasilabilirMaclar: (telefon) => birlestir(() => islem<Awaited<ReturnType<RakipServisi['paylasilabilirMaclar']>>>('rakip.paylasilabilirMaclar'), (y) => y.rakip.paylasilabilirMaclar(telefon)),
    aradakiMaclar: (telefon, no) => yon(no, 'rakip.aradakiMaclar', [no], (y) => y.rakip.aradakiMaclar(telefon, no)),
    dereceler: async (telefon, no) => (await Promise.all([yon(no, 'rakip.dereceler', [no], (y) => y.rakip.dereceler(telefon, no)), ornekProfil(telefon, no, (y, n) => y.rakip.dereceler(telefon, n))])).flat(),
    paylasilabilirDereceler: (telefon) => birlestir(() => islem<Awaited<ReturnType<RakipServisi['paylasilabilirDereceler']>>>('rakip.paylasilabilirDereceler'), (y) => y.rakip.paylasilabilirDereceler(telefon)),
    async sonucOzetleri(telefon, idler) {
      const [uzak, yerli] = [uzaklar(idler), yerliler(idler)];
      return (await Promise.all([uzak.length ? islem<Awaited<ReturnType<RakipServisi['sonucOzetleri']>>>('rakip.sonucOzetleri', uzak) : [], yerli.length ? ornek((y) => y.rakip.sonucOzetleri(telefon, yerli)) : []])).flat();
    },
    async paylasimDegistir(telefon, { ekle, cikar }) {
      const [uzak, yerli] = [{ ekle: uzaklar(ekle), cikar: uzaklar(cikar) }, { ekle: yerliler(ekle), cikar: yerliler(cikar) }];
      if (uzak.ekle.length + uzak.cikar.length > 0) await islem('rakip.paylasimDegistir', uzak);
      if (yerli.ekle.length + yerli.cikar.length > 0) await ornek((y) => y.rakip.paylasimDegistir(telefon, yerli));
    },
    engelle: (telefon, no) => yon(no, 'rakip.engelle', [no], (y) => y.rakip.engelle(telefon, no)),
    engelKaldir: (telefon, no) => yon(no, 'rakip.engelKaldir', [no], (y) => y.rakip.engelKaldir(telefon, no)),
    engelliler: (telefon) => birlestir(() => islem<Awaited<ReturnType<RakipServisi['engelliler']>>>('rakip.engelliler'), (y) => y.rakip.engelliler(telefon)),
    async teklifEt(kisi, istek) {
      if (sunucuda(istek.rakipNo) !== sunucuda(istek.secim.tesisId)) throw new RezervasyonHatasi('gecersiz', 'Örnek oyuncu ve tesisler, gerçek oyuncu ve tesislerle birlikte kullanılamaz.');
      return yon(istek.rakipNo, 'rakip.teklifEt', [istek], (y) => y.rakip.teklifEt(kisi, istek));
    },
    teklifler: (telefon) => birlestir(() => islem<Awaited<ReturnType<RakipServisi['teklifler']>>>('rakip.teklifler'), (y) => y.rakip.teklifler(telefon)),
    teklif: (telefon, id) => yon(id, 'rakip.teklif', [id], (y) => y.rakip.teklif(telefon, id)),
    geriCek: (telefon, id) => yon(id, 'rakip.geriCek', [id], (y) => y.rakip.geriCek(telefon, id)),
    yanitla: (telefon, id, yanit) => yon(id, 'rakip.yanitla', [id, yanit], (y) => y.rakip.yanitla(telefon, id, yanit)),
  };

  const takip: TakipServisi = {
    listele: async (telefon) => (await birlestir(() => islem<Awaited<ReturnType<TakipServisi['listele']>>>('takip.listele'), (y) => y.takip.listele(telefon))).sort((a, b) => baslangicMs(a.gun, a.saat) - baslangicMs(b.gun, b.saat)),
    ekle: (telefon, s) => yon(s.tesisId, 'takip.ekle', [s], (y) => y.takip.ekle(telefon, s)),
    birak: (telefon, id) => yon(id, 'takip.birak', [id], (y) => y.takip.birak(telefon, id)),
  };
  const sikayet: SikayetServisi = {
    hedef: (telefon, no) => yon(no, 'sikayet.hedef', [no], (y) => y.sikayet.oyuncu.hedef(telefon, no)),
    gonder: (telefon, no, istek) => yon(no, 'sikayet.gonder', [no, istek], (y) => y.sikayet.oyuncu.gonder(telefon, no, istek)),
  };

  const ders: DersServisi = {
    paketler: (telefon) => birlestir(() => islem<Awaited<ReturnType<DersServisi['paketler']>>>('ders.paketler'), (y) => y.ders.paketler(telefon)),
    paket: (telefon, id) => yon(id, 'ders.paket', [id], (y) => y.ders.paket(telefon, id)),
    talepEt: (kisi, secim) => yon(secim.tesisId, 'ders.talepEt', [secim], (y) => y.ders.talepEt(kisi, secim)),
    talebiGeriCek: (telefon, id) => yon(id, 'ders.talebiGeriCek', [id], (y) => y.ders.talebiGeriCek(telefon, id)),
    uygunSaatler: (telefon, id, gun) => yon(id, 'ders.uygunSaatler', [id, gun], (y) => y.ders.uygunSaatler(telefon, id, gun)),
    dersAyir: (telefon, id, gun, saat) => yon(id, 'ders.dersAyir', [id, gun, saat], (y) => y.ders.dersAyir(telefon, id, gun, saat)),
    uzatmaIste: (telefon, id) => yon(id, 'ders.uzatmaIste', [id], (y) => y.ders.uzatmaIste(telefon, id)),
    // Kort rezervasyonu ayrıntısı da sorar.
    antrenorNotu: (telefon, id) => (sunucuda(id) || yerel ? yon(id, 'ders.antrenorNotu', [id], (y) => y.ders.antrenorNotu(telefon, id)) : Promise.resolve(null)),
  };
  /** İlk değeri tesis olan bütün panel işlemlerini tesisin bulunduğu yere yönlendirir. */
  const panelle = <S extends object>(on: string, servis: (y: Yerel) => S, adlar: (keyof S & string)[]) =>
    Object.fromEntries(adlar.map((ad) => [ad, (tesisId: string, ...a: unknown[]) => yon(tesisId, `${on}.${ad}`, [tesisId, ...a], (y) => (servis(y)[ad] as (...x: unknown[]) => Promise<unknown>)(tesisId, ...a))])) as S;
  const dersPanel: DersPaneli = {
    ...panelle('dersPanel', (y) => y.dersPanel, ['paketler', 'paket', 'tanimla', 'reddet', 'odemeAl', 'uzat', 'uzatmayiReddet', 'aktarmaPlani', 'antrenorDegistir', 'iptal', 'isaretlenecek', 'katilim', 'iade']),
    dogrudanTanimla: (kisi, secim, odeme) => yon(secim.tesisId, 'dersPanel.dogrudanTanimla', [kisi, secim, odeme], (y) => y.dersPanel.dogrudanTanimla(kisi, secim, odeme)),
  };
  /** İzinler antrenörün bütün tesislerinde geçerlidir; gerçek ve örnek tesislerin ikisine de yazılır. */
  const izinYaz = async (telefon: string, ad: string, veri: unknown, is: (y: Yerel) => Promise<void>) => {
    const [uzak, yerli] = await Promise.all([acik().then((a) => (a ? islem<unknown[]>('antrenor.tesisler') : [])), yerel ? yerel.antrenor.tesisler(telefon) : []]);
    if (uzak.length > 0) await islem(ad, veri);
    if (yerli.length > 0 || uzak.length === 0) await ornek(is);
  };
  const antrenor: AntrenorServisi = {
    tesisler: (telefon) => birlestir(() => islem<Awaited<ReturnType<AntrenorServisi['tesisler']>>>('antrenor.tesisler'), (y) => y.antrenor.tesisler(telefon)),
    program: async (telefon) => (await birlestir(() => islem<Awaited<ReturnType<AntrenorServisi['program']>>>('antrenor.program'), (y) => y.antrenor.program(telefon))).sort((a, b) => baslangicMs(a.gun, a.saat) - baslangicMs(b.gun, b.saat)),
    ders: (telefon, id) => yon(id, 'antrenor.ders', [id], (y) => y.antrenor.ders(telefon, id)),
    katilim: (telefon, id, k) => yon(id, 'antrenor.katilim', [id, k], (y) => y.antrenor.katilim(telefon, id, k)),
    saatler: (telefon) => birlestir(() => islem<Awaited<ReturnType<AntrenorServisi['saatler']>>>('antrenor.saatler'), (y) => y.antrenor.saatler(telefon)),
    saatKaydet: (telefon, tesisId, h) => yon(tesisId, 'antrenor.saatKaydet', [tesisId, h], (y) => y.antrenor.saatKaydet(telefon, tesisId, h)),
    async izinler(telefon) {
      const hepsi = await birlestir(() => islem<Izin[]>('antrenor.izinler'), (y) => y.antrenor.izinler(telefon));
      return [...new Map(hepsi.map((i) => [`${i.bas}|${i.bit}`, i])).values()].sort((a, b) => a.bas.localeCompare(b.bas));
    },
    izinEkle: (telefon, izin) => izinYaz(telefon, 'antrenor.izinEkle', izin, (y) => y.antrenor.izinEkle(telefon, izin)),
    izinKaldir: (telefon, bas) => izinYaz(telefon, 'antrenor.izinKaldir', bas, (y) => y.antrenor.izinKaldir(telefon, bas)),
    notKaydet: (telefon, id, not) => yon(id, 'antrenor.notKaydet', [id, not], (y) => y.antrenor.notKaydet(telefon, id, not)),
  };
  const turnuva: { oyuncu: TurnuvaServisi; panel: TurnuvaPaneli } = {
    oyuncu: {
      listele: async (telefon) => (await birlestir(() => islem<Awaited<ReturnType<TurnuvaServisi['listele']>>>('turnuva.listele'), (y) => y.turnuva.oyuncu.listele(telefon))).sort((a, b) => a.turnuva.bas.localeCompare(b.turnuva.bas)),
      getir: (telefon, id) => yon(id, 'turnuva.getir', [id], (y) => y.turnuva.oyuncu.getir(telefon, id)),
      kaydol: (kisi, id, istek) => yon(id, 'turnuva.kaydol', [id, istek], (y) => y.turnuva.oyuncu.kaydol(kisi, id, istek)),
      musaitlikKaydet: (telefon, id, m) => yon(id, 'turnuva.musaitlikKaydet', [id, m], (y) => y.turnuva.oyuncu.musaitlikKaydet(telefon, id, m)),
      cekil: (telefon, id) => yon(id, 'turnuva.cekil', [id], (y) => y.turnuva.oyuncu.cekil(telefon, id)),
      ertelemeSaatleri: (telefon, id, macId) => yon(id, 'turnuva.ertelemeSaatleri', [id, macId], (y) => y.turnuva.oyuncu.ertelemeSaatleri(telefon, id, macId)),
      ertele: (telefon, id, macId, yeni, neden) => yon(id, 'turnuva.ertele', [id, macId, yeni, neden], (y) => y.turnuva.oyuncu.ertele(telefon, id, macId, yeni, neden)),
    },
    panel: panelle('turnuvaPanel', (y) => y.turnuva.panel, ['listele', 'getir', 'kaydet', 'iptal', 'bitisUzat', 'bosKortSaati', 'oyuncuEkle', 'onayla', 'reddet', 'cikar', 'musaitlikKaydet', 'kuraCek', 'taslakSil', 'yayimla', 'elemeKur', 'otomatikYerlestir', 'macSaatleri', 'macTasi', 'gelisKaydet', 'skorKaydet', 'hukmenKaydet', 'yedekAl']),
  };
  /** Herkese açık skorlar; geliştirmede örnek turnuva ve maçlar da listelenir. */
  const yayin: YayinServisi = {
    async liste() {
      const [uzak, yerli] = await Promise.all([canli<Awaited<ReturnType<YayinServisi['liste']>>>('/canli'), yerel?.yayin.liste()]);
      if (!uzak) throw new GirisHatasi('baglanti', 'Skorlar yüklenememiştir.');
      return yerli ? { zaman: uzak.zaman, maclar: yayinSirala([...uzak.maclar, ...yerli.maclar], uzak.zaman), turnuvalar: [...uzak.turnuvalar, ...yerli.turnuvalar] } : uzak;
    },
    turnuva: (id) => (sunucuda(id) ? canli(`/canli/turnuva/${id}`) : ornek((y) => y.yayin.turnuva(id))),
    oyuncu: (no) => (sunucuda(no) ? canli(`/canli/oyuncu/${no}`) : ornek((y) => y.yayin.oyuncu(no))),
  };

  /** Bağlantı kesildiğinde gösterilecek, sunucudan son alınan bildirimler. */
  const sonListe = new Map<string, Bildirim[]>();
  const uzakKutu = async (hedef: string) => (/^[oa]_/.test(hedef) ? acik() : hedef.startsWith('t_') && sunucuda(hedef.slice(2)));
  const yerelKutu = (hedef: string) => yerel && !sunucuda(hedef.slice(2));
  /** Tercihler telefondaki örneklere de yazılır; örnek tesislerin SMS kuralı onları okur. */
  const ayarYaz = async (ad: string, args: unknown[], is: (y: Yerel) => Promise<void>) => {
    await uzakVarsa(ad, args, is);
    if (yerel && (await acik())) await is(yerel);
  };
  const bildirim: BildirimServisi = {
    async liste(hedef) {
      const uzak = async () => {
        try {
          const l = await islem<Bildirim[]>('bildirim.liste', hedef);
          sonListe.set(hedef, l);
          return l;
        } catch (e) {
          const onceki = sonListe.get(hedef);
          if (onceki && e instanceof GirisHatasi && e.tur === 'baglanti') return onceki;
          throw e;
        }
      };
      const [a, b] = await Promise.all([(await uzakKutu(hedef)) ? uzak() : [], yerelKutu(hedef) ? ornek((y) => y.bildirim.liste(hedef)) : []]);
      // Önceki sürüm, sunucudaki kayıtların bildirimlerini de telefonda üretiyordu.
      return [...a, ...b.filter((x) => !/\/s-[0-9a-f]{16}/.test(x.yol))].sort((x, y) => y.zaman - x.zaman);
    },
    okundu: (hedef, id) => yon(id, 'bildirim.okundu', [hedef, id], (y) => y.bildirim.okundu(hedef, id)),
    async hepsiOkundu(hedef) {
      await Promise.all([(await uzakKutu(hedef)) && islem('bildirim.hepsiOkundu', hedef), yerelKutu(hedef) && ornek((y) => y.bildirim.hepsiOkundu(hedef))]);
    },
    ayar: (telefon) => uzakVarsa('bildirim.ayar', [], (y) => y.bildirim.ayar(telefon)),
    izinYaz: (telefon, izin) => ayarYaz('bildirim.izinYaz', [izin], (y) => y.bildirim.izinYaz(telefon, izin)),
    iletisimYaz: (telefon, onay) => ayarYaz('bildirim.iletisimYaz', [onay], (y) => y.bildirim.iletisimYaz(telefon, onay)),
    grupYaz: (telefon, grup, a) => ayarYaz('bildirim.grupYaz', [grup, a], (y) => y.bildirim.grupYaz(telefon, grup, a)),
  };
  /** Bu telefonu bildirim alacak telefon olarak kaydeder. */
  const cihazKaydet = async (jeton: string, platform: string) => { if (await acik()) await islem('bildirim.cihaz', jeton, platform); };

  return { tesis, rezervasyon, panel, yonetim, mac, davet, rakip, takip, sikayet, bildirim, ders, dersPanel, antrenor, turnuva, yayin, cihazKaydet };
}
