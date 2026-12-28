import { createHash, createHmac, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';

import { Hata } from './hata.js';

export const TEKRAR_SANIYE = 60;
const GECERLI_MS = 3 * 60_000;
const EN_COK_DENEME = 5;
/** Bir numaraya 24 saatte gönderilebilecek kod. */
export const GUNLUK_SINIR = 6;
const GUN_MS = 24 * 3_600_000;
export const OTURUM_MS = 90 * GUN_MS;
/** Yönetim paneli oturumu uzatılmaz; süre dolunca yeniden kod istenir. */
export const YONETIM_MS = 12 * 3_600_000;
/** Numarası doğrulanan yeni kişinin adını girmesi için tanınan süre. */
const KAYIT_MS = 15 * 60_000;

const telefonGecerli = (t) => typeof t === 'string' && /^5\d{9}$/.test(t);
const adSade = (ad) => (typeof ad === 'string' ? ad.trim().replace(/\s+/g, ' ') : '');
/** Uygulamadaki kuralın aynısıdır. */
function adGecerli(ad) {
  const parcalar = ad.split(' ');
  return parcalar.length >= 2 && ad.length <= 60 && parcalar.every((p) => /^[\p{L}\p{M}'’.-]+$/u.test(p));
}
export const jetonOzeti = (jeton) => createHash('sha256').update(jeton).digest('base64url');
export const kodOzeti = (gizli, telefon, kod) => createHmac('sha256', gizli).update(`${telefon}:${kod}`).digest('base64url');
const esit = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const cakisma = (e) => e.code === 11000;

export async function kimlikDizinleri({ kisiler, oturumlar, kodlar }) {
  await kisiler.createIndex({ telefon: 1 }, { unique: true });
  await oturumlar.createIndex({ bitis: 1 }, { expireAfterSeconds: 0 });
  await oturumlar.createIndex({ telefon: 1 });
  await kodlar.createIndex({ tarih: 1 }, { expireAfterSeconds: 25 * 3600 });
}

/** herkese: true ise numara listesi aranmaz. sinirlar: bağlantı başına ve günlük toplam SMS sınırları. tesisler: kişinin tesis ve rezervasyon kayıtları. gonder null ise SMS bilgileri tanımlı değildir. Kodlar ve oturum anahtarları veritabanında yalnızca özet olarak durur. */
export function kimlik({ kisiler, oturumlar, kodlar, gizli, numaralar, herkese = false, sinirlar, yoneticiler = [], gonder, tesisler, simdi = Date.now, uret = () => String(randomInt(0, 1_000_000)).padStart(6, '0') }) {
  const gorunum = async ({ telefon, ad }) => ({ telefon, ad, ...(await tesisler?.roller(telefon)) });
  const jetonAc = async (tur, telefon, sure) => {
    const jeton = randomBytes(32).toString('base64url');
    await oturumlar.insertOne({ _id: jetonOzeti(jeton), tur, telefon, bitis: new Date(simdi() + sure) });
    return jeton;
  };
  const oturum = async (jeton) => {
    const o = await oturumlar.findOne({ _id: jetonOzeti(jeton), tur: 'oturum', bitis: { $gt: new Date(simdi()) } });
    const kisi = o && (await kisiler.findOne({ telefon: o.telefon }));
    if (!kisi) throw new Hata(401, 'oturum');
    return { o, kisi };
  };

  const yoneticiKisi = async (telefon) => ({ telefon, ad: (await kisiler.findOne({ telefon }))?.ad ?? 'Yönetici' });
  /** Kod doğruysa 'tamam' döner ve kodu kullanılmış sayar. */
  async function kodDenetle(telefon, kod) {
    if (!telefonGecerli(telefon) || typeof kod !== 'string' || !/^\d{6}$/.test(kod)) throw new Hata(400, 'gecersiz');
    // Deneme önce sayılır; aynı anda gönderilen istekler sınırı aşamaz.
    const k = await kodlar.findOneAndUpdate({ _id: telefon }, { $inc: { deneme: 1 } }, { returnDocument: 'before' });
    if (!k?.ozet || simdi() - k.zaman > GECERLI_MS) return 'suresi-doldu';
    if (k.deneme >= EN_COK_DENEME) return 'cok-deneme';
    if (!esit(k.ozet, kodOzeti(gizli, telefon, kod))) return k.deneme + 1 >= EN_COK_DENEME ? 'cok-deneme' : 'yanlis';
    const kullanilan = await kodlar.updateOne({ _id: telefon, ozet: k.ozet }, { $set: { ozet: '' } });
    return kullanilan.modifiedCount ? 'tamam' : 'suresi-doldu';
  }
  const servis = {
    async kodGonder(telefon, ip) {
      if (!telefonGecerli(telefon)) throw new Hata(400, 'gecersiz');
      if (ip) await sinirlar?.baglanti(ip);
      // Listede olmayan numaraya SMS gitmez ve bu numarayla sunucuda oturum açılamaz.
      if (!gonder || !(herkese || numaralar.includes(telefon))) return { gercek: false };
      const an = simdi();
      const eski = await kodlar.findOne({ _id: telefon });
      const kalan = eski ? Math.ceil((eski.zaman + TEKRAR_SANIYE * 1000 - an) / 1000) : 0;
      if (kalan > 0) return { gercek: true, tekrarSaniye: kalan };
      const son = (eski?.gonderimler ?? []).filter((z) => an - z < GUN_MS);
      if (son.length >= GUNLUK_SINIR) throw new Hata(429, 'sinir');
      // Toplam tavan dolsa da yönetici panele girebilir.
      if (sinirlar && !yoneticiler.includes(telefon) && !(await sinirlar.kod())) throw new Hata(429, 'sinir');
      const kod = uret();
      const kayit = { zaman: an, tarih: new Date(an), ozet: kodOzeti(gizli, telefon, kod), deneme: 0, gonderimler: [...son, an] };
      // Aynı anda gelen isteklerden yalnızca kaydı yazabilen SMS gönderir.
      const yazildi = eski
        ? (await kodlar.updateOne({ _id: telefon, zaman: eski.zaman }, { $set: kayit })).modifiedCount === 1
        : await kodlar.insertOne({ _id: telefon, ...kayit }).then(() => true, (e) => { if (cakisma(e)) return false; throw e; });
      if (!yazildi) return { gercek: true, tekrarSaniye: TEKRAR_SANIYE };
      try {
        await gonder(telefon, `Federico Sports doğrulama kodunuz: ${kod}. Kodu kimseyle paylaşmayınız.`);
      } catch (e) {
        await kodlar.updateOne({ _id: telefon, zaman: an }, { $set: { zaman: 0, ozet: '' } });
        console.error(`SMS gönderilemedi: ${e.message}`);
        throw new Hata(502, 'gonderilemedi');
      }
      return { gercek: true, tekrarSaniye: TEKRAR_SANIYE };
    },

    async kodDogrula(telefon, kod) {
      const sonuc = await kodDenetle(telefon, kod);
      if (sonuc !== 'tamam') return { sonuc };
      const kisi = await kisiler.findOne({ telefon });
      return kisi
        ? { sonuc: 'tamam', jeton: await jetonAc('oturum', telefon, OTURUM_MS), kullanici: await gorunum(kisi) }
        : { sonuc: 'tamam', kayitJetonu: await jetonAc('kayit', telefon, KAYIT_MS), kullanici: null };
    },

    async kaydol(kayitJetonu, yazilan) {
      const ad = adSade(yazilan);
      if (!adGecerli(ad)) throw new Hata(400, 'gecersiz');
      const k = await oturumlar.findOneAndDelete({ _id: jetonOzeti(kayitJetonu), tur: 'kayit', bitis: { $gt: new Date(simdi()) } });
      if (!k) throw new Hata(401, 'oturum');
      const { telefon } = k;
      try {
        await kisiler.insertOne({ _id: randomUUID(), telefon, ad, kayit: new Date(simdi()) });
      } catch (e) {
        // Başka bir cihazda az önce kaydolmuş; numara doğrulandığı için aynı hesabın oturumu açılır.
        if (!cakisma(e)) throw e;
      }
      return { jeton: await jetonAc('oturum', telefon, OTURUM_MS), kullanici: await gorunum(await kisiler.findOne({ telefon })) };
    },

    async ben(jeton) {
      const { o, kisi } = await oturum(jeton);
      // Uygulamayı kullanan kişinin oturumu uzar; her istekte yazılmasın diye günde bir kez.
      if (o.bitis.getTime() - simdi() < OTURUM_MS - GUN_MS) await oturumlar.updateOne({ _id: o._id }, { $set: { bitis: new Date(simdi() + OTURUM_MS) } });
      return gorunum(kisi);
    },
    /** Açık oturumun sahibi. */
    async kisi(jeton) {
      const { o, kisi: { telefon, ad } } = await oturum(jeton);
      return { telefon, ad, oturum: o._id };
    },
    async adDegistir(jeton, yazilan) {
      const { kisi } = await oturum(jeton);
      const ad = adSade(yazilan);
      if (!adGecerli(ad)) throw new Hata(400, 'gecersiz');
      await kisiler.updateOne({ _id: kisi._id }, { $set: { ad } });
      await tesisler?.adDegisti(kisi.telefon, ad);
      return gorunum({ ...kisi, ad });
    },
    cik: (jeton) => oturumlar.deleteOne({ _id: jetonOzeti(jeton) }),
    /** Hesabı ve bütün cihazlardaki oturumlarını siler. */
    async hesapSil(jeton) {
      const { kisi } = await oturum(jeton);
      await tesisler?.hesapSiliniyor(kisi.telefon);
      await oturumlar.deleteMany({ telefon: kisi.telefon });
      await kisiler.deleteOne({ _id: kisi._id });
    },

    /** Yönetici olmayan numaraya kod gitmez; yanıt aynı olduğu için kimin yönetici olduğu anlaşılmaz. */
    async yonetimKodu(telefon, ip) {
      if (!telefonGecerli(telefon)) throw new Hata(400, 'gecersiz');
      if (ip) await sinirlar?.baglanti(ip);
      if (!yoneticiler.includes(telefon)) return { tekrarSaniye: TEKRAR_SANIYE };
      const { gercek, tekrarSaniye } = await servis.kodGonder(telefon);
      if (!gercek) throw new Hata(502, 'gonderilemedi');
      return { tekrarSaniye };
    },
    async yonetimGirisi(telefon, kod) {
      if (!yoneticiler.includes(telefon)) return { sonuc: 'yanlis' };
      const sonuc = await kodDenetle(telefon, kod);
      if (sonuc !== 'tamam') return { sonuc };
      return { sonuc, jeton: await jetonAc('yonetim', telefon, YONETIM_MS), kisi: await yoneticiKisi(telefon) };
    },
    /** Panel oturumunun sahibi. Yöneticilikten çıkarılan kişinin açık oturumu da geçersizdir. */
    async yonetici(jeton) {
      const o = jeton && (await oturumlar.findOne({ _id: jetonOzeti(jeton), tur: 'yonetim', bitis: { $gt: new Date(simdi()) } }));
      if (!o || !yoneticiler.includes(o.telefon)) throw new Hata(401, 'oturum');
      return yoneticiKisi(o.telefon);
    },
  };
  return servis;
}
