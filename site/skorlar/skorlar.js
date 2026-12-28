// Herkese açık skorlar. Metinler her zaman textContent ile yazılır; sunucudan gelen ad sayfada kod olarak çalışmaz.
(() => {
  const API = location.hostname === 'localhost' ? 'http://localhost:8094' : 'https://federicosports-api.up.railway.app';
  const DURUM = { devam: 'Oynanıyor', bitti: 'Sona erdi', sirada: 'Oynanacak', bekliyor: 'Sonuç bekleniyor' };
  const turnuvaNo = new URLSearchParams(location.search).get('turnuva');
  /** Sonuçlar sayfada bu kadar gün kalır. */
  const YAYIN_GUN = 7;
  const YENILEME_MS = turnuvaNo ? 15000 : 8000;
  const bul = (id) => document.getElementById(id);
  const liste = bul('liste');
  const guncel = bul('guncel');
  let sonVeri = '';
  let kategori = 0;
  let veri;
  const istenenGun = new URLSearchParams(location.search).get('gun') ?? '';
  let seciliGun = /^\d{4}-\d{2}-\d{2}$/.test(istenenGun) && !Number.isNaN(Date.parse(istenenGun)) ? istenenGun : null;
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

  const profilDugmesi = (ad, no) => {
    const b = oge('button', 'oyuncu', ad);
    b.type = 'button';
    b.setAttribute('aria-haspopup', 'dialog');
    b.onclick = () => profilAc(ad, no);
    return b;
  };

  /** Oyuncunun yayındaki maçı, kendi gözünden. */
  function profilMaci(m, no) {
    const t = m.profiller.indexOf(no);
    const sonuc = m.kazanan === null ? DURUM[m.durum] : m.kazanan === t ? 'Kazandı' : 'Kaybetti';
    return oge('li', '', oge('span', '', `${m.oyuncular[1 - t]} ile`, oge('small', '', `${[m.tarih, m.saat].filter(Boolean).join(' ')}, ${sonuc.toLocaleLowerCase('tr')}`)), oge('b', '', m.setler.map((s) => `${s[t]}-${s[1 - t]}`).join(' ') || '-'));
  }

  const pencere = oge('dialog', 'profil');
  pencere.setAttribute('aria-labelledby', 'profil-ad');
  pencere.onclick = (e) => { if (e.target === pencere) pencere.close(); };
  document.body.append(pencere);
  let acikProfil = null;

  async function profilAc(ad, no) {
    const istek = (acikProfil = {});
    const yaz = (baslikAd, ...ic) => {
      const h = oge('h2', '', baslikAd);
      h.id = 'profil-ad';
      const kapat = oge('button', 'dugme', 'Kapat');
      kapat.type = 'button';
      kapat.onclick = () => pencere.close();
      pencere.replaceChildren(oge('div', '', h, ...ic, kapat));
    };
    yaz(ad, oge('p', '', 'Profil yükleniyor.'));
    if (!pencere.open) pencere.showModal();
    try {
      const y = await fetch(`${API}/canli/oyuncu/${encodeURIComponent(no)}`, { signal: AbortSignal.timeout(15000) });
      if (acikProfil !== istek) return;
      if (y.status === 404) return yaz(ad, oge('p', '', 'Bu oyuncunun profili görüntülenememektedir.'));
      if (!y.ok) throw new Error(y.status);
      const p = await y.json();
      if (acikProfil !== istek) return;
      const oynanan = (veri?.maclar ?? []).filter((m) => m.profiller?.includes(no));
      yaz(p.ad, oge('p', 'etiketler', oge('span', '', `${p.seviye} seviye`), oge('span', '', p.sehir)), p.tanitim && oge('p', '', p.tanitim),
        oynanan.length > 0 && oge('h3', '', 'Yayındaki maçları'), oynanan.length > 0 && oge('ul', '', ...oynanan.map((m) => profilMaci(m, no))));
    } catch {
      if (acikProfil === istek) yaz(ad, oge('p', '', 'Profil yüklenememiştir. Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz.'));
    }
  }

  /** Maç tek satırdır: zaman, oyuncular arasında skor, bilgi. */
  function macSatiri(m, turnuvasiz) {
    const zaman = [(turnuvasiz || m.durum === 'bitti') && m.tarih, m.saat].filter(Boolean).join(' ');
    const bilgi = [m.turnuva && !turnuvasiz && m.turnuva.ad, !turnuvasiz && m.bicim, !m.turnuva && m.yer, turnuvasiz && m.yer.split(', ').slice(1).join(', '), m.not].filter(Boolean).join(', ');
    const ad = (t) => oge('span', `ad ${t === 0 ? 'sol' : 'sag'}${m.kazanan === null ? '' : m.kazanan === t ? ' galip' : ' yenik'}`,
      m.profiller?.[t] ? profilDugmesi(m.oyuncular[t], m.profiller[t]) : oge('span', '', m.oyuncular[t]),
      m.kazanan === t && gorunmez(', kazanan'),
      m.servis === t && oge('span', 'servis', gorunmez('servis atıyor')));
    return oge('li', 'mac',
      oge('span', 'zaman', zaman), ad(0),
      oge('span', 'sonuc', ...(m.setler.length > 0 ? m.setler.map((s) => oge('span', '', `${s[0]}-${s[1]}`)) : [m.puan ? null : '-']), m.puan && oge('span', 'puan', `${m.puan[0]}-${m.puan[1]}`)),
      ad(1),
      oge('span', 'bilgi', bilgi && oge('span', '', bilgi), m.durum !== 'bitti' && oge('span', `durum ${m.durum}`, DURUM[m.durum])));
  }
  const macListesi = (dizi, turnuvasiz) => oge('ul', 'maclar', ...dizi.map((m) => macSatiri(m, turnuvasiz)));
  const bolum = (ad, ...ic) => oge('section', '', oge('h2', '', ad), ...ic);
  const maclar = (ad, dizi, turnuvasiz) => (dizi.length > 0 ? bolum(ad, macListesi(dizi, turnuvasiz)) : null);
  const bos = (metin) => oge('p', 'bos', metin);

  const gunYaz = (ms) => new Date(ms).toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });

  /** Tarih alanı listenin dışında durur; skorlar yenilenirken açık takvim kapanmaz. */
  const tarih = bul('tarih');
  const tarihYazi = bul('tarih-yazi');
  const tumu = bul('tumu');
  function gunSec(gun) {
    seciliGun = gun;
    history.replaceState(null, '', gun ? `?gun=${gun}` : location.pathname);
    suzgecYaz();
    if (veri) ciz(veri);
  }
  function suzgecYaz() {
    const simdi = veri?.zaman ?? Date.now();
    tarih.min = gunYaz(simdi - YAYIN_GUN * 864e5);
    tarih.max = gunYaz(simdi);
    if (tarih.value !== (seciliGun ?? '') && document.activeElement !== tarih) tarih.value = seciliGun ?? '';
    tarihYazi.textContent = seciliGun ? new Date(`${seciliGun}T12:00:00Z`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : 'Tarih seçin';
    tumu.hidden = !seciliGun;
  }
  // Klavyeyle yazılırken oluşan yarım tarihler süzgeci değiştirmez.
  tarih.onchange = () => { if (!tarih.value) gunSec(null); else if (tarih.validity.valid) gunSec(tarih.value); };
  tarih.onclick = () => { try { tarih.showPicker(); } catch { /* Tarayıcı kendi takvimini açar. */ } };
  tumu.onclick = () => { tarih.value = ''; gunSec(null); tarih.focus(); };
  bul('suzgec').hidden = Boolean(turnuvaNo);

  function haber(x) {
    const zaman = oge('time', '', new Date(x.zaman).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', timeZone: 'Europe/Istanbul' }));
    zaman.dateTime = gunYaz(x.zaman);
    const git = x.turnuva && oge('a', '', `${x.turnuva.ad} sayfasını açın`);
    if (git) git.href = `?turnuva=${encodeURIComponent(x.turnuva.id)}`;
    return oge('article', '', zaman, oge('h3', '', x.baslik), oge('p', '', x.metin), git);
  }

  function anaSayfa(v) {
    const olan = (...d) => v.maclar.filter((m) => d.includes(m.durum) && (!seciliGun || m.gun === seciliGun));
    const kart = (t) => {
      const a = oge('a', 'turnuva-kart', oge('b', '', t.ad), oge('span', '', `${t.tesisAd}, ${t.sehir}`), oge('span', '', t.tarih), oge('span', 'durum', t.durumAd));
      a.href = `?turnuva=${encodeURIComponent(t.id)}`;
      return a;
    };
    const parcalar = [
      maclar('Oynanan maçlar', olan('devam')),
      maclar('Bugünkü maçlar', olan('sirada', 'bekliyor')),
      maclar('Sonuçlar', olan('bitti')),
    ].filter(Boolean);
    const skorlar = v.maclar.length === 0 && !seciliGun ? [bos('Şu anda yayınlanan skor bulunmamaktadır.')]
      : parcalar.length > 0 ? parcalar : [bos('Seçtiğiniz tarihte yayınlanan maç bulunmamaktadır.')];
    const haberler = v.haberler ?? [];
    const yan = oge('aside', '',
      bolum('Haberler', haberler.length > 0 ? oge('div', 'haberler', ...haberler.map(haber)) : bos('Yayınlanan haber bulunmamaktadır.')),
      v.turnuvalar.length > 0 && bolum('Turnuvalar', oge('div', 'izgara', ...v.turnuvalar.map(kart))));
    return [oge('div', 'sutunlar', oge('div', '', ...skorlar), yan)];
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
      ...k.gruplar.map((g) => bolum(g.ad, tablo(g), g.maclar.length > 0 && macListesi(g.maclar, true))),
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
      veri = v;
      suzgecYaz();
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
  suzgecYaz();
  void yenile();
})();
