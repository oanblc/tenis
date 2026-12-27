import assert from 'node:assert/strict';
import { test } from 'node:test';

import { aramaBaglantisi, tesisTelefonuGecerli, tesisTelefonuSade, tesisTelefonuYaz } from '../src/giris/telefon';

test('tesis telefonu sabit hat, cep, 0850 ve 444 numaralarını kabul eder', () => {
  for (const [yazi, sade, yaz, ara] of [
    ['+90 (216) 000 00 01', '2160000001', '+90 216 000 00 01', 'tel:+902160000001'],
    ['0532 123 45 67', '5321234567', '+90 532 123 45 67', 'tel:+905321234567'],
    ['0850 000 00 01', '8500000001', '+90 850 000 00 01', 'tel:+908500000001'],
    ['444 00 01', '4440001', '444 00 01', 'tel:4440001'],
  ]) {
    assert.equal(tesisTelefonuSade(yazi), sade);
    assert.ok(tesisTelefonuGecerli(sade));
    assert.equal(tesisTelefonuYaz(sade), yaz);
    assert.equal(aramaBaglantisi(sade), ara);
  }
  for (const kotu of ['', '216', '1160000001', '4450001']) assert.ok(!tesisTelefonuGecerli(kotu));
});
