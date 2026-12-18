"""Sayfaları data/ klasöründeki verilerden üretir: python3 tools/build.py"""
import json, re, html, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
E = html.escape
P = json.load(open(os.path.join(ROOT, 'data/publications.json'), encoding='utf-8'))
VIDS = [l.split(';;', 1) for l in open(os.path.join(ROOT, 'data/videos.txt'), encoding='utf-8').read().strip().splitlines()]

NAV = [('index.html', 'Ana Sayfa'), ('hakkinda.html', 'Hakkında'), ('yayinlar.html', 'Yayınlar'),
       ('videolar.html', 'Videolar'), ('iletisim.html', 'İletişim')]
LINKS = [
  ('YT', 'YouTube', '@huseyin-gokalp', 'https://www.youtube.com/@huseyin-gokalp'),
  ('iD', 'ORCID', '0000-0002-7954-083X', 'https://orcid.org/0000-0002-7954-083X'),
  ('DP', 'DergiPark', 'Makaleler ve hakemlikler', 'https://dergipark.org.tr/tr/pub/@huseyingokalp1'),
  ('YÖK', 'YÖK Akademik', 'Akademik özgeçmiş', 'https://akademik.yok.gov.tr/academician-details?authorGuidId=88907B4C4F0FB92C'),
]

def page(fn, title, desc, body, modal=False):
    nav = ''.join(f'<li><a href="{h}"{" class=\"on\"" if h == fn else ""}>{t}</a></li>' for h, t in NAV)
    mod = ('<div class="modal" id="vmodal" role="dialog" aria-modal="true"><div class="box"><button class="x" aria-label="Kapat">×</button>'
           '<iframe allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowfullscreen title="Video"></iframe></div></div>') if modal else ''
    full = f'{title} · Hüseyin Gökalp' if fn != 'index.html' else 'Hüseyin Gökalp · İslam Tarihi'
    doc = f'''<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(full)}</title>
<meta name="description" content="{E(desc)}">
<meta property="og:title" content="{E(full)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:type" content="website">
<link rel="canonical" href="https://huseyingokalp.com/{'' if fn == 'index.html' else fn}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,600;1,400&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/style.css">
</head>
<body>
<header class="top"><div class="wrap"><nav>
  <a class="brand" href="index.html">Hüseyin Gökalp</a>
  <button class="menu-btn" aria-label="Menü">Menü</button>
  <ul>{nav}</ul>
</nav></div></header>
<main class="wrap">
{body}
</main>
<footer><div class="wrap"><span>© 2026 Hüseyin Gökalp</span><span><a href="https://www.youtube.com/@huseyin-gokalp">YouTube</a> · <a href="https://orcid.org/0000-0002-7954-083X">ORCID</a> · <a href="https://dergipark.org.tr/tr/pub/@huseyingokalp1">DergiPark</a></span></div></footer>
{mod}
<script src="assets/site.js"></script>
</body>
</html>
'''
    open(os.path.join(ROOT, fn), 'w', encoding='utf-8').write(doc)

def link_tags(x):
    s = ''
    if x.get('idx'): s += f'<span class="tag">{E(x["idx"])}</span>'
    if x.get('oa'): s += '<span class="tag oa">Açık erişim</span>'
    if x.get('url'): s += f'<a class="tag link" href="{E(x["url"])}" target="_blank" rel="noopener">{"Makaleyi oku" if x.get("oa") else "Yayıncı sayfası"} →</a>'
    elif x.get('doi'): s += f'<a class="tag link" href="https://doi.org/{E(x["doi"])}" target="_blank" rel="noopener">DOI →</a>'
    return s

def li(y, t, meta, extra='', cat=None, rtl=False):
    c = f' data-cat="{cat}"' if cat else ''
    d = ' dir="rtl"' if rtl else ''
    return f'<li{c}><span class="y">{y or ""}</span><span><span class="t"{d}>{E(t)}</span><br><span class="m">{meta}</span><br>{extra}</span></li>'

def book_card(b, kind='Kitap'):
    meta = f'{E(b["p"])} · {b["y"]}' + (f'<br>{E(b["note"])}' if b.get('note') else '')
    t = f'<a href="{E(b["url"])}" target="_blank" rel="noopener">{E(b["t"])}</a>' if b.get('url') else E(b['t'])
    return f'<div class="book"><div class="vsub">{kind}</div><div class="bt">{t}</div><div class="bm">{meta}</div></div>'

