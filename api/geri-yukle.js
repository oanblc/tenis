// Kullanım: node geri-yukle.js 2026-12-28 federico_geri
import { MongoClient } from 'mongodb';

import { ayarOku } from './ayar.js';
import { depo } from './depo.js';
import { geriYukle } from './yedek.js';

const [g, hedef] = process.argv.slice(2);
if (!/^\d{4}-\d{2}-\d{2}$/.test(g ?? '') || !hedef) throw new Error('Kullanım: node geri-yukle.js YYYY-AA-GG hedef_veritabani');
const ayar = ayarOku();
const istemci = await new MongoClient(ayar.mongo).connect();
try {
  console.log(`${await geriYukle(istemci.db(hedef), depo(ayar.yedek), g)} kayıt ${hedef} veritabanına yüklendi.`);
} finally {
  await istemci.close();
}
