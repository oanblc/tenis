import assert from 'node:assert/strict';
import { test } from 'node:test';

import { haritaBaglantilari, haritaSayfasi } from '../src/tesis/haritaBaglantisi';

const adres = 'Çınar Sokak No: 4 "A" & B <x>, Ataşehir';

test('harita bağlantısı adresi eksiksiz taşır ve tarayıcıya düşer', () => {
  for (const sistem of ['ios', 'android', 'web']) {
    const b = haritaBaglantilari(adres, sistem);
    for (const url of b) assert.equal(new URLSearchParams(url.split('?')[1]).get(url.includes('query=') ? 'query' : 'q'), adres);
    assert.ok(b.at(-1)!.startsWith('https://www.google.com/maps/'));
  }
  assert.ok(haritaBaglantilari(adres, 'android')[0].startsWith('geo:'));
});

test('tesisin yazdığı adres harita sayfasına kod olarak giremez', () => {
  const html = haritaSayfasi(`"></iframe><script>alert('1')</script>`);
  assert.ok(!html.includes('<script'));
  assert.equal(html.match(/<iframe/g)!.length, 1);
});
