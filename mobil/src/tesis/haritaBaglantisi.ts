import type { Nokta } from '@/konum/iller';

/** Belirlenmiş yer varsa adres yerine o kullanılır. Sırayla denenecek bağlantılar: önce telefonun harita uygulaması, ardından tarayıcı. */
export function haritaBaglantilari(adres: string, sistem: string, nokta?: Nokta): string[] {
  const q = encodeURIComponent(adres);
  if (nokta) {
    const yer = `${nokta.enlem},${nokta.boylam}`;
    const web = `https://www.google.com/maps/search/?api=1&query=${yer}`;
    if (sistem === 'ios') return [`https://maps.apple.com/?ll=${yer}&q=${q}`, web];
    if (sistem === 'android') return [`geo:${yer}?q=${yer}`, web];
    return [web];
  }
  const web = `https://www.google.com/maps/search/?api=1&query=${q}`;
  if (sistem === 'ios') return [`https://maps.apple.com/?q=${q}`, web];
  if (sistem === 'android') return [`geo:0,0?q=${q}`, web];
  return [web];
}

// Yayın öncesinde anahtarlı Google Maps Embed API adresiyle değiştirilmelidir; bu adres belgelenmiş bir arayüz değildir.
const onizleme = (adres: string) => `https://maps.google.com/maps?q=${encodeURIComponent(adres).replace(/'/g, '%27')}&hl=tr&z=15&output=embed`;

export const haritaSayfasi = (adres: string, nokta?: Nokta) =>
  `<!doctype html><html lang="tr"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;overflow:hidden}iframe{border:0;width:100%;height:100%}</style></head><body><iframe title="Harita" src="${onizleme(nokta ? `${nokta.enlem},${nokta.boylam}` : adres).replace(/&/g, '&amp;')}"></iframe></body></html>`;
