/** Metin her zaman düğüm olarak eklenir; kullanıcıların yazdığı içerik HTML olarak yorumlanmaz. */
const ekle = (d, cocuklar) => { for (const c of cocuklar.flat(9)) if (c !== null && c !== undefined && c !== false) d.append(c); return d; };
function ozellik(d, o = {}) {
  for (const [a, v] of Object.entries(o)) {
    if (v === null || v === undefined || v === false) continue;
    if (a.startsWith('on')) d.addEventListener(a.slice(2), v);
    else d.setAttribute(a, v === true ? '' : v);
  }
  return d;
}
const h = (ad, o, ...c) => ekle(ozellik(document.createElement(ad), o), c);
const s = (ad, o, ...c) => ekle(ozellik(document.createElementNS('http://www.w3.org/2000/svg', ad), o), c);

const kok = document.getElementById('kok');
const sayi = (n) => n.toLocaleString('tr-TR');
const tl = (n) => `${sayi(n)}\u00A0TL`;
const iki = (n) => String(n).padStart(2, '0');
const BOLGE = { timeZone: 'Europe/Istanbul' };
const tarih = (t) => (t ? new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', ...BOLGE }) : 'Kayıt yok');
const zaman = (t) => new Date(t).toLocaleString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', ...BOLGE });
const gunAdi = (g, o = { day: 'numeric', month: 'long', weekday: 'long' }) => new Date(`${g}T12:00:00Z`).toLocaleDateString('tr-TR', { ...o, timeZone: 'UTC' });
const bugun = () => new Date().toLocaleDateString('sv-SE', BOLGE);
const gunEkle = (g, n) => new Date(Date.parse(`${g}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const telefon = (t) => (t ? t.replace(/^(\d{3})(\d{3})(\d{2})(\d{2})$/, '0$1 $2 $3 $4') : 'Belirtilmemiş');

const TESIS_DURUMU = { bekliyor: ['İnceleme bekliyor', 'bekle'], onayli: ['Yayında', 'iyi'], duzeltme: ['Düzeltme istendi', 'kotu'] };
const REZ_DURUMU = { bekliyor: ['Yanıt bekliyor', 'bekle'], onayli: ['Onaylı', 'iyi'], tamamlandi: ['Tamamlandı', 'bilgi'], iptal: ['İptal edildi', 'kotu'], reddedildi: ['Reddedildi', 'kotu'], 'suresi-doldu': ['Yanıtsız kaldı', ''] };
const ZEMIN = { toprak: 'Toprak', sert: 'Sert', cim: 'Çim', hali: 'Halı' };
const etiket = ([ad, tur]) => h('span', { class: `etiket ${tur}` }, ad);
const rezDurumu = (r) => etiket(r.durum === 'iptal' ? [r.iptalEden === 'tesis' ? 'Tesis iptal etti' : 'Oyuncu iptal etti', 'kotu'] : REZ_DURUMU[r.durum]);

let bildirimSayaci;
function bildir(m) {
  const b = document.getElementById('bildirim');
  // Açık pencere sayfanın üstünde durduğu için ileti, pencere kapandıktan sonra gösterilir.
  b.textContent = m;
  clearTimeout(bildirimSayaci);
  bildirimSayaci = setTimeout(() => { b.textContent = ''; }, 5000);
}

class OturumBitti extends Error {}
const HATALAR = { gonderilemedi: 'Doğrulama kodu gönderilemedi. Lütfen daha sonra yeniden deneyiniz.', sinir: 'Bugün için kod gönderme sınırına ulaşıldı. Lütfen yarın yeniden deneyiniz.', gecersiz: 'Girilen bilgiler geçerli değildir.', yok: 'Aradığınız kayıt bulunamadı.' };
async function iste(yontem, uc, govde) {
  let y;
  try {
    y = await fetch(`api/${uc}`, { method: yontem, headers: govde ? { 'Content-Type': 'application/json' } : {}, body: govde && JSON.stringify(govde) });
  } catch { throw new Error('Sunucuya ulaşılamadı. Lütfen internet bağlantınızı denetleyiniz.'); }
  const v = await y.json().catch(() => ({}));
  if (y.status === 401) throw new OturumBitti('Oturumunuzun süresi doldu. Lütfen yeniden giriş yapınız.');
  if (!y.ok) throw new Error(v.mesaj ?? HATALAR[v.hata] ?? 'İşlem tamamlanamadı. Lütfen yeniden deneyiniz.');
  return v;
}
const islem = async (ad, ...args) => (await iste('POST', 'islem', { ad, args })).sonuc;

/** İşlem sürerken düğmeyi kapatır; hata olursa verilen yere yazar. */
async function calistir(dugme, hata, is) {
  dugme.disabled = true;
  hata.textContent = '';
  try { await is(); } catch (e) {
    if (e instanceof OturumBitti) { document.querySelector('dialog')?.remove(); girisEkrani(e.message); } else hata.textContent = e.message;
  } finally { dugme.disabled = false; }
}

/** Yazılırken "5xx xxx xx xx" biçimini uygular; imleç yazılan rakamın yanında kalır. */
const telefonSade = (m) => m.replace(/\D/g, '').replace(/^(90|0)+/, '').slice(0, 10);
const telefonBicimle = (no) => [no.slice(0, 3), no.slice(3, 6), no.slice(6, 8), no.slice(8)].filter(Boolean).join(' ');
function maskele(alan, sade, bicimle) {
  alan.addEventListener('input', () => {
    const once = sade(alan.value.slice(0, alan.selectionStart)).length;
    alan.value = bicimle(sade(alan.value));
    let yer = 0;
    for (let n = 0; n < once && yer < alan.value.length; yer++) if (/\d/.test(alan.value[yer])) n++;
    alan.setSelectionRange(yer, yer);
  });
  return alan;
}

/* Giriş */
function girisEkrani(mesaj = '') {
  document.title = 'Yönetim paneli | Federico Sports';
  let no = '';
  const hata = h('p', { class: 'hata', role: 'alert' }, mesaj);
  const goster = (...c) => kok.replaceChildren(h('div', { class: 'giris' }, ...c));
  const form = (gonder, ...c) => h('form', { novalidate: true, onsubmit: (e) => { e.preventDefault(); gonder(e.submitter ?? e.target.querySelector('button')); } }, h('img', { src: 'logo-sports-altta.svg', alt: 'Federico Sports' }), ...c);

  const numara = () => {
    const alan = maskele(h('input', { type: 'tel', inputmode: 'numeric', autocomplete: 'tel-national', placeholder: '5xx xxx xx xx', id: 'no', value: telefonBicimle(no) }), telefonSade, telefonBicimle);
    goster(form((d) => calistir(d, hata, async () => {
      no = telefonSade(alan.value);
      if (!/^5\d{9}$/.test(no)) throw new Error('Lütfen 5 ile başlayan 10 haneli cep telefonu numaranızı giriniz.');
      await iste('POST', 'kod', { telefon: no });
      hata.textContent = '';
      kod();
    }), h('div', {}, h('h1', {}, 'Yönetim paneli'), h('p', {}, 'Bu alan yalnızca platform yöneticilerine açıktır.')),
    h('div', { class: 'alan' }, h('label', { for: 'no' }, 'Cep telefonu numarası'), h('div', { class: 'telefon-alan' }, '+90', alan)),
    hata, h('button', { class: 'dugme' }, 'Doğrulama kodu gönder')));
    alan.focus();
  };
  const kod = () => {
    const alan = maskele(h('input', { inputmode: 'numeric', autocomplete: 'one-time-code', id: 'kod' }), (m) => m.replace(/\D/g, '').slice(0, 6), (m) => m);
    goster(form((d) => calistir(d, hata, async () => {
      if (!/^\d{6}$/.test(alan.value)) throw new Error('Lütfen 6 haneli doğrulama kodunu giriniz.');
      const y = await iste('POST', 'giris', { telefon: no, kod: alan.value });
      if (y.sonuc !== 'tamam') throw new Error({ yanlis: 'Doğrulama kodu hatalıdır.', 'cok-deneme': 'Çok fazla hatalı deneme yapıldı. Lütfen yeni kod isteyiniz.', 'suresi-doldu': 'Doğrulama kodunun süresi doldu. Lütfen yeni kod isteyiniz.' }[y.sonuc]);
      cerceve(y.ad);
    }), h('div', {}, h('h1', {}, 'Doğrulama kodu'), h('p', {}, `${telefon(no)} numarası yönetici olarak tanımlıysa 6 haneli kod SMS ile gönderilir.`)),
    h('label', { class: 'alan' }, 'Kod', alan), hata, h('button', { class: 'dugme' }, 'Giriş yapınız'),
    h('button', { class: 'dugme ikincil', type: 'button', onclick: () => { hata.textContent = ''; numara(); } }, 'Numarayı değiştiriniz')));
    alan.focus();
  };
  numara();
}

/* Çerçeve */
const SAYFALAR = [['ozet', 'Genel bakış'], ['tesisler', 'Tesisler'], ['kullanicilar', 'Kullanıcılar'], ['sikayetler', 'Şikâyetler'], ['rezervasyonlar', 'Rezervasyonlar'], ['raporlar', 'Raporlar'], ['haberler', 'Haberler'], ['kayitlar', 'İşlem kayıtları']];
let ana, menu, rozetler;
function cerceve(ad) {
  rozetler = { tesisler: h('span', { class: 'rozet', hidden: true }), sikayetler: h('span', { class: 'rozet', hidden: true }) };
  menu = h('nav', { 'aria-label': 'Yönetim' }, SAYFALAR.map(([id, isim]) => h('a', { href: `#${id}` }, isim, rozetler[id])));
  ana = h('main', { tabindex: -1 });
  const cik = h('button', { class: 'dugme ikincil', onclick: async () => { await iste('POST', 'cikis', {}).catch(() => {}); girisEkrani(); } }, 'Çıkış');
  kok.replaceChildren(h('div', { class: 'duzen' }, h('div', { class: 'yan' }, h('img', { class: 'dik', src: 'logo-sports-altta.svg', alt: 'Federico Sports' }), h('img', { class: 'yatay', src: 'federico-sports-yatay.svg', alt: 'Federico Sports' }), menu, h('div', { class: 'kimlik' }, h('span', {}, ad), cik)), ana));
  git();
}
async function rozetYaz() {
  const sayim = await islem('bekleyen').catch(() => ({}));
  for (const [ad, rozet] of Object.entries(rozetler)) {
    const n = sayim[ad] ?? 0;
    rozet.textContent = n;
    rozet.hidden = !n;
    rozet.setAttribute('aria-label', `${n} ${ad === 'tesisler' ? 'tesis' : 'şikâyet'} inceleme bekliyor`);
  }
}

let sira = 0;
async function git() {
  if (!ana?.isConnected) return;
  const [ad = 'ozet', id] = location.hash.slice(1).split('/');
  const sayfa = Object.hasOwn(EKRANLAR, ad) ? ad : 'ozet';
  const bu = ++sira;
  const isim = SAYFALAR.find(([x]) => x === sayfa)[1];
  document.title = `${isim} | Federico Sports yönetim`;
  for (const a of menu.children) a.getAttribute('href') === `#${sayfa}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  ana.replaceChildren(h('p', { class: 'bos' }, 'Yükleniyor…'));
  try {
    const icerik = await EKRANLAR[sayfa](id);
    if (bu !== sira) return;
    ana.replaceChildren(...icerik.filter(Boolean));
    scrollTo(0, 0);
    ana.focus({ preventScroll: true });
    rozetYaz();
  } catch (e) {
    if (bu !== sira) return;
    if (e instanceof OturumBitti) girisEkrani(e.message);
    else ana.replaceChildren(h('div', { class: 'kart' }, h('p', { class: 'hata' }, e.message), h('br'), h('button', { class: 'dugme', onclick: git }, 'Yeniden deneyiniz')));
  }
}
addEventListener('hashchange', git);

/* Ortak parçalar */
const baslik = (ad, ...son) => h('div', { class: 'baslik' }, h('h1', {}, ad), son.length > 0 && h('div', { class: 'son' }, son));
const kart = (ad, ...c) => h('section', { class: 'kart' }, ad && h('h2', {}, ad), ...c);
const kutu = (n, ad, alt) => h('div', { class: 'sayi' }, h('b', {}, n), h('span', {}, ad), alt && h('small', {}, alt));
const bilgiler = (satirlar) => h('dl', {}, satirlar.map(([a, b]) => [h('dt', {}, a), h('dd', {}, b)]));
/** sutunlar: [başlık, hücre, sınıf] */
function tablo(sutunlar, satirlar, bos, yol) {
  if (!satirlar.length) return h('p', { class: 'bos' }, bos);
  return h('div', { class: 'tablo' }, h('table', {}, h('thead', {}, h('tr', {}, sutunlar.map(([ad, , sinif]) => h('th', { class: sinif, scope: 'col' }, ad)))),
    h('tbody', {}, satirlar.map((x) => h('tr', yol ? { class: 'gidilir', onclick: (e) => { if (!e.target.closest('a')) location.hash = yol(x); } } : {}, sutunlar.map(([, hucre, sinif]) => h('td', { class: sinif }, hucre(x))))))));
}
const sayfalama = ({ toplam, sayfaBoyu }, sayfa, git_) => toplam > sayfaBoyu && h('div', { class: 'sayfalama' },
  `${sayi((sayfa - 1) * sayfaBoyu + 1)}–${sayi(Math.min(toplam, sayfa * sayfaBoyu))} / ${sayi(toplam)}`,
  h('button', { class: 'dugme ikincil', disabled: sayfa === 1, onclick: () => git_(sayfa - 1) }, 'Önceki'),
  h('button', { class: 'dugme ikincil', disabled: sayfa * sayfaBoyu >= toplam, onclick: () => git_(sayfa + 1) }, 'Sonraki'));

function cubuklar(veri, { ad, deger, alt, aciklama }) {
  const G = 1000, Y = 190, TABAN = 160;
  const enCok = Math.max(...veri.map(deger));
  if (!enCok) return h('p', { class: 'bos' }, 'Bu dönemde gösterilecek rezervasyon bulunmamaktadır.');
  const ust = enCok < 4 ? 4 : Math.ceil(enCok / 4) * 4;
  const y = (n) => TABAN - (n / ust) * (TABAN - 12);
  const sol = 40, en = (G - sol) / veri.length, kalin = Math.max(1, Math.min(28, en - 2));
  const ipucu = h('div', { class: 'ipucu', hidden: true });
  const kutu_ = h('div', { class: 'grafik' });
  const adim = Math.ceil(veri.length / 7);
  const cizim = s('svg', { viewBox: `0 0 ${G} ${Y}`, preserveAspectRatio: 'none', role: 'img', 'aria-label': aciklama },
    [0, ust / 2, ust].map((n) => s('line', { x1: sol, x2: G, y1: y(n), y2: y(n) })),
    veri.map((v, i) => {
      const n = deger(v), x = sol + i * en + (en - kalin) / 2, boy = TABAN - y(n), k = Math.min(4, boy, kalin / 2);
      const goster = () => { ipucu.textContent = `${ad(v)}: ${sayi(n)} rezervasyon`; ipucu.hidden = false; ipucu.style.left = `${Math.min(86, Math.max(14, ((x + kalin / 2) / G) * 100))}%`; ipucu.style.top = `${y(n) - 6}px`; };
      return s('g', { onmouseenter: goster, onmouseleave: () => { ipucu.hidden = true; } },
        s('rect', { class: 'yakala', x: sol + i * en, y: 0, width: en, height: TABAN }),
        n > 0 && s('path', { class: 'cubuk', d: `M${x} ${TABAN}V${y(n) + k}q0 ${-k} ${k} ${-k}h${kalin - 2 * k}q${k} 0 ${k} ${k}V${TABAN}z` }));
    }));
  // Yazılar ayrı katmandadır; çizim genişlerken harfler esnemez.
  const yazilar = [...[0, ust / 2, ust].map((n) => [0, y(n) - 9, sayi(n), false]), ...veri.flatMap((v, i) => (i % adim ? [] : [[((sol + (i + 0.5) * en) / G) * 100, TABAN + 8, alt(v), true]]))];
  ekle(kutu_, [cizim, yazilar.map(([x, t, m, orta]) => { const e = h('span', { class: orta ? 'eksen orta' : 'eksen', 'aria-hidden': 'true' }, m); e.style.left = `${x}%`; e.style.top = `${t}px`; return e; }), ipucu]);
  return kutu_;
}

/** Açıklama istenen ya da onay gereken işlemler için pencere. */
function pencere({ ad, metin, alan, enAz = 5, dugme, tehlike, yap }) {
  const hata = h('p', { class: 'hata', role: 'alert' });
  const giris = alan && h('textarea', { maxlength: 300, required: true });
  const d = h('dialog', { onclose: () => d.remove() }, h('form', { method: 'dialog', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    calistir(e.target.querySelector('.asil'), hata, async () => {
      if (alan && giris.value.trim().length < enAz) throw new Error(`Açıklama en az ${enAz} karakter olmalıdır.`);
      bildir(await yap(giris?.value.trim()));
      d.close();
      git();
    });
  } }, h('h2', {}, ad), h('p', {}, metin), alan && h('label', { class: 'alan' }, alan, giris), hata,
  h('div', { class: 'dugmeler' }, h('button', { class: 'dugme ikincil', type: 'button', onclick: () => d.close() }, 'Vazgeç'), h('button', { class: `dugme asil ${tehlike ? 'tehlike' : ''}` }, dugme))));
  document.body.append(d);
  d.showModal();
}

function haberPenceresi(x, turnuvalar) {
  const hata = h('p', { class: 'hata', role: 'alert' });
  const ad = h('input', { maxlength: 80, value: x?.baslik });
  const yazi = h('textarea', { maxlength: 600 }, x?.metin);
  const turnuva = h('select', {}, h('option', { value: '' }, 'Yok'), turnuvalar.map((t) => h('option', { value: t.id, selected: t.id === x?.turnuvaId }, t.ad)));
  const kaydet = (yayinda) => (e) => calistir(e.currentTarget, hata, async () => {
    if (ad.value.trim().length < 3) throw new Error('Başlık en az 3 karakter olmalıdır.');
    if (yazi.value.trim().length < 10) throw new Error('Haber metni en az 10 karakter olmalıdır.');
    await islem('haberKaydet', x?.id ?? null, { baslik: ad.value, metin: yazi.value, turnuvaId: turnuva.value || null, yayinda });
    bildir(yayinda ? 'Haber yayımlandı.' : x?.yayinda ? 'Haber yayından kaldırıldı.' : 'Taslak kaydedildi.');
    d.close();
    git();
  });
  const d = h('dialog', { onclose: () => d.remove() }, h('form', { onsubmit: (e) => e.preventDefault() }, h('h2', {}, x ? 'Haberi düzenle' : 'Haber ekle'),
    h('label', { class: 'alan' }, 'Başlık', ad), h('label', { class: 'alan' }, 'Metin (en fazla 600 karakter)', yazi), h('label', { class: 'alan' }, 'İlgili turnuva', turnuva), hata,
    h('div', { class: 'dugmeler' }, h('button', { class: 'dugme ikincil', type: 'button', onclick: () => d.close() }, 'Vazgeç'),
      h('button', { class: `dugme ${x?.yayinda ? 'tehlike' : 'ikincil'}`, type: 'button', onclick: kaydet(false) }, x?.yayinda ? 'Yayından kaldır' : 'Taslak kaydet'),
      h('button', { class: 'dugme', type: 'button', onclick: kaydet(true) }, x?.yayinda ? 'Değişiklikleri kaydet' : 'Yayımla'))));
  document.body.append(d);
  d.showModal();
  ad.focus();
}

/* Ekranlar */
const tesisSutunlari = [
  ['Tesis', (t) => [h('a', { href: `#tesisler/${t.id}` }, t.ad), h('small', {}, `${t.semt}, ${t.sehir}`)]],
  ['Yetkili', (t) => t.yetkili], ['Kort', (t) => t.kort, 'sag'], ['Kayıt tarihi', (t) => tarih(t.kayit), 'gizli-dar'], ['Durum', (t) => etiket(TESIS_DURUMU[t.durum])],
];
const tesisYolu = (t) => `tesisler/${t.id}`;

const EKRANLAR = {
  async ozet() {
    const o = await islem('ozet');
    return [
      baslik('Genel bakış'),
      h('div', { class: 'sayilar' },
        kutu(sayi(o.bekleyen), 'İnceleme bekleyen tesis', o.duzeltme ? `${o.duzeltme} tesisten düzeltme bekleniyor` : null),
        kutu(sayi(o.yayinda), 'Yayındaki tesis'), kutu(sayi(o.kisi), 'Kayıtlı kullanıcı', `Son 7 günde ${sayi(o.yeniKisi)} yeni kayıt`),
        kutu(sayi(o.bugun), 'Bugünkü rezervasyon', `Önümüzdeki 13 günde ${sayi(o.yaklasan)} onaylı`)),
      kart('İnceleme bekleyen tesisler', tablo(tesisSutunlari.slice(0, 4), o.bekleyenler, 'İnceleme bekleyen tesis bulunmamaktadır.', tesisYolu)),
      kart('Son 30 günün rezervasyonları', gunGrafigi(o.gunler)),
    ];
  },

  async tesisler(id) {
    if (id) return tesisSayfasi(id);
    const hepsi = await islem('tesisler');
    let durum = hepsi.some((t) => t.durum === 'bekliyor') ? 'bekliyor' : '';
    const liste = h('section', { class: 'kart' });
    const secenek = h('div', { class: 'secenek', role: 'group', 'aria-label': 'Durum' });
    const ara = h('input', { type: 'search', placeholder: 'Tesis, ilçe, il veya yetkili', oninput: () => ciz() });
    const ciz = () => {
      const k = ara.value.trim().toLocaleLowerCase('tr');
      secenek.replaceChildren(...[['', 'Tümü'], ['bekliyor', 'İnceleme bekleyen'], ['onayli', 'Yayında'], ['duzeltme', 'Düzeltme istenen']].map(([d, ad]) =>
        h('button', { 'aria-pressed': String(d === durum), onclick: () => { durum = d; ciz(); } }, `${ad} (${hepsi.filter((t) => !d || t.durum === d).length})`)));
      liste.replaceChildren(tablo(tesisSutunlari, hepsi.filter((t) => (!durum || t.durum === durum) && `${t.ad} ${t.semt} ${t.sehir} ${t.yetkili}`.toLocaleLowerCase('tr').includes(k)), 'Bu ölçütlere uygun tesis bulunmamaktadır.', tesisYolu));
    };
    ciz();
    return [baslik('Tesisler'), h('div', { class: 'suzgec' }, h('label', { class: 'alan genis' }, 'Arama', ara), secenek), liste];
  },

  async kullanicilar(id) {
    if (id) return kullaniciSayfasi(id);
    const liste = h('section', { class: 'kart' });
    let ara = '', bekle, sonIstek = 0;
    const getir = async (sayfa = 1) => {
      const bu = ++sonIstek;
      const v = await islem('kullanicilar', ara, sayfa);
      if (bu !== sonIstek) return;
      liste.replaceChildren(tablo([
        ['Kullanıcı', (k) => h('a', { href: `#kullanicilar/${k.id}` }, k.ad)], ['Telefon', (k) => k.telefon], ['Tesisi', (k) => k.tesis ?? '', 'gizli-dar'],
        ['Rezervasyon', (k) => sayi(k.rezervasyon), 'sag'], ['Kayıt tarihi', (k) => tarih(k.kayit), 'gizli-dar'],
      ], v.satirlar, 'Bu ölçütlere uygun kullanıcı bulunmamaktadır.', (k) => `kullanicilar/${k.id}`), ...[sayfalama(v, sayfa, (n) => guvenli(() => getir(n)))].filter(Boolean));
    };
    await getir();
    const alan = h('input', { type: 'search', placeholder: 'Ad, soyad veya telefon numarası', oninput: () => { clearTimeout(bekle); bekle = setTimeout(() => { ara = alan.value; guvenli(getir); }, 300); } });
    return [baslik('Kullanıcılar'), h('label', { class: 'alan' }, 'Arama', alan), liste];
  },

  async sikayetler(id) {
    if (id) return sikayetSayfasi(id);
    const hepsi = await islem('sikayetler');
    const sutunlar = [['Şikâyet edilen', (x) => h('a', { href: `#sikayetler/${x.id}` }, x.edilen)], ['Neden', (x) => NEDEN[x.neden]], ['Şikâyet eden', (x) => x.sikayetci, 'gizli-dar'], ['Tarih', (x) => zaman(x.zaman)]];
    const yol = (x) => `sikayetler/${x.id}`;
    return [
      baslik('Şikâyetler'),
      kart('İnceleme bekleyenler', tablo(sutunlar, hepsi.filter((x) => !x.karar), 'İnceleme bekleyen şikâyet bulunmamaktadır.', yol)),
      kart('Sonuçlananlar', tablo([...sutunlar, ['Karar', (x) => etiket(KARAR[x.karar.tur])]], hepsi.filter((x) => x.karar), 'Sonuçlanan şikâyet bulunmamaktadır.', yol)),
    ];
  },

  async rezervasyonlar() {
    const tesisler = await islem('tesisler');
    const g = bugun();
    const bas = h('input', { type: 'date', value: g }), bit = h('input', { type: 'date', value: gunEkle(g, 13) });
    const tesis = h('select', {}, h('option', { value: '' }, 'Tümü'), tesisler.map((t) => h('option', { value: t.id }, t.ad)));
    const durum = h('select', {}, h('option', { value: '' }, 'Tümü'), Object.entries(REZ_DURUMU).map(([d, [ad]]) => h('option', { value: d }, ad)));
    const liste = h('section', { class: 'kart' });
    const getir = async (sayfa = 1) => {
      if (!donemUygun(bas.value, bit.value)) return void liste.replaceChildren(h('p', { class: 'hata' }, DONEM_HATASI));
      const v = await islem('rezervasyonlar', { bas: bas.value, bit: bit.value, ...(tesis.value && { tesisId: tesis.value }), ...(durum.value && { durum: durum.value }) }, sayfa);
      liste.replaceChildren(h('h2', {}, `${sayi(v.toplam)} rezervasyon`), rezTablosu(v.satirlar, 'Bu ölçütlere uygun rezervasyon bulunmamaktadır.'), ...[sayfalama(v, sayfa, (n) => guvenli(() => getir(n)))].filter(Boolean));
    };
    for (const a of [bas, bit, tesis, durum]) a.addEventListener('change', () => guvenli(getir));
    await getir();
    return [baslik('Rezervasyonlar'), h('div', { class: 'suzgec' }, [['Başlangıç', bas], ['Bitiş', bit], ['Tesis', tesis], ['Durum', durum]].map(([ad, a]) => h('label', { class: 'alan' }, ad, a))), liste];
  },

  async raporlar() {
    const g = bugun();
    const bas = h('input', { type: 'date', value: gunEkle(g, -29) }), bit = h('input', { type: 'date', value: g });
    const govde = h('div', {});
    let rapor = null;
    const indir = h('button', { class: 'dugme', onclick: () => csvIndir(rapor) }, 'Excel için indir (CSV)');
    const hazir = h('div', { class: 'secenek', role: 'group', 'aria-label': 'Dönem' }, [['Son 7 gün', 6], ['Son 30 gün', 29], ['Son 90 gün', 89]].map(([ad, n]) => h('button', { 'data-gun': n, onclick: () => { bas.value = gunEkle(bugun(), -n); bit.value = bugun(); guvenli(getir); } }, ad)));
    const getir = async () => {
      for (const b of hazir.children) b.setAttribute('aria-pressed', String(bit.value === bugun() && bas.value === gunEkle(bugun(), -b.dataset.gun)));
      rapor = null; indir.disabled = true;
      if (!donemUygun(bas.value, bit.value)) return void govde.replaceChildren(h('p', { class: 'hata' }, DONEM_HATASI));
      const istenen = `${bas.value} ${bit.value}`;
      const r = await islem('rapor', bas.value, bit.value);
      if (istenen !== `${bas.value} ${bit.value}`) return;
      rapor = r; indir.disabled = false;
      const t = r.toplam;
      const iptal = t.oyuncuIptal + t.tesisIptal;
      govde.replaceChildren(
        h('div', { class: 'sayilar' }, kutu(sayi(t.gerceklesen), 'Onaylı rezervasyon', `${sayi(t.toplam)} kayıt içinden`), kutu(sayi(t.saat), 'Kiralanan saat'), kutu(tl(t.tutar), 'Rezervasyon tutarı', 'Ödemeler tesiste alınır'),
          kutu(sayi(iptal), 'İptal', iptal ? `${sayi(t.oyuncuIptal)} oyuncu, ${sayi(t.tesisIptal)} tesis` : null)),
        h('div', { class: 'ikili' }, kart('Günlere göre', gunGrafigi(r.gunler)), kart('Saatlere göre', cubuklar(r.saatler.slice(6), { ad: (x) => `${iki(x.saat)}:00`, deger: (x) => x.adet, alt: (x) => `${iki(x.saat)}:00`, aciklama: 'Saatlere göre rezervasyon sayısı' }))),
        kart('Tesislere göre', tablo([
          ['Tesis', (x) => [h('a', { href: `#tesisler/${x.id}` }, x.ad), h('small', {}, x.yer)]], ['Onaylı', (x) => sayi(x.gerceklesen), 'sag'], ['Saat', (x) => sayi(x.saat), 'sag'], ['Tutar', (x) => tl(x.tutar), 'sag'],
          ['Doluluk', (x) => (x.doluluk === null ? '' : `%${x.doluluk}`), 'sag'], ['İptal', (x) => sayi(x.oyuncuIptal + x.tesisIptal), 'sag'], ['Reddedilen', (x) => sayi(x.reddedilen), 'sag'], ['Yanıtsız', (x) => sayi(x.yanitsiz), 'sag'], ['Telefonla', (x) => sayi(x.telefonla), 'sag'],
        ], r.tesisler, 'Kayıtlı tesis bulunmamaktadır.', tesisYolu)));
    };
    for (const a of [bas, bit]) a.addEventListener('change', () => guvenli(getir));
    govde.className = 'yigin';
    await getir();
    return [baslik('Raporlar', indir), h('div', { class: 'suzgec' }, h('label', { class: 'alan' }, 'Başlangıç', bas), h('label', { class: 'alan' }, 'Bitiş', bit), hazir), govde];
  },

  async haberler() {
    const v = await islem('haberler');
    const adi = (id) => v.turnuvalar.find((t) => t.id === id)?.ad;
    const duzenle = (x) => haberPenceresi(x, v.turnuvalar);
    return [
      baslik('Haberler', h('button', { class: 'dugme', onclick: () => duzenle(null) }, 'Haber ekle')),
      h('p', { class: 'bos' }, `Yayındaki son ${v.enCok} haber, web sitesindeki canlı skorlar sayfasında gösterilir.`),
      kart(null, tablo([
        ['Haber', (x) => [x.baslik, h('small', { class: 'kisalt' }, x.metin)]], ['Turnuva', (x) => adi(x.turnuvaId) ?? 'Yok', 'gizli-dar'], ['Tarih', (x) => tarih(x.zaman), 'gizli-dar'],
        ['Durum', (x) => etiket(x.yayinda ? ['Yayında', 'iyi'] : ['Taslak', 'bilgi'])],
        ['İşlem', (x) => h('div', { class: 'dugmeler' }, h('button', { class: 'dugme ikincil', onclick: () => duzenle(x), 'aria-label': `${x.baslik} haberini düzenle` }, 'Düzenle'),
          h('button', { class: 'dugme tehlike', 'aria-label': `${x.baslik} haberini sil`, onclick: () => pencere({ ad: 'Haberi sil', metin: `"${x.baslik}" kalıcı olarak silinir ve geri alınamaz.`, dugme: 'Sil', tehlike: true, yap: async () => { await islem('haberSil', x.id); return 'Haber silindi.'; } }) }, 'Sil')), 'sag'],
      ], v.haberler, 'Henüz haber eklenmemiştir.')),
    ];
  },

  async kayitlar() {
    const liste = h('section', { class: 'kart' });
    const getir = async (sayfa = 1) => {
      const v = await islem('kayitlar', sayfa);
      const kisiKaydi = (k) => k.islem.startsWith('Kullanıcı');
      liste.replaceChildren(tablo([
        ['Zaman', (k) => zaman(k.zaman)], ['Yönetici', (k) => k.yonetici], ['İşlem', (k) => [k.islem, k.ayrinti && h('small', {}, k.ayrinti)]],
        ['İlgili kayıt', (k) => (k.hedef && kisiKaydi(k) ? h('a', { href: `#kullanicilar/${k.hedef}` }, 'Kullanıcı sayfası') : k.hedef)],
      ], v.satirlar, 'Henüz işlem kaydı bulunmamaktadır.'), ...[sayfalama(v, sayfa, (n) => guvenli(() => getir(n)))].filter(Boolean));
    };
    await getir();
    return [baslik('İşlem kayıtları'), liste];
  },
};

const DONEM_HATASI = 'Bitiş tarihi başlangıçtan önce olamaz ve dönem en fazla bir yıl olabilir.';
const donemUygun = (a, b) => a && b && a <= b && Date.parse(b) - Date.parse(a) <= 365 * 864e5;
const gunGrafigi = (gunler) => cubuklar(gunler, { ad: (x) => gunAdi(x.gun), deger: (x) => x.adet, alt: (x) => gunAdi(x.gun, { day: 'numeric', month: 'short' }), aciklama: 'Günlere göre rezervasyon sayısı' });
/** Süzgeç ve sayfa değişimlerinde hatayı sayfa üstünde gösterir. */
async function guvenli(is) {
  try { await is(); } catch (e) { if (e instanceof OturumBitti) girisEkrani(e.message); else bildir(e.message); }
}
const rezTablosu = (satirlar, bos, { kisi = true } = {}) => tablo([
  ['Tarih', (r) => [gunAdi(r.gun, { day: 'numeric', month: 'long', year: 'numeric' }), h('small', {}, `${iki(r.saat)}:00–${iki(r.bit)}:00`)]],
  ...(kisi ? [['Oyuncu', (r) => [r.ad, r.kaynak === 'telefon' && h('small', {}, 'Telefonla alındı')]]] : []),
  ['Tesis', (r) => [h('a', { href: `#tesisler/${r.tesisId}` }, r.tesisAd), h('small', {}, r.kortAd)]], ['Tutar', (r) => tl(r.tutar), 'sag'], ['Durum', rezDurumu],
], satirlar, bos);

async function tesisSayfasi(id) {
  const t = await islem('tesis', id);
  const d = t.dogrulama.durum;
  const yayimla = () => pencere({ ad: 'Tesisi yayımla', metin: `${t.ad} oyuncuların tesis listesinde görünür ve rezervasyon almaya başlar.`, dugme: 'Yayımla', yap: async () => { await islem('tesisOnayla', id); return 'Tesis yayımlandı.'; } });
  const duzelt = () => pencere({
    ad: d === 'onayli' ? 'Tesisi yayından kaldır' : 'Düzeltme iste',
    metin: d === 'onayli' ? 'Tesis oyuncu listesinden çıkar ve yeni rezervasyon alamaz. Alınmış rezervasyonlar geçerli kalır.' : 'Açıklamanız tesis yetkilisine uygulamada gösterilir. Yetkili bilgileri düzeltip yeniden incelemeye gönderir.',
    alan: 'Tesis yetkilisine açıklama', dugme: d === 'onayli' ? 'Yayından kaldır' : 'Gönder', tehlike: d === 'onayli',
    yap: async (m) => { await islem('duzeltmeIste', id, m); return d === 'onayli' ? 'Tesis yayından kaldırıldı.' : 'Düzeltme talebi iletildi.'; },
  });
  const harita = t.nokta && `https://www.google.com/maps/search/?api=1&query=${t.nokta.enlem},${t.nokta.boylam}`;
  return [
    h('a', { class: 'geri', href: '#tesisler' }, '← Tesisler'),
    baslik(t.ad, d !== 'duzeltme' && h('button', { class: `dugme ${d === 'onayli' ? 'tehlike' : 'ikincil'}`, onclick: duzelt }, d === 'onayli' ? 'Yayından kaldır' : 'Düzeltme iste'), d !== 'onayli' && h('button', { class: 'dugme', onclick: yayimla }, 'Onayla ve yayımla')),
    d === 'duzeltme' && h('p', { class: 'uyari' }, `Yetkiliye iletilen açıklama: ${t.dogrulama.neden ?? ''}`),
    h('div', { class: 'ikili' },
      kart('Tesis bilgileri', bilgiler([
        ['Durum', etiket(TESIS_DURUMU[d])], ['İlçe ve il', `${t.semt}, ${t.sehir}`], ['Adres', t.adres],
        ['Konum', harita ? h('a', { href: harita, target: '_blank', rel: 'noopener noreferrer' }, 'Haritada açınız') : 'Belirtilmemiş'],
        ['Çalışma saatleri', `${iki(t.acilis)}:00–${iki(t.kapanis)}:00`], ['Rezervasyon onayı', t.onay === 'otomatik' ? 'Otomatik' : 'Tesis onaylar'], ['Kayıt tarihi', tarih(t.kayit)],
      ])),
      kart('Yetkili ve iletişim', bilgiler([
        ['Hesap sahibi', t.yetkili.id ? h('a', { href: `#kullanicilar/${t.yetkili.id}` }, t.yetkili.ad) : t.yetkili.ad], ['Hesap telefonu', h('a', { href: `tel:+90${t.yetkili.telefon}` }, telefon(t.yetkili.telefon))],
        ['İletişim kişisi', t.iletisimAd || 'Belirtilmemiş'], ['İletişim telefonu', t.iletisimTelefon ? h('a', { href: `tel:+90${t.iletisimTelefon}` }, telefon(t.iletisimTelefon)) : 'Belirtilmemiş'],
        ['Toplam rezervasyon', sayi(t.toplam)], ['Yaklaşan rezervasyon', sayi(t.yaklasan)],
      ]))),
    kart('Kortlar', tablo([['Kort', (k) => k.ad], ['Zemin', (k) => ZEMIN[k.zemin] ?? k.zemin], ['Alan', (k) => (k.kapali ? 'Kapalı' : 'Açık hava')], ['Gündüz ücreti', (k) => tl(k.gunduzFiyat), 'sag'], [`Akşam ücreti (${iki(t.aksam)}:00 sonrası)`, (k) => tl(k.aksamFiyat), 'sag']], t.kortlar, 'Kort eklenmemiştir.')),
  ];
}

const NEDEN = { davranis: 'Rahatsız edici davranış', gelmedi: 'Maça gelmedi', profil: 'Yanıltıcı profil', icerik: 'Uygunsuz içerik', diger: 'Diğer neden' };
const KARAR = { gecersiz: ['İhlal bulunmadı', 'bilgi'], uyari: ['Oyuncu uyarıldı', 'bekle'], kapat: ['Profil kapatıldı', 'kotu'] };
async function sikayetSayfasi(id) {
  const x = await islem('sikayet', id);
  const karar = (tur, ad, metin, tehlike) => () => pencere({
    ad, metin, dugme: ad, tehlike, ...(tur !== 'gecersiz' && { alan: 'Oyuncuya iletilecek açıklama', enAz: 10 }),
    yap: async (m) => { await islem('sikayetSonuclandir', id, tur, m ?? ''); return 'Şikâyet sonuçlandırıldı.'; },
  });
  const ac = () => pencere({ ad: 'Profili aç', metin: `${x.edilen} yeniden oyuncu listesinde görünür ve maç teklifi gönderebilir.`, dugme: 'Profili aç', yap: async () => { await islem('profilAc', id); return 'Oyuncu profili yeniden açıldı.'; } });
  return [
    h('a', { class: 'geri', href: '#sikayetler' }, '← Şikâyetler'),
    baslik(x.edilen, ...(x.karar ? [x.profil === 'kapali' && h('button', { class: 'dugme', onclick: ac }, 'Profili aç')] : [
      h('button', { class: 'dugme ikincil', onclick: karar('gecersiz', 'İhlal bulunmadı', 'Şikâyet kapatılır ve şikâyet edilen oyuncuya bildirim gönderilmez.') }, 'İhlal bulunmadı'),
      x.profil === 'acik' && h('button', { class: 'dugme ikincil', onclick: karar('uyari', 'Oyuncuyu uyar', 'Açıklamanız oyuncunun profil sayfasında gösterilir.') }, 'Oyuncuyu uyar'),
      x.profil !== 'yok' && h('button', { class: 'dugme tehlike', onclick: karar('kapat', 'Profili kapat', 'Oyuncu listeden çıkar, maç teklifi gönderemez ve alamaz.', true) }, 'Profili kapat'),
    ])),
    x.karar && h('p', { class: 'uyari' }, `${KARAR[x.karar.tur][0]}, ${zaman(x.karar.zaman)}${x.karar.aciklama ? `: ${x.karar.aciklama}` : ''}`),
    h('div', { class: 'ikili' },
      kart('Şikâyet', bilgiler([['Neden', NEDEN[x.neden]], ['Açıklama', x.aciklama || 'Belirtilmemiş'], ['Şikâyet eden', x.sikayetci], ['Tarih', zaman(x.zaman)]])),
      kart('Şikâyet edilen oyuncu', bilgiler([
        ['Tanıtım yazısı', x.tanitim || 'Belirtilmemiş'], ['Teklif notları', x.notlar.length ? x.notlar.map((n) => h('div', {}, n)) : 'Yok'],
        ['Son ortak maç', x.sonMac ? `${x.sonMac.tesisAd}, ${gunAdi(x.sonMac.gun)} ${iki(x.sonMac.saat)}:00` : 'Yok'], ['Diğer şikâyetler', `${x.gecmis.sikayet} şikâyet, ${x.gecmis.uyari} uyarı`],
        ['Profil', { acik: 'Açık', kapali: 'Kapalı', yok: 'Hesap silinmiş' }[x.profil]],
      ]))),
  ];
}

async function kullaniciSayfasi(id) {
  const k = await islem('kullanici', id);
  const kapat = () => pencere({ ad: 'Oturumları kapat', metin: `${k.ad} bütün cihazlarda uygulamadan çıkarılır ve yeniden giriş yapması gerekir. Hesabı ve rezervasyonları silinmez.`, dugme: 'Oturumları kapat', tehlike: true, yap: async () => { await islem('oturumlariKapat', id); return 'Kullanıcının oturumları kapatıldı.'; } });
  return [
    h('a', { class: 'geri', href: '#kullanicilar' }, '← Kullanıcılar'),
    baslik(k.ad, k.oturum > 0 && h('button', { class: 'dugme tehlike', onclick: kapat }, 'Oturumları kapat')),
    kart('Hesap bilgileri', bilgiler([
      ['Telefon', h('a', { href: `tel:+90${k.telefon}` }, telefon(k.telefon))], ['Kayıt tarihi', tarih(k.kayit)], ['Tesisi', k.tesis ? h('a', { href: `#tesisler/${k.tesis.id}` }, k.tesis.ad) : 'Yok'],
      ['Açık oturum', k.oturum ? `${k.oturum} cihaz` : 'Yok'], ['Son kullanım', k.sonKullanim ? tarih(k.sonKullanim) : 'Bilinmiyor'],
    ])),
    kart(`Rezervasyonlar (${sayi(k.toplam)})`, rezTablosu(k.rezervasyonlar, 'Rezervasyon bulunmamaktadır.', { kisi: false }), k.toplam > k.rezervasyonlar.length && h('p', { class: 'bos' }, `Son ${k.rezervasyonlar.length} rezervasyon gösterilmektedir.`)),
  ];
}

/** Türkçe Excel noktalı virgülle ayrılmış dosyayı sütunlara böler. Tesisin yazdığı ad formül olarak çalışmasın diye başına kesme konur. */
function csvIndir(r) {
  const hucre = (x) => { const m = String(x ?? ''); return `"${(/^[=+\-@\t\r]/.test(m) ? `'${m}` : m).replaceAll('"', '""')}"`; };
  const satirlar = [
    ['Tesis', 'Yer', 'Onaylı', 'Saat', 'Tutar (TL)', 'Doluluk (%)', 'Oyuncu iptali', 'Tesis iptali', 'Reddedilen', 'Yanıtsız', 'Telefonla alınan'],
    ...r.tesisler.map((x) => [x.ad, x.yer, x.gerceklesen, x.saat, x.tutar, x.doluluk, x.oyuncuIptal, x.tesisIptal, x.reddedilen, x.yanitsiz, x.telefonla]),
  ];
  const adres = URL.createObjectURL(new Blob([`\uFEFF${satirlar.map((x) => x.map(hucre).join(';')).join('\r\n')}`], { type: 'text/csv;charset=utf-8' }));
  h('a', { href: adres, download: `federico-sports-rapor-${r.bas}-${r.bit}.csv` }).click();
  setTimeout(() => URL.revokeObjectURL(adres), 1000);
}

iste('GET', 'ben').then((v) => cerceve(v.ad), (e) => girisEkrani(e instanceof OturumBitti ? '' : e.message));