def makale_li(m, cat=None):
    meta = E(m['j']) + (f' · {E(m["with"])} ile' if m.get('with') else '')
    return li(m['y'], m['t'], meta, link_tags(m), cat, m.get('rtl'))

def bolum_li(b, cat=None):
    meta = f'<i>{E(b["in"])}</i>, {E(b["p"])}' + (f' · {E(b["note"])}' if b.get('note') else '')
    return li(b['y'], b['t'], meta, '', cat)

def bildiri_li(b, cat=None):
    return li(b['y'], b['t'], f'{E(b["e"])}, {E(b["l"])}', '', cat)

def yazi_li(b, cat=None):
    return li(b['y'], b['t'], E(b['j']), '', cat)

def vcard(vid, t):
    t = re.sub(r'\s*-\s*Hüseyin Gökalp$', '', t.strip())
    if t.startswith('Bir Talibin Not Defteri'):
        cat, sub = 'talib', 'Bir Talibin Not Defteri'
        n = re.search(r'Defteri (\d+)', t).group(1); t = f'{n}. ' + t.split(':', 1)[1].strip()
    elif t.startswith('Bir Okurun Not Defteri'):
        cat, sub = 'okur', 'Bir Okurun Not Defteri'
        t = t.replace('Bir Okurun Not Defteri - ', '').replace('40 Eserde İslam Düşüncesi - ', '')
    elif 'Rıhle' in t:
        cat, sub = 'ders', 'Ders · Rıhle 2022'
        t = t.split('|')[0].strip() + ' (' + t.split('Ders ')[-1] + ')'
    else:
        cat, sub = 'konusma', 'Konuşma'
    return (f'<button class="vcard" data-cat="{cat}" data-id="{vid}"><span class="thumb"><img loading="lazy" src="https://i.ytimg.com/vi/{vid}/hqdefault.jpg" alt=""><span class="play"></span></span>'
            f'<span class="vsub">{E(sub)}</span><span class="vt">{E(t)}</span></button>')

n_k = len(P['kitaplar']) + len(P['ceviriler']); n_b = len(P['bolumler']); n_m = len(P['makaleler']); n_bi = len(P['bildiriler'])

# ---------- Ana sayfa
recent = sorted(P['makaleler'], key=lambda x: -x['y'])[:4]
home = f'''<div class="hero">
  <div>
    <div class="kicker">İslam Tarihi · Akademisyen · Yazar</div>
    <h1>Hüseyin Gökalp</h1>
    <p class="lead">Selçuk Üniversitesi İlahiyat Fakültesi’nde İslam tarihi öğretim üyesi. Erken dönem İslam fetihleri, Irak’ın İslamlaşması, Endülüs ve Moriskolar, siyer ve dijital beşerî bilimler üzerine çalışıyor.</p>
    <div class="btns"><a class="btn fill" href="yayinlar.html">Yayınlar</a><a class="btn" href="videolar.html">Videolar</a><a class="btn" href="hakkinda.html">Hakkında</a></div>
  </div>
  <div class="photo">Fotoğraf<br>buraya</div>
</div>
<section>
  <h2>Kitaplar</h2>
  <div class="books">{''.join(book_card(b) for b in P['kitaplar'][1:4])}</div>
  <p class="more"><a href="yayinlar.html#kitaplar">Tüm kitaplar →</a></p>
</section>
<section>
  <h2>Son Makaleler</h2>
  <ul class="plist">{''.join(makale_li(m) for m in recent)}</ul>
  <p class="more"><a href="yayinlar.html#makaleler">Tüm makaleler →</a></p>
</section>
<section>
  <h2>Son Videolar</h2>
  <div class="vgrid">{''.join(vcard(v, t) for v, t in VIDS[:3])}</div>
  <p class="more"><a href="videolar.html">Tüm videolar →</a></p>
</section>'''
page('index.html', 'Ana Sayfa', 'Hüseyin Gökalp: İslam tarihi akademisyeni. Kitaplar, makaleler, bildiriler ve videolar.', home, modal=True)

