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
  // SMS bilgileri tanımlı değilse API açılır, ancak hiçbir numarayla giriş yapılamaz.
  const { NETGSM_USERNAME: kullanici, NETGSM_PASSWORD: sifre, NETGSM_HEADER: baslik } = env;
  const sms = kullanici && sifre && baslik ? { kullanici, sifre, baslik } : null;
  // 05xxxxxxxxx -> 5xxxxxxxxx
  const numara = (ad) => (env[ad] ?? '').split(',').map((n) => n.replace(/\D/g, '').slice(-10)).filter((n) => /^5\d{9}$/.test(n));
  const numaralar = numara('SMS_TEST_NUMBERS');
  /** Yeni tesisleri inceleyip yayımlayan kişiler. */
  const yoneticiler = numara('YONETICI_NUMARALARI');
  // Tanımlı değilse SMS yalnızca SMS_TEST_NUMBERS listesindeki numaralara gider.
  const herkese = /^(evet|true|1)$/i.test((env.SMS_HERKESE ?? '').trim());
  const gunlukSms = Number(env.SMS_GUNLUK_SINIR || 300);
  if (!Number.isInteger(gunlukSms) || gunlukSms < 1) throw new Error('SMS_GUNLUK_SINIR pozitif bir tam sayı olmalıdır');
  return { sms, herkese, gunlukSms, numaralar, yoneticiler, mongo: al('MONGO_URL'), veritabani: env.VERITABANI || 'federico', medya: depo('MEDYA'), yedek: depo('YEDEK'), anahtar, port: Number(env.PORT ?? 8080) };
}
