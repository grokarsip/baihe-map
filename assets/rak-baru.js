/* Rak 11–13: Papan Bingo, Radar Sinopsis, dan Sidik Jari Penulis. */
(function () {
  "use strict";
  var C = window.BaiheCatalog;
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

  function tokenize(q) {
    return String(q || "").toLowerCase().trim().split(/[\s,;|/]+/).filter(function (w) { return w.length > 0; });
  }

  function escapeReg(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function highlightSynopsis(root, terms) {
    if (!terms || !terms.length) return;
    var uniq = [];
    var seen = {};
    terms.forEach(function (t) {
      var k = String(t || "").toLowerCase();
      if (!k || seen[k]) return;
      seen[k] = 1;
      uniq.push(k);
    });
    uniq.sort(function (a, b) { return b.length - a.length; });
    if (!uniq.length) return;
    var re = new RegExp("(" + uniq.map(escapeReg).join("|") + ")", "gi");
    root.querySelectorAll(".gy-syn").forEach(function (el) {
      var raw = el.textContent || "";
      var html = "";
      var last = 0;
      raw.replace(re, function (m, _g, idx) {
        html += U.esc(raw.slice(last, idx));
        html += '<mark class="bm-hit">' + U.esc(m) + "</mark>";
        last = idx + m.length;
        return m;
      });
      html += U.esc(raw.slice(last));
      el.innerHTML = html;
    });
  }

  function countOcc(hay, needle) {
    if (!needle) return 0;
    var n = 0;
    var i = 0;
    while (true) {
      var p = hay.indexOf(needle, i);
      if (p < 0) break;
      n++;
      i = p + needle.length;
    }
    return n;
  }

  /* ---------- Rak 11 · Papan Bingo ---------- */
  var BINGO_KEY = "baihe-map-bingo-v1";
  var BINGO_POOL = [
    { id: "manis", label: "Romantis Manis", kind: "tag", value: "Romantis Manis" },
    { id: "sejati", label: "Cinta Sejati", kind: "tag", value: "Cinta Sejati" },
    { id: "masuk", label: "Masuk ke Novel", kind: "tag", value: "Masuk ke Novel" },
    { id: "hiburan", label: "Dunia Hiburan", kind: "tag", value: "Dunia Hiburan" },
    { id: "kuno", label: "Kuno / Kerajaan", kind: "tag", value: "Kuno / Kerajaan" },
    { id: "trans", label: "Transmigrasi", kind: "tag", value: "Transmigrasi" },
    { id: "fantasi", label: "Fantasi", kind: "tag", value: "Fantasi" },
    { id: "harian", label: "Kehidupan Sehari-hari", kind: "tag", value: "Kehidupan Sehari-hari" },
    { id: "xianxia", label: "Kultivasi / Xianxia", kind: "tag", value: "Kultivasi / Xianxia" },
    { id: "abo", label: "ABO", kind: "tag", value: "ABO" },
    { id: "kampus", label: "Sekolah / Kampus", kind: "tag", value: "Sekolah / Kampus" },
    { id: "sistem", label: "Sistem", kind: "tag", value: "Sistem" },
    { id: "ceo", label: "CEO / Dunia Kerja", kind: "tag", value: "CEO / Dunia Kerja" },
    { id: "balikan", label: "Balikan", kind: "tag", value: "Balikan" },
    { id: "samar", label: "Menyamar Jadi Laki-Laki", kind: "tag", value: "Menyamar Jadi Laki-Laki" },
    { id: "nikah", label: "Pernikahan", kind: "tag", value: "Pernikahan" },
    { id: "kaya", label: "Keluarga Kaya", kind: "tag", value: "Keluarga Kaya" },
    { id: "musuh", label: "Musuh Jadi Cinta", kind: "tag", value: "Musuh Jadi Cinta" },
    { id: "horor", label: "Horor & Supranatural", kind: "tag", value: "Horor & Supranatural" },
    { id: "kiamat", label: "Kiamat", kind: "tag", value: "Kiamat" },
    { id: "kontrak-tag", label: "Pernikahan Kontrak", kind: "tag", value: "Pernikahan Kontrak" },
    { id: "kecil", label: "Teman Masa Kecil", kind: "tag", value: "Teman Masa Kecil" },
    { id: "derita", label: "Cinta Penuh Derita", kind: "tag", value: "Cinta Penuh Derita" },
    { id: "misteri", label: "Misteri / Detektif", kind: "tag", value: "Misteri / Detektif" },
    { id: "dendam-tag", label: "Balas Dendam", kind: "tag", value: "Balas Dendam" },
    { id: "amnesia-tag", label: "Trope Amnesia", kind: "tag", value: "Amnesia" },
    { id: "kocak", label: "Kocak", kind: "tag", value: "Kocak" },
    { id: "guru", label: "Guru & Murid", kind: "tag", value: "Guru & Murid" },
    { id: "setia", label: "Cinta yang Setia", kind: "tag", value: "Cinta yang setia" },
    { id: "serasi", label: "Pasangan Serasi", kind: "tag", value: "Pasangan Serasi" },
    { id: "tangguh", label: "Sama-Sama Tangguh", kind: "tag", value: "Sama-Sama Tangguh" },
    { id: "muda", label: "Pasangan Lebih Muda", kind: "tag", value: "Pasangan Lebih Muda" },
    { id: "takdir", label: "Pertemuan Takdir", kind: "tag", value: "Pertemuan Takdir" },
    { id: "cepat", label: "Cepat Lewat", kind: "tag", value: "Cepat Lewat" },
    { id: "p50", label: "≤ 50 halaman", kind: "pagesMax", value: 50 },
    { id: "p80", label: "≤ 80 halaman", kind: "pagesMax", value: 80 },
    { id: "p100", label: "≤ 100 halaman", kind: "pagesMax", value: 100 },
    { id: "p300", label: "> 300 halaman", kind: "pagesMin", value: 301 },
    { id: "p400", label: "> 400 halaman", kind: "pagesMin", value: 401 },
    { id: "suka0", label: "Permata 0 suka", kind: "likesEq", value: 0 },
    { id: "suka1000", label: "≥ 1.000 suka", kind: "likesMin", value: 1000 },
    { id: "syn2000", label: "Sinopsis ≥ 2.000 karakter", kind: "synMin", value: 2000 },
    { id: "kw-hujan", label: "Adegan hujan", kind: "syn", value: "hujan" },
    { id: "kw-kucing", label: "Ada kucing", kind: "syn", value: "kucing" },
    { id: "kw-hantu", label: "Ada hantu", kind: "syn", value: "hantu" },
    { id: "kw-rahasia", label: "Ada rahasia", kind: "syn", value: "rahasia" },
    { id: "kw-surat", label: "Ada surat", kind: "syn", value: "surat" },
    { id: "kw-kontrak", label: "Ada kontrak", kind: "syn", value: "kontrak" },
    { id: "kw-reuni", label: "Ada reuni", kind: "syn", value: "reuni" },
    { id: "kw-dendam", label: "Balas dendam di sinopsis", kind: "syn", value: "balas dendam" },
    { id: "kw-amnesia", label: "Amnesia di sinopsis", kind: "syn", value: "amnesia" },
    { id: "kw-menikah", label: "Menikah di sinopsis", kind: "syn", value: "menikah" }
  ];
  var BINGO_FREE = { id: "bebas", label: "Bebas / Pilihan Acak", kind: "all" };
  var BINGO_PRESETS = {
    campur: {
      label: "Campur Seru",
      ids: ["manis","sejati","masuk","hiburan","kuno","trans","fantasi","xianxia","abo","kampus","sistem","ceo","balikan","nikah","musuh","horor","kiamat","kontrak-tag","kecil","p50","p300","suka0","kw-hujan","kw-kucing"]
    },
    kilat: {
      label: "Tantangan Kilat",
      ids: ["p50","p80","p100","cepat","kocak","harian","manis","kampus","suka0","syn2000","serasi","tangguh","takdir","muda","samar","guru","kw-surat","kw-kucing","kw-hujan","fantasi","sistem","masuk","sejati","hiburan"]
    },
    drama: {
      label: "Drama & Emosi",
      ids: ["derita","dendam-tag","amnesia-tag","musuh","balikan","setia","horor","misteri","kuno","nikah","kontrak-tag","kaya","kiamat","kw-dendam","kw-amnesia","kw-rahasia","kw-hantu","kw-reuni","kw-menikah","kw-kontrak","p300","suka1000","sejati","trans"]
    }
  };

  function bingoById(id) {
    if (id === "bebas") return BINGO_FREE;
    for (var i = 0; i < BINGO_POOL.length; i++) if (BINGO_POOL[i].id === id) return BINGO_POOL[i];
    return null;
  }

  function bingoMatch(book, ch) {
    if (!ch) return false;
    if (ch.kind === "all") return true;
    if (ch.kind === "tag") return book.tagSet.has(ch.value);
    if (ch.kind === "pagesMax") return (book.pages || 0) > 0 && book.pages <= ch.value;
    if (ch.kind === "pagesMin") return (book.pages || 0) >= ch.value;
    if (ch.kind === "likesEq") return (book.likes || 0) === ch.value;
    if (ch.kind === "likesMin") return (book.likes || 0) >= ch.value;
    if (ch.kind === "synMin") return (book.synLen || 0) >= ch.value;
    if (ch.kind === "syn") return synLower(book).indexOf(ch.value) >= 0;
    return false;
  }

  function bingoLines(done) {
    var lines = [];
    var r, c, ok, i;
    for (r = 0; r < 5; r++) {
      ok = true;
      for (c = 0; c < 5; c++) if (!done[r * 5 + c]) ok = false;
      if (ok) lines.push({ kind: "baris", n: r + 1, cells: [r * 5, r * 5 + 1, r * 5 + 2, r * 5 + 3, r * 5 + 4] });
    }
    for (c = 0; c < 5; c++) {
      ok = true;
      for (r = 0; r < 5; r++) if (!done[r * 5 + c]) ok = false;
      if (ok) lines.push({ kind: "kolom", n: c + 1, cells: [c, 5 + c, 10 + c, 15 + c, 20 + c] });
    }
    ok = true;
    for (i = 0; i < 5; i++) if (!done[i * 6]) ok = false;
    if (ok) lines.push({ kind: "diagonal", n: 1, cells: [0, 6, 12, 18, 24] });
    ok = true;
    for (i = 0; i < 5; i++) if (!done[4 + i * 4]) ok = false;
    if (ok) lines.push({ kind: "diagonal", n: 2, cells: [4, 8, 12, 16, 20] });
    return lines;
  }

  function bootBingo() {
    var counts = {};
    BINGO_POOL.forEach(function (ch) {
      var n = 0;
      for (var i = 0; i < CAT.books.length; i++) if (bingoMatch(CAT.books[i], ch)) n++;
      counts[ch.id] = n;
    });
    counts.bebas = CAT.books.length;
    var usable = BINGO_POOL.filter(function (ch) { return counts[ch.id] > 0; });

    function loadState() {
      try { return JSON.parse(localStorage.getItem(BINGO_KEY) || "null"); } catch (e) { return null; }
    }
    function saveState() {
      try {
        localStorage.setItem(BINGO_KEY, JSON.stringify({
          preset: state.preset,
          seed: state.seed,
          cells: state.cells,
          done: state.done
        }));
      } catch (e) {}
    }
    function validCells(cells) {
      if (!cells || cells.length !== 25) return false;
      if (cells[12] !== "bebas") return false;
      var seen = {};
      for (var i = 0; i < 25; i++) {
        if (i === 12) continue;
        if (!bingoById(cells[i]) || counts[cells[i]] <= 0 || seen[cells[i]]) return false;
        seen[cells[i]] = 1;
      }
      return true;
    }
    function boardFromIds(ids) {
      var cells = ids.slice(0, 24);
      cells.splice(12, 0, "bebas");
      return cells;
    }
    function randomBoard(seed) {
      var picks = C.shuffle(usable, seed).slice(0, 24).map(function (ch) { return ch.id; });
      return boardFromIds(picks);
    }
    function presetBoard(name) {
      var preset = BINGO_PRESETS[name] || BINGO_PRESETS.campur;
      var ids = preset.ids.filter(function (id) { return counts[id] > 0; });
      if (ids.length < 24) {
        usable.forEach(function (ch) {
          if (ids.length < 24 && ids.indexOf(ch.id) < 0) ids.push(ch.id);
        });
      }
      return boardFromIds(ids.slice(0, 24));
    }

    var saved = loadState();
    var state = {
      preset: "campur",
      seed: Date.now(),
      cells: presetBoard("campur"),
      done: [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
      selected: 12,
      sort: "suka",
      page: 1,
      listSeed: Date.now()
    };
    if (saved && validCells(saved.cells)) {
      state.preset = saved.preset || "campur";
      state.seed = saved.seed || state.seed;
      state.cells = saved.cells;
      if (Array.isArray(saved.done) && saved.done.length === 25) state.done = saved.done.map(Boolean);
    }

    function selectedChallenge() {
      return bingoById(state.cells[state.selected]) || BINGO_FREE;
    }
    function matchingBooks() {
      var ch = selectedChallenge();
      var list = CAT.books.filter(function (b) { return bingoMatch(b, ch); });
      if (state.sort === "acak") return C.shuffle(list, state.listSeed);
      if (state.sort === "halaman") return U.sortBooks(list, "halaman");
      if (state.sort === "ringkas") return U.sortBooks(list, "ringkas");
      if (state.sort === "sinopsis") return U.sortBooks(list, "sinopsis");
      return U.sortBooks(list, "suka");
    }
    function applyBoard(cells, preset, keepDone) {
      state.cells = cells;
      state.preset = preset;
      if (!keepDone) state.done = state.done.map(function () { return false; });
      state.selected = 12;
      state.page = 1;
      saveState();
      draw();
    }

    function draw() {
      var lines = bingoLines(state.done);
      var lineSet = {};
      lines.forEach(function (ln) { ln.cells.forEach(function (i) { lineSet[i] = 1; }); });
      var doneN = state.done.filter(Boolean).length;
      var html = '<div class="gy-panel"><h2>Pilih papan</h2>';
      html += '<p class="gy-help">Setiap kotak dijamin punya novel di katalog. Kotak tengah selalu bebas. Centang tersimpan otomatis di perangkat ini.</p>';
      html += '<div class="gy-filters"><div class="gy-frow"><div class="gy-flabel">Preset</div>' + U.chipsHtml([
        { id: "campur", label: "Campur Seru" },
        { id: "kilat", label: "Tantangan Kilat" },
        { id: "drama", label: "Drama & Emosi" },
        { id: "acak", label: "Papan Acak" }
      ], state.preset, "preset") + '</div></div>';
      html += '<div class="gy-hero-actions">';
      html += '<button type="button" class="gy-refresh" id="bg-rand">↻ Acak Papan Baru</button>';
      html += '<button type="button" class="gy-refresh alt" id="bg-reset">Reset Centang</button></div></div>';

      html += '<div class="bm-bingo-meta">';
      html += '<div class="gy-stat"><b>' + doneN + '/25</b><span>kotak selesai</span></div>';
      html += '<div class="gy-stat"><b>' + lines.length + '</b><span>garis bingo</span></div>';
      html += '<div class="gy-stat"><b>' + C.fmt(counts[state.cells[state.selected]] || 0) + '</b><span>novel di kotak terpilih</span></div>';
      html += '</div>';

      if (doneN === 25) {
        html += '<div class="bm-bingo-banner full">Papan penuh! Semua 25 tantangan sudah kamu centang. Itu blackout bingo.</div>';
      } else if (lines.length) {
        html += '<div class="bm-bingo-banner">Bingo! Kamu menyelesaikan ' + lines.length + ' garis: ' +
          lines.map(function (ln) { return ln.kind + " " + ln.n; }).join(", ") + '.</div>';
      }

      html += '<div class="bm-bingo" id="bg-board">';
      for (var i = 0; i < 25; i++) {
        var ch = bingoById(state.cells[i]);
        var cls = "bm-bingo-cell";
        if (i === 12) cls += " free";
        if (state.done[i]) cls += " done";
        if (state.selected === i) cls += " on";
        if (lineSet[i]) cls += " line";
        html += '<button type="button" class="' + cls + '" data-cell="' + i + '">';
        html += '<b>' + U.esc(ch.label) + '</b>';
        html += '<span class="cnt">' + C.fmt(counts[ch.id] || 0) + ' novel</span>';
        html += '<span class="st' + (state.done[i] ? "" : " off") + '">' + (state.done[i] ? "✓ Selesai" : "Belum") + '</span>';
        html += '</button>';
      }
      html += '</div>';

      var cur = selectedChallenge();
      html += '<div class="gy-sumbar"><b>' + U.esc(cur.label) + '</b><span>' + C.fmt(counts[cur.id] || 0) +
        ' novel cocok. Baca kartunya, lalu tandai kotak ini selesai jika tantanganmu sudah terpenuhi.</span></div>';
      html += '<div class="gy-hero-actions">';
      html += '<button type="button" class="gy-refresh" id="bg-mark">' + (state.done[state.selected] ? "Batalkan centang kotak ini" : "Tandai kotak selesai") + '</button>';
      html += '</div>';
      html += '<div class="gy-filters"><div class="gy-frow"><div class="gy-flabel">Urutkan</div>' + U.chipsHtml([
        { id: "suka", label: "Suka terbanyak" },
        { id: "ringkas", label: "Halaman terpendek" },
        { id: "halaman", label: "Halaman terpanjang" },
        { id: "sinopsis", label: "Sinopsis terkaya" },
        { id: "acak", label: "Acak" }
      ], state.sort, "sort") + '</div></div>';
      html += '<div id="bg-list"></div>';
      app.innerHTML = html;

      var sl = renderList($("#bg-list"), matchingBooks(), state.page);
      state.page = sl.page;
      U.bindPager($("#bg-list"), function (p) { state.page = p; draw(); window.scrollTo(0, 0); });

      app.querySelectorAll("[data-cell]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.selected = Number(btn.getAttribute("data-cell"));
          state.page = 1;
          draw();
          var list = document.getElementById("bg-list");
          if (list) list.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      });
      app.querySelectorAll("[data-preset]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-preset");
          if (id === "acak") {
            state.seed = Date.now();
            applyBoard(randomBoard(state.seed), "acak", false);
          } else {
            applyBoard(presetBoard(id), id, false);
          }
        });
      });
      app.querySelectorAll("[data-sort]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.sort = btn.getAttribute("data-sort");
          if (state.sort === "acak") state.listSeed = Date.now();
          state.page = 1;
          draw();
        });
      });
      on($("#bg-rand"), "click", function () {
        state.seed = Date.now();
        applyBoard(randomBoard(state.seed), "acak", false);
      });
      on($("#bg-reset"), "click", function () {
        state.done = state.done.map(function () { return false; });
        saveState();
        draw();
      });
      on($("#bg-mark"), "click", function () {
        state.done[state.selected] = !state.done[state.selected];
        saveState();
        draw();
      });
    }
    draw();
  }

  /* ---------- Rak 12 · Radar Sinopsis ---------- */
  var RADAR_CHIPS = [
    { id: "kontrak", label: "kontrak" },
    { id: "amnesia", label: "amnesia" },
    { id: "surat", label: "surat" },
    { id: "hujan", label: "hujan" },
    { id: "balas dendam", label: "balas dendam" },
    { id: "rahasia", label: "rahasia" },
    { id: "kucing", label: "kucing" },
    { id: "menikah", label: "menikah" },
    { id: "hantu", label: "hantu" },
    { id: "reuni", label: "reuni" }
  ];

  function bootRadar() {
    var chipCounts = {};
    RADAR_CHIPS.forEach(function (ch) {
      var n = 0;
      for (var i = 0; i < CAT.books.length; i++) if (synLower(CAT.books[i]).indexOf(ch.id) >= 0) n++;
      chipCounts[ch.id] = n;
    });
    var state = {
      q: "",
      mode: "dan",
      exclude: "",
      trope: "",
      pmin: "",
      pmax: "",
      sort: "relevan",
      page: 1,
      seed: Date.now(),
      ran: false
    };

    function terms() { return tokenize(state.q); }
    function banned() { return tokenize(state.exclude); }

    function search() {
      var ts = terms();
      var ban = banned();
      var minP = state.pmin === "" ? null : Number(state.pmin);
      var maxP = state.pmax === "" ? null : Number(state.pmax);
      var hits = [];
      var wordHits = 0;
      if (!ts.length) return { list: [], wordHits: 0, terms: ts };
      for (var i = 0; i < CAT.books.length; i++) {
        var b = CAT.books[i];
        var syn = synLower(b);
        if (!syn) continue;
        if (state.trope && !b.tagSet.has(state.trope)) continue;
        if (minP != null && !isNaN(minP) && (b.pages || 0) < minP) continue;
        if (maxP != null && !isNaN(maxP) && (b.pages || 0) > maxP) continue;
        var skip = false;
        for (var e = 0; e < ban.length; e++) if (syn.indexOf(ban[e]) >= 0) { skip = true; break; }
        if (skip) continue;
        var matched = 0;
        var occ = 0;
        for (var t = 0; t < ts.length; t++) {
          var c = countOcc(syn, ts[t]);
          if (c) { matched++; occ += c; }
        }
        var ok = state.mode === "atau" ? matched > 0 : matched === ts.length;
        if (!ok) continue;
        wordHits += occ;
        hits.push({ b: b, matched: matched, occ: occ });
      }
      if (state.sort === "suka") hits.sort(function (x, y) { return (y.b.likes - x.b.likes) || (y.occ - x.occ); });
      else if (state.sort === "ringkas") hits.sort(function (x, y) { return (x.b.pages - y.b.pages) || (y.occ - x.occ); });
      else if (state.sort === "halaman") hits.sort(function (x, y) { return (y.b.pages - x.b.pages) || (y.occ - x.occ); });
      else if (state.sort === "acak") {
        var shuffled = C.shuffle(hits, state.seed);
        hits = shuffled;
      } else {
        hits.sort(function (x, y) { return (y.matched - x.matched) || (y.occ - x.occ) || (y.b.likes - x.b.likes); });
      }
      return { list: hits, wordHits: wordHits, terms: ts };
    }

    function draw() {
      var html = '<div class="gy-panel"><h2>Cari di sinopsis utuh</h2>';
      html += '<p class="gy-help">Pencarian ini membaca teks sinopsis, bukan hanya tag trope. Pisahkan beberapa kata dengan spasi.</p>';
      html += searchBox("rd-q", "Misalnya: kontrak pernikahan di tengah hujan", "Cari sinopsis");
      html += '<div class="gy-filters">';
      html += '<div class="gy-frow"><div class="gy-flabel">Mode</div>' + U.chipsHtml([
        { id: "dan", label: "Semua kata (DAN)" },
        { id: "atau", label: "Salah satu kata (ATAU)" }
      ], state.mode, "mode") + '</div>';
      html += '<div class="gy-frow"><div class="gy-flabel">Kecualikan</div><input class="gy-select" id="rd-ex" type="search" placeholder="Kata yang tidak boleh muncul, pisahkan dengan spasi" value="' + U.esc(state.exclude) + '"></div>';
      html += '<div class="gy-frow"><div class="gy-flabel">Trope</div><select class="gy-select" id="rd-trope"><option value="">Semua trope</option>' +
        CAT.tags.map(function (t, i) { return '<option value="' + U.esc(t) + '"' + (state.trope === t ? " selected" : "") + '>' + U.esc(t) + ' · ' + C.fmt(CAT.tagCounts[i]) + '</option>'; }).join("") +
        '</select></div>';
      html += '<div class="gy-frow"><div class="gy-flabel">Halaman</div><input class="gy-select" id="rd-pmin" type="number" min="0" inputmode="numeric" placeholder="Minimal" value="' + U.esc(state.pmin) + '">';
      html += '<input class="gy-select" id="rd-pmax" type="number" min="0" inputmode="numeric" placeholder="Maksimal" value="' + U.esc(state.pmax) + '"></div>';
      html += '<div class="gy-frow"><div class="gy-flabel">Adegan</div>' + U.chipsHtml(RADAR_CHIPS.map(function (ch) {
        return { id: ch.id, label: ch.label, count: chipCounts[ch.id] };
      }), tokenize(state.q).length === 1 ? tokenize(state.q)[0] : "", "chip") + '</div>';
      html += '<div class="gy-frow"><div class="gy-flabel">Urutkan</div>' + U.chipsHtml([
        { id: "relevan", label: "Paling relevan" },
        { id: "suka", label: "Suka terbanyak" },
        { id: "ringkas", label: "Halaman terpendek" },
        { id: "halaman", label: "Halaman terpanjang" },
        { id: "acak", label: "Acak" }
      ], state.sort, "sort") + '</div></div>';
      html += '<div class="gy-hero-actions"><button type="button" class="gy-refresh" id="rd-go">Pindai Sinopsis</button></div></div>';

      if (!state.ran) {
        html += '<div class="gy-empty">Ketik kata adegan, atau ketuk salah satu chip cepat. Radar akan menyorot kecocokan di sinopsis penuh.</div>';
        app.innerHTML = html;
        bindRadar();
        return;
      }

      var res = search();
      html += '<div class="gy-sumbar"><b>' + C.fmt(res.list.length) + ' novel cocok</b><span>' +
        C.fmt(res.wordHits) + ' kecocokan kata di sinopsis utuh' +
        (res.terms.length ? ' · kata: ' + res.terms.map(function (t) { return "“" + t + "”"; }).join(", ") : "") +
        '</span></div>';
      html += '<div id="rd-list"></div>';
      app.innerHTML = html;
      $("#rd-q").value = state.q;
      var sl = pageSlice(res.list, state.page);
      state.page = sl.page;
      var target = $("#rd-list");
      if (!res.list.length) {
        target.innerHTML = '<div class="gy-empty">Tidak ada sinopsis yang cocok. Coba mode ATAU, kurangi kata, atau longgarkan saringan.</div>';
      } else {
        var listHtml = '<div class="gy-count">Menampilkan ' + C.fmt(sl.start + 1) + '–' + C.fmt(sl.start + sl.items.length) + ' dari ' + C.fmt(res.list.length) + ' novel</div>';
        listHtml += U.pagerHtml(sl.page, sl.pages);
        listHtml += '<div class="gy-grid">';
        sl.items.forEach(function (hit, i) {
          listHtml += U.cardHtml(hit.b, { rank: sl.start + i + 1, gem: C.fmt(hit.occ) + " kecocokan kata" });
        });
        listHtml += '</div>';
        listHtml += U.pagerHtml(sl.page, sl.pages);
        target.innerHTML = listHtml;
        U.bindCards(target);
        highlightSynopsis(target, res.terms);
        U.bindPager(target, function (p) { state.page = p; draw(); window.scrollTo(0, 0); });
      }
      bindRadar();
    }

    function bindRadar() {
      $("#rd-q").value = state.q;
      on($("#rd-q"), "keydown", function (e) {
        if (e.key === "Enter") {
          state.q = e.target.value;
          state.ran = true;
          state.page = 1;
          draw();
        }
      });
      on($("#rd-q-clear"), "click", function () { state.q = ""; state.ran = false; state.page = 1; draw(); });
      on($("#rd-go"), "click", function () {
        state.q = $("#rd-q").value;
        state.exclude = $("#rd-ex") ? $("#rd-ex").value : state.exclude;
        state.pmin = $("#rd-pmin") ? $("#rd-pmin").value : state.pmin;
        state.pmax = $("#rd-pmax") ? $("#rd-pmax").value : state.pmax;
        state.ran = true;
        state.page = 1;
        draw();
      });
      on($("#rd-ex"), "change", function (e) { state.exclude = e.target.value; if (state.ran) { state.page = 1; draw(); } });
      on($("#rd-trope"), "change", function (e) { state.trope = e.target.value; if (state.ran) { state.page = 1; draw(); } });
      on($("#rd-pmin"), "change", function (e) { state.pmin = e.target.value; if (state.ran) { state.page = 1; draw(); } });
      on($("#rd-pmax"), "change", function (e) { state.pmax = e.target.value; if (state.ran) { state.page = 1; draw(); } });
      app.querySelectorAll("[data-mode]").forEach(function (btn) {
        btn.addEventListener("click", function () { state.mode = btn.getAttribute("data-mode"); if (state.ran) { state.page = 1; draw(); } else draw(); });
      });
      app.querySelectorAll("[data-chip]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.q = btn.getAttribute("data-chip");
          state.ran = true;
          state.page = 1;
          draw();
        });
      });
      app.querySelectorAll("[data-sort]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.sort = btn.getAttribute("data-sort");
          if (state.sort === "acak") state.seed = Date.now();
          if (state.ran) { state.page = 1; draw(); } else draw();
        });
      });
    }
    draw();
  }

  /* ---------- Rak 13 · Sidik Jari Penulis ---------- */
  function isAnonymous(name) {
    var n = String(name || "").trim().toLowerCase();
    return !n || n === "tidak tercatat" || n === "anonim" || n === "anonymous" || n === "unknown" || n === "tidak diketahui" || n === "n/a";
  }

  function bootPenulis() {
    var catalogTrope = {};
    CAT.tags.forEach(function (t, i) { catalogTrope[t] = CAT.tagCounts[i] || 0; });
    var byAuthor = {};
    CAT.books.forEach(function (b) {
      var name = b.author || "Tidak tercatat";
      if (!byAuthor[name]) {
        byAuthor[name] = { name: name, books: [], likes: 0, pages: 0, tropes: {}, anon: isAnonymous(name) };
      }
      var row = byAuthor[name];
      row.books.push(b);
      row.likes += b.likes || 0;
      row.pages += b.pages || 0;
      (b.tags || []).forEach(function (t) { row.tropes[t] = (row.tropes[t] || 0) + 1; });
    });
    var authors = Object.keys(byAuthor).map(function (k) { return byAuthor[k]; });
    authors.forEach(function (a) {
      a.works = a.books.length;
      a.avgPages = a.works ? a.pages / a.works : 0;
      a.vector = a.tropes;
      a.norm = 0;
      Object.keys(a.tropes).forEach(function (t) { a.norm += a.tropes[t] * a.tropes[t]; });
      a.norm = Math.sqrt(a.norm) || 1;
      a.khas = distinctiveTropes(a, 3);
    });

    function distinctiveTropes(author, n) {
      var N = CAT.books.length || 1;
      var scored = Object.keys(author.tropes).map(function (t) {
        var tf = author.tropes[t] / author.works;
        var df = (catalogTrope[t] || 1) / N;
        return { t: t, c: author.tropes[t], s: tf * Math.log(1 + 1 / df) };
      });
      scored.sort(function (x, y) { return y.s - x.s || y.c - x.c; });
      return scored.slice(0, n);
    }

    function cosine(a, b) {
      var keys = Object.keys(a.tropes);
      var dot = 0;
      for (var i = 0; i < keys.length; i++) {
        var t = keys[i];
        if (b.tropes[t]) dot += a.tropes[t] * b.tropes[t];
      }
      return dot / (a.norm * b.norm);
    }

    function similarTo(author, limit) {
      var rows = [];
      for (var i = 0; i < authors.length; i++) {
        var other = authors[i];
        if (other.name === author.name) continue;
        if (other.anon) continue;
        if (other.works < 2) continue;
        rows.push({ a: other, s: cosine(author, other) });
      }
      rows.sort(function (x, y) { return y.s - x.s || y.a.works - x.a.works; });
      return rows.slice(0, limit);
    }

    var state = {
      q: "",
      sort: "karya",
      page: 1,
      showAnon: false,
      minWorks: 2,
      selected: "",
      bookSort: "suka",
      bookPage: 1,
      bookSeed: Date.now(),
      cmpA: "",
      cmpB: ""
    };

    function visibleAuthors() {
      var q = state.q.trim().toLowerCase();
      var list = authors.filter(function (a) {
        if (a.anon && !state.showAnon) return false;
        if (!a.anon && a.works < state.minWorks && !q) return false;
        if (q && a.name.toLowerCase().indexOf(q) < 0) return false;
        return true;
      });
      if (state.sort === "suka") list.sort(function (x, y) { return (y.likes - x.likes) || (y.works - x.works); });
      else if (state.sort === "halaman") list.sort(function (x, y) { return (y.avgPages - x.avgPages) || (y.works - x.works); });
      else if (state.sort === "az") list.sort(function (x, y) { return x.name.localeCompare(y.name, "id"); });
      else list.sort(function (x, y) { return (y.works - x.works) || (y.likes - x.likes); });
      return list;
    }

    function authorBooks(author) {
      var list = author.books.slice();
      if (state.bookSort === "acak") return C.shuffle(list, state.bookSeed);
      if (state.bookSort === "halaman") return U.sortBooks(list, "halaman");
      if (state.bookSort === "ringkas") return U.sortBooks(list, "ringkas");
      if (state.bookSort === "sinopsis") return U.sortBooks(list, "sinopsis");
      return U.sortBooks(list, "suka");
    }

    function dnaHtml(author) {
      var rows = Object.keys(author.tropes).map(function (t) {
        return { t: t, c: author.tropes[t], p: author.works ? (author.tropes[t] / author.works) * 100 : 0 };
      });
      rows.sort(function (x, y) { return y.c - x.c || x.t.localeCompare(y.t, "id"); });
      rows = rows.slice(0, 10);
      if (!rows.length) return '<div class="gy-empty">Penulis ini belum punya trope tercatat.</div>';
      var max = rows[0].c || 1;
      var html = '<div class="bm-dna">';
      rows.forEach(function (r) {
        html += '<div class="bm-dna-row"><div class="nm">' + U.esc(r.t) + '</div>';
        html += '<div class="bm-dna-bar"><i style="width:' + Math.max(6, Math.round(r.c / max * 100)) + '%"></i></div>';
        html += '<div class="pc">' + C.fmt(r.c) + ' · ' + r.p.toFixed(0) + '%</div></div>';
      });
      html += '</div>';
      return html;
    }

    function compareHtml() {
      var html = '<div class="gy-panel" id="sj-compare"><h2>Bandingkan 2 penulis</h2>';
      html += '<p class="gy-help">Pilih dua nama untuk melihat trope bersama dan trope khas masing-masing.</p>';
      html += '<div class="gy-filters">';
      html += '<div class="gy-frow"><div class="gy-flabel">Penulis A</div><input class="gy-select" id="sj-cmp-a" list="sj-author-list" placeholder="Ketik atau pilih penulis A" value="' + U.esc(state.cmpA) + '"></div>';
      html += '<div class="gy-frow"><div class="gy-flabel">Penulis B</div><input class="gy-select" id="sj-cmp-b" list="sj-author-list" placeholder="Ketik atau pilih penulis B" value="' + U.esc(state.cmpB) + '"></div>';
      html += '</div>';
      html += '<datalist id="sj-author-list">' + authors.filter(function (a) { return !a.anon || state.showAnon; }).slice(0, 400).map(function (a) {
        return '<option value="' + U.esc(a.name) + '"></option>';
      }).join("") + '</datalist>';
      html += '<div class="gy-hero-actions"><button type="button" class="gy-refresh" id="sj-cmp-go">Bandingkan</button></div>';
      var A = byAuthor[state.cmpA];
      var B = byAuthor[state.cmpB];
      if (A && B && A.name !== B.name) {
        var setA = Object.keys(A.tropes);
        var setB = Object.keys(B.tropes);
        var shared = setA.filter(function (t) { return B.tropes[t]; });
        shared.sort(function (x, y) { return ((B.tropes[y] + A.tropes[y]) - (B.tropes[x] + A.tropes[x])); });
        var onlyA = setA.filter(function (t) { return !B.tropes[t]; }).sort(function (x, y) { return A.tropes[y] - A.tropes[x]; });
        var onlyB = setB.filter(function (t) { return !A.tropes[t]; }).sort(function (x, y) { return B.tropes[y] - B.tropes[x]; });
        var sim = cosine(A, B);
        html += '<div class="gy-sumbar"><b>Kemiripan gaya ' + (sim * 100).toFixed(1) + '%</b><span>Dihitung dari vektor trope kedua penulis (cosine similarity).</span></div>';
        html += '<h3 class="gy-sec-title">Trope bersama</h3><div class="bm-taglist">';
        if (!shared.length) html += '<span class="gy-tag">Tidak ada trope bersama</span>';
        shared.slice(0, 24).forEach(function (t) {
          html += '<span class="gy-tag hit">' + U.esc(t) + ' · ' + A.tropes[t] + '/' + B.tropes[t] + '</span>';
        });
        html += '</div><div class="bm-compare">';
        html += '<div class="bm-compare-col"><h3>Khas ' + U.esc(A.name) + '</h3><div class="bm-taglist">';
        (onlyA.length ? onlyA.slice(0, 18) : ["Tidak ada trope unik"]).forEach(function (t) {
          html += '<span class="gy-tag">' + U.esc(t) + (A.tropes[t] ? " · " + A.tropes[t] : "") + '</span>';
        });
        html += '</div></div><div class="bm-compare-col"><h3>Khas ' + U.esc(B.name) + '</h3><div class="bm-taglist">';
        (onlyB.length ? onlyB.slice(0, 18) : ["Tidak ada trope unik"]).forEach(function (t) {
          html += '<span class="gy-tag">' + U.esc(t) + (B.tropes[t] ? " · " + B.tropes[t] : "") + '</span>';
        });
        html += '</div></div></div>';
      } else if (state.cmpA || state.cmpB) {
        html += '<div class="gy-alert">Pilih dua nama penulis yang ada di katalog, dan pastikan keduanya berbeda.</div>';
      }
      html += '</div>';
      return html;
    }

    function profileHtml(author) {
      var html = '<div class="gy-panel" id="sj-profile"><h2>Profil sidik jari</h2>';
      html += '<div class="gy-sumbar"><b>' + U.esc(author.name) + '</b><span>' +
        C.fmt(author.works) + ' karya · ' + C.fmt(author.likes) + ' total suka · rata-rata ' +
        author.avgPages.toFixed(1).replace(".", ",") + ' halaman</span></div>';
      html += '<h3 class="gy-sec-title">DNA Trope</h3>';
      html += '<p class="gy-help">Trope yang paling sering dipakai penulis ini, lengkap dengan jumlah karya dan persentase.</p>';
      html += dnaHtml(author);
      var sim = similarTo(author, 8);
      html += '<h3 class="gy-sec-title">Penulis dengan gaya mirip</h3>';
      html += '<p class="gy-help">Lima sampai delapan penulis terdekat berdasarkan kemiripan vektor trope.</p>';
      html += '<div class="bm-similar">';
      if (!sim.length) html += '<span class="gy-help">Belum ada penulis pembanding yang cukup dekat.</span>';
      sim.forEach(function (row) {
        html += '<button type="button" class="gy-chip" data-author="' + U.esc(row.a.name) + '">' +
          U.esc(row.a.name) + '<span class="cnt">' + (row.s * 100).toFixed(0) + '%</span></button>';
      });
      html += '</div>';
      html += '<div class="gy-filters"><div class="gy-frow"><div class="gy-flabel">Urutkan</div>' + U.chipsHtml([
        { id: "suka", label: "Suka terbanyak" },
        { id: "ringkas", label: "Halaman terpendek" },
        { id: "halaman", label: "Halaman terpanjang" },
        { id: "sinopsis", label: "Sinopsis terkaya" },
        { id: "acak", label: "Acak" }
      ], state.bookSort, "bsort") + '</div></div>';
      html += '<h3 class="gy-sec-title">Seluruh karya</h3><div id="sj-books"></div></div>';
      return html;
    }

    function draw() {
      var list = visibleAuthors();
      var html = '<div class="gy-panel"><h2>Penulis produktif</h2>';
      html += '<p class="gy-help">Daftar ini menampilkan penulis dengan minimal 2 karya. Cari nama untuk membuka penulis mana pun, termasuk yang hanya punya satu judul.</p>';
      html += searchBox("sj-q", "Cari nama penulis…", "Cari penulis");
      html += '<div class="gy-filters"><div class="gy-frow"><div class="gy-flabel">Urutkan</div>' + U.chipsHtml([
        { id: "karya", label: "Karya terbanyak" },
        { id: "suka", label: "Total suka terbanyak" },
        { id: "halaman", label: "Rata-rata halaman" },
        { id: "az", label: "A–Z" }
      ], state.sort, "sort") + '</div>';
      html += '<div class="gy-frow"><div class="gy-flabel">Anonim</div><div class="gy-chips">';
      html += '<button type="button" class="gy-chip gy-toggle' + (state.showAnon ? " on" : "") + '" id="sj-anon">Tampilkan penulis tanpa nama</button>';
      html += '</div></div></div>';
      html += '<div class="gy-count">' + C.fmt(list.length) + ' penulis tampil · ' + C.fmt(authors.length) + ' nama di katalog</div>';
      html += '<div id="sj-dir"></div></div>';

      if (state.selected && byAuthor[state.selected]) html += profileHtml(byAuthor[state.selected]);
      else html += '<div class="gy-empty">Pilih seorang penulis untuk membuka sidik jari, DNA trope, dan seluruh karyanya.</div>';
      html += compareHtml();
      app.innerHTML = html;
      $("#sj-q").value = state.q;

      var sl = pageSlice(list, state.page);
      state.page = sl.page;
      var dir = $("#sj-dir");
      if (!list.length) {
        dir.innerHTML = '<div class="gy-empty">Tidak ada penulis yang cocok dengan pencarian ini.</div>';
      } else {
        var dhtml = U.pagerHtml(sl.page, sl.pages) + '<div class="bm-authors">';
        sl.items.forEach(function (a) {
          dhtml += '<button type="button" class="bm-author' + (state.selected === a.name ? " on" : "") + '" data-author="' + U.esc(a.name) + '">';
          dhtml += '<b>' + U.esc(a.anon ? (a.name || "Tanpa nama") : a.name) + '</b>';
          dhtml += '<div class="meta">' + C.fmt(a.works) + ' karya · rata-rata ' + a.avgPages.toFixed(1).replace(".", ",") + ' halaman · ' + C.fmt(a.likes) + ' suka</div>';
          dhtml += '<div class="gy-tags">';
          a.khas.forEach(function (k) { dhtml += '<span class="gy-tag">' + U.esc(k.t) + '</span>'; });
          dhtml += '</div></button>';
        });
        dhtml += '</div>' + U.pagerHtml(sl.page, sl.pages);
        dir.innerHTML = dhtml;
        U.bindPager(dir, function (p) { state.page = p; draw(); window.scrollTo(0, 0); });
      }

      if (state.selected && byAuthor[state.selected]) {
        var books = authorBooks(byAuthor[state.selected]);
        var bsl = renderList($("#sj-books"), books, state.bookPage);
        state.bookPage = bsl.page;
        U.bindPager($("#sj-books"), function (p) { state.bookPage = p; draw(); var el = document.getElementById("sj-books"); if (el) el.scrollIntoView({ behavior: "smooth" }); });
      }

      app.querySelectorAll("[data-author]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.selected = btn.getAttribute("data-author");
          state.bookPage = 1;
          if (!state.cmpA) state.cmpA = state.selected;
          else if (!state.cmpB && state.cmpA !== state.selected) state.cmpB = state.selected;
          draw();
          var p = document.getElementById("sj-profile");
          if (p) p.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      });
      app.querySelectorAll("[data-sort]").forEach(function (btn) {
        btn.addEventListener("click", function () { state.sort = btn.getAttribute("data-sort"); state.page = 1; draw(); });
      });
      app.querySelectorAll("[data-bsort]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.bookSort = btn.getAttribute("data-bsort");
          if (state.bookSort === "acak") state.bookSeed = Date.now();
          state.bookPage = 1;
          draw();
        });
      });
      on($("#sj-anon"), "click", function () { state.showAnon = !state.showAnon; state.page = 1; draw(); });
      on($("#sj-q"), "input", function (e) { state.q = e.target.value; state.page = 1; draw(); $("#sj-q").focus(); var el = $("#sj-q"); if (el) el.selectionStart = el.selectionEnd = el.value.length; });
      on($("#sj-q-clear"), "click", function () { state.q = ""; state.page = 1; draw(); });
      on($("#sj-cmp-go"), "click", function () {
        state.cmpA = ($("#sj-cmp-a").value || "").trim();
        state.cmpB = ($("#sj-cmp-b").value || "").trim();
        draw();
        var c = document.getElementById("sj-compare");
        if (c) c.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
    draw();
  }

  C.loadCatalog({ needSyn: true }).then(function (cat) {
    CAT = cat;
    if (PAGE === "bingo") bootBingo();
    else if (PAGE === "radar") bootRadar();
    else if (PAGE === "penulis") bootPenulis();
    else app.innerHTML = '<div class="gy-alert">Rak tidak dikenali.</div>';
  }).catch(function (err) {
    app.innerHTML = '<div class="gy-alert">Katalog gagal dimuat: ' + U.esc(err.message || String(err)) + '</div>';
  });
})();
