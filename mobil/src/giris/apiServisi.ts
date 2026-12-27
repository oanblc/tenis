import { birlestir, kodHatasi } from './sahteServis';
import { GirisHatasi, type GirisServisi, type Kullanici, type Roller } from './servis';

export const API_ADRESI = 'https://federicosports-api.up.railway.app';
const JETON = 'jeton';

type Kasa = { oku(anahtar: string): Promise<string | null>; yaz(anahtar: string, deger: string): Promise<void>; sil(anahtar: string): Promise<void> };
type Ic = {
  /** Telefonun şifreli saklama alanı. */
  kasa: Kasa;
  /** Yetkiler henüz sunucuda tutulmaz. */
  roller?: (telefon: string) => Promise<Roller>;
  /** Yalnızca geliştirmede: SMS gönderilmeyen numaralar cihazdaki örnek üyelikle girer. */
  yedek?: GirisServisi;
  adres?: string;
  getir?: typeof fetch;
};

const baglanti = (metin: string) => new GirisHatasi('baglanti', metin);

export function apiServisi({ kasa, roller = async () => ({}), yedek, adres = API_ADRESI, getir = fetch }: Ic): GirisServisi {
  /** Son kodu sunucunun gönderdiği numaralar. */
  const sunucuda = new Set<string>();
  const kayitJetonlari = new Map<string, string>();

  const iste = async (yontem: string, yol: string, { jeton, govde }: { jeton?: string; govde?: object } = {}) => {
    const kesici = new AbortController();
    const sayac = setTimeout(() => kesici.abort(), 20_000);
    try {
      const yanit = await getir(adres + yol, {
        method: yontem,
        signal: kesici.signal,
        headers: { ...(govde ? { 'Content-Type': 'application/json' } : {}), ...(jeton ? { Authorization: `Bearer ${jeton}` } : {}) },
        ...(govde ? { body: JSON.stringify(govde) } : {}),
      });
      return { durum: yanit.status, veri: await yanit.json() };
    } catch {
      throw baglanti('Sunucuya ulaşılamamıştır. Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz.');
    } finally {
      clearTimeout(sayac);
    }
  };
  const beklenen = <T,>({ durum, veri }: { durum: number; veri: T }): T => {
    if (durum === 401) throw new GirisHatasi('oturum', 'Oturumunuz sona ermiştir. Lütfen yeniden giriş yapınız.');
    if (durum !== 200) throw baglanti('İşleminiz tamamlanamamıştır. Lütfen kısa bir süre sonra tekrar deneyiniz.');
    return veri;
  };
  /** Kişinin sunucudaki oturumu; örnek üyelikte null. */
  const jetonu = async (telefon: string) => {
    const kayit = JSON.parse((await kasa.oku(JETON)) ?? 'null') as { telefon: string; jeton: string } | null;
    return kayit?.telefon === telefon ? kayit.jeton : null;
  };
  const ac = async (jeton: string, kullanici: Kullanici) => {
    await kasa.yaz(JETON, JSON.stringify({ telefon: kullanici.telefon, jeton }));
    return birlestir(kullanici, await roller(kullanici.telefon));
  };

  return {
    async kodGonder(telefon) {
      const { durum, veri } = await iste('POST', '/kod/gonder', { govde: { telefon } });
      if (durum === 429) throw new GirisHatasi('bekle', 'Bu numara için günlük doğrulama kodu sınırına ulaşılmıştır. Lütfen daha sonra tekrar deneyiniz.');
      if (durum !== 200) throw baglanti('Doğrulama kodu gönderilememiştir. Lütfen kısa bir süre sonra tekrar deneyiniz.');
      if (veri.gercek) {
        sunucuda.add(telefon);
        return { tekrarSaniye: veri.tekrarSaniye, sms: true };
      }
      sunucuda.delete(telefon);
      if (!yedek) throw baglanti('Bu telefon numarasıyla giriş henüz kullanıma açılmamıştır.');
      return yedek.kodGonder(telefon);
    },
    async kodDogrula(telefon, kod) {
      if (yedek && !sunucuda.has(telefon)) return yedek.kodDogrula(telefon, kod);
      const y = await iste('POST', '/kod/dogrula', { govde: { telefon, kod } });
      if (y.durum !== 200) throw baglanti('Doğrulama kodu denetlenememiştir. Lütfen tekrar deneyiniz.');
      if (y.veri.sonuc !== 'tamam') throw kodHatasi(y.veri.sonuc);
      if (y.veri.kullanici) return ac(y.veri.jeton, y.veri.kullanici);
      kayitJetonlari.set(telefon, y.veri.kayitJetonu);
      return null;
    },
    async kaydol(telefon, ad) {
      if (yedek && !sunucuda.has(telefon)) return yedek.kaydol(telefon, ad);
      const jeton = kayitJetonlari.get(telefon);
      const y = jeton ? await iste('POST', '/kayit', { jeton, govde: { ad } }) : null;
      if (!y || y.durum === 401) throw new GirisHatasi('suresi-doldu', 'Devam edebilmek için telefon numaranızı yeniden doğrulamanız gerekmektedir.');
      const veri = beklenen(y);
      kayitJetonlari.delete(telefon);
      return ac(veri.jeton, veri.kullanici);
    },
    async yetkileriYenile(k) {
      const jeton = await jetonu(k.telefon);
      if (!jeton) return yedek ? yedek.yetkileriYenile(k) : k;
      const guncel = await iste('GET', '/ben', { jeton }).then(beklenen).catch((e: GirisHatasi) => {
        if (e.tur === 'oturum') throw e;
        return k; // Bağlantı yoksa kişi açık oturumuyla devam eder.
      });
      return birlestir(guncel, await roller(k.telefon));
    },
    async adDegistir(telefon, ad) {
      const jeton = await jetonu(telefon);
      if (!jeton) return yedek?.adDegistir(telefon, ad);
      beklenen(await iste('PATCH', '/ben', { jeton, govde: { ad } }));
    },
    async hesapSil(telefon) {
      const jeton = await jetonu(telefon);
      if (!jeton) return yedek?.hesapSil(telefon);
      beklenen(await iste('DELETE', '/ben', { jeton }));
      await kasa.sil(JETON);
    },
    async cik() {
      const kayit = await kasa.oku(JETON);
      if (!kayit) return;
      await kasa.sil(JETON);
      // Bağlantı yoksa da çıkış yapılır; sunucudaki oturum kullanılmadığı için süresi dolunca kapanır.
      await iste('DELETE', '/oturum', { jeton: (JSON.parse(kayit) as { jeton: string }).jeton }).catch(() => {});
    },
  };
}
