import type { BildirimServisi } from '@/bildirim/kurallar';
import { RezervasyonHatasi, acik as acikKayit, bitisi, suresi, type PanelServisi, type Rezervasyon, type RezervasyonServisi } from '@/rezervasyon/kurallar';
import type { TesisServisi } from '@/tesis/tipler';
import type { YonetimServisi } from '@/yonetim/kurallar';

import type { Istemci } from './istemci';
import { sunucuda } from './kimlik';

export type Yerel = {
  tesis: TesisServisi;
  rezervasyon: RezervasyonServisi;
  panel: PanelServisi;
  yonetim: YonetimServisi;
  bildirim: BildirimServisi;
  /** Sunucudaki kayıtların telefondaki kopyasını günceller; maç, davet ve bildirimler bu kopyayı okur. */
  yansit(liste: Rezervasyon[]): Promise<void>;
};

const DERS_YOK = () => new RezervasyonHatasi('gecersiz', 'Antrenör ve ders işlemleri bu tesis için henüz kullanıma açılmamıştır.');

/** Sunucudaki tesislerin işlemlerini sunucuya, örnek tesislerinkini telefondaki örnek veriye yönlendirir. yerel yalnızca geliştirmede verilir. */
export function birlesikServisler({ acik, islem }: Istemci, yerel: Yerel | null) {
  const ornek = <T,>(is: (y: Yerel) => Promise<T>): Promise<T> => (yerel ? is(yerel) : Promise.reject(new RezervasyonHatasi('gecersiz', 'Bu kayıt bulunamadı.')));
  const yansit = async <T extends Rezervasyon | Rezervasyon[] | null>(sonuc: T): Promise<T> => {
    if (sonuc) await yerel?.yansit(Array.isArray(sonuc) ? sonuc : [sonuc]);
    return sonuc;
  };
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

  const uzakListe = async () => ((await acik()) ? yansit(await islem<Rezervasyon[]>('rezervasyon.listele')) : []);
  const rezervasyon: RezervasyonServisi = {
    olustur: async (kisi, secim) => (sunucuda(secim.tesisId) ? yansit(await islem<Rezervasyon>('rezervasyon.olustur', secim)) : ornek((y) => y.rezervasyon.olustur(kisi, secim))),
    async listele(telefon) {
      const [uzak, ornekler] = await Promise.all([uzakListe(), yerel?.rezervasyon.listele(telefon) ?? []]);
      return [...uzak, ...ornekler.filter((r) => !sunucuda(r.id))];
    },
    getir: async (telefon, id) => (sunucuda(id) ? yansit(await islem<Rezervasyon | null>('rezervasyon.getir', id)) : ornek((y) => y.rezervasyon.getir(telefon, id))),
    iptal: async (telefon, id) => (sunucuda(id) ? yansit(await islem<Rezervasyon>('rezervasyon.iptal', id)) : ornek((y) => y.rezervasyon.iptal(telefon, id))),
    async cakisanlar(telefon, secim) {
      const uzak = await uzakListe();
      if (yerel) return yerel.rezervasyon.cakisanlar(telefon, secim);
      const bit = secim.saat + (secim.sure ?? 1);
      return uzak
        .filter((r) => r.gun === secim.gun && acikKayit(r, Date.now()) && r.saat < bit && bitisi(r) > secim.saat)
        .map((r) => ({ ad: r.kortAd, yer: r.tesisAd, saat: r.saat, sure: suresi(r) }));
    },
  };

  const panel: PanelServisi = {
    takvim: (t, gun) => p(t, 'takvim', [t, gun], (y) => y.panel.takvim(t, gun)),
    talepler: async (t) => (sunucuda(t) ? yansit(await islem<Rezervasyon[]>('panel.talepler', t)) : ornek((y) => y.panel.talepler(t))),
    getir: async (t, id) => (sunucuda(t) ? yansit(await islem<Rezervasyon | null>('panel.getir', t, id)) : ornek((y) => y.panel.getir(t, id))),
    yanitla: (t, id, yanit) => p(t, 'yanitla', [t, id, yanit], (y) => y.panel.yanitla(t, id, yanit)),
    kaydet: (kisi, s) => p(s.tesisId, 'kaydet', [kisi, s], (y) => y.panel.kaydet(kisi, s)),
    iptal: (t, id) => p(t, 'iptal', [t, id], (y) => y.panel.iptal(t, id)),
    ayarKaydet: (t, ayar) => p(t, 'ayarKaydet', [t, ayar], (y) => y.panel.ayarKaydet(t, ayar)),
    bilgiKaydet: (t, b) => p(t, 'bilgiKaydet', [t, b], (y) => y.panel.bilgiKaydet(t, b)),
    tesisEkle: async (kisi, t) => ((await acik()) ? islem('panel.tesisEkle', t) : ornek((y) => y.panel.tesisEkle(kisi, t))),
    dogrulama: (t) => p(t, 'dogrulama', [t], (y) => y.panel.dogrulama(t)),
    incelemeyeGonder: (t) => p(t, 'incelemeyeGonder', [t], (y) => y.panel.incelemeyeGonder(t)),
    antrenorler: async (t) => (sunucuda(t) ? [] : ornek((y) => y.panel.antrenorler(t))),
    antrenorKaydet: async (t, a) => { if (sunucuda(t)) throw DERS_YOK(); return ornek((y) => y.panel.antrenorKaydet(t, a)); },
    antrenorCikar: async (t, id) => { if (sunucuda(t)) throw DERS_YOK(); return ornek((y) => y.panel.antrenorCikar(t, id)); },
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

  /** Bildirimler telefondaki kopyadan üretildiği için önce kopya tazelenir. Bağlantı yoksa eldeki bildirimler gösterilir. */
  const liste: BildirimServisi['liste'] = async (hedef) => {
    if (hedef.startsWith('o_')) await uzakListe().catch(() => {});
    if (hedef.startsWith('t_') && sunucuda(hedef.slice(2))) await panel.talepler(hedef.slice(2)).catch(() => {});
    return ornek((y) => y.bildirim.liste(hedef));
  };
  return { tesis, rezervasyon, panel, yonetim, bildirimListesi: liste };
}
