import { TEKRAR_SANIYE } from './sahteServis';
import { GirisHatasi } from './servis';

export type DogrulamaSonucu = 'tamam' | 'yanlis' | 'cok-deneme' | 'suresi-doldu';
/** Kodu üreten ve denetleyen sunucu; Netgsm bilgileri yalnızca orada bulunur. */
export interface SmsHizmeti {
  /** SMS gitmeyecekse null döner; numara deneme koduyla doğrulanır. */
  gonder(telefon: string): Promise<{ tekrarSaniye: number } | null>;
  dogrula(telefon: string, kod: string): Promise<DogrulamaSonucu>;
  /** Rezervasyon iptali veya değişikliği. Gönderilemezse hata vermez; bildirim uygulamadaki listede kalır. */
  bilgi(telefon: string, metin: string): Promise<void>;
}

const KAPI = 8096;
/** Geliştirme bilgisayarının yerel ağ adresinden sunucu adresini bulur; internet üzerinden paylaşılan sürümde sunucu yoktur. */
export function smsAdresi(hostUri: string | undefined): string | null {
  const ev = hostUri?.split(/[:/]/)[0] ?? '';
  return ev === 'localhost' || /^(127|10|192\.168|172\.(1[6-9]|2\d|3[01]))\.[\d.]+$/.test(ev) ? `http://${ev}:${KAPI}` : null;
}

export function smsIstemcisi(adres: string, getir: typeof fetch = fetch): SmsHizmeti {
  const iste = async (yol: string, sureMs: number, govde?: object) => {
    const kesici = new AbortController();
    const sayac = setTimeout(() => kesici.abort(), sureMs);
    try {
      const yanit = await getir(adres + yol, { signal: kesici.signal, ...(govde ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde) } : {}) });
      return { durum: yanit.status, veri: await yanit.json() };
    } finally {
      clearTimeout(sayac);
    }
  };
  return {
    async gonder(telefon) {
      // Sunucu çalışmıyorsa SMS'siz devam edilir. Gönderim başladıktan sonraki hatada ise SMS gitmiş olabilir; deneme koduna dönülmez.
      const calisiyor = await iste('/durum', 1500).then((y) => y.durum === 200, () => false);
      if (!calisiyor) return null;
      const { durum, veri } = await iste('/kod/gonder', 20_000, { telefon });
      if (durum === 429) throw new GirisHatasi('bekle', 'Bu numara için günlük doğrulama kodu sınırına ulaşılmıştır. Lütfen daha sonra tekrar deneyiniz.');
      if (durum !== 200) throw new GirisHatasi('baglanti', 'Doğrulama kodu gönderilememiştir. Lütfen kısa bir süre sonra tekrar deneyiniz.');
      return veri.gercek ? { tekrarSaniye: veri.tekrarSaniye ?? TEKRAR_SANIYE } : null;
    },
    async dogrula(telefon, kod) {
      const { durum, veri } = await iste('/kod/dogrula', 10_000, { telefon, kod });
      if (durum !== 200) throw new GirisHatasi('baglanti', 'Doğrulama kodu denetlenememiştir. Lütfen tekrar deneyiniz.');
      return veri.sonuc;
    },
    bilgi: (telefon, metin) => iste('/bilgi/gonder', 20_000, { telefon, metin }).then(() => {}, () => {}),
  };
}
