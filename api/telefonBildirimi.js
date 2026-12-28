import { BILDIRIM, trSimdi } from './ortak.js';

const ADRES = 'https://exp.host/--/api/v2/push';
const EN_COK = 100;
/** Apple ve Google'ın yanıtı bu süreden sonra sorulur. */
const SONUC_MS = 15 * 60_000;
const cihazAnahtari = /^Expo(nent)?PushToken\[[\w-]{10,60}\]$/;
export const anahtarGecerli = (jeton) => typeof jeton === 'string' && cihazAnahtari.test(jeton);
/** Tesis kapalıyken de gönderilenler; diğerleri açılışı bekler. */
const HEMEN = ['oyuncuIptal', 'turnuvaCekildi', 'macErtelendi', 'tesisYayin', 'tesisDuzeltme'];
const sessizSaat = (s) => s >= 22 || s < 8;

/**
 * Bildirimleri Expo'nun gönderim hizmetiyle telefonlara iletir. Oturumu kapanan telefona gönderim yapılmaz.
 * 22.00 ile 08.00 arasında bildirim sessiz gelir; kapalı olan tesisin bildirimleri açılışta tek bildirimde toplanır.
 */
export function telefonBildirimi({ cihazlar, oturumlar, degerler, bildirimler, tesisler, getir = fetch, simdi = Date.now, yaz = console.error }) {
  let sorulacak = [];
  const iste = async (yol, govde) => {
    const y = await getir(`${ADRES}/${yol}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(govde), signal: AbortSignal.timeout(15_000) });
    if (!y.ok) throw new Error(`Gönderim hizmeti ${y.status} yanıtı verdi`);
    return (await y.json()).data;
  };
  async function acikCihazlar(telefon) {
    const acik = [];
    for (const c of await cihazlar.find({ telefon }).toArray()) {
      if (await oturumlar.findOne({ _id: c.oturum, telefon, bitis: { $gt: new Date(simdi()) } })) acik.push(c._id);
      else await cihazlar.deleteOne({ _id: c._id });
    }
    return acik;
  }
  const ayar = async (telefon) => (await degerler.findOne({ _id: `bilayar_${telefon}` }))?.deger ?? { izin: null, kapali: [] };
  const hata = async (sonuc, jeton) => {
    if (sonuc?.status !== 'error') return;
    if (sonuc.details?.error === 'DeviceNotRegistered') await cihazlar.deleteOne({ _id: jeton });
    else yaz(`Telefon bildirimi iletilemedi: ${sonuc.details?.error ?? 'bilinmeyen neden'}`);
  };
  async function ilet(telefon, hedef, { kod, baslik, metin, yol }) {
    const { izin, kapali } = await ayar(telefon);
    if (izin !== 'verildi' || kapali.includes(BILDIRIM[kod]?.grup)) return;
    const jetonlar = await acikCihazlar(telefon);
    const sessiz = sessizSaat(trSimdi(simdi()).saat);
    for (let i = 0; i < jetonlar.length; i += EN_COK) {
      const bolum = jetonlar.slice(i, i + EN_COK);
      const sonuclar = await iste('send', bolum.map((to) => ({ to, title: baslik, body: metin, data: { yol, hedef }, ...(sessiz ? { priority: 'normal', channelId: 'sessiz', interruptionLevel: 'passive' } : { sound: 'default', priority: 'high', channelId: 'genel' }) })));
      for (const [n, s] of sonuclar.entries()) {
        if (s.status === 'ok') sorulacak.push({ id: s.id, jeton: bolum[n], zaman: simdi() });
        else await hata(s, bolum[n]);
      }
    }
  }
  const acik = (tesis) => { const { saat } = trSimdi(simdi()); return saat >= tesis.acilis && saat < tesis.kapanis; };

  return {
    /** Telefonu oturumla eşler; aynı telefonda başka bir hesap açılırsa bildirimler o hesaba geçer. */
    kaydet: (kisi, jeton, platform) => cihazlar.updateOne({ _id: jeton }, { $set: { telefon: kisi.telefon, oturum: kisi.oturum, platform, zaman: new Date(simdi()) } }, { upsert: true }),
    /** Kişiye telefon bildirimi ulaşabiliyor mu. */
    ulasir: async (telefon) => (await ayar(telefon)).izin === 'verildi' && (await acikCihazlar(telefon)).length > 0,
    async gonder(hedef, b) {
      if (hedef[0] === 'o' || hedef[0] === 'a') return ilet(hedef.slice(2), hedef, b);
      if (hedef[0] !== 't') return;
      const tesis = await tesisler.findOne({ _id: hedef.slice(2) });
      if (!tesis) return;
      if (acik(tesis) || HEMEN.includes(b.kod)) return ilet(tesis.yetkili.telefon, hedef, b);
      await bildirimler.updateOne({ _id: b.id }, { $set: { bekleyen: true } });
    },
    /** Tesis açılınca, kapalıyken gelen bildirimleri iletir. */
    async bekleyenler() {
      const hepsi = await bildirimler.find({ bekleyen: true }).toArray();
      for (const hedef of new Set(hepsi.map((b) => b.hedef))) {
        const tesis = await tesisler.findOne({ _id: hedef.slice(2) });
        if (tesis && !acik(tesis)) continue;
        await bildirimler.updateMany({ hedef, bekleyen: true }, { $set: { bekleyen: false } });
        const yeni = hepsi.filter((b) => b.hedef === hedef && !b.okundu);
        if (!tesis || yeni.length === 0) continue;
        await ilet(tesis.yetkili.telefon, hedef, yeni.length === 1 ? yeni[0] : { baslik: `${yeni.length} yeni bildiriminiz var`, metin: `${tesis.ad} kapalıyken gelen talep ve değişiklikleri inceleyebilirsiniz.`, yol: '/bildirimler' });
      }
    },
    /** Uygulaması silinen telefonları kayıttan çıkarır. */
    async sonuclariDenetle() {
      const hazir = sorulacak.filter((x) => simdi() - x.zaman >= SONUC_MS).slice(0, 300);
      if (hazir.length === 0) return;
      const sonuclar = await iste('getReceipts', { ids: hazir.map((x) => x.id) });
      sorulacak = sorulacak.filter((x) => !hazir.includes(x));
      for (const x of hazir) await hata(sonuclar[x.id], x.jeton);
    },
  };
}
