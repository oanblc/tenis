/** Yalnızca denemelerde: bellekteki veritabanıyla çalışan sunucu, onaylı bir tesis ve hazır kişiler. */
import { medya } from './medya.js';
import { sahteKoleksiyon, sahteSosyal } from './sahteKoleksiyon.js';
import { tesisIslemleri } from './tesis.js';

export const [SAHIP, ADA, CAN, YONETICI, DIGER, HOCA] = [['5000000001', 'Selin Ak'], ['5000000002', 'Ada Ak'], ['5000000003', 'Can Er'], ['5000000004', 'Ece Su'], ['5000000005', 'Nil Su'], ['5000000006', 'Kerem Usta']].map(([telefon, ad]) => ({ telefon, ad, oturum: `oturum-${telefon}` }));
export const TESIS = {
  ad: 'Deneme Tenis', semt: 'Kadıköy', sehir: 'İstanbul', adres: 'Deneme Sokak No: 1', iletisimAd: 'Selin Ak', iletisimTelefon: '', nokta: { enlem: 40.99, boylam: 29.03 }, acilis: 8, kapanis: 23, aksam: 18, onay: 'otomatik', antrenorler: [{ ad: HOCA.ad, telefon: HOCA.telefon }],
  kortlar: ['k1', 'k2'].map((id, i) => ({ id, ad: `Kort ${i + 1}`, zemin: 'toprak', kapali: false, gunduzFiyat: 500, aksamFiyat: 700 })),
};
export async function kur({ gonder } = {}) {
  const saat = { an: Date.parse('2026-12-28T10:00:00+03:00') };
  const simdi = () => saat.an;
  const k = { tesisler: sahteKoleksiyon([], ['_id', 'yetkili.telefon']), rezervasyonlar: sahteKoleksiyon(), kapatmalar: sahteKoleksiyon(), kilitler: sahteKoleksiyon(), ...sahteSosyal() };
  const dosyalar = new Map();
  const medyaKaydi = sahteKoleksiyon();
  const m = medya({ koleksiyon: medyaKaydi, simdi, depo: { yuklemeBaglantisi: async (a) => `yukle:${a}`, okumaBaglantisi: async (a) => `https://depo.test/${a}`, bilgi: async (a) => (dosyalar.has(a) ? { boyut: dosyalar.get(a) } : null), sil: async (a) => void dosyalar.delete(a) } });
  const t = tesisIslemleri({ ...k, medya: m, yoneticiler: [YONETICI.telefon], numaralar: [ADA.telefon], gonder, simdi });
  // İstek ve yanıt, gerçek sunucudaki gibi JSON olarak taşınır.
  const is = async (kisi, ad, ...args) => { const s = await t.islem(kisi, ad, JSON.parse(JSON.stringify(args))); await t.bekle(); return JSON.parse(JSON.stringify(s)); };
  const id = await is(SAHIP, 'panel.tesisEkle', TESIS);
  await is(YONETICI, 'yonetim.onayla', id);
  return { t, is, id, k, saat, dosyalar, medyaKaydi, m, kodlar: async (kisi, hedef = `o_${kisi.telefon}`) => (await is(kisi, 'bildirim.liste', hedef)).map((b) => b.kod) };
}
