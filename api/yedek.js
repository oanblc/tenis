import { createWriteStream } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createGunzip, createGzip } from 'node:zlib';

import { BSON } from 'mongodb';

const { EJSON } = BSON;
const ON = 'gunluk/';
/** Geri yüklenince kapatılmış oturumlar yeniden açılmasın, eski kilitler işlem bekletmesin diye yedeğe girmez. */
const HARIC = ['kod', 'oturum', 'kilit', 'cihaz', 'sayac'];
export const SAKLAMA_GUN = 30;
const gun = (ms) => new Date(ms).toISOString().slice(0, 10);
const anahtar = (g) => `${ON}${g}.jsonl.gz`;

async function* satirlar(db) {
  const adlar = (await db.listCollections({ type: 'collection' }, { nameOnly: true }).toArray()).map((k) => k.name).filter((ad) => !ad.startsWith('system.') && !HARIC.includes(ad));
  for (const k of adlar) for await (const kayit of db.collection(k).find()) yield `${EJSON.stringify({ k, kayit }, { relaxed: false })}\n`;
}

/** O günün yedeği yoksa alır ve süresi dolanları kaldırır. Yeni yedek alındıysa adını döner. */
export async function gunlukYedek(db, depo, simdi = Date.now()) {
  const ad = anahtar(gun(simdi));
  if (await depo.bilgi(ad)) return null;
  const klasor = await mkdtemp(join(tmpdir(), 'yedek-'));
  try {
    const yol = join(klasor, 'yedek.gz');
    await pipeline(Readable.from(satirlar(db)), createGzip(), createWriteStream(yol));
    await depo.dosyaYaz(ad, yol);
  } finally {
    await rm(klasor, { recursive: true, force: true });
  }
  const sinir = anahtar(gun(simdi - SAKLAMA_GUN * 86_400_000));
  for (const eski of (await depo.liste(ON)).filter((a) => a < sinir)) await depo.sil(eski);
  return ad;
}

/** Yedekteki kayıtları hedef veritabanına yazar. Dolu bir veritabanının üzerine yazmaz. */
export async function geriYukle(hedef, depo, g) {
  if ((await hedef.listCollections().toArray()).length) throw new Error('Hedef veritabanı boş olmalıdır');
  let sayi = 0;
  const akis = (await depo.oku(anahtar(g))).pipe(createGunzip());
  for await (const satir of createInterface({ input: akis, crlfDelay: Infinity })) {
    const { k, kayit } = EJSON.parse(satir, { relaxed: false });
    await hedef.collection(k).insertOne(kayit);
    sayi++;
  }
  return sayi;
}
