import { Directory, File, Paths } from 'expo-file-system';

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
export const aniYolu = (dosya: string) => new File(klasor(), dosya).uri;
export function aniDosyasiSil(dosya: string) {
  try {
    new File(klasor(), dosya).delete();
  } catch (e) {
    console.warn('Anı dosyası silinemedi', e);
  }
}
