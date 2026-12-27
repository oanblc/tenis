(() => {
  const kok = document.documentElement;
  kok.classList.add('js');
  const videolar = [...document.querySelectorAll('video')];
  const gorunen = new Set();
  let durgun = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const genel = document.getElementById('hareket');

  const oynat = (v) => {
    if (!v.src) v.src = v.dataset.video;
    v.play().catch(() => {}); // Tarayıcı izin vermezse kapak görseli kalır.
  };
  const uygula = () => {
    kok.classList.toggle('durgun', durgun);
    genel.textContent = durgun ? 'Hareketi başlat' : 'Hareketi durdur';
    document.querySelectorAll('.oynat').forEach((b) => b.setAttribute('aria-label', durgun ? 'Videoyu oynat' : 'Videoyu durdur'));
    videolar.forEach((v) => (!durgun && gorunen.has(v) ? oynat(v) : v.pause()));
  };
  const degistir = () => { durgun = !durgun; uygula(); };
  genel.addEventListener('click', degistir);
  document.querySelectorAll('.oynat').forEach((b) => b.addEventListener('click', degistir));

  // Yalnızca ekrandaki videolar ve simgeler oynar.
  const vg = new IntersectionObserver((k) => { k.forEach((e) => gorunen[e.isIntersecting ? 'add' : 'delete'](e.target)); uygula(); }, { threshold: 0.25 });
  videolar.forEach((v) => vg.observe(v));
  const bg = new IntersectionObserver((k) => k.forEach((e) => e.target.classList.toggle('acik', e.isIntersecting)), { threshold: 0.05 });
  document.querySelectorAll('section').forEach((b) => bg.observe(b));
  const fg = new IntersectionObserver((k) => k.forEach((e) => e.isIntersecting && e.target.classList.add('gor')), { threshold: 0.35 });
  document.querySelectorAll('.fotolar').forEach((b) => fg.observe(b));

  // Kort zemini seçimi
  const giris = document.querySelector('.giris');
  document.querySelectorAll('input[name=zemin]').forEach((i) => {
    if (i.checked) giris.dataset.zemin = i.value;
    i.addEventListener('change', () => { giris.dataset.zemin = i.value; });
  });

  // Büyük skor, videodaki dokunuşlarla birlikte ilerler: [saniye, Ayşe, Mert]
  const ADIM = [[0, '0', '0'], [0.9, '15', '0'], [1.85, '15', '15'], [2.85, '30', '15'], [3.85, '30', '30'], [4.8, '40', '30'], [6, '0', '0']];
  const skor = document.querySelector('.skor video');
  const yaz = (id, d) => { const b = document.getElementById(id); if (b.textContent === d) return; b.textContent = d; b.classList.remove('degis'); void b.offsetWidth; b.classList.add('degis'); };
  const esle = () => { const [, a, b] = ADIM.findLast(([t]) => skor.currentTime >= t) ?? ADIM[0]; yaz('sa', a); yaz('sb', b); };
  (function dongu() { if (gorunen.has(skor) && !skor.paused) esle(); requestAnimationFrame(dongu); })();
  // Video oynamıyorken kapaktaki skor gösterilir.
  yaz('sa', '30'); yaz('sb', '15');
  uygula();
})();
