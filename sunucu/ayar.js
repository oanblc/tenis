import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

/** Netgsm bilgileri kopyalanmaz; açılışta Anahtar projesinin git'e girmeyen dosyasından okunur. */
const DOSYA = process.env.NETGSM_ENV ?? join(homedir(), 'Developer/anahtar-api/.env');

export function ayarOku(dosya = DOSYA) {
  const satirlar = Object.fromEntries(
    readFileSync(dosya, 'utf8').split('\n').map((s) => /^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/.exec(s)).filter(Boolean).map(([, ad, deger]) => [ad, deger.replace(/^(["'])(.*)\1$/, '$2')]),
  );
  const { NETGSM_USERNAME: kullanici, NETGSM_PASSWORD: sifre, NETGSM_HEADER: baslik } = satirlar;
  if (!kullanici || !sifre || !baslik) throw new Error(`Netgsm bilgileri bulunamadı: ${dosya}`);
  // 05xxxxxxxxx -> 5xxxxxxxxx
  const numaralar = (satirlar.SMS_TEST_NUMBERS ?? '').split(',').map((n) => n.replace(/\D/g, '').slice(-10)).filter((n) => /^5\d{9}$/.test(n));
  return { kullanici, sifre, baslik, numaralar };
}