# ---------- Hakkında
about = f'''<div class="page-head"><h1>Hakkında</h1><p>Dr. Öğr. Üyesi, Selçuk Üniversitesi İlahiyat Fakültesi, İslam Tarihi Anabilim Dalı</p></div>
<section style="border-top:0;padding-top:10px">
  <p>Hüseyin Gökalp, Selçuk Üniversitesi İlahiyat Fakültesi İslam Tarihi Anabilim Dalı’nda öğretim üyesidir. Çalışmaları erken dönem İslam fetihleri ve fethedilen bölgelerin İslamlaşma süreci, Endülüs Müslümanları ve Moriskolar, siyer ve Hz. Peygamber dönemi ile İslam tarihi araştırmalarında dijital beşerî bilimler yöntemleri üzerine yoğunlaşır.</p>
  <p>Doktora tezine dayanan <i>Irak’ın Fethi ve İslamlaşma Süreci</i> (İnsan Yayınları, 2020) kitabı, genişletilmiş İngilizce baskısıyla <i>The Conquest and Islamization of Iraq</i> adıyla Lexington Books tarafından yayımlanmıştır (2023). Moriskolar üzerine Türkçe ve İngilizce kitapları, ulusal ve uluslararası dergilerde makaleleri bulunmaktadır. Akademik çalışmalarının yanında YouTube kanalında İslam tarihi, düşünce ve okuma kültürü üzerine konuşmalar ve video dizileri yayımlamaktadır.</p>
  <div class="stats"><div class="stat"><b>{n_k}</b><span>Kitap ve çeviri</span></div><div class="stat"><b>{n_b}</b><span>Kitap bölümü</span></div><div class="stat"><b>{n_m}</b><span>Makale</span></div><div class="stat"><b>{n_bi}</b><span>Bildiri</span></div></div>
</section>
<section>
  <h2>Çalışma Alanları</h2>
  <div class="chips"><span>Erken dönem İslam fetihleri</span><span>Irak ve İran’ın İslamlaşması</span><span>Siyer</span><span>Râşid Halifeler ve Emevîler</span><span>Endülüs ve Moriskolar</span><span>İslam tarih yazımı</span><span>Dijital beşerî bilimler</span><span>Kervansaraylar ve ticaret yolları</span></div>
</section>
<section>
  <h2>Eğitim</h2>
  <ul class="timeline">
    <li><span class="y">2012–2019</span><br><b>Doktora</b>, İslam Tarihi ve Sanatları, Necmettin Erbakan Üniversitesi<br><i>Tez: Irak’ın Fethi ve İslâmlaşma Süreci (Hulefâ-i Râşidîn Dönemi)</i></li>
    <li><span class="y">2007–2010</span><br><b>Yüksek Lisans</b>, İslam Tarihi, Selçuk Üniversitesi<br><i>Tez: Sosyo-kültürel ve Dinî Açılardan Moriskoların Tarihi</i></li>
    <li><span class="y">1999–2004</span><br><b>Lisans</b>, Din Kültürü ve Ahlak Bilgisi Öğretmenliği, Marmara Üniversitesi</li>
  </ul>
</section>
<section>
  <h2>Görevler</h2>
  <ul class="timeline">
    <li><span class="y">2020–</span><br><b>Doktor Öğretim Üyesi</b>, Selçuk Üniversitesi</li>
    <li><span class="y">2020–2025</span><br><b>Anabilim Dalı Başkanı</b>, İslam Tarihi, Selçuk Üniversitesi</li>
    <li><span class="y">2021</span><br><b>Dekan Yardımcısı</b>, Selçuk Üniversitesi İslami İlimler Fakültesi</li>
    <li><span class="y">2005–2007</span><br><b>Din Kültürü ve Ahlak Bilgisi Öğretmeni</b>, Milli Eğitim Bakanlığı</li>
  </ul>
  <p class="more">Ayrıntılı özgeçmiş: <a href="https://akademik.yok.gov.tr/academician-details?authorGuidId=88907B4C4F0FB92C" target="_blank" rel="noopener">YÖK Akademik →</a></p>
</section>'''
page('hakkinda.html', 'Hakkında', 'Hüseyin Gökalp hakkında: eğitim, akademik görevler ve çalışma alanları.', about)

