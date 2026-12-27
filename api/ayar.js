/** Bütün bilgiler Railway değişkenlerinden gelir; eksik olan varsa sunucu açılmaz. */
export function ayarOku(env = process.env) {
  const al = (ad) => {
    if (!env[ad]) throw new Error(`${ad} değişkeni tanımlı değil`);
    return env[ad];
  };
  const depo = (on) => ({
    ad: al(`${on}_BUCKET`), endpoint: al(`${on}_ENDPOINT`), region: env[`${on}_REGION`] || 'auto',
    accessKeyId: al(`${on}_ACCESS_KEY_ID`), secretAccessKey: al(`${on}_SECRET_ACCESS_KEY`),
  });
  const anahtar = al('API_ANAHTARI');
  if (anahtar.length < 32) throw new Error('API_ANAHTARI en az 32 karakter olmalıdır');
  return { mongo: al('MONGO_URL'), veritabani: env.VERITABANI || 'federico', medya: depo('MEDYA'), yedek: depo('YEDEK'), anahtar, port: Number(env.PORT ?? 8080) };
}
