/* İslam Tarihi Tezleri: filtreler, etkileşimli grafikler ve tez listesi. Veri: data/tezler.json */
(function () {
  var root = document.getElementById('tz');
  if (!root) return;
  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (n) { return n.toLocaleString('tr-TR'); };
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var norm = function (s) {
    return String(s).toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/ı/g, 'i').replace(/[‘’`'ʿʾ]/g, '');
  };
  var PERIODS = [[0, 1994, '≤1994'], [1995, 1999, '1995-99'], [2000, 2004, '2000-04'], [2005, 2009, '2005-09'],
    [2010, 2014, '2010-14'], [2015, 2019, '2015-19'], [2020, 2100, '2020-25']];
  // Rapordaki altı ana dönem kümesi (donem tablosundaki sıraya göre)
  var CLUSTERS = [
    ['İlk dönem (Câhiliye–Râşidîn)', [0, 1, 2, 3]], ['Emevîler ve Abbâsîler', [4, 5]],
    ['Endülüs, Mağrib, Mısır-Şam hanedanları', [6, 7]], ['Osmanlı dışı Türk-İslam devletleri', [8]],
    ['Osmanlı', [9]], ['Çağdaş, genel, belirsiz', [10, 11, 12]]];
  var PAL = ['#7a3b2e', '#c0703f', '#d9a84e', '#6f8f5a', '#3f6f84', '#a89f92'];

  var T, R = [], F = { q: '', tur: '', y1: 0, y2: 0, uni: '', donem: '', tema: '', danisman: '', cografya: '', dil: '' };
  // tur: '' | 'yl' | 'dr' (derece), ttur: tez türü indeksi. URL'de 'tur' tez türünü değil dereceyi taşır.
  F.ttur = '';
  var YMIN, YMAX, shown = 30;
  var LABEL = { uni: 'Üniversite', donem: 'Dönem', tema: 'Tema', ttur: 'Tez türü', danisman: 'Danışman', cografya: 'Coğrafya', dil: 'Dil' };
  var TAB = { uni: 'uni', donem: 'donem', tema: 'tema', ttur: 'tur', danisman: 'danisman', cografya: 'cografya', dil: 'dil' };

  fetch('data/tezler.json').then(function (r) { return r.json(); }).then(init).catch(function () {
    $('tzKpi').innerHTML = '<p class="tz-note">Veri yüklenemedi. Sayfayı yenilemeyi deneyin.</p>';
  });

  function init(data) {
    T = data.tablolar;
    R = data.tezler.map(function (r) {
      var o = { no: r[0], yil: r[1], dr: r[2], dil: r[3], baslik: r[4], yazar: r[5], uni: r[6], danisman: r[7],
        unvan: r[8], donem: r[9], tema: r[10], ttur: r[11], cografya: r[12], sayfa: r[13] };
      o.s = norm([o.baslik, o.yazar, T.danisman[o.danisman], T.uni[o.uni], o.no].join(' '));
      return o;
    });
    YMIN = Math.min.apply(null, R.map(function (r) { return r.yil; }));
    YMAX = Math.max.apply(null, R.map(function (r) { return r.yil; }));
    F.y1 = YMIN; F.y2 = YMAX;
    buildSelects();
    readURL();
    bind();
    rapor(data.rapor);
    render();
  }

  // ---------- filtreleme
  function match(r, skip) {
    if (F.tur && skip !== 'tur' && (F.tur === 'dr') !== !!r.dr) return false;
    if (skip !== 'yil' && (r.yil < F.y1 || r.yil > F.y2)) return false;
    if (F.uni !== '' && skip !== 'uni' && r.uni !== +F.uni) return false;
    if (F.donem !== '' && skip !== 'donem' && r.donem !== +F.donem) return false;
    if (F.ttur !== '' && skip !== 'ttur' && r.ttur !== +F.ttur) return false;
    if (F.danisman !== '' && skip !== 'danisman' && r.danisman !== +F.danisman) return false;
    if (F.dil !== '' && skip !== 'dil' && r.dil !== +F.dil) return false;
    if (F.tema !== '' && skip !== 'tema' && r.tema.indexOf(+F.tema) < 0) return false;
    if (F.cografya !== '' && skip !== 'cografya' && r.cografya.indexOf(+F.cografya) < 0) return false;
    if (F.q) {
      var w = F.qw;
      for (var i = 0; i < w.length; i++) if (r.s.indexOf(w[i]) < 0) return false;
    }
    return true;
  }
  function rows(skip) { return R.filter(function (r) { return match(r, skip); }); }

  // ---------- kontroller
  function buildSelects() {
    var ys = [];
    for (var y = YMIN; y <= YMAX; y++) ys.push('<option>' + y + '</option>');
    root.querySelectorAll('select[data-k=y1],select[data-k=y2]').forEach(function (s) { s.innerHTML = ys.join(''); });
    var cnt = function (key, multi) {
      var c = {};
      R.forEach(function (r) { (multi ? r[key] : [r[key]]).forEach(function (v) { c[v] = (c[v] || 0) + 1; }); });
      return c;
    };
    [['uni', false, true], ['donem', false, false], ['tema', true, true], ['ttur', false, true],
      ['danisman', false, true], ['cografya', true, true], ['dil', false, true]].forEach(function (d) {
      var key = d[0], c = cnt(key, d[1]), tab = T[TAB[key]];
      var idx = Object.keys(c).map(Number);
      if (d[2]) idx.sort(function (a, b) { return c[b] - c[a] || tab[a].localeCompare(tab[b], 'tr'); });
      else idx.sort(function (a, b) { return a - b; });
      var s = root.querySelector('select[data-k=' + (key === 'ttur' ? 'tur' : key) + ']');
      s.dataset.k = key;
      s.innerHTML = '<option value="">Tümü</option>' + idx.map(function (i) {
        return '<option value="' + i + '">' + esc(tab[i]) + ' (' + c[i] + ')</option>';
      }).join('');
    });
  }

  function bind() {
    var qt;
    $('tzQ').addEventListener('input', function () {
      clearTimeout(qt);
      var v = this.value;
      qt = setTimeout(function () { setQ(v); shown = 30; render(); }, 150);
    });
    $('tzTur').addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      F.tur = b.dataset.v; shown = 30; render();
    });
    root.querySelectorAll('.tz-filters select').forEach(function (s) {
      s.addEventListener('change', function () {
        var k = s.dataset.k;
        F[k] = (k === 'y1' || k === 'y2') ? +s.value : s.value;
        if (F.y1 > F.y2) { if (k === 'y1') F.y2 = F.y1; else F.y1 = F.y2; }
        shown = 30; render();
      });
    });
    $('tzToggle').addEventListener('click', function () {
      var open = $('tzFilters').classList.toggle('open');
      this.setAttribute('aria-expanded', open);
      if (open) window.scrollTo({ top: $('tzKpi').getBoundingClientRect().top + window.scrollY - 70, behavior: 'smooth' });
    });
    $('tzSort').addEventListener('change', function () { shown = 30; renderList(rows()); });
    $('tzMore').addEventListener('click', function () { shown += 60; renderList(rows()); });
    $('tzCsv').addEventListener('click', csv);
    // Grafik çubukları, etkin filtre çipleri ve liste etiketleri: data-f="anahtar:değer"
    root.addEventListener('click', function (e) {
      if (e.target.closest('[data-clear]')) { clearAll(); return; }
      var el = e.target.closest('[data-f]');
      if (!el) return;
      var p = el.dataset.f.split(':'), k = p[0], v = p[1];
      if (k === 'yil') {
        var a = +v, b = +(p[2] || v);
        if (F.y1 === a && F.y2 === b) { F.y1 = YMIN; F.y2 = YMAX; } else { F.y1 = a; F.y2 = b; }
      } else if (k === 'x') { // etkin filtreyi kaldır
        if (v === 'yil') { F.y1 = YMIN; F.y2 = YMAX; } else if (v === 'q') { setQ(''); $('tzQ').value = ''; } else F[v] = '';
      } else F[k] = (F[k] === v) ? '' : v;
      shown = 30; render();
      if (el.closest('.tz-list')) root.querySelector('.tz-kpi').scrollIntoView({ behavior: 'smooth' });
    });
  }
  function setQ(v) {
    F.q = v.trim();
    F.qw = norm(F.q).split(/\s+/).filter(Boolean);
  }
  function clearAll() {
    for (var k in LABEL) F[k] = '';
    F.tur = ''; F.y1 = YMIN; F.y2 = YMAX; setQ(''); $('tzQ').value = '';
    shown = 30; render();
  }

  // ---------- URL (paylaşılabilir filtre)
  var UKEYS = ['q', 'tur', 'uni', 'donem', 'tema', 'ttur', 'danisman', 'cografya', 'dil'];
  function readURL() {
    var u = new URLSearchParams(location.search);
    UKEYS.forEach(function (k) { if (u.has(k)) F[k] = u.get(k); });
    if (F.q) { setQ(F.q); $('tzQ').value = F.q; }
    if (u.has('y1')) F.y1 = Math.max(YMIN, +u.get('y1') || YMIN);
    if (u.has('y2')) F.y2 = Math.min(YMAX, +u.get('y2') || YMAX);
  }
  function writeURL() {
    var u = new URLSearchParams();
    UKEYS.forEach(function (k) { if (F[k] !== '') u.set(k, F[k]); });
    if (F.y1 !== YMIN) u.set('y1', F.y1);
    if (F.y2 !== YMAX) u.set('y2', F.y2);
    var s = u.toString();
    history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash);
  }

  // ---------- çizim
  function render() {
    var list = rows();
    syncControls();
    kpi(list);
    active();
    chartYears(rows('yil'));
    hbar('cUni', count(rows('uni'), 'uni'), T.uni, 'uni', 15, true);
    hbar('cDonem', count(rows('donem'), 'donem'), T.donem, 'donem', 0, false);
    hbar('cTema', count(rows('tema'), 'tema', true), T.tema, 'tema', 0, true);
    hbar('cTur', count(rows('ttur'), 'ttur'), T.tur, 'ttur', 0, true);
    hbar('cDan', count(rows('danisman'), 'danisman'), T.danisman, 'danisman', 15, true);
    hbar('cCog', count(rows('cografya'), 'cografya', true), T.cografya, 'cografya', 0, true);
    chartShare(list);
    renderList(list);
    writeURL();
  }

  function syncControls() {
    $('tzTur').querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === F.tur); });
    root.querySelectorAll('.tz-filters select').forEach(function (s) { s.value = F[s.dataset.k]; });
  }

  function kpi(list) {
    var dr = 0, u = {}, d = {}, y0 = 1e4, y1 = 0;
    list.forEach(function (r) {
      dr += r.dr; u[r.uni] = 1; d[r.danisman] = 1;
      if (r.yil < y0) y0 = r.yil;
      if (r.yil > y1) y1 = r.yil;
    });
    var box = function (n, l) { return '<div class="stat"><b>' + n + '</b><span>' + l + '</span></div>'; };
    $('tzKpi').innerHTML = box(fmt(list.length), 'Tez') + box(fmt(list.length - dr), 'Yüksek lisans') +
      box(fmt(dr), 'Doktora') + box(fmt(Object.keys(u).length), 'Üniversite') +
      box(fmt(Object.keys(d).length), 'Danışman') + box(list.length ? (y0 === y1 ? y0 : y0 + '–' + String(y1).slice(2)) : '–', 'Yıl aralığı');
  }

  function active() {
    var chips = [];
    var chip = function (k, l, v) {
      chips.push('<button class="tz-chip" data-f="x:' + k + '" aria-label="Filtreyi kaldır: ' + esc(l + ' ' + v) + '"><span>' + esc(l) + ':</span> ' + esc(v) + ' ×</button>');
    };
    if (F.q) chip('q', 'Arama', F.q);
    if (F.tur) chip('tur', 'Derece', F.tur === 'dr' ? 'Doktora' : 'Yüksek lisans');
    if (F.y1 !== YMIN || F.y2 !== YMAX) chip('yil', 'Yıl', F.y1 === F.y2 ? F.y1 : F.y1 + '–' + F.y2);
    for (var k in LABEL) if (F[k] !== '') chip(k, LABEL[k], T[TAB[k]][+F[k]]);
    $('tzActive').innerHTML = chips.length ? chips.join('') + '<button class="tz-link" data-clear>Tümünü temizle</button>' : '';
  }

  function count(list, key, multi) {
    var c = {};
    list.forEach(function (r) {
      var vs = multi ? r[key] : [r[key]];
      vs.forEach(function (v) {
        var o = c[v] || (c[v] = { yl: 0, dr: 0 });
        o[r.dr ? 'dr' : 'yl']++;
      });
    });
    return c;
  }

  function hbar(id, c, tab, key, top, sort) {
    var idx = Object.keys(c).map(Number);
    if (sort) idx.sort(function (a, b) { return (c[b].yl + c[b].dr) - (c[a].yl + c[a].dr); });
    else idx.sort(function (a, b) { return a - b; });
    var rest = top && idx.length > top ? idx.length - top : 0;
    if (top) idx = idx.slice(0, top);
    // Seçili değer ilk N'de değilse yine de göster
    if (F[key] !== '' && idx.indexOf(+F[key]) < 0 && c[+F[key]]) idx.push(+F[key]);
    var max = 1;
    idx.forEach(function (i) { max = Math.max(max, c[i].yl + c[i].dr); });
    var html = idx.map(function (i) {
      var o = c[i], n = o.yl + o.dr, on = F[key] !== '' && +F[key] === i;
      var dim = F[key] !== '' && !on ? ' dim' : '';
      return '<button class="hb' + (on ? ' on' : '') + dim + '" data-f="' + key + ':' + i + '" title="' + esc(tab[i]) +
        ': ' + fmt(n) + ' tez (' + fmt(o.yl) + ' YL, ' + fmt(o.dr) + ' DR)">' +
        '<span class="hl">' + esc(tab[i]) + '</span><span class="ht"><span class="yl" style="width:' + (o.yl / max * 100) +
        '%"></span><span class="dr" style="width:' + (o.dr / max * 100) + '%"></span><span class="hn">' + fmt(n) + '</span></span></button>';
    }).join('');
    if (!idx.length) html = '<p class="tz-note">Bu filtrelerle veri yok.</p>';
    else if (rest) html += '<p class="tz-note">+' + rest + ' daha; tamamı filtre menüsünde.</p>';
    $(id).innerHTML = html;
  }

  function chartYears(list) {
    var c = {}, max = 1;
    for (var y = YMIN; y <= YMAX; y++) c[y] = { yl: 0, dr: 0 };
    list.forEach(function (r) { c[r.yil][r.dr ? 'dr' : 'yl']++; });
    for (y in c) max = Math.max(max, c[y].yl + c[y].dr);
    var step = max > 150 ? 50 : max > 60 ? 20 : max > 20 ? 10 : 5, grid = '';
    var top = Math.ceil(max / step) * step;
    for (var g = step; g <= top; g += step) grid += '<span style="bottom:' + (g / top * 100) + '%"><em>' + g + '</em></span>';
    var html = '<div class="yc-grid">' + grid + '</div><div class="yc">';
    for (y = YMIN; y <= YMAX; y++) {
      var o = c[y], n = o.yl + o.dr, inr = y >= F.y1 && y <= F.y2;
      html += '<button class="yb' + (inr ? '' : ' dim') + '" data-f="yil:' + y + '" title="' + y + ': ' + fmt(n) + ' tez (' +
        fmt(o.yl) + ' YL, ' + fmt(o.dr) + ' DR)"><span class="yv"><span class="dr" style="height:' + (o.dr / top * 100) +
        '%"></span><span class="yl" style="height:' + (o.yl / top * 100) + '%"></span></span>' +
        '<span class="yx">' + (y % 5 === 0 ? y : '') + '</span></button>';
    }
    $('cYil').innerHTML = html + '</div>';
  }

  function chartShare(list) {
    var html = '<div class="tz-legend">' + CLUSTERS.map(function (c, i) {
      return '<span><i style="background:' + PAL[i] + '"></i>' + esc(c[0]) + '</span>';
    }).join('') + '</div>';
    PERIODS.forEach(function (p) {
      var sub = list.filter(function (r) { return r.yil >= p[0] && r.yil <= p[1]; });
      var n = sub.length, seg = '';
      if (n) CLUSTERS.forEach(function (c, i) {
        var k = sub.filter(function (r) { return c[1].indexOf(r.donem) >= 0; }).length, pc = k / n * 100;
        if (k) seg += '<span style="width:' + pc + '%;background:' + PAL[i] + '" title="' + esc(c[0]) + ': %' +
          pc.toFixed(1).replace('.', ',') + ' (' + k + '/' + n + ')">' + (pc >= 8 ? '%' + Math.round(pc) : '') + '</span>';
      });
      html += '<button class="sb" data-f="yil:' + Math.max(p[0], YMIN) + ':' + Math.min(p[1], YMAX) + '"><span class="sl">' + p[2] +
        '</span><span class="st">' + (seg || '<em>veri yok</em>') + '</span><span class="sn">' + fmt(n) + '</span></button>';
    });
    $('cPay').innerHTML = html;
  }

  // ---------- liste
  function sorted(list) {
    var s = $('tzSort').value, l = list.slice();
    if (s === 'eski') l.sort(function (a, b) { return a.yil - b.yil || a.baslik.localeCompare(b.baslik, 'tr'); });
    else if (s === 'baslik') l.sort(function (a, b) { return a.baslik.localeCompare(b.baslik, 'tr'); });
    else if (s === 'sayfa') l.sort(function (a, b) { return b.sayfa - a.sayfa; });
    return l; // veri yeniden eskiye sıralı gelir
  }
  function mark(s) {
    s = esc(s);
    if (!F.qw || !F.qw.length) return s;
    // Vurgu yalnız aksansız eşleşmede: karakter karakter normalize ederek konum bul
    var plain = norm(s);
    if (plain.length !== s.length) return s;
    var hits = [];
    F.qw.forEach(function (w) {
      var i = plain.indexOf(w);
      while (i >= 0) { hits.push([i, i + w.length]); i = plain.indexOf(w, i + w.length); }
    });
    if (!hits.length) return s;
    hits.sort(function (a, b) { return a[0] - b[0]; });
    var out = '', pos = 0;
    hits.forEach(function (h) {
      if (h[0] < pos) return;
      out += s.slice(pos, h[0]) + '<mark>' + s.slice(h[0], h[1]) + '</mark>';
      pos = h[1];
    });
    return out + s.slice(pos);
  }
  function renderList(list) {
    var l = sorted(list), part = l.slice(0, shown);
    $('tzCount').textContent = fmt(list.length);
    $('tzJump').textContent = fmt(list.length) + ' tez · listeye git ↓';
    $('tzEmpty').hidden = list.length > 0;
    $('tzMore').hidden = l.length <= shown;
    $('tzMore').textContent = 'Daha fazla göster (' + fmt(l.length - shown) + ' kaldı)';
    $('tzList').innerHTML = part.map(function (r) {
      var tag = function (k, v, txt) { return '<button class="tag" data-f="' + k + ':' + v + '">' + esc(txt) + '</button>'; };
      var tags = tag('donem', r.donem, T.donem[r.donem]) + tag('ttur', r.ttur, T.tur[r.ttur]) +
        r.tema.filter(function (t) { return T.tema[t] !== T.tur[r.ttur]; })
          .map(function (t) { return tag('tema', t, T.tema[t]); }).join('') +
        r.cografya.map(function (t) { return tag('cografya', t, T.cografya[t]); }).join('');
      return '<li><span class="y">' + r.yil + '<span class="deg ' + (r.dr ? 'dr' : 'yl') + '">' + (r.dr ? 'Doktora' : 'Y. lisans') +
        '</span></span><span><span class="t">' + mark(r.baslik) + '</span><br><span class="m">' + mark(r.yazar) + ' · ' +
        '<button class="tz-link" data-f="uni:' + r.uni + '">' + esc(T.uni[r.uni]) + '</button> · Danışman: ' +
        '<button class="tz-link" data-f="danisman:' + r.danisman + '">' + esc(T.danisman[r.danisman]) + '</button>' +
        (r.dil ? ' · ' + esc(T.dil[r.dil]) : '') + '</span><br>' + tags +
        '<span class="tz-meta">Tez no ' + r.no + (r.sayfa ? ' · ' + r.sayfa + ' s.' : '') + '</span></span></li>';
    }).join('');
  }

  function csv() {
    var q = function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; };
    var lines = [['Tez no', 'Yıl', 'Derece', 'Başlık', 'Yazar', 'Üniversite', 'Danışman', 'Danışman unvanı', 'Dil',
      'İncelenen dönem', 'Tez türü', 'Temalar', 'Coğrafya', 'Sayfa'].map(q).join(',')];
    sorted(rows()).forEach(function (r) {
      lines.push([r.no, r.yil, r.dr ? 'Doktora' : 'Yüksek Lisans', r.baslik, r.yazar, T.uni[r.uni], T.danisman[r.danisman],
        T.unvan[r.unvan], T.dil[r.dil], T.donem[r.donem], T.tur[r.ttur],
        r.tema.map(function (t) { return T.tema[t]; }).join('; '),
        r.cografya.map(function (t) { return T.cografya[t]; }).join('; '), r.sayfa || ''].map(q).join(','));
    });
    var blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'islam-tarihi-tezleri.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  // ---------- rapordan sabit göstergeler
  function rapor(d) {
    var bars = function (id, items, val, lab, extra) {
      var max = Math.max.apply(null, items.map(val));
      $(id).innerHTML = items.map(function (x) {
        return '<div class="hb static" title="' + esc(x[0]) + '"><span class="hl">' + esc(x[0]) + '</span><span class="ht">' +
          (extra ? extra(x, max) : '<span class="dr" style="width:' + (val(x) / max * 100) + '%"></span>') +
          '<span class="hn">' + lab(x) + '</span></span></div>';
      }).join('');
    };
    var pc = function (x) { return '%' + String(x[2]).replace('.', ','); };
    bars('rKlasik', d.klasik, function (x) { return x[2]; }, pc);
    bars('rCagdas', d.cagdas, function (x) { return x[2]; }, pc);
    $('rAtif').insertAdjacentHTML('afterend', '<p class="tz-note">Koyu: doktora · açık: yüksek lisans.</p>');
    bars('rAtif', d.atif_alan, function (x) { return x[1]; }, function (x) { return x[1]; }, function (x, max) {
      return '<span class="' + (x[2] === 'Doktora' ? 'dr' : 'yl') + '" style="width:' + (x[1] / max * 100) + '%"></span>';
    });
    bars('rSoy', d.soy, function (x) { return x[1] + x[2]; }, function (x) { return x[1] + x[2]; }, function (x, max) {
      return '<span class="dr" style="width:' + (x[1] / max * 100) + '%" title="Doğrudan doktora öğrencisi: ' + x[1] +
        '"></span><span class="yl" style="width:' + (x[2] / max * 100) + '%" title="Öğrencilerinin yetiştirdikleri: ' + x[2] + '"></span>';
    });
    $('rSoy').insertAdjacentHTML('beforeend', '<p class="tz-note">Koyu: doğrudan doktora öğrencisi · açık: öğrencilerinin yetiştirdikleri.</p>');
  }
})();
