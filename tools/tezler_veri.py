"""İslam Tarihi Tezleri sayfasının verisini üretir.

Kaynak: Akademik/Makalelerim/Islam_Tarihi_Tezleri_Bibliyometri klasörü
(veri/tezler.csv, veri/konu.jsonl, veri/g_genel.json, veri/g_atif.json).

Kullanım: python3 tools/tezler_veri.py <bibliyometri_klasoru>
Çıktı:    data/tezler.json  (ardından: python3 tools/build.py)
"""
import csv, json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser(
    '~/Documents/Akademik/Makalelerim/Islam_Tarihi_Tezleri_Bibliyometri')
V = lambda f: os.path.join(SRC, 'veri', f)

LOW = str.maketrans('Iİ', 'ıi')
UP = str.maketrans('ıi', 'Iİ')
def tr_title(s):
    """'MEHMET AK' -> 'Mehmet Ak' (Türkçe I/İ kurallarıyla)."""
    out = []
    for w in s.split():
        parts = []
        for p in w.split('-'):
            low = p.translate(LOW).lower()
            parts.append(low[:1].translate(UP).upper() + low[1:])
        out.append('-'.join(parts))
    return ' '.join(out)

tezler = list(csv.DictReader(open(V('tezler.csv'), encoding='utf-8-sig')))
konu = {k['tez_no']: k for k in map(json.loads, open(V('konu.jsonl'), encoding='utf-8'))}
G = json.load(open(V('g_genel.json'), encoding='utf-8'))
A = json.load(open(V('g_atif.json'), encoding='utf-8'))

# Üniversite kısa adları: g_genel.json'daki ad -> kısa eşlemesi
KISA = {u['ad'].translate(LOW).lower(): u['kisa'] for u in G['uni']}
YABANCI = {'Islamıc Unıversıty In Madınah': 'Islamic University of Madinah',
           'Soas Unıversıty Of London': 'SOAS University of London',
           'Tehran Unıversıty Of Art': 'Tehran University of Art'}
def uni_kisa(u):
    t = tr_title(u)
    if t in YABANCI: return YABANCI[t]
    return KISA.get(t.translate(LOW).lower(), t.replace(' Üniversitesi', ''))

class Tablo(list):
    def idx(self, v):
        if v not in self: self.append(v)
        return self.index(v)

DONEM = Tablo(d['ad'] for d in G['donem'])          # rapordaki kronolojik sıra
TEMA = Tablo(t['ad'] for t in G['tema'])
TUR = Tablo(t['ad'] for t in G['tur'])
COG = Tablo(c['ad'] for c in G['cografya'])
UNI, DAN, DIL, UNVAN = Tablo(), Tablo(), Tablo(), Tablo()

rows = []
for t in sorted(tezler, key=lambda x: (-int(x['yil']), x['baslik'])):
    k = konu.get(t['tez_no'], {})
    rows.append([
        int(t['tez_no']), int(t['yil']), 1 if t['tur'] == 'Doktora' else 0,
        DIL.idx(t['dil']), t['baslik'].strip(), tr_title(t['yazar']),
        UNI.idx(uni_kisa(t['universite'])), DAN.idx(t['danisman'].strip()),
        UNVAN.idx(t['unvan']), DONEM.idx(k.get('donem', 'Belirlenemedi')),
        [TEMA.idx(x) for x in k.get('tema', [])], TUR.idx(k.get('tur', 'Konu incelemesi')),
        [COG.idx(x) for x in k.get('cografya', [])], int(t['sayfa']) if t['sayfa'] else 0,
    ])

ta = A['tez_atif']
out = {
    'alanlar': ['no', 'yil', 'dr', 'dil', 'baslik', 'yazar', 'uni', 'danisman', 'unvan',
                'donem', 'tema', 'tur', 'cografya', 'sayfa'],
    'tablolar': {'uni': UNI, 'danisman': DAN, 'dil': DIL, 'unvan': UNVAN,
                 'donem': DONEM, 'tema': TEMA, 'tur': TUR, 'cografya': COG},
    'tezler': rows,
    # Kaynakça taramasına dayanan, filtrelenemeyen rapor göstergeleri
    'rapor': {
        'kaynakca_n': A['meta']['sayilan'],
        'kunye_n': A['meta']['kunye'],
        'klasik': [[f"{x['muellif']}, {x['eser']}", x['n'], x['pay']] for x in A['klasik'][:15]],
        'cagdas': [[x['ad'], x['n'], x['pay']] for x in A['cagdas'][:15]],
        'yazar': [[x['ad'], x['n'], x['yalniz_dia']] for x in A['yazar'][:15]],
        'atif_alan': [[f"{x['yazar']} ({x['yil']}), {x['baslik']}", x['n'], x['tur'], x['uni']]
                      for x in ta['en_cok'][:15]],
        'atif_bag': ta['bag'],
        'soy': [[x['ad'], x['dogrudan'], x['torun'] - x['dogrudan'], x['uni']] for x in G['soy'][:12]],
    },
}
path = os.path.join(ROOT, 'data', 'tezler.json')
json.dump(out, open(path, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(path, len(rows), 'tez,', os.path.getsize(path) // 1024, 'KB')