# ---------- Yayınlar
def sec(id_, title, n, inner):
    return f'<section id="{id_}"><h2>{title}<span class="count">{n}</span></h2>{inner}</section>'
pub = f'''<div class="page-head"><h1>Yayınlar</h1><p>Kitaplar, kitap bölümleri, makaleler, bildiriler ve dergi yazıları. Açık erişimli olanlar bağlantılıdır.</p></div>
<div class="filters"><a href="#kitaplar">Kitaplar</a><a href="#bolumler">Kitap Bölümleri</a><a href="#makaleler">Makaleler</a><a href="#bildiriler">Bildiriler</a><a href="#yazilar">Dergi Yazıları</a><a href="#editorluk">Editörlük</a></div>
{sec('kitaplar', 'Kitaplar ve Çeviri', n_k, '<div class="books">' + ''.join(book_card(b) for b in P['kitaplar']) + ''.join(book_card(b, 'Çeviri') for b in P['ceviriler']) + '</div>')}
{sec('bolumler', 'Kitap Bölümleri', n_b, '<ul class="plist">' + ''.join(bolum_li(b) for b in P['bolumler']) + '</ul>')}
{sec('makaleler', 'Makaleler', n_m, '<ul class="plist">' + ''.join(makale_li(m) for m in P['makaleler']) + '</ul>')}
{sec('bildiriler', 'Bildiriler', n_bi, '<ul class="plist">' + ''.join(bildiri_li(b) for b in P['bildiriler']) + '</ul>')}
{sec('yazilar', 'Dergi Yazıları', len(P['yazilar']), '<ul class="plist">' + ''.join(yazi_li(b) for b in P['yazilar']) + '</ul>')}
{sec('editorluk', 'Editörlük ve Yayın Kurulu', len(P['editorluk']), '<ul class="plist">' + ''.join(li(b.get('y'), b['t'], E(b['p'])) for b in P['editorluk']) + '</ul>')}'''
page('yayinlar.html', 'Yayınlar', 'Hüseyin Gökalp’in kitapları, kitap bölümleri, makaleleri ve bildirileri.', pub)

# ---------- Videolar
vids = f'''<div class="page-head"><h1>Videolar</h1><p>YouTube kanalındaki konuşmalar, dersler ve video dizileri. Videoya tıklayınca burada oynar.</p></div>
<div class="filters" data-target=".vcard"><button class="on" data-f="all">Tümü</button><button data-f="konusma">Konuşmalar</button><button data-f="ders">Dersler</button><button data-f="talib">Bir Talibin Not Defteri</button><button data-f="okur">Bir Okurun Not Defteri</button></div>
<div class="vgrid">{''.join(vcard(v, t) for v, t in VIDS)}</div>
<p class="more"><a href="https://www.youtube.com/@huseyin-gokalp?sub_confirmation=1" target="_blank" rel="noopener">YouTube kanalına abone ol →</a> · <a href="https://www.youtube.com/@huseyin-gokalp/shorts" target="_blank" rel="noopener">Kısa videolar (Shorts) →</a></p>'''
page('videolar.html', 'Videolar', 'Hüseyin Gökalp’in İslam tarihi, düşünce ve okuma üzerine videoları.', vids, modal=True)

# ---------- İletişim
links = ''.join(f'<a href="{u}" target="_blank" rel="noopener"><span class="ic">{i}</span><span>{n}<small>{E(s)}</small></span></a>' for i, n, s, u in LINKS)
contact = f'''<div class="page-head"><h1>İletişim</h1><p>Konferans, söyleşi ve akademik iş birliği talepleri için.</p></div>
<section style="border-top:0;padding-top:10px">
  <h2>E-posta</h2>
  <p><a href="mailto:huseyin.gokalp@selcuk.edu.tr">huseyin.gokalp@selcuk.edu.tr</a></p>
</section>
<section>
  <h2>Hesaplar ve Profiller</h2>
  <div class="links">{links}</div>
</section>'''
page('iletisim.html', 'İletişim', 'Hüseyin Gökalp ile iletişim ve sosyal medya hesapları.', contact)
print('ok')
