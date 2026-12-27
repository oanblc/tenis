/** Sunucudaki tesis ve rezervasyonların numarası bu ön ekle başlar; diğerleri telefondaki örneklerdir. */
export const sunucuda = (id?: string | null) => Boolean(id?.startsWith('s-'));
