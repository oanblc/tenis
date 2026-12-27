# index.html dosyasını üretir: simgeler uygulamadaki simge.tsx dosyasından gelir.
import re, pathlib
kok = pathlib.Path(__file__).parent
SIMGE = dict(re.findall(r"^\s+(\w+): '([^']+)'", (kok.parent / 'mobil/src/tasarim/simge.tsx').read_text(), re.M))

def simge(ad, zemin='', hareket='ciz'):
    """Yuvarlak zemin üzerinde hareketli simge; her alt çizgi ayrı ayrı çizilir."""
    yollar = re.findall(r'M[^M]+', SIMGE[ad])
    ic = ''.join(f'<path pathLength="1" style="--i:{i}" d="{d}"/>' for i, d in enumerate(yollar)) if hareket == 'ciz' else f'<path d="{SIMGE[ad]}"/>'
    return f'<span class="simge {zemin} h-{hareket}"><svg viewBox="0 0 24 24" aria-hidden="true">{ic}</svg></span>'

def telefon(ad, aciklama, ek=''):
    return f'''<figure class="telefon {ek}">
          <video muted loop playsinline preload="none" width="588" height="1278" poster="video/{ad}.jpg" data-video="video/{ad}.mp4" aria-label="{aciklama}"></video>
          <button class="oynat" type="button" aria-label="Videoyu durdur"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="dur" d="M9 6v12M15 6v12"/><path class="bas" d="{SIMGE['oynat']}"/></svg></button>
        </figure>'''

def satir(ad, baslik, metin, zemin='', hareket='ciz'):
    return f'<li>{simge(ad, zemin, hareket)}<div><h3>{baslik}</h3><p>{metin}</p></div></li>'

KORT = '''<svg class="kort" viewBox="0 0 390 288" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect class="dis" width="390" height="288"/>
        <g transform="rotate(-18 195 144)"><path class="dis" d="M-400-300h1200v900h-1200z"/><path class="ic" d="M-30 30h470v250h-470z"/><path class="cizgi" d="M-30 30h470v250h-470zM-30 66h470M-30 244h470M84 66v178M326 66v178M84 155h242"/><path class="file" d="M205-170v700"/></g>
        TOP
      </svg>'''
TOP = '''<g class="golge"><ellipse class="golge-renk" cx="0" cy="17" rx="15" ry="5"/></g>
        <g class="top"><g class="zipla"><g class="don"><circle r="15" fill="#fff"/><path d="M-10.700-10.400c7.900 4.300 9.300 14.300 3.600 23.600M10.700 10.400c-7.900-4.300-9.300-14.300-3.600-23.600"/></g></g></g>'''

html = (kok / 'sayfa.html').read_text()
html = html.replace('{{KORT_TOPLU}}', KORT.replace('TOP', TOP)).replace('{{KORT}}', KORT.replace('TOP', ''))
html = re.sub(r'\{\{simge ([^}]+)\}\}', lambda m: simge(*[p.strip() for p in m[1].split('|')]), html)
html = re.sub(r'\{\{telefon ([^}]+)\}\}', lambda m: telefon(*[p.strip() for p in m[1].split('|')]), html)
html = re.sub(r'\{\{satir ([^}]+)\}\}', lambda m: satir(*[p.strip() for p in m[1].split('|')]), html)
assert '{{' not in html
(kok.parent / 'site/index.html').write_text(html)
