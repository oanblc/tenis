// Herkese açık skorlar. Metinler her zaman textContent ile yazılır; sunucudan gelen ad sayfada kod olarak çalışmaz.
(() => {
  const API = location.hostname === 'localhost' ? 'http://localhost:8094' : 'https://federicosports-api.up.railway.app';
  const DURUM = { devam: 'Oynanıyor', bitti: 'Sona erdi', sirada: 'Oynanacak', bekliyor: 'Sonuç bekleniyor' };
  const turnuvaNo = new URLSearchParams(location.search).get('turnuva');
  const YENILEME_MS = turnuvaNo ? 15000 : 8000;
  const bul = (id) => document.getElementById(id);
  const liste = bul('liste');
  const guncel = bul('guncel');
  let sonVeri = '';
  let kategori = 0;
  let sayac;

  const oge = (ad, sinif, ...ic) => {
    const e = document.createElement(ad);
    if (sinif) e.className = sinif;
    e.append(...ic.filter((x) => x !== null && x !== undefined && x !== false).map((x) => (x instanceof Node ? x : String(x))));
    return e;
  };
  const gorunmez = (metin) => {
    const e = oge('span', '', metin);
    e.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';
    return e;
  };

  function macKarti(m, turnuvasiz) {
    const alt = [m.turnuva && !turnuvasiz && m.turnuva.ad, !turnuvasiz && m.bicim, !m.turnuva && m.yer, turnuvasiz && m.yer.split(', ').slice(1).join(', '), [(turnuvasiz || m.durum === 'bitti') && m.tarih, m.saat].filter(Boolean).join(' '), m.not].filter(Boolean).join(', ');
    return oge('article', 'mac',
      oge('div', 'bilgi', oge('span', '', alt), m.durum !== 'bitti' && oge('span', `durum ${m.durum}`, DURUM[m.durum])),
      ...(m.setler.length === 0 && !m.puan && m.kazanan === null ? [oge('div', 'oyuncu', m.oyuncular.join(' - '))] : [0, 1].map((t) => oge('div', `oyuncu${m.kazanan === 1 - t ? ' yenik' : ''}`,
        oge('span', 'ad', m.oyuncular[t], m.kazanan === t && gorunmez(', kazanan')),
        m.servis === t && oge('span', 'servis', gorunmez('servis atıyor')),
        ...m.setler.map((s) => oge('span', `set${s[t] < s[1 - t] ? ' az' : ''}`, s[t])),
        m.puan && oge('span', 'puan', m.puan[t])))));
  }
  const bolum = (ad, ...ic) => oge('section', '', oge('h2', '', ad), ...ic);
  const maclar = (ad, dizi, turnuvasiz) => (dizi.length > 0 ? bolum(ad, oge('div', 'izgara', ...dizi.map((m) => macKarti(m, turnuvasiz)))) : null);
  const bos = (metin) => oge('p', 'bos', metin);

  function anaSayfa(v) {
    const olan = (...d) => v.maclar.filter((m) => d.includes(m.durum));
    const kart = (t) => {
      const a = oge('a', 'turnuva-kart', oge('b', '', t.ad), oge('span', '', `${t.tesisAd}, ${t.sehir}`), oge('span', '', t.tarih), oge('span', 'durum', t.durumAd));
      a.href = `?turnuva=${encodeURIComponent(t.id)}`;
      return a;
    };
    const parcalar = [
      maclar('Oynanan maçlar', olan('devam')),
      maclar('Bugünkü maçlar', olan('sirada', 'bekliyor')),
      v.turnuvalar.length > 0 && bolum('Turnuvalar', oge('div', 'izgara', ...v.turnuvalar.map(kart))),
      maclar('Sonuçlar', olan('bitti')),
    ].filter(Boolean);
    return parcalar.length > 0 ? parcalar : [bos('Şu anda yayınlanan skor bulunmamaktadır.')];
  }

  function tablo(g) {
    const basliklar = ['Sıra', 'Oyuncu', 'Maç', 'Galibiyet', 'Oyun farkı'].map((x) => { const th = oge('th', '', x); th.scope = 'col'; return th; });
    return oge('table', 'tablo', oge('thead', '', oge('tr', '', ...basliklar)), oge('tbody', '', ...g.tablo.map((x, i) => {
      const ad = oge('th', '', x.ad);
      ad.scope = 'row';
      return oge('tr', x.cikar ? 'cikar' : '', oge('td', '', oge('span', 'no', i + 1)), ad, oge('td', '', x.oynanan), oge('td', '', x.galibiyet), oge('td', '', x.oyunFarki > 0 ? `+${x.oyunFarki}` : x.oyunFarki));
    })));
  }

  function turnuvaSayfasi(t) {
    bul('baslik').textContent = t.ad;
    bul('aciklama').textContent = `${t.tesisAd}, ${t.sehir}, ${t.tarih}, ${t.durumAd.toLocaleLowerCase('tr')}`;
    document.title = `${t.ad} | Federico Sports`;
    const k = t.kategoriSonuclari[Math.min(kategori, t.kategoriSonuclari.length - 1)];
    if (!k) return [bos('Maç programı henüz yayımlanmamıştır.')];
    const dugmeler = t.kategoriSonuclari.length > 1 && oge('div', 'kategoriler', ...t.kategoriSonuclari.map((x, i) => {
      const b = oge('button', '', x.ad);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(x === k));
      b.onclick = () => { kategori = i; ciz(t); liste.querySelectorAll('.kategoriler button')[i].focus(); };
      return b;
    }));
    return [
      dugmeler,
      ...[...k.eleme].reverse().map((e) => maclar(e.ad, e.maclar, true)),
      k.gruplar.some((g) => g.tablo.some((x) => x.cikar)) && oge('p', 'not', 'Yeşil sıra numarası, elemelere kalan sıraları gösterir.'),
      ...k.gruplar.map((g) => bolum(g.ad, tablo(g), oge('div', 'izgara', ...g.maclar.map((m) => macKarti(m, true))))),
    ].filter(Boolean);
  }

  const ciz = (v) => liste.replaceChildren(...(turnuvaNo ? turnuvaSayfasi(v) : anaSayfa(v)));

  function hataGoster() {
    const b = oge('button', 'dugme', 'Tekrar dene');
    b.type = 'button';
    b.onclick = yenile;
    liste.replaceChildren(oge('div', 'bos', 'Skorlar yüklenememiştir. Lütfen internet bağlantınızı kontrol ediniz.', b));
  }

  async function yenile() {
    clearTimeout(sayac);
    try {
      const y = await fetch(API + (turnuvaNo ? `/canli/turnuva/${encodeURIComponent(turnuvaNo)}` : '/canli'), { signal: AbortSignal.timeout(15000) });
      if (y.status === 404) {
        liste.replaceChildren(bos('Bu turnuva yayında değildir.'));
        guncel.textContent = '';
        return;
      }
      if (!y.ok) throw new Error(y.status);
      const v = await y.json();
      const { zaman, ...icerik } = v;
      const yeni = JSON.stringify(icerik);
      // Değişiklik yoksa sayfa yeniden çizilmez; okuma ve odak bozulmaz.
      if (yeni !== sonVeri) ciz(v);
      sonVeri = yeni;
      const saat = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
      if (!guncel.textContent.endsWith(saat)) guncel.textContent = `Son güncelleme: ${saat}`;
    } catch {
      if (sonVeri) guncel.textContent = 'Bağlantı kesildi, yeniden deneniyor.';
      else hataGoster();
    } finally {
      liste.setAttribute('aria-busy', 'false');
    }
    if (!document.hidden) sayac = setTimeout(yenile, YENILEME_MS);
  }
  document.addEventListener('visibilitychange', () => (document.hidden ? clearTimeout(sayac) : yenile()));
  document.querySelector('.geri').hidden = !turnuvaNo;
  void yenile();
})();
