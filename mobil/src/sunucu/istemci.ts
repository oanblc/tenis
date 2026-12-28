import { GirisHatasi } from '@/giris/servis';
import { RezervasyonHatasi } from '@/rezervasyon/kurallar';

export const API_ADRESI = 'https://federicosports-api.up.railway.app';
export const JETON = 'jeton';

export type Kasa = { oku(anahtar: string): Promise<string | null>; yaz(anahtar: string, deger: string): Promise<void>; sil(anahtar: string): Promise<void> };
export type Yanit = { durum: number; veri: any };

export const baglantiHatasi = (metin: string) => new GirisHatasi('baglanti', metin);

/** Ağ hatası dışındaki her yanıtı durumuyla döner. */
export async function apiIste(getir: typeof fetch, adres: string, yontem: string, yol: string, { jeton, govde }: { jeton?: string; govde?: object } = {}): Promise<Yanit> {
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
    throw baglantiHatasi('Sunucuya ulaşılamamıştır. Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz.');
  } finally {
    clearTimeout(sayac);
  }
}

export function beklenen({ durum, veri }: Yanit): any {
  if (durum === 401) throw new GirisHatasi('oturum', 'Oturumunuz sona ermiştir. Lütfen yeniden giriş yapınız.');
  if (durum === 409 && veri.mesaj) throw new RezervasyonHatasi(veri.hata, veri.mesaj);
  if (durum !== 200) throw baglantiHatasi('İşleminiz tamamlanamamıştır. Lütfen kısa bir süre sonra tekrar deneyiniz.');
  return veri;
}

export type Istemci = { /** Telefonda sunucu oturumu açık mı. */ acik(): Promise<boolean>; islem<T>(ad: string, ...args: unknown[]): Promise<T>; /** Oturum gerektirmeyen veri; bulunamazsa null. */ canli<T>(yol: string): Promise<T | null> };

/** Tesis ve rezervasyon işlemlerini açık oturumla sunucuya iletir. */
export function sunucuIstemcisi(kasaOku: (anahtar: string) => Promise<string | null>, adres = API_ADRESI, getir: typeof fetch = fetch): Istemci {
  const jeton = async () => (JSON.parse((await kasaOku(JETON)) ?? 'null') as { jeton: string } | null)?.jeton;
  return {
    acik: async () => Boolean(await jeton()),
    async canli(yol) {
      const yanit = await apiIste(getir, adres, 'GET', yol);
      return yanit.durum === 404 ? null : beklenen(yanit);
    },
    async islem(ad, ...args) {
      return beklenen(await apiIste(getir, adres, 'POST', '/islem', { jeton: await jeton(), govde: { ad, args } })).sonuc;
    },
  };
}
