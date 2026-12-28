import { Directory, File, Paths } from 'expo-file-system';
import { FileSystemUploadType, uploadAsync } from 'expo-file-system/legacy';

import { baglantiHatasi } from '@/sunucu/istemci';

const klasor = () => new Directory(Paths.document, 'anilar');
let sayac = 0;

/** Kameranın geçici dosyasını uygulama klasörüne taşır; uygulama güncellenince klasörün yolu değişebildiği için yalnızca adı saklanır. */
export async function aniSakla(uri: string): Promise<string> {
  const d = klasor();
  if (!d.exists) d.create({ intermediates: true });
  const kaynak = new File(uri);
  const ad = `${Date.now()}-${++sayac}${kaynak.extension}`;
  await kaynak.move(new File(d, ad));
  return ad;
}
/** Sunucudaki çekimde dosya, kısa süre geçerli bir adrestir. */
export const aniYolu = (dosya: string) => (/^https?:/.test(dosya) ? dosya : new File(klasor(), dosya).uri);
/** Paylaşım için telefondaki dosya; sunucudaki çekim geçici klasöre indirilir. */
export async function aniIndir(dosya: string, ad: string): Promise<string> {
  if (!/^https?:/.test(dosya)) return aniYolu(dosya);
  const hedef = new File(Paths.cache, ad);
  if (!hedef.exists) await File.downloadFileAsync(dosya, hedef);
  return hedef.uri;
}
const TURU: Record<string, string> = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.heic': 'image/heic', '.mp4': 'video/mp4', '.mov': 'video/quicktime' };
export const aniDosyalari = {
  bilgi(dosya: string) {
    const f = new File(klasor(), dosya);
    return { dosyaTuru: TURU[f.extension.toLowerCase()] ?? 'application/octet-stream', boyut: f.size };
  },
  async gonder(dosya: string, adres: string, basliklar: Record<string, string>) {
    const yanit = await uploadAsync(adres, aniYolu(dosya), { httpMethod: 'PUT', uploadType: FileSystemUploadType.BINARY_CONTENT, headers: basliklar }).catch(() => null);
    if (yanit?.status !== 200) throw baglantiHatasi('Çekim gönderilememiştir.');
  },
  sil: (dosya: string) => aniDosyasiSil(dosya),
};
export function aniDosyasiSil(dosya: string) {
  try {
    new File(klasor(), dosya).delete();
  } catch (e) {
    console.warn('Anı dosyası silinemedi', e);
  }
}
