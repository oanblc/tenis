/** QR kodun açtığı sayfa; telefonun kendi kamerası da bu bağlantıyı açabilir. */
export const KATILMA_YOLU = 'mac-katil';

/** Okutulan QR koddaki maç kodu; başka bir uygulamanın veya sayfanın kodu kabul edilmez. */
export const qrdakiKod = (metin: string): string | null => /^(?:sporrandevu|exps?):\/\/(?:[^?#\s]*\/)?mac-katil\?kod=(\d{6})$/.exec(metin.trim())?.[1] ?? null;
let bekleyen: string | null = null;
/** Oyuncu sayfaları kapalıyken açılan bağlantının kodu; giriş yapıldığında veya oyuncu görünümüne geçildiğinde kullanılır. */
export const bekleyenKod = { yaz: (kod: string) => { bekleyen = kod; }, var: () => bekleyen !== null, al: () => { const kod = bekleyen; bekleyen = null; return kod; } };

/** Bağlantıdan gelen değer yalnızca 6 haneli kodsa kullanılır. */
export const baglantiKodu = (kod: unknown): string => (typeof kod === 'string' && /^\d{6}$/.test(kod) ? kod : '');
