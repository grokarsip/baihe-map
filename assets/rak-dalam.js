/* Rak 24–28: Kembaran Favorit, Hierarki Kuasa, Tingkat Luka, Tarik-Ulur, Gimmick Dunia. */
(function () {
  "use strict";
  var C = window.BaiheCatalog;
  var M = window.BaiheMatchers;
  var U = window.BaiheUI;
  var app = document.getElementById("app");
  var PAGE = document.body.getAttribute("data-page");
  var CAT = null;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function on(el, ev, fn) { if (el) el.addEventListener(ev, fn); }

  function pageSlice(list, page) {
    var size = C.PAGE_SIZE;
    var pages = Math.max(1, Math.ceil(list.length / size));
    if (page > pages) page = pages;
    if (page < 1) page = 1;
    var start = (page - 1) * size;
    return { page: page, pages: pages, items: list.slice(start, start + size), start: start };
  }

  function renderList(target, list, page, extraFn) {
    var sl = pageSlice(list, page);
    if (!list.length) {
      target.innerHTML = '<div class="gy-empty">Tidak ada novel yang cocok dengan saringan ini. Coba longgarkan pilihanmu.</div>';
      return sl;
    }
    var html = '<div class="gy-count">Menampilkan ' + C.fmt(sl.start + 1) + '–' + C.fmt(sl.start + sl.items.length) + ' dari ' + C.fmt(list.length) + ' novel</div>';
    html += U.pagerHtml(sl.page, sl.pages);
    html += '<div class="gy-grid">';
    for (var i = 0; i < sl.items.length; i++) {
      var book = sl.items[i];
      var opt = extraFn ? extraFn(book, sl.start + i + 1) : { rank: sl.start + i + 1 };
      html += U.cardHtml(book, opt);
    }
    html += '</div>';
    html += U.pagerHtml(sl.page, sl.pages);
    target.innerHTML = html;
    U.bindCards(target);
    return sl;
  }

  function searchBox(id, placeholder, label) {
    return '<div class="gy-search"><div class="gy-searchbox"><span class="gy-ico">⌕</span>' +
      '<input class="gy-input" id="' + id + '" type="search" placeholder="' + placeholder + '" aria-label="' + (label || "Cari") + '">' +
      '<button type="button" class="gy-clear" id="' + id + '-clear">Hapus</button></div></div>';
  }

  function synLower(book) {
    if (!book._synL) book._synL = String(book.syn || "").toLowerCase();
    return book._synL;
  }

  function hasTag(book, list) {
    for (var i = 0; i < list.length; i++) if (book.tagSet.has(list[i])) return true;
    return false;
  }
  function hasGenre(book, list) {
    for (var i = 0; i < list.length; i++) if (book.genre === list[i]) return true;
    return false;
  }
  function synHas(book, list) {
    var s = synLower(book);
    for (var i = 0; i < list.length; i++) if (s.indexOf(list[i]) >= 0) return true;
    return false;
  }
  function blobHas(book, list) {
    for (var i = 0; i < list.length; i++) if (book.blob.indexOf(list[i]) >= 0) return true;
    return false;
  }
  function matchCat(book, cat) {
    if (cat.tags && hasTag(book, cat.tags)) return true;
    if (cat.genres && hasGenre(book, cat.genres)) return true;
    if (cat.kws && blobHas(book, cat.kws)) return true;
    if (cat.syn && synHas(book, cat.syn)) return true;
    return false;
  }

  function sortRow(active) {
    return '<div class="gy-frow"><div class="gy-flabel">Urutkan</div>' + U.chipsHtml([
      { id: "suka", label: "Suka terbanyak" },
      { id: "ringkas", label: "Halaman terpendek" },
      { id: "halaman", label: "Halaman terpanjang" },
      { id: "acak", label: "Acak" }
    ], active, "sort") + '</div>';
  }

  function bindSort(root, state, draw) {
    root.querySelectorAll("[data-sort]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.sort = btn.getAttribute("data-sort");
        if (state.sort === "acak") state.seed = Date.now();
        state.page = 1;
        draw();
      });
    });
  }

  function keepFocus(id) {
    var el = $(id);
    if (!el) return;
    el.focus();
    try { el.selectionStart = el.selectionEnd = el.value.length; } catch (e) {}
  }

  function catById(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[0];
  }

  function countCats(list) {
    var counts = {};
    list.forEach(function (cat) {
      var n = 0;
      for (var i = 0; i < CAT.books.length; i++) if (matchCat(CAT.books[i], cat)) n++;
      counts[cat.id] = n;
    });
    return counts;
  }

  function hitsOf(book, list) {
    var hits = [];
    for (var i = 0; i < list.length; i++) if (matchCat(book, list[i])) hits.push(list[i]);
    return hits;
  }

  function genreOptions(books, active) {
    var seen = {};
    var items = [];
    for (var i = 0; i < books.length; i++) {
      var g = books[i].genre;
      if (g && !seen[g]) { seen[g] = 1; items.push(g); }
    }
    items.sort(function (a, b) { return a.localeCompare(b, "id"); });
    var html = '<select class="gy-select" id="dl-genre" aria-label="Filter genre">';
    html += '<option value="">Semua genre</option>';
    for (var j = 0; j < items.length; j++) {
      html += '<option value="' + U.esc(items[j]) + '"' + (active === items[j] ? " selected" : "") + '>' + U.esc(items[j]) + '</option>';
    }
    html += '</select>';
    return html;
  }

  /* ---------- Rak 24 · Kembaran Favorit ---------- */
  var GENERIC = {
    "Modern": 1, "Romantis Manis": 1, "Cinta Sejati": 1, "Pasangan Serasi": 1,
    "Cepat Lewat": 1, "Bikin Puas": 1, "Kehidupan Sehari-hari": 1
  };
  var ERA_HINTS = [
    { id: "minguo", label: "Minguo", tags: ["Era Republik Tiongkok", "Era republik"], kws: ["minguo", "republik", "民国"] },
    { id: "istana", label: "Istana", tags: ["Kuno / Kerajaan", "Kaisar", "Putri"], kws: ["istana", "kaisar", "kerajaan"] },
    { id: "kampus", label: "Kampus", tags: ["Sekolah / Kampus", "Universitas"], kws: ["kampus", "universitas"] },
    { id: "xianxia", label: "Xianxia", tags: ["Kultivasi / Xianxia"], kws: ["kultivasi", "xianxia"] },
    { id: "kiamat", label: "Kiamat", tags: ["Kiamat", "Bertahan Hidup"], kws: ["kiamat", "zombie"] }
  ];

  function coreTags(book) {
    if (book._core) return book._core;
    book._core = (book.tags || []).filter(function (t) { return !GENERIC[t]; });
    return book._core;
  }

  function tokens(text) {
    return String(text || "").toLowerCase().replace(/[^a-z0-9à-ÿ\u00c0-\u024f]+/g, " ").split(/\s+/).filter(function (w) {
      return w.length >= 5;
    });
  }

  function tokenSet(book) {
    if (book._tok) return book._tok;
    var set = {};
    tokens(book.syn).slice(0, 90).forEach(function (w) { set[w] = 1; });
    book._tok = set;
    return set;
  }

  function eraOf(book) {
    var hits = [];
    ERA_HINTS.forEach(function (e) {
      if (hasTag(book, e.tags) || blobHas(book, e.kws)) hits.push(e);
    });
    return hits;
  }

  function pageClose(a, b) {
    var pa = a.pages || 0, pb = b.pages || 0;
    if (!pa || !pb) return false;
    var diff = Math.abs(pa - pb);
    return diff <= 40 || C.pageBucket(pa) === C.pageBucket(pb);
  }

  function twinScore(refs, book) {
    var shared = [];
    var seen = {};
    var union = {};
    refs.forEach(function (ref) {
      coreTags(ref).forEach(function (t) {
        union[t] = 1;
        if (book.tagSet.has(t) && !seen[t]) { seen[t] = 1; shared.push(t); }
      });
    });
    coreTags(book).forEach(function (t) { union[t] = 1; });
    var unionN = Object.keys(union).length || 1;
    var jacc = shared.length / unionN;
    var genreHit = refs.some(function (r) { return r.genre && r.genre === book.genre; });
    var pagesHit = refs.some(function (r) { return pageClose(r, book); });
    var refTok = {};
    refs.forEach(function (r) {
      var set = tokenSet(r);
      Object.keys(set).forEach(function (w) { refTok[w] = 1; });
    });
    var synHit = 0, synN = 0;
    tokens(book.syn).slice(0, 90).forEach(function (w) {
      synN++;
      if (refTok[w]) synHit++;
    });
    var synPart = synN ? synHit / Math.max(12, synN) : 0;
    var eraShare = "";
    var bookEra = eraOf(book);
    refs.forEach(function (r) {
      eraOf(r).forEach(function (e) {
        if (!eraShare && bookEra.some(function (x) { return x.id === e.id; })) eraShare = e.label;
      });
    });
    var pct = Math.round(Math.min(99,
      shared.length * 12 + jacc * 42 + (genreHit ? 16 : 0) + (pagesHit ? 10 : 0) + synPart * 36 + (eraShare ? 6 : 0)
    ));
    if (pct < 8 && (genreHit || pagesHit || synPart > 0.03)) pct = Math.max(pct, 12);
    var reasons = ["Cocok " + pct + "%"];
    if (eraShare) reasons.push("Sama-sama " + eraShare);
    else if (genreHit) reasons.push("Sama-sama " + book.genre);
    if (shared.length) reasons.push(shared.length + " trope mirip");
    if (pagesHit) reasons.push("Panjang halaman berdekatan");
    if (synHit >= 3) reasons.push("Kata sinopsis mirip");
    return { pct: pct, shared: shared, n: shared.length, gem: reasons.join(" · ") };
  }

  function bootKembar() {
    var favs = CAT.books.filter(function (b) { return b.favLink; });
    var pool = CAT.books.filter(function (b) { return !b.favLink; });
    var byId = {};
    CAT.books.forEach(function (b) { byId[b.id] = b; });
    var state = { q: "", picked: [], sort: "cocok", page: 1, seed: Date.now(), cache: null };

    function searchHits() {
      var q = state.q.trim().toLowerCase();
      if (!q) return [];
      var hits = [];
      for (var i = 0; i < favs.length; i++) {
        var b = favs[i];
        if (state.picked.indexOf(b.id) >= 0) continue;
        if (C.matchesQuery(b, q) || b.title.toLowerCase().indexOf(q) >= 0) hits.push(b);
        if (hits.length >= 12) break;
      }
      return hits;
    }

    function recs() {
      if (!state.picked.length) return [];
      var key = state.picked.join("|");
      if (state.cache && state.cache.key === key) return state.cache.list;
      var refs = state.picked.map(function (id) { return byId[id]; }).filter(Boolean);
      var rows = [];
      pool.forEach(function (b) {
        rows.push({ book: b, sc: twinScore(refs, b) });
      });
      rows.sort(function (x, y) {
        return y.sc.pct - x.sc.pct || y.sc.n - x.sc.n || y.book.likes - x.book.likes;
      });
      var top = rows.slice(0, Math.max(80, 50));
      state.cache = { key: key, list: top };
      return top;
    }

    function sortedRecs() {
      var rows = recs().slice();
      if (state.sort === "suka") rows.sort(function (x, y) { return y.book.likes - x.book.likes || y.sc.pct - x.sc.pct; });
      else if (state.sort === "ringkas") rows.sort(function (x, y) { return (x.book.pages - y.book.pages) || y.sc.pct - x.sc.pct; });
      else if (state.sort === "halaman") rows.sort(function (x, y) { return (y.book.pages - x.book.pages) || y.sc.pct - x.sc.pct; });
      else if (state.sort === "acak") {
        var books = C.shuffle(rows.map(function (r) { return r.book; }), state.seed);
        var map = {};
        rows.forEach(function (r) { map[r.book.id] = r; });
        rows = books.map(function (b) { return map[b.id]; });
      }
      return rows;
    }

    function addPick(id) {
      if (!id || state.picked.indexOf(id) >= 0) return;
      if (state.picked.length >= 3) return;
      var book = byId[id];
      if (!book || !book.favLink) return;
      state.picked.push(id);
      state.q = "";
      state.cache = null;
      state.page = 1;
    }

    function pickRandomFavs() {
      var n = 1 + (Date.now() % 2);
      var bag = C.shuffle(favs.filter(function (b) { return b.synLen >= 40; }), Date.now());
      state.picked = bag.slice(0, n).map(function (b) { return b.id; });
      state.q = "";
      state.cache = null;
      state.page = 1;
      state.sort = "cocok";
    }

    function draw() {
      var html = '<div class="gy-panel"><h2>1. Pilih 1–3 Favorit Baihe Link</h2>';
      html += '<p class="gy-help">Kolam acuan: ' + C.fmt(favs.length) + ' novel bertanda ★ Favorit Baihe Link. Rekomendasi hanya diambil dari ' +
        C.fmt(pool.length) + ' novel di luar rak itu.</p>';
      html += searchBox("kb-q", "Cari judul Favorit Baihe Link…", "Cari favorit");
      html += '<div class="gy-hero-actions"><button type="button" class="gy-refresh" id="kb-rand">Pilih Acak 1–2 Favorit</button>';
      html += '<button type="button" class="gy-refresh alt" id="kb-clear">Kosongkan pilihan</button></div>';
      var hits = searchHits();
      if (hits.length) {
        html += '<div class="bm-hits">';
        hits.forEach(function (b) {
          html += '<button type="button" class="bm-hitbtn" data-pickfav="' + U.esc(b.id) + '">' + U.esc(b.title) +
            '<span>' + U.esc(b.author) + (b.genre ? " · " + U.esc(b.genre) : "") + '</span></button>';
        });
        html += '</div>';
      }
      html += '</div>';
      if (state.picked.length) {
        html += '<div class="gy-sumbar"><b>Favorit terpilih · ' + state.picked.length + ' / 3</b><span>Ketuk Hapus untuk mengganti acuan. Mesin langsung menghitung kembaran di luar Rak Favorit.</span></div>';
        html += '<div class="bm-picked">';
        state.picked.forEach(function (id) {
          var b = byId[id];
          if (!b) return;
          html += '<div class="bm-pickchip"><b>' + U.esc(b.title) + '</b><span>' + U.esc(b.author) +
            (b.genre ? " · " + U.esc(b.genre) : "") + '</span>' +
            '<button type="button" class="gy-chip gy-reset" data-unpick="' + U.esc(id) + '">Hapus</button></div>';
        });
        html += '</div>';
        state.picked.forEach(function (id, i) {
          var b = byId[id];
          if (b) html += '<div class="bm-ref">' + U.cardHtml(b, { rank: i + 1, gem: "Favorit acuan" }) + '</div>';
        });
      }
      if (state.picked.length) {
        var rows = sortedRecs();
        html += '<div class="gy-panel"><h2>2. Kembaran yang belum dibaca</h2>';
        html += '<p class="gy-help">Minimal 50 rekomendasi teratas diurutkan dari irisan trope, genre, panjang halaman, dan kata sinopsis. Pil di kartu merangkum alasan kecocokan.</p></div>';
        html += '<div class="gy-sumbar"><b>' + C.fmt(rows.length) + ' rekomendasi teratas</b><span>Semua judul di daftar ini berada di luar Rak Favorit Baihe Link.</span></div>';
        html += '<div class="gy-filters"><div class="gy-frow"><div class="gy-flabel">Urutkan</div>' + U.chipsHtml([
          { id: "cocok", label: "Paling mirip" },
          { id: "suka", label: "Suka terbanyak" },
          { id: "ringkas", label: "Halaman terpendek" },
          { id: "halaman", label: "Halaman terpanjang" },
          { id: "acak", label: "Acak" }
        ], state.sort, "sort") + '</div></div>';
        html += '<div class="gy-hero-actions"><button type="button" class="gy-refresh alt" id="kb-refresh">↻ Acak / Segarkan Rekomendasi</button></div>';
        html += '<div id="kb-list"></div>';
      } else {
        html += '<div class="gy-empty">Pilih 1–3 Favorit Baihe Link, atau tekan Pilih Acak 1–2 Favorit, untuk memburu kembarannya.</div>';
      }
      app.innerHTML = html;
      $("#kb-q").value = state.q;
      U.bindCards(app);
      if (state.picked.length) {
        var rows2 = sortedRecs();
        var sl = pageSlice(rows2, state.page);
        state.page = sl.page;
        var box = $("#kb-list");
        if (!rows2.length) box.innerHTML = '<div class="gy-empty">Belum ada kembaran yang cukup mirip.</div>';
        else {
          var lh = '<div class="gy-count">Menampilkan ' + C.fmt(sl.start + 1) + '–' + C.fmt(sl.start + sl.items.length) + ' dari ' + C.fmt(rows2.length) + ' novel</div>';
          lh += U.pagerHtml(sl.page, sl.pages);
          lh += '<div class="gy-grid">';
          sl.items.forEach(function (row, i) {
            lh += U.cardHtml(row.book, { rank: sl.start + i + 1, gem: row.sc.gem, hitTags: row.sc.shared });
          });
          lh += '</div>' + U.pagerHtml(sl.page, sl.pages);
          box.innerHTML = lh;
          U.bindCards(box);
          U.bindPager(box, function (p) { state.page = p; draw(); window.scrollTo(0, 0); });
        }
      }
      on($("#kb-q"), "input", function (e) { state.q = e.target.value; draw(); keepFocus("#kb-q"); });
      on($("#kb-q-clear"), "click", function () { state.q = ""; draw(); });
      on($("#kb-rand"), "click", function () { pickRandomFavs(); draw(); window.scrollTo(0, 0); });
      on($("#kb-clear"), "click", function () { state.picked = []; state.cache = null; state.page = 1; draw(); });
      on($("#kb-refresh"), "click", function () { state.sort = "acak"; state.seed = Date.now(); state.page = 1; draw(); });
      app.querySelectorAll("[data-pickfav]").forEach(function (btn) {
        btn.addEventListener("click", function () { addPick(btn.getAttribute("data-pickfav")); draw(); });
      });
      app.querySelectorAll("[data-unpick]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-unpick");
          state.picked = state.picked.filter(function (x) { return x !== id; });
          state.cache = null;
          state.page = 1;
          draw();
        });
      });
      app.querySelectorAll("[data-sort]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.sort = btn.getAttribute("data-sort");
          if (state.sort === "acak") state.seed = Date.now();
          state.page = 1;
          draw();
        });
      });
    }
    draw();
  }

  /* ---------- Rak 25 · Hierarki kuasa ---------- */
  var KUASA = [
    {
      id: "atasan",
      label: "Atasan & Bawahan / CEO & Sekretaris",
      desc: "Relasi kerja yang timpang: bos, direktur, sekretaris, dan asisten.",
      tags: ["Atasan", "Atasan & Bawahan", "Atasan dan Bawahan", "Atasan galak", "Bos", "Boss", "Asisten", "Sekretaris", "Direktur", "Direktur dingin", "CEO / Dunia Kerja"],
      genres: ["CEO & Dunia Kerja", "CEO", "CEO / Kantor", "Dunia Kerja", "Kantor"],
      kws: ["atasan", "bawahan", "sekretaris", "asisten pribadi"]
    },
    {
      id: "guru",
      label: "Guru & Murid / Master & Disciple",
      desc: "Ikatan ajar-mengajar: guru, dosen, master, dan murid.",
      tags: ["Guru & Murid", "Guru", "Guru privat", "Kakak seperguruan", "Murid Nakal", "Profesor", "Instruktur"],
      genres: ["Guru & Murid"],
      kws: ["guru dan murid", "guru-murid", "sang guru", "muridnya", "master dan murid", "shizun"]
    },
    {
      id: "ningrat",
      label: "Tuan Putri / Bangsawan & Pengawal / Pelayan",
      desc: "Darah biru berhadapan dengan pengawal, pelayan, atau pendamping.",
      tags: ["Putri", "Putri Sulung", "Putri asli", "Putri palsu", "Putri kerajaan", "Putri kaisar", "Bangsawan", "Pengawal", "Pelayan", "Pendamping putri", "Keluarga bangsawan", "Junzhu", "Adipati"],
      genres: ["Putri & Bangsawan"],
      kws: ["tuan putri", "sang putri", "pengawal", "dayang", "pelayan istana"]
    },
    {
      id: "senior",
      label: "Senior & Junior / Kakak Kelas & Adik Kelas",
      desc: "Jarak angkatan di sekolah, kampus, atau perguruan.",
      tags: ["Kakak kelas", "Adik kelas", "Kakak seperguruan", "Ketua kelas", "Siswa Pindahan"],
      kws: ["kakak kelas", "adik kelas", "kakak seperguruan", "adik seperguruan", "senior kampus", "junior kampus"]
    },
    {
      id: "usia",
      label: "Beda Usia (Age Gap / Generasi)",
      desc: "Selisih umur atau generasi yang terasa di hubungan.",
      tags: ["Perbedaan Usia", "Selisih usia", "Beda usia", "Age Gap", "Pasangan Lebih Muda", "Kakak Perempuan Dewasa"],
      kws: ["selisih usia", "perbedaan usia", "beda usia", "age gap", "jauh lebih muda", "kakak perempuan dewasa"]
    },
    {
      id: "takhta",
      label: "Penguasa / Kaisar & Pejabat / Rakyat",
      desc: "Takhta, pejabat, dan rakyat di bawah kuasa istana atau negara.",
      tags: ["Kaisar", "Kaisar perempuan", "Kaisar dan Permaisuri", "Pejabat", "Perdana Menteri", "Bupati", "Orang berkuasa", "Perempuan Berkuasa", "Penguasa iblis", "Ibu suri", "Permaisuri", "Pewaris takhta", "Pemangku takhta"],
      kws: ["kaisar perempuan", "sang kaisar", "para pejabat", "rakyat jelata", "naik takhta"]
    }
  ];

  function bootKuasa() {
    var counts = countCats(KUASA);
    var state = { cat: KUASA[0].id, q: "", genre: "", sort: "suka", page: 1, seed: Date.now() };

    function pool() {
      var cat = catById(KUASA, state.cat);
      return CAT.books.filter(function (b) { return matchCat(b, cat); });
    }
    function filtered() {
      var list = pool().filter(function (b) {
        if (state.genre && b.genre !== state.genre) return false;
        return C.matchesQuery(b, state.q);
      });
      if (state.sort === "acak") return C.shuffle(list, state.seed);
      return U.sortBooks(list, state.sort);
    }
    function draw() {
      var html = '<div class="gy-panel"><h2>Pilih ketimpangan relasi</h2>';
      html += '<p class="gy-help">Setiap kategori dicek dari tag, genre, dan sinopsis. Angka di kartu adalah jumlah novel nyata di katalog.</p></div>';
      html += '<div class="bm-anti">';
      KUASA.forEach(function (cat) {
        html += '<button type="button" class="bm-anti-card' + (state.cat === cat.id ? " on" : "") + '" data-kuasa="' + cat.id + '"><b>' +
          U.esc(cat.label) + '</b><span>' + U.esc(cat.desc) + '</span><div class="cnt">' + C.fmt(counts[cat.id]) + ' novel</div></button>';
      });
      html += '</div>';
      var cat = catById(KUASA, state.cat);
      html += '<div class="gy-sumbar"><b>' + U.esc(cat.label) + '</b><span>' + U.esc(cat.desc) + ' · ' + C.fmt(counts[cat.id]) + ' novel cocok.</span></div>';
      html += searchBox("ks-q", "Cari judul, penulis, trope, atau kata di sinopsis…", "Cari novel");
      html += '<div class="gy-filters"><div class="gy-frow"><div class="gy-flabel">Genre</div>' + genreOptions(pool(), state.genre) + '</div>';
      html += sortRow(state.sort) + '</div>';
      html += '<div class="gy-hero-actions"><button type="button" class="gy-refresh alt" id="ks-rand">↻ Acak Kategori Ini</button></div>';
      html += '<div id="ks-list"></div>';
      app.innerHTML = html;
      $("#ks-q").value = state.q;
      var sl = renderList($("#ks-list"), filtered(), state.page, function (b, n) {
        var hits = hitsOf(b, KUASA);
        var lab = hits.length ? hits.map(function (h) { return h.label.split(" / ")[0]; }).slice(0, 2).join(" · ") : cat.label;
        return { rank: n, gem: lab };
      });
      state.page = sl.page;
      U.bindPager($("#ks-list"), function (p) { state.page = p; draw(); window.scrollTo(0, 0); });
      app.querySelectorAll("[data-kuasa]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.cat = btn.getAttribute("data-kuasa");
          state.genre = "";
          state.page = 1;
          draw();
        });
      });
      bindSort(app, state, draw);
      on($("#dl-genre"), "change", function (e) { state.genre = e.target.value; state.page = 1; draw(); });
      on($("#ks-rand"), "click", function () { state.sort = "acak"; state.seed = Date.now(); state.page = 1; draw(); });
      on($("#ks-q"), "input", function (e) { state.q = e.target.value; state.page = 1; draw(); keepFocus("#ks-q"); });
      on($("#ks-q-clear"), "click", function () { state.q = ""; state.page = 1; draw(); });
    }
    draw();
  }

  /* ---------- Rak 26 · Tingkat luka ---------- */
  var LUKA = [
    { id: 1, label: "Level 1 · Manis Ringan / Bebas Drama Berat", short: "Manis Ringan", desc: "Hati ingin yang hangat: romansa manis, ringan, dan nyaris tanpa luka besar." },
    { id: 2, label: "Level 2 · Manis + Sedikit Konflik", short: "Manis + Konflik", desc: "Masih manis, tetapi ada gesekan, salah paham kecil, atau tarik-ulur ringan." },
    { id: 3, label: "Level 3 · Angst Sedang tapi Happy Ending", short: "Angst Sedang · HE", desc: "Ada aduk emosi yang terasa, lalu pulang ke akhir yang aman." },
    { id: 4, label: "Level 4 · Angst Berat / Aduk Emosi (HE)", short: "Angst Berat · HE", desc: "Luka dalam, derita, atau pengorbanan, dengan janji happy ending." },
    { id: 5, label: "Level 5 · Bittersweet / Open / Bad Ending", short: "Bittersweet / BE / OE", desc: "Akhir pahit, terbuka, atau tragis. Siapkan hati sebelum membuka koleksi ini." }
  ];
  var HE_TAGS = ["Akhir Bahagia", "Happy Ending"];
  var BE_TAGS = ["Akhir Tragis", "Tragedi"];
  var SWEET_TAGS = ["Romantis Manis", "Ringan", "Kocak", "Komedi", "Tanpa Derita", "Menghangatkan Hati", "Hangat", "Santai tanpa ambisi", "Kisah Ringan", "Komedi romantis", "Bikin Puas"];
  var HEAL_TAGS = ["Menyembuhkan Hati", "Penyembuhan", "Penyembuhan Bersama", "Saling Menyembuhkan"];
  var MID_TAGS = ["Drama Serius", "Salah Paham Takdir", "Salah Paham", "Cinta & Benci", "Cinta dan benci", "Menyesal Setelah Kehilangan", "Hubungan Rumit", "Melodrama", "Perpisahan", "Musuh Jadi Cinta"];
  var HEAVY_TAGS = ["Cinta Penuh Derita", "Kisah Penuh Derita", "Cantik, Tangguh, Tragis", "Cantik, kuat, tragis", "Melankolis", "Drama menyedihkan", "Luka Lama", "Pengorbanan", "Kehilangan"];

  function woundOf(book) {
    if (book._luka) return book._luka;
    var be = hasTag(book, BE_TAGS) || synHas(book, ["akhir tragis", "berakhir tragis", "tragedi", "bad ending", "akhir terbuka", "open ending", "bittersweet", "akhir yang pahit"]);
    var he = hasTag(book, HE_TAGS) || synHas(book, ["akhir bahagia", "happy ending", "hidup bahagia selamanya"]);
    var heavy = hasTag(book, HEAVY_TAGS) || synHas(book, ["penuh derita", "sakit hati", "penderitaan", "cinta yang menyiksa"]);
    var mid = hasTag(book, MID_TAGS) || synHas(book, ["salah paham", "perpisahan", "dikhianati", "konflik batin"]);
    var sweet = hasTag(book, SWEET_TAGS) || synHas(book, ["manis", "romantis", "menghangatkan"]);
    var heal = hasTag(book, HEAL_TAGS) || synHas(book, ["menyembuhkan", "penyembuhan"]);
    var level = 2;
    var ending = he ? "HE" : (be ? "BE/OE" : "arah ending belum tertanda");
    if (be) level = 5;
    else if (heavy) level = 4;
    else if (mid && (he || sweet || heal)) level = 3;
    else if (mid) level = 3;
    else if (sweet && (synHas(book, ["konflik", "cemburu", "ragu"]) || hasTag(book, ["Cinta Diam-Diam", "Salah Paham Takdir"]))) level = 2;
    else if (sweet || heal) level = 1;
    else level = 2;
    var meta = LUKA[level - 1];
    book._luka = { level: level, ending: ending, short: meta.short, label: meta.label, he: he, be: be };
    return book._luka;
  }

  function bootLuka() {
    var buckets = { 1: [], 2: [], 3: [], 4: [], 5: [] };
    CAT.books.forEach(function (b) {
      var row = woundOf(b);
      buckets[row.level].push(b);
    });
    var state = { level: 1, q: "", sort: "suka", page: 1, seed: Date.now() };

    function filtered() {
      var list = buckets[state.level].filter(function (b) { return C.matchesQuery(b, state.q); });
      if (state.sort === "acak") return C.shuffle(list, state.seed);
      return U.sortBooks(list, state.sort);
    }
    function draw() {
      var cur = LUKA[state.level - 1];
      var html = '<div class="gy-panel"><h2>Seberapa kuat hati hari ini?</h2>';
      html += '<p class="gy-help">Geser tuas atau ketuk salah satu level. Rumus membaca tag HE / BE / Manis / Penyembuhan / Tragedi dan kata kunci sinopsis, lalu menaruh setiap novel di satu tingkat luka.</p></div>';
      html += '<div class="bm-luka-meter"><div class="bm-luka-top"><b>Level ' + state.level + '</b><span>' + U.esc(cur.short) + ' · ' + C.fmt(buckets[state.level].length) + ' novel</span></div>';
      html += '<input class="bm-luka-range" id="lk-range" type="range" min="1" max="5" step="1" value="' + state.level + '" aria-label="Seberapa kuat hati hari ini?">';
      html += '<div class="bm-luka-scale"><span>1 Manis</span><span>3 Angst HE</span><span>5 BE / OE</span></div></div>';
      html += '<div class="bm-luka-levels">';
      LUKA.forEach(function (lv) {
        html += '<button type="button" class="bm-luka-card' + (state.level === lv.id ? " on" : "") + '" data-luka="' + lv.id + '"><b>' +
          U.esc(lv.label) + '</b><span>' + U.esc(lv.desc) + '</span><div class="cnt">' + C.fmt(buckets[lv.id].length) + ' novel</div></button>';
      });
      html += '</div>';
      html += '<div class="gy-sumbar"><b>' + U.esc(cur.label) + '</b><span>' + U.esc(cur.desc) + '</span></div>';
      html += searchBox("lk-q", "Cari judul, trope, atau kata di sinopsis…", "Cari novel");
      html += '<div class="gy-filters">' + sortRow(state.sort) + '</div>';
      html += '<div class="gy-hero-actions"><button type="button" class="gy-refresh alt" id="lk-rand">↻ Acak Level Ini</button></div>';
      html += '<div id="lk-list"></div>';
      app.innerHTML = html;
      $("#lk-q").value = state.q;
      var sl = renderList($("#lk-list"), filtered(), state.page, function (b, n) {
        var row = woundOf(b);
        return { rank: n, gem: "Luka Lv." + row.level + " · " + row.short + (row.he ? " · HE" : "") + (row.be ? " · BE/OE" : "") };
      });
      state.page = sl.page;
      U.bindPager($("#lk-list"), function (p) { state.page = p; draw(); window.scrollTo(0, 0); });
      on($("#lk-range"), "input", function (e) {
        state.level = Number(e.target.value) || 1;
        state.page = 1;
        draw();
      });
      app.querySelectorAll("[data-luka]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.level = Number(btn.getAttribute("data-luka")) || 1;
          state.page = 1;
          draw();
        });
      });
      bindSort(app, state, draw);
      on($("#lk-rand"), "click", function () { state.sort = "acak"; state.seed = Date.now(); state.page = 1; draw(); });
      on($("#lk-q"), "input", function (e) { state.q = e.target.value; state.page = 1; draw(); keepFocus("#lk-q"); });
      on($("#lk-q-clear"), "click", function () { state.q = ""; state.page = 1; draw(); });
    }
    draw();
  }

  /* ---------- Rak 27 · Tarik-ulur ---------- */
  var TARIK = [
    {
      id: "kontrak",
      label: "Nikah Kontrak / Perjodohan Jadi Beneran",
      desc: "Akad yang awalnya kertas atau paksaan, lalu tumbuh jadi sungguhan.",
      tags: ["Pernikahan Kontrak", "Nikah Dulu, Cinta Kemudian", "Nikah Dulu Cinta Kemudian", "Pasangan kontrak", "Kekasih Kontrak", "Perjodohan", "Pernikahan yang Diatur", "Pernikahan politik", "Pernikahan Bisnis", "Nikah kilat"],
      genres: ["Pernikahan Kontrak", "Pernikahan Kontrak / Manis", "Pernikahan Kilat"],
      kws: ["pernikahan kontrak", "nikah kontrak", "kontrak pernikahan", "perjodohan", "dijodohkan", "nikah dulu"]
    },
    {
      id: "pura",
      label: "Pura-Pura Pacaran / Sandiwara",
      desc: "Hubungan yang dimulai sebagai peran, lalu sulit dilepas.",
      tags: ["Pura-pura Pacaran", "Pura-pura berpacaran", "Pacar pura-pura", "Kekasih Palsu", "Tunangan palsu", "Pernikahan pura-pura", "Pura-pura Jadi Nyata", "Pura-pura", "Kekasih bayaran"],
      kws: ["pura-pura pacaran", "pacaran palsu", "pacar palsu", "pura-pura berpacaran", "sandiwara cinta", "pura-pura menikah", "nikah pura-pura"]
    },
    {
      id: "salah",
      label: "Saling Suka tapi Salah Paham / Gengsi",
      desc: "Dua hati yang sudah dekat, tertahan gengsi atau salah baca isyarat.",
      tags: ["Salah Paham Takdir", "Salah Paham", "Salah Paham yang Menguntungkan", "Salah Sangka", "Kesalahpahaman", "Cinta Diam-Diam", "Cinta Diam-diam Dua Arah"],
      kws: ["salah paham", "salah sangka", "kesalahpahaman", "gengsi", "saling suka", "cinta diam-diam"]
    },
    {
      id: "rujuk",
      label: "Cerai / Putus Lalu Rujuk",
      desc: "Broken mirror reunited: retak dulu, lalu ada jalan pulang.",
      tags: ["Balikan", "Balikan setelah putus", "Rujuk Kembali", "Putus dan Kembali", "Kembali bersama", "Perceraian", "Mantan Istri", "Putus Cinta", "Kesempatan Kedua", "Krisis Tujuh Tahun Pernikahan"],
      genres: ["Mantan Kekasih"],
      kws: ["rujuk", "bercerai", "setelah bercerai", "kembali bersama", "broken mirror", "putus lalu"]
    },
    {
      id: "kejar",
      label: "Menyesal & Mengejar Balik",
      desc: "Chasing wife / 追妻火葬场: yang dulu dingin kini mengejar.",
      tags: ["Menyesal lalu mengejar kembali", "Mengejar kembali", "Mengejar istri", "Menyesal Setelah Kehilangan", "Penyesalan", "Mengejar Pasangan"],
      kws: ["mengejar kembali", "mengejar istri", "mengejar balik", "crematorium", "追妻", "chasing wife"]
    },
    {
      id: "cemburu",
      label: "Cemburu, Posesif & Kabur Membawa Anak",
      desc: "Rasa memiliki yang panas, sampai kabur atau membawa anak pergi.",
      tags: ["Cemburu", "Posesif", "Yandere", "Memaksa Memiliki", "Obsesi", "Kabur", "Istri yang kabur", "Kabur dari pernikahan", "Mengasuh Anak"],
      kws: ["cemburu", "posesif", "kabur membawa", "membawa anak", "lari membawa anak", "kabur dengan anak"]
    }
  ];

  function bootTarik() {
    var counts = countCats(TARIK);
    var state = { cat: TARIK[0].id, q: "", sort: "suka", page: 1, seed: Date.now() };
    function filtered() {
      var cat = catById(TARIK, state.cat);
      var list = CAT.books.filter(function (b) { return matchCat(b, cat) && C.matchesQuery(b, state.q); });
      if (state.sort === "acak") return C.shuffle(list, state.seed);
      return U.sortBooks(list, state.sort);
    }
    function draw() {
      var html = '<div class="gy-panel"><h2>Pilih dinamika tarik-ulur</h2>';
      html += '<p class="gy-help">Tab di bawah menampilkan jumlah novel yang hidup. Deteksi memakai tag dan kata kunci sinopsis.</p></div>';
      html += '<div class="bm-tabs">';
      TARIK.forEach(function (cat) {
        html += '<button type="button" class="bm-tab' + (state.cat === cat.id ? " on" : "") + '" data-tarik="' + cat.id + '">' +
          U.esc(cat.label) + '<span>' + C.fmt(counts[cat.id]) + ' novel</span></button>';
      });
      html += '</div>';
      var cat = catById(TARIK, state.cat);
      html += '<div class="gy-sumbar"><b>' + U.esc(cat.label) + '</b><span>' + U.esc(cat.desc) + ' · ' + C.fmt(counts[cat.id]) + ' novel cocok.</span></div>';
      html += searchBox("tu-q", "Cari judul, penulis, trope, atau kata di sinopsis…", "Cari novel");
      html += '<div class="gy-filters">' + sortRow(state.sort) + '</div>';
      html += '<div class="gy-hero-actions"><button type="button" class="gy-refresh alt" id="tu-rand">↻ Acak Kategori Ini</button></div>';
      html += '<div id="tu-list"></div>';
      app.innerHTML = html;
      $("#tu-q").value = state.q;
      var sl = renderList($("#tu-list"), filtered(), state.page, function (b, n) {
        var hits = hitsOf(b, TARIK);
        var lab = hits.length ? hits[0].label : cat.label;
        return { rank: n, gem: lab };
      });
      state.page = sl.page;
      U.bindPager($("#tu-list"), function (p) { state.page = p; draw(); window.scrollTo(0, 0); });
      app.querySelectorAll("[data-tarik]").forEach(function (btn) {
        btn.addEventListener("click", function () { state.cat = btn.getAttribute("data-tarik"); state.page = 1; draw(); });
      });
      bindSort(app, state, draw);
      on($("#tu-rand"), "click", function () { state.sort = "acak"; state.seed = Date.now(); state.page = 1; draw(); });
      on($("#tu-q"), "input", function (e) { state.q = e.target.value; state.page = 1; draw(); keepFocus("#tu-q"); });
      on($("#tu-q-clear"), "click", function () { state.q = ""; state.page = 1; draw(); });
    }
    draw();
  }

  /* ---------- Rak 28 · Gimmick dunia ---------- */
  var GIMMICK = [
    {
      id: "sistem",
      label: "Sistem & Misi",
      desc: "Ada suara, panel, atau tugas yang menuntun tokoh menjalani dunia.",
      tags: ["Sistem", "Misi", "Punya Cheat", "Naik Level", "Hadiah Check-in", "Simulator"],
      genres: ["Sistem", "Sistem & Jelajah Dunia"],
      kws: ["sistem misi", "misi sistem", "panel sistem", "mendapat sistem", "sistem yang", "tugas sistem"]
    },
    {
      id: "pikiran",
      label: "Baca Pikiran (Mind Reading)",
      desc: "Tokoh mendengar isi hati, suara batin, atau pikiran orang lain.",
      tags: ["Membaca Pikiran", "Mata Batin"],
      kws: ["baca pikiran", "membaca pikiran", "dengar pikiran", "mind reading", "suara hati orang"]
    },
    {
      id: "tukar",
      label: "Tukar Tubuh (Body Swap)",
      desc: "Jiwa atau tubuh bertukar, lalu hidup harus dijalani dari sisi lain.",
      tags: ["Tukar Jiwa", "Jiwa yang Berpindah", "Tukar Kehidupan", "Bertukar Gender", "Bertukar Peran", "Perebutan tubuh"],
      kws: ["tukar tubuh", "bertukar tubuh", "tukar jiwa", "jiwa tertukar", "bertukar jiwa", "body swap"]
    },
    {
      id: "waktu",
      label: "Mengulang Waktu / Rebirth & Time Loop",
      desc: "Hidup diulang, lahir kembali, atau diputar ke titik yang sama.",
      tags: ["Terlahir Kembali", "Lintas Waktu", "Kembali ke masa lalu", "Kehidupan Lampau & Kini", "Keduanya terlahir kembali", "Hidup kembali", "Mengulang dari Simpanan", "Perbaikan Ruang-Waktu", "Kehidupan sebelumnya"],
      genres: ["Reinkarnasi", "Penebusan & Memperbaiki Masa Lalu"],
      kws: ["terlahir kembali", "lahir kembali", "kembali ke masa lalu", "mengulang waktu", "time loop", "hidup kembali"]
    },
    {
      id: "infinite",
      label: "Dunia Infinite Flow / Gim & Bertahan Hidup",
      desc: "Masuk instance, gim, atau arus tak terbatas yang menuntut selamat.",
      tags: ["Aliran Tak Terbatas", "Gim", "Bertahan Hidup", "Permainan Bertahan Hidup", "Dunia Game", "Permainan horor", "NPC", "Pemain dan NPC", "Pasangan gim"],
      genres: ["Infinite Flow / Survival", "Gim Holografik"],
      kws: ["infinite flow", "aliran tak terbatas", "dunia gim", "permainan bertahan"]
    },
    {
      id: "kutuk",
      label: "Kontrak, Kutukan & Kemampuan Supranatural",
      desc: "Ikatan gaib, kutukan, atau kekuatan khusus yang mengubah aturan dunia.",
      tags: ["Kutukan", "Kutukan keluarga", "Kontrak dengan arwah", "Kekuatan Super", "Kemampuan Khusus", "Kekuatan khusus", "Kekuatan tersembunyi", "Dunia kemampuan"],
      genres: ["Supranatural", "Dunia Sihir"],
      kws: ["kutukan", "dikutuk", "kontrak dengan arwah", "kemampuan khusus", "kekuatan super"]
    }
  ];

  function bootGimmick() {
    var counts = countCats(GIMMICK);
    var state = { cat: GIMMICK[0].id, q: "", sort: "suka", page: 1, seed: Date.now() };
    function filtered() {
      var cat = catById(GIMMICK, state.cat);
      var list = CAT.books.filter(function (b) { return matchCat(b, cat) && C.matchesQuery(b, state.q); });
      if (state.sort === "acak") return C.shuffle(list, state.seed);
      return U.sortBooks(list, state.sort);
    }
    function draw() {
      var html = '<div class="gy-panel"><h2>Pilih gimmick dunia</h2>';
      html += '<p class="gy-help">Setiap mekanisme dicek dari tag, genre, dan sinopsis. Angka di filter adalah jumlah novel yang hidup.</p></div>';
      html += '<div class="gy-filters"><div class="gy-frow"><div class="gy-flabel">Gimmick</div>' +
        U.chipsHtml(GIMMICK.map(function (g) { return { id: g.id, label: g.label, count: counts[g.id] }; }), state.cat, "gimmick") +
        '</div></div>';
      html += '<div class="bm-anti">';
      GIMMICK.forEach(function (cat) {
        html += '<button type="button" class="bm-anti-card' + (state.cat === cat.id ? " on" : "") + '" data-gimmick="' + cat.id + '"><b>' +
          U.esc(cat.label) + '</b><span>' + U.esc(cat.desc) + '</span><div class="cnt">' + C.fmt(counts[cat.id]) + ' novel</div></button>';
      });
      html += '</div>';
      var cat = catById(GIMMICK, state.cat);
      html += '<div class="gy-sumbar"><b>' + U.esc(cat.label) + '</b><span>' + U.esc(cat.desc) + ' · ' + C.fmt(counts[cat.id]) + ' novel cocok.</span></div>';
      html += searchBox("gm-q", "Cari judul, penulis, trope, atau kata di sinopsis…", "Cari novel");
      html += '<div class="gy-filters">' + sortRow(state.sort) + '</div>';
      html += '<div class="gy-hero-actions"><button type="button" class="gy-refresh alt" id="gm-rand">↻ Acak Kategori Ini</button></div>';
      html += '<div id="gm-list"></div>';
      app.innerHTML = html;
      $("#gm-q").value = state.q;
      var sl = renderList($("#gm-list"), filtered(), state.page, function (b, n) {
        var hits = hitsOf(b, GIMMICK);
        var lab = hits.length ? hits.map(function (h) { return h.label.split(" (")[0]; }).slice(0, 2).join(" · ") : cat.label;
        return { rank: n, gem: lab };
      });
      state.page = sl.page;
      U.bindPager($("#gm-list"), function (p) { state.page = p; draw(); window.scrollTo(0, 0); });
      app.querySelectorAll("[data-gimmick]").forEach(function (btn) {
        btn.addEventListener("click", function () { state.cat = btn.getAttribute("data-gimmick"); state.page = 1; draw(); });
      });
      bindSort(app, state, draw);
      on($("#gm-rand"), "click", function () { state.sort = "acak"; state.seed = Date.now(); state.page = 1; draw(); });
      on($("#gm-q"), "input", function (e) { state.q = e.target.value; state.page = 1; draw(); keepFocus("#gm-q"); });
      on($("#gm-q-clear"), "click", function () { state.q = ""; state.page = 1; draw(); });
    }
    draw();
  }

  C.loadCatalog({ needSyn: true }).then(function (cat) {
    CAT = cat;
    if (PAGE === "kembar") bootKembar();
    else if (PAGE === "kuasa") bootKuasa();
    else if (PAGE === "luka") bootLuka();
    else if (PAGE === "tarik") bootTarik();
    else if (PAGE === "gimmick") bootGimmick();
    else app.innerHTML = '<div class="gy-alert">Rak tidak dikenali.</div>';
  }).catch(function (err) {
    app.innerHTML = '<div class="gy-alert">Katalog gagal dimuat: ' + U.esc(err.message || String(err)) + '</div>';
  });
})();
