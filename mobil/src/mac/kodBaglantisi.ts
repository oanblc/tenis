/** QR kodun açtığı sayfa; telefonun kendi kamerası da bu bağlantıyı açabilir. */
export const KATILMA_YOLU = 'mac-katil';

/** Okutulan QR koddaki maç kodu; başka bir uygulamanın veya sayfanın kodu kabul edilmez. */
export const qrdakiKod = (metin: string): string | null =>
  (/^(?:sporrandevu|exps?):\/\/(?:[^?#\s]*\/)?mac-katil\?kod=(\d{6})$/.exec(metin.trim()) ?? /^https:\/\/[a-z0-9-]+\.boltexpo\.dev\/ac\.html\?kod=(\d{6})$/.exec(metin.trim()))?.[1] ?? null;
/** Telefon kameralarının çoğu yalnızca https bağlantısını açar; paylaşılan deneme sürümünde QR kod bu yüzden açılış sayfasını gösterir. */
export const qrAdresi = (baglanti: string): string => baglanti.replace(/^exps?:\/\/([a-z0-9-]+\.boltexpo\.dev)\/--\/mac-katil\?/, 'https://$1/ac.html?');
let bekleyen: string | null = null;
/** Oyuncu sayfaları kapalıyken açılan bağlantının kodu; giriş yapıldığında veya oyuncu görünümüne geçildiğinde kullanılır. */
export const bekleyenKod = { yaz: (kod: string) => { bekleyen = kod; }, var: () => bekleyen !== null, al: () => { const kod = bekleyen; bekleyen = null; return kod; } };

/** Bağlantıdan gelen değer yalnızca 6 haneli kodsa kullanılır. */
export const baglantiKodu = (kod: unknown): string => (typeof kod === 'string' && /^\d{6}$/.test(kod) ? kod : '');
