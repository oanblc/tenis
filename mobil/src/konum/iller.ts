export type Nokta = { enlem: number; boylam: number };

/** İl merkezlerinin yaklaşık konumu; adres sorgusu yapılamadığında en yakın ili bulmak için kullanılır. */
const MERKEZ: Record<string, [enlem: number, boylam: number]> = {
  Adana: [37.0, 35.32], Adıyaman: [37.76, 38.28], Afyonkarahisar: [38.76, 30.54], Ağrı: [39.72, 43.05], Aksaray: [38.37, 34.03], Amasya: [40.65, 35.83], Ankara: [39.93, 32.86],
  Antalya: [36.89, 30.7], Ardahan: [41.11, 42.7], Artvin: [41.18, 41.82], Aydın: [37.85, 27.85], Balıkesir: [39.65, 27.88], Bartın: [41.64, 32.34], Batman: [37.88, 41.13],
  Bayburt: [40.26, 40.23], Bilecik: [40.14, 29.98], Bingöl: [38.88, 40.5], Bitlis: [38.4, 42.11], Bolu: [40.74, 31.61], Burdur: [37.72, 30.29], Bursa: [40.19, 29.06],
  Çanakkale: [40.15, 26.41], Çankırı: [40.6, 33.61], Çorum: [40.55, 34.95], Denizli: [37.77, 29.09], Diyarbakır: [37.91, 40.24], Düzce: [40.84, 31.16], Edirne: [41.68, 26.56],
  Elazığ: [38.67, 39.22], Erzincan: [39.75, 39.5], Erzurum: [39.9, 41.27], Eskişehir: [39.78, 30.52], Gaziantep: [37.07, 37.38], Giresun: [40.91, 38.39], Gümüşhane: [40.46, 39.48],
  Hakkâri: [37.57, 43.74], Hatay: [36.2, 36.16], Iğdır: [39.92, 44.05], Isparta: [37.76, 30.55], İstanbul: [41.01, 28.98], İzmir: [38.42, 27.14], Kahramanmaraş: [37.58, 36.93],
  Karabük: [41.2, 32.63], Karaman: [37.18, 33.22], Kars: [40.6, 43.1], Kastamonu: [41.39, 33.78], Kayseri: [38.72, 35.49], Kilis: [36.72, 37.12], Kırıkkale: [39.85, 33.52],
  Kırklareli: [41.74, 27.23], Kırşehir: [39.15, 34.16], Kocaeli: [40.77, 29.94], Konya: [37.87, 32.48], Kütahya: [39.42, 29.98], Malatya: [38.35, 38.31], Manisa: [38.61, 27.43],
  Mardin: [37.31, 40.74], Mersin: [36.8, 34.63], Muğla: [37.22, 28.36], Muş: [38.73, 41.49], Nevşehir: [38.62, 34.71], Niğde: [37.97, 34.68], Ordu: [40.98, 37.88],
  Osmaniye: [37.07, 36.25], Rize: [41.02, 40.52], Sakarya: [40.76, 30.4], Samsun: [41.29, 36.33], Siirt: [37.93, 41.94], Sinop: [42.03, 35.15], Sivas: [39.75, 37.02],
  Şanlıurfa: [37.16, 38.79], Şırnak: [37.52, 42.46], Tekirdağ: [40.98, 27.51], Tokat: [40.31, 36.55], Trabzon: [41.0, 39.72], Tunceli: [39.11, 39.55], Uşak: [38.68, 29.41],
  Van: [38.5, 43.38], Yalova: [40.65, 29.27], Yozgat: [39.82, 34.81], Zonguldak: [41.45, 31.79],
};
export const ILLER = Object.keys(MERKEZ).sort((a, b) => a.localeCompare(b, 'tr'));

export const ilMerkezi = (il: string): Nokta | null => (MERKEZ[il] ? { enlem: MERKEZ[il][0], boylam: MERKEZ[il][1] } : null);

/** "ISTANBUL", "istanbul" ve "İstanbul" aynı sayılsın diye. */
export const sade = (yazi: string) =>
  yazi
    .replace(/[İIı]/g, 'i')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

/** Yazılan veya telefonun verdiği adın listedeki karşılığı: "Istanbul Province" -> "İstanbul". */
export function ilBul(ad: string | null | undefined): string | null {
  const aranan = sade(ad ?? '').replace(/\s+(ili?|province)$/, '');
  return ILLER.find((il) => sade(il) === aranan) ?? null;
}
export const ayniIl = (a: string, b: string) => sade(a) === sade(b);
/** Adı veya herhangi bir sözcüğü yazılanla başlayan iller. */
export const ilAra = (yazi: string) => ILLER.filter((il) => sade(il).startsWith(sade(yazi)));

/** İki nokta arasındaki kuş uçuşu uzaklık. */
export function uzaklikKm(a: Nokta, b: Nokta): number {
  const r = Math.PI / 180;
  const x = Math.sin(((b.enlem - a.enlem) * r) / 2) ** 2 + Math.cos(a.enlem * r) * Math.cos(b.enlem * r) * Math.sin(((b.boylam - a.boylam) * r) / 2) ** 2;
  return 12_742 * Math.asin(Math.sqrt(x));
}
export const kmYaz = (km: number) => (km < 1 ? '1 km’den yakın' : `${km < 10 ? km.toFixed(1).replace('.', ',').replace(',0', '') : Math.round(km)} km`);

/** Merkezi en yakın il; Türkiye'nin uzağındaki konumda null. */
export function enYakinIl(n: Nokta): string | null {
  const [il, km] = ILLER.map((x) => [x, uzaklikKm(n, { enlem: MERKEZ[x][0], boylam: MERKEZ[x][1] })] as const).reduce((a, b) => (b[1] < a[1] ? b : a));
  return km <= 150 ? il : null;
}

/** Konumu bilinen tesisler yakından uzağa; konumu bilinmeyenler sonda, kendi sırasında. */
export function yakinaGore<T>(liste: T[], ben: Nokta | null, nokta: (x: T) => Nokta | undefined): T[] {
  if (!ben) return liste;
  const km = (x: T) => { const n = nokta(x); return n ? uzaklikKm(ben, n) : Number.MAX_VALUE; };
  return [...liste].sort((a, b) => km(a) - km(b));
}
