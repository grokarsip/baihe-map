/* Rak 19–23: Sifat Tokoh, Skala Konflik, Pindah Latar, Kalimat Pembuka, Tiga Lapisan Genre. */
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
  function synHas(book, list) {
    var s = synLower(book);
    for (var i = 0; i < list.length; i++) if (s.indexOf(list[i]) >= 0) return true;
    return false;
  }
  function blobHas(book, list) {
    for (var i = 0; i < list.length; i++) if (book.blob.indexOf(list[i]) >= 0) return true;
    return false;
  }

  function pageFilterRow(active) {
    var items = [
      { id: "semua", label: "Semua" },
      { id: "ringkas", label: "Ringkas ≤100 hal" },
      { id: "sedang", label: "Sedang 101–250 hal" },
      { id: "tebal", label: "Tebal >250 hal" }
    ];
    return '<div class="gy-frow"><div class="gy-flabel">Halaman</div>' + U.chipsHtml(items, active, "pages") + '</div>';
  }

  function sortRow(active) {
    return '<div class="gy-frow"><div class="gy-flabel">Urutkan</div>' + U.chipsHtml([
      { id: "suka", label: "Suka terbanyak" },
      { id: "ringkas", label: "Halaman terpendek" },
      { id: "halaman", label: "Halaman terpanjang" },
      { id: "sinopsis", label: "Sinopsis terkaya" },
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

  /* ---------- Arketipe sifat ---------- */
  var SIFAT = [
    {
      id: "dingin",
      label: "Dingin tapi Perhatian / Tsundere",
      desc: "Tampak jauh atau ketus, tetapi diam-diam menjaga. Dicek dari trope Tsundere, sosok dingin, dan kata perhatian di sinopsis.",
      match: function (b) {
        var cold = hasTag(b, ["Tsundere", "Si Dingin", "Sosok dingin yang sulit didekati", "Dingin di luar", "Direktur dingin"]) ||
          synHas(b, ["tsundere", "wajah dingin", "muka dingin", "sosok dingin", "dingin di luar", "sulit didekati", "kepribadian dingin", "sifat dingin", "tatapan dingin", "yang dingin", "dingin dan"]);
        var care = b.tagSet.has("Tsundere") || synHas(b, ["perhatian", "peduli", "lembut", "diam-diam", "hangat di balik"]);
        return cold && care;
      }
    },
    {
      id: "licik",
      label: "Licik & Cerdik",
      desc: "Tokoh yang menang lewat siasat, otak, dan langkah yang dihitung.",
      match: function (b) {
        return hasTag(b, ["Licik & Penuh Siasat", "Licik di balik wajah kalem", "Ahli strategi", "Strategi"]) ||
          synHas(b, ["licik", "cerdik", "penuh siasat", "ahli strategi", "otak licik"]);
      }
    },
    {
      id: "tenang",
      label: "Tenang & Dewasa",
      desc: "Watak kalem, sabar, dan dewasa — bukan sekadar usia, melainkan cara bersikap.",
      match: function (b) {
        return hasTag(b, ["Wanita dewasa elegan", "Dewasa"]) ||
          synHas(b, ["tenang dan", "sifat tenang", "kepribadian tenang", "sosok tenang", "kalem", "wanita dewasa", "dewasa dan", "tenang, dewasa"]);
      }
    },
    {
      id: "ceria",
      label: "Ceria / Matahari",
      desc: "Tokoh yang membawa cahaya: riang, hangat, dan mudah membuat suasana hidup.",
      match: function (b) {
        return hasTag(b, ["Penuh Semangat", "Suka Menggoda"]) ||
          synHas(b, ["ceria", "riang", "periang", "seperti matahari", "gadis ceria", "ceria dan", "ceria hati"]);
      }
    },
    {
      id: "posesif",
      label: "Posesif / Obsesif",
      desc: "Rasa yang menuntut dekat: cemburu, ingin memiliki, atau obsesi yang sulit dilepas.",
      match: function (b) {
        return hasTag(b, ["Yandere", "Memaksa Memiliki", "Obsesi", "Cemburu", "Merebut dengan paksa"]) ||
          synHas(b, ["posesif", "obsesif", "obsesi", "cemburu", "yandere", "ingin memiliki"]);
      }
    },
    {
      id: "polos",
      label: "Polos tapi Tajam",
      desc: "Wajah atau sikap yang tampak lugu, tetapi pikirannya tajam dan tidak mudah dikelabui.",
      match: function (b) {
        var polos = synHas(b, ["polos", "lugu", "naif", "wajah polos", "terlihat polos"]);
        var tajam = hasTag(b, ["Lidah Tajam", "IQ Tinggi"]) || synHas(b, ["tajam", "cerdas", "pintar", "jenius", "lidah tajam"]);
        return (polos && tajam) || (hasTag(b, ["Lidah Tajam"]) && synHas(b, ["polos", "lugu", "imut", "manis", "lucu"]));
      }
    },
    {
      id: "pemalas",
      label: "Pemalas tapi Jenius",
      desc: "Malas bergerak, tetapi otaknya encer. Termasuk trope Si Pemalas, jenius sekolah, dan sinyal malas yang berdampingan dengan cerdas.",
      match: function (b) {
        if (hasTag(b, ["Si Pemalas", "IQ Tinggi", "Si Jenius Sekolah"])) return true;
        if (synHas(b, ["pemalas", "jenius", "genius"])) return true;
        return synHas(b, ["malas"]) && synHas(b, ["cerdas", "pintar", "jenius", "genius", "otak"]);
      }
    },
    {
      id: "tegas",
      label: "Tegas & Protektif",
      desc: "Tokoh yang berani mengambil sikap dan berdiri di depan orang yang dijaga.",
      match: function (b) {
        return hasTag(b, ["Wanita Tangguh", "Perlindungan", "Melindungi", "Melindungi keluarga"]) ||
          synHas(b, ["tegas", "protektif", "melindungi", "pelindung", "sifat tegas"]);
      }
    }
  ];

  function sifatById(id) {
    for (var i = 0; i < SIFAT.length; i++) if (SIFAT[i].id === id) return SIFAT[i];
    return SIFAT[0];
  }

  function bootSifat() {
    var counts = {};
    SIFAT.forEach(function (s) {
      var n = 0;
      for (var i = 0; i < CAT.books.length; i++) if (s.match(CAT.books[i])) n++;
      counts[s.id] = n;
    });
    var state = { mode: "satu", a: "dingin", b: "ceria", q: "", sort: "suka", page: 1, seed: Date.now() };

    function pairCount(a, b) {
      var A = sifatById(a), B = sifatById(b), n = 0;
      for (var i = 0; i < CAT.books.length; i++) {
        if (A.match(CAT.books[i]) && B.match(CAT.books[i])) n++;
      }
      return n;
    }

    function filtered() {
      var A = sifatById(state.a);
      var B = sifatById(state.b);
      var list = CAT.books.filter(function (book) {
        if (!A.match(book)) return false;
        if (state.mode === "pasangan" && state.a !== state.b && !B.match(book)) return false;
        return C.matchesQuery(book, state.q);
      });
      if (state.sort === "acak") return C.shuffle(list, state.seed);
      return U.sortBooks(list, state.sort);
    }

    function draw() {
      var html = '<div class="gy-panel"><h2>Pilih watak tokoh</h2>';
      html += '<p class="gy-help">Mode satu sifat menampilkan novel yang cocok dengan arketipe itu. Mode pasangan mencari novel yang memuat kedua watak sekaligus — cocok untuk Tokoh A × Tokoh B.</p></div>';
      html += '<div class="bm-mode">' + U.chipsHtml([
        { id: "satu", label: "1 sifat utama" },
        { id: "pasangan", label: "Kombinasi 2 sifat" }
      ], state.mode, "mode") + '</div>';
      html += '<div class="gy-hero-actions"><button type="button" class="gy-refresh" id="sf-rand">↻ Acak Pasangan Sifat</button></div>';
      if (state.mode === "satu") {
        html += '<div class="bm-sifat">';
        SIFAT.forEach(function (s) {
          html += '<button type="button" class="bm-sifat-card' + (state.a === s.id ? " on" : "") + '" data-sifat="' + s.id + '"><b>' +
            U.esc(s.label) + '</b><span>' + U.esc(s.desc) +
            '</span><div class="cnt">' + C.fmt(counts[s.id]) + ' novel</div></button>';
        });
        html += '</div>';
      } else {
        html += '<div class="gy-filters"><div class="gy-frow"><div class="gy-flabel">Tokoh A</div>' +
          U.chipsHtml(SIFAT.map(function (s) { return { id: s.id, label: s.label, count: counts[s.id] }; }), state.a, "tokoha") +
          '</div><div class="gy-frow"><div class="gy-flabel">Tokoh B</div>' +
          U.chipsHtml(SIFAT.map(function (s) { return { id: s.id, label: s.label, count: counts[s.id] }; }), state.b, "tokohb") +
          '</div></div>';
      }
      var A = sifatById(state.a);
      var B = sifatById(state.b);
      var nPair = state.mode === "pasangan" ? pairCount(state.a, state.b) : counts[state.a];
      if (state.mode === "pasangan") {
        html += '<div class="gy-sumbar"><b>' + U.esc(A.label) + ' × ' + U.esc(B.label) + '</b><span>Novel yang memuat kedua watak: ' +
          C.fmt(nPair) + '. Pilih watak Tokoh A dan Tokoh B secara terpisah.</span></div>';
      } else {
        html += '<div class="gy-sumbar"><b>' + U.esc(A.label) + '</b><span>' + U.esc(A.desc) + ' · ' + C.fmt(counts[A.id]) + ' novel cocok.</span></div>';
      }
      html += searchBox("sf-q", "Cari judul, penulis, trope, atau kata di sinopsis…", "Cari novel");
      html += '<div class="gy-filters">' + sortRow(state.sort) + '</div>';
      html += '<div id="sf-list"></div>';
      app.innerHTML = html;
      $("#sf-q").value = state.q;
      var sl = renderList($("#sf-list"), filtered(), state.page, function (book, n) {
        var gem = state.mode === "pasangan" ? (A.label + " × " + B.label) : A.label;
        return { rank: n, gem: gem };
      });
      state.page = sl.page;
      U.bindPager($("#sf-list"), function (p) { state.page = p; draw(); window.scrollTo(0, 0); });
      app.querySelectorAll("[data-mode]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.mode = btn.getAttribute("data-mode");
          state.page = 1;
          draw();
        });
      });
      app.querySelectorAll("[data-sifat]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.a = btn.getAttribute("data-sifat");
          state.page = 1;
          draw();
        });
      });
      app.querySelectorAll("[data-tokoha]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.a = btn.getAttribute("data-tokoha");
          if (state.a === state.b) {
            for (var i = 0; i < SIFAT.length; i++) if (SIFAT[i].id !== state.a) { state.b = SIFAT[i].id; break; }
          }
          state.page = 1;
          draw();
        });
      });
      app.querySelectorAll("[data-tokohb]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.b = btn.getAttribute("data-tokohb");
          if (state.a === state.b) {
            for (var i = 0; i < SIFAT.length; i++) if (SIFAT[i].id !== state.b) { state.a = SIFAT[i].id; break; }
          }
          state.page = 1;
          draw();
        });
      });
      bindSort(app, state, draw);
      on($("#sf-rand"), "click", function () {
        var ids = SIFAT.map(function (s) { return s.id; });
        var sh = C.shuffle(ids, Date.now());
        state.mode = "pasangan";
        state.a = sh[0];
        state.b = sh[1];
        state.page = 1;
        draw();
      });
      on($("#sf-q"), "input", function (e) { state.q = e.target.value; state.page = 1; draw(); keepFocus("#sf-q"); });
      on($("#sf-q-clear"), "click", function () { state.q = ""; state.page = 1; draw(); });
    }
    draw();
  }

  /* ---------- Skala konflik ---------- */
  var SKALA = [
    { id: "pribadi", n: 1, label: "Skala Pribadi & Keseharian", desc: "Fokus perasaan, tumbuh bersama, dan kehidupan harian." },
    { id: "keluarga", n: 2, label: "Skala Keluarga & Karier", desc: "Warisan, bisnis, gosip hiburan, dan konflik keluarga." },
    { id: "kota", n: 3, label: "Skala Kota, Sekte & Misteri", desc: "Investigasi, organisasi, kompetisi besar, dan supranatural lokal." },
    { id: "kerajaan", n: 4, label: "Skala Kerajaan, Perang & Kiamat", desc: "Takhta, perang antarbangsa, dunia kultivasi besar, dan bertahan hidup kiamat." }
  ];
  var P_TAGS = ["Kehidupan Sehari-hari", "Romantis Manis", "Cinta Sejati", "Pendewasaan", "Menyembuhkan Hati", "Cinta Tumbuh Seiring Waktu", "Kehidupan Rakyat Biasa", "Kuliner", "Bercocok Tanam", "Hewan Peliharaan Lucu", "Ringan", "Santai tanpa ambisi", "Pedesaan", "Tumbuh bersama", "Cinta Diam-Diam"];
  var F_TAGS = ["Keluarga Kaya", "CEO / Dunia Kerja", "Persaingan Bisnis", "Intrik keluarga", "Warisan", "Karier Melejit", "Mengelola Usaha", "Bisnis", "Gosip", "Dunia Hiburan", "Karier", "Perusahaan", "Konglomerat", "Keluarga", "Intrik Rumah Tangga", "Pewaris", "Keluarga Sederhana", "Keluarga bangkrut", "Penolakan keluarga", "Dunia Mode"];
  var C_TAGS = ["Misteri / Detektif", "Horor & Supranatural", "Kompetisi", "Sekte", "Membangun sekte", "Aliran Tak Terbatas", "Polisi", "Kasus berantai", "Konspirasi", "Misteri sekolah", "Misteri istana", "Siluman & Iblis", "Jianghu", "Wuxia / Persilatan", "Menegangkan", "Thriller Psikologis"];
  var K_TAGS = ["Kuno / Kerajaan", "Intrik Kekuasaan", "Kiamat", "Kiamat & Sci-Fi", "Kultivasi / Xianxia", "Peperangan & Jenderal", "Jenderal", "Perebutan Takhta", "Perebutan kekuasaan", "Perang", "Masa perang", "Bertahan Hidup", "Kerajaan yang runtuh", "Pewaris takhta", "Pemangku takhta", "Sci-Fi / Antarbintang", "Membangun Peradaban", "Kaisar", "Kaisar perempuan"];
  var P_KW = ["kehidupan sehari", "tumbuh bersama", "perasaan", "saling memahami", "cinta diam", "hidup tenang", "keseharian"];
  var F_KW = ["keluarga", "warisan", "bisnis", "perusahaan", "karier", "gosip", "konglomerat", "pewaris", "kantor"];
  var C_KW = ["investigasi", "sekte", "organisasi", "kompetisi", "misteri", "kasus", "detektif", "konspirasi", "kota"];
  var K_KW = ["takhta", "perang", "kiamat", "kekaisaran", "kultivasi", "bertahan hidup", "kerajaan", "dinasti", "kiamat"];
  var P_GENRE = ["Slice of Life / Healing", "Modern / Slice of Life", "Cinta Pertama", "Romansa Muda", "Sahabat", "Tinggal Bersama", "Romansa Modern"];
  var F_GENRE = ["CEO & Dunia Kerja", "CEO", "CEO / Kantor", "Dunia Kerja", "Keluarga Kaya", "Kantor", "Dunia Hiburan", "Aktris", "Modern / Entertainment", "Aktris & Film", "Entertainment / Idola"];
  var C_GENRE = ["Misteri", "Detektif", "Kriminal", "Misteri / Supranatural", "Thriller Psikologis", "Misteri & Supranatural", "Hantu & Dunia Arwah", "Supranatural"];
  var K_GENRE = ["Istana & Kerajaan", "Kerajaan", "Istana", "Kiamat", "Dunia Kiamat", "Kultivasi & Xianxia", "Xianxia", "Peperangan & Jenderal", "Infinite Flow / Survival", "Zombie", "Kultivasi", "Xianxia / Kultivasi", "Sejarah & Istana", "Putri & Bangsawan"];

  function addScore(score, book, tags, kws, genres, tagW, kwW, genW) {
    var i;
    for (i = 0; i < tags.length; i++) if (book.tagSet.has(tags[i])) score += tagW;
    for (i = 0; i < kws.length; i++) if (synLower(book).indexOf(kws[i]) >= 0) score += kwW;
    if (genres.indexOf(book.genre) >= 0) score += genW;
    return score;
  }

  function conflictOf(book) {
    if (book._skala) return book._skala;
    var scores = {
      pribadi: addScore(0, book, P_TAGS, P_KW, P_GENRE, 3, 1, 4),
      keluarga: addScore(0, book, F_TAGS, F_KW, F_GENRE, 3, 1, 4),
      kota: addScore(0, book, C_TAGS, C_KW, C_GENRE, 3, 1, 4),
      kerajaan: addScore(0, book, K_TAGS, K_KW, K_GENRE, 4, 2, 5)
    };
    var best = "pribadi";
    var max = -1;
    SKALA.forEach(function (s) {
      if (scores[s.id] > max || (scores[s.id] === max && s.n > (SKALA.filter(function (x) { return x.id === best; })[0].n))) {
        max = scores[s.id];
        best = s.id;
      }
    });
    if (max <= 0) best = "pribadi";
    book._skala = { id: best, scores: scores, max: Math.max(max, 0) };
    return book._skala;
  }

  function skalaById(id) {
    for (var i = 0; i < SKALA.length; i++) if (SKALA[i].id === id) return SKALA[i];
    return SKALA[0];
  }

  function bootSkala() {
    var buckets = { pribadi: [], keluarga: [], kota: [], kerajaan: [] };
    CAT.books.forEach(function (b) {
      var row = conflictOf(b);
      buckets[row.id].push(b);
    });
    var state = { skala: "pribadi", q: "", pages: "semua", sort: "suka", page: 1, seed: Date.now() };

    function filtered() {
      var list = buckets[state.skala].filter(function (b) {
        return C.matchesPages(b, state.pages) && C.matchesQuery(b, state.q);
      });
      if (state.sort === "acak") return C.shuffle(list, state.seed);
      return U.sortBooks(list, state.sort);
    }

    function draw() {
      var html = '<div class="bm-rumus"><b>Cara hitung skala.</b> Setiap novel mendapat empat skor dari trope, genre, dan kata di sinopsis utuh. Trope pribadi menambah skor keseharian; trope keluarga, CEO, dan hiburan menambah skor karier; misteri, sekte, dan investigasi menambah skor kota; takhta, kultivasi, perang, dan kiamat menambah skor kerajaan. Skor tertinggi menentukan rak. Jika seri, taruhan yang lebih besar menang. Seluruh ' +
        C.fmt(CAT.books.length) + ' novel masuk ke salah satu dari empat skala.</div>';
      html += '<div class="bm-skala">';
      SKALA.forEach(function (s) {
        html += '<button type="button" class="bm-skala-card' + (state.skala === s.id ? " on" : "") + '" data-skala="' + s.id + '"><b>' +
          s.n + '. ' + U.esc(s.label) + '</b><span>' + U.esc(s.desc) + '</span><div class="cnt">' + C.fmt(buckets[s.id].length) + ' novel</div></button>';
      });
      html += '</div>';
      var cur = skalaById(state.skala);
      html += '<div class="gy-sumbar"><b>' + U.esc(cur.label) + '</b><span>' + U.esc(cur.desc) + ' · ' + C.fmt(buckets[cur.id].length) + ' novel di rak ini.</span></div>';
      html += searchBox("sk-q", "Cari judul, penulis, trope, atau kata kunci sinopsis…", "Cari novel atau kata kunci");
      html += '<div class="gy-filters">' + pageFilterRow(state.pages) + sortRow(state.sort) + '</div>';
      html += '<div class="gy-hero-actions"><button type="button" class="gy-refresh alt" id="sk-rand">↻ Acak Rak Ini</button></div>';
      html += '<div id="sk-list"></div>';
      app.innerHTML = html;
      $("#sk-q").value = state.q;
      var sl = renderList($("#sk-list"), filtered(), state.page, function (b, n) {
        var row = conflictOf(b);
        return { rank: n, gem: "Skor " + row.max + " · " + skalaById(row.id).label };
      });
      state.page = sl.page;
      U.bindPager($("#sk-list"), function (p) { state.page = p; draw(); window.scrollTo(0, 0); });
      app.querySelectorAll("[data-skala]").forEach(function (btn) {
        btn.addEventListener("click", function () { state.skala = btn.getAttribute("data-skala"); state.page = 1; draw(); });
      });
      app.querySelectorAll("[data-pages]").forEach(function (btn) {
        btn.addEventListener("click", function () { state.pages = btn.getAttribute("data-pages"); state.page = 1; draw(); });
      });
      bindSort(app, state, draw);
      on($("#sk-rand"), "click", function () { state.sort = "acak"; state.seed = Date.now(); state.page = 1; draw(); });
      on($("#sk-q"), "input", function (e) { state.q = e.target.value; state.page = 1; draw(); keepFocus("#sk-q"); });
      on($("#sk-q-clear"), "click", function () { state.q = ""; state.page = 1; draw(); });
    }
    draw();
  }

  /* ---------- Pindah latar ---------- */
  var LATAR = M.ERA.filter(function (e) {
    return ["minguo", "istana", "xianxia", "kampus", "modern", "hiburan", "kiamat", "scifi"].indexOf(e.id) >= 0;
  });
  var GENERIC = { "Modern": 1, "Romantis Manis": 1, "Cinta Sejati": 1, "Pasangan Serasi": 1, "Cepat Lewat": 1, "Bikin Puas": 1 };

  function latarHits(book) {
    var hits = [];
    LATAR.forEach(function (e) { if (M.matchRule(book, e)) hits.push(e); });
    return hits;
  }

  function coreTags(book) {
    return (book.tags || []).filter(function (t) { return !GENERIC[t]; });
  }

  function tokens(text) {
    return String(text || "").toLowerCase().replace(/[^a-z0-9à-ÿ\u00c0-\u024f]+/g, " ").split(/\s+/).filter(function (w) {
      return w.length >= 5;
    });
  }

  function themeScore(ref, book) {
    var a = coreTags(ref);
    var shared = [];
    a.forEach(function (t) { if (book.tagSet.has(t)) shared.push(t); });
    var union = {};
    a.forEach(function (t) { union[t] = 1; });
    coreTags(book).forEach(function (t) { union[t] = 1; });
    var unionN = Object.keys(union).length || 1;
    var jacc = shared.length / unionN;
    var refTok = {};
    tokens(ref.syn).slice(0, 80).forEach(function (w) { refTok[w] = 1; });
    var synHit = 0, synN = 0;
    tokens(book.syn).slice(0, 80).forEach(function (w) {
      synN++;
      if (refTok[w]) synHit++;
    });
    var synPart = synN ? synHit / Math.max(12, synN) : 0;
    var pct = Math.round(Math.min(99, shared.length * 14 + jacc * 50 + synPart * 40));
    if (!shared.length && synPart < 0.04) pct = Math.max(pct, Math.round(synPart * 80));
    return { shared: shared, pct: pct, n: shared.length, jacc: jacc };
  }

  function bootPindah() {
    var byId = {};
    CAT.books.forEach(function (b) { byId[b.id] = b; });
    var latarCount = {};
    LATAR.forEach(function (e) {
      var n = 0;
      CAT.books.forEach(function (b) { if (M.matchRule(b, e)) n++; });
      latarCount[e.id] = n;
    });
    var state = { q: "", ref: null, latar: "", sort: "cocok", page: 1, seed: Date.now(), cache: null };

    function searchHits() {
      var q = state.q.trim().toLowerCase();
      if (!q) return [];
      var hits = [];
      for (var i = 0; i < CAT.books.length; i++) {
        var b = CAT.books[i];
        if (b.search.indexOf(q) >= 0 || b.title.toLowerCase().indexOf(q) >= 0) hits.push(b);
        if (hits.length >= 12) break;
      }
      return hits;
    }

    function matches() {
      if (!state.ref || !state.latar) return [];
      if (state.cache && state.cache.key === state.ref.id + "|" + state.latar) return state.cache.list;
      var era = LATAR.filter(function (e) { return e.id === state.latar; })[0];
      var rows = [];
      CAT.books.forEach(function (b) {
        if (b.id === state.ref.id) return;
        if (!era || !M.matchRule(b, era)) return;
        var sc = themeScore(state.ref, b);
        rows.push({ book: b, sc: sc });
      });
      rows.sort(function (x, y) { return y.sc.pct - x.sc.pct || y.sc.n - x.sc.n || y.book.likes - x.book.likes; });
      state.cache = { key: state.ref.id + "|" + state.latar, list: rows };
      return rows;
    }

    function sortedMatches() {
      var rows = matches().slice();
      if (state.sort === "suka") rows.sort(function (x, y) { return y.book.likes - x.book.likes || y.sc.pct - x.sc.pct; });
      else if (state.sort === "sinopsis") rows.sort(function (x, y) { return y.book.synLen - x.book.synLen; });
      else if (state.sort === "acak") {
        var books = C.shuffle(rows.map(function (r) { return r.book; }), state.seed);
        var map = {};
        rows.forEach(function (r) { map[r.book.id] = r; });
        rows = books.map(function (b) { return map[b.id]; });
      }
      return rows;
    }

    function pickRandomRef() {
      var pool = CAT.books.filter(function (b) { return b.synLen >= 80; });
      state.ref = C.shuffle(pool, Date.now())[0];
      state.q = "";
      state.cache = null;
      state.page = 1;
      var current = latarHits(state.ref).map(function (e) { return e.id; });
      if (!state.latar || current.indexOf(state.latar) >= 0) {
        var alt = LATAR.filter(function (e) { return current.indexOf(e.id) < 0; });
        state.latar = (alt[0] || LATAR[0]).id;
      }
    }

    function draw() {
      var html = '<div class="gy-panel"><h2>1. Pilih novel acuan</h2>';
      html += '<p class="gy-help">Cari judul dari 10.600 koleksi, atau biarkan mesin memilih satu novel secara acak.</p>';
      html += searchBox("pl-q", "Cari judul novel acuan…", "Cari judul");
      html += '<div class="gy-hero-actions"><button type="button" class="gy-refresh" id="pl-rand">↻ Acak Novel Acuan</button></div>';
      var hits = searchHits();
      if (hits.length) {
        html += '<div class="bm-hits">';
        hits.forEach(function (b) {
          html += '<button type="button" class="bm-hitbtn" data-ref="' + U.esc(b.id) + '">' + U.esc(b.title) +
            '<span>' + U.esc(b.author) + (b.genre ? " · " + U.esc(b.genre) : "") + '</span></button>';
        });
        html += '</div>';
      }
      html += '</div>';
      if (state.ref) {
        html += '<div class="bm-ref">' + U.cardHtml(state.ref, { rank: 1, gem: "Novel acuan" }) + '</div>';
        var here = latarHits(state.ref);
        html += '<div class="gy-sumbar"><b>Latar yang terbaca dari novel acuan</b><span>' +
          (here.length ? here.map(function (e) { return e.label; }).join(" · ") : "Latar belum terdeteksi kuat; kamu tetap bisa memilih dunia tujuan.") +
          '</span></div>';
      }
      html += '<div class="gy-panel"><h2>2. Pilih latar tujuan</h2>';
      html += '<p class="gy-help">Pilih dunia yang berbeda dari novel acuan. Kartu yang redup adalah latar yang sudah menempel pada novel itu.</p></div>';
      html += '<div class="bm-latar-pick">';
      var currentIds = state.ref ? latarHits(state.ref).map(function (e) { return e.id; }) : [];
      LATAR.forEach(function (e) {
        var same = currentIds.indexOf(e.id) >= 0;
        html += '<button type="button" class="bm-latar-card' + (state.latar === e.id ? " on" : "") + '" data-latar="' + e.id + '"' +
          (same ? " disabled" : "") + '><b>' + U.esc(e.label) + '</b><span>' + (same ? "Sudah menjadi latar novel acuan" : "Cari rasa serupa di dunia ini") +
          '</span><div class="cnt">' + C.fmt(latarCount[e.id]) + ' novel</div></button>';
      });
      html += '</div>';
      if (state.ref && state.latar) {
        var rows = sortedMatches();
        var era = LATAR.filter(function (e) { return e.id === state.latar; })[0];
        html += '<div class="gy-sumbar"><b>Hasil pindah latar ke ' + U.esc(era ? era.label : "") + '</b><span>' +
          C.fmt(rows.length) + ' novel di latar tujuan diurutkan menurut kemiripan trope dan tema dengan “' + U.esc(state.ref.title) + '”.</span></div>';
        html += '<div class="gy-filters"><div class="gy-frow"><div class="gy-flabel">Urutkan</div>' + U.chipsHtml([
          { id: "cocok", label: "Paling mirip" },
          { id: "suka", label: "Suka terbanyak" },
          { id: "sinopsis", label: "Sinopsis terkaya" },
          { id: "acak", label: "Acak" }
        ], state.sort, "sort") + '</div></div>';
        html += '<div id="pl-list"></div>';
      } else {
        html += '<div class="gy-empty">Pilih novel acuan dan latar tujuan untuk melihat padanan terbaik.</div>';
      }
      app.innerHTML = html;
      $("#pl-q").value = state.q;
      U.bindCards(app);
      if (state.ref && state.latar) {
        var rows2 = sortedMatches();
        var sl = pageSlice(rows2, state.page);
        state.page = sl.page;
        var box = $("#pl-list");
        if (!rows2.length) box.innerHTML = '<div class="gy-empty">Belum ada novel di latar tujuan ini.</div>';
        else {
          var lh = '<div class="gy-count">Menampilkan ' + C.fmt(sl.start + 1) + '–' + C.fmt(sl.start + sl.items.length) + ' dari ' + C.fmt(rows2.length) + ' novel</div>';
          lh += U.pagerHtml(sl.page, sl.pages);
          lh += '<div class="gy-grid">';
          sl.items.forEach(function (row, i) {
            lh += U.cardHtml(row.book, {
              rank: sl.start + i + 1,
              gem: row.sc.pct + "% cocok · " + row.sc.n + " trope sama",
              hitTags: row.sc.shared
            });
          });
          lh += '</div>' + U.pagerHtml(sl.page, sl.pages);
          box.innerHTML = lh;
          U.bindCards(box);
          U.bindPager(box, function (p) { state.page = p; draw(); window.scrollTo(0, 0); });
        }
      }
      on($("#pl-q"), "input", function (e) { state.q = e.target.value; draw(); keepFocus("#pl-q"); });
      on($("#pl-q-clear"), "click", function () { state.q = ""; draw(); });
      on($("#pl-rand"), "click", function () { pickRandomRef(); draw(); window.scrollTo(0, 0); });
      app.querySelectorAll("[data-ref]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.ref = byId[btn.getAttribute("data-ref")];
          state.q = "";
          state.cache = null;
          state.page = 1;
          var current = latarHits(state.ref).map(function (e) { return e.id; });
          if (!state.latar || current.indexOf(state.latar) >= 0) {
            var alt = LATAR.filter(function (e) { return current.indexOf(e.id) < 0; });
            state.latar = (alt[0] || LATAR[0]).id;
          }
          draw();
        });
      });
      app.querySelectorAll("[data-latar]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          if (btn.disabled) return;
          state.latar = btn.getAttribute("data-latar");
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

  /* ---------- Kalimat pembuka ---------- */
  function openingOf(book) {
    if (book._open) return book._open;
    var s = String(book.syn || "").replace(/\s+/g, " ").trim();
    if (!s) {
      book._open = "Sinopsis belum tersedia untuk judul ini.";
      return book._open;
    }
    var parts = s.split(/(?<=[.!?。！？])\s+/).filter(function (p) { return p && p.trim(); });
    var take = parts.slice(0, 2).join(" ").trim();
    if (!take) take = s;
    book._open = take;
    return take;
  }

  function bootPembuka() {
    var pool0 = CAT.books.filter(function (b) { return (b.syn || "").trim().length >= 20; });
    var state = { era: "", pages: "semua", seed: Date.now(), shown: 10, open: {}, deck: [] };

    function filteredPool() {
      return pool0.filter(function (b) {
        if (!C.matchesPages(b, state.pages)) return false;
        if (state.era) {
          var era = M.ERA.filter(function (e) { return e.id === state.era; })[0];
          if (era && !M.matchRule(b, era)) return false;
        }
        return true;
      });
    }

    function reshuffle() {
      state.deck = C.shuffle(filteredPool(), state.seed);
      state.shown = 10;
      state.open = {};
    }

    function draw() {
      if (!state.deck.length) reshuffle();
      var html = '<div class="gy-panel"><h2>Feed pembuka tanpa spoiler judul</h2>';
      html += '<p class="gy-help">Setiap kartu hanya menampilkan 1–2 kalimat pertama dari sinopsis asli plus panjang halaman. Tekan Buka Judul & Sinopsis Penuh jika kalimatnya sudah menarikmu.</p></div>';
      html += '<div class="gy-filters">';
      html += '<div class="gy-frow"><div class="gy-flabel">Latar</div>' + U.chipsHtml([{ id: "", label: "Semua latar" }].concat(M.ERA.map(function (e) { return { id: e.id, label: e.label }; })), state.era, "era") + '</div>';
      html += pageFilterRow(state.pages);
      html += '</div>';
      html += '<div class="gy-hero-actions"><button type="button" class="gy-refresh" id="pb-more">Muat 10 Pembuka Baru</button>';
      html += '<button type="button" class="gy-refresh alt" id="pb-reshuf">↻ Acak Ulang Feed</button></div>';
      html += '<div class="gy-count">Kolam saat ini: ' + C.fmt(filteredPool().length) + ' novel bersinopsis · menampilkan ' + C.fmt(Math.min(state.shown, state.deck.length)) + ' pembuka</div>';
      html += '<div class="bm-feed">';
      var slice = state.deck.slice(0, state.shown);
      if (!slice.length) html += '<div class="gy-empty">Tidak ada sinopsis yang cocok dengan saringan ini.</div>';
      slice.forEach(function (b, i) {
        var opened = !!state.open[b.id];
        html += '<article class="bm-quote" data-quote="' + U.esc(b.id) + '">';
        html += '<div class="kicker">Pembuka #' + (i + 1) + '</div>';
        html += '<blockquote>“' + U.esc(openingOf(b)) + '”</blockquote>';
        html += '<div class="meta"><span class="gy-pages' + (b.pages ? "" : " none") + '">' + (b.pages ? C.fmt(b.pages) + " halaman" : "Halaman tidak tercatat") + '</span>';
        html += '<span class="gy-b gy-b-time">' + U.esc(C.hoursLabel(b.pages)) + '</span></div>';
        if (!opened) html += '<button type="button" class="gy-btn gy-pick" data-reveal="' + U.esc(b.id) + '">Buka Judul & Sinopsis Penuh</button>';
        else html += U.cardHtml(b, { rank: i + 1, plainRank: true });
        html += '</article>';
      });
      html += '</div>';
      if (state.shown < state.deck.length) {
        html += '<div class="gy-hero-actions"><button type="button" class="gy-refresh" id="pb-more2">Muat 10 Pembuka Baru</button></div>';
      }
      app.innerHTML = html;
      U.bindCards(app);
      app.querySelectorAll("[data-era]").forEach(function (btn) {
        btn.addEventListener("click", function () { state.era = btn.getAttribute("data-era"); state.seed = Date.now(); reshuffle(); draw(); });
      });
      app.querySelectorAll("[data-pages]").forEach(function (btn) {
        btn.addEventListener("click", function () { state.pages = btn.getAttribute("data-pages"); state.seed = Date.now(); reshuffle(); draw(); });
      });
      app.querySelectorAll("[data-reveal]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.open[btn.getAttribute("data-reveal")] = 1;
          draw();
        });
      });
      function more() {
        if (state.shown >= state.deck.length) {
          state.seed = Date.now();
          reshuffle();
        } else {
          state.deck = state.deck.slice(state.shown).concat(state.deck.slice(0, state.shown));
          state.shown = 10;
          state.open = {};
        }
        draw();
        window.scrollTo(0, 0);
      }
      on($("#pb-more"), "click", more);
      on($("#pb-more2"), "click", more);
      on($("#pb-reshuf"), "click", function () { state.seed = Date.now(); reshuffle(); draw(); window.scrollTo(0, 0); });
    }
    reshuffle();
    draw();
  }

  /* ---------- Tiga lapisan genre ---------- */
  var MISTERI = {
    id: "misteri",
    label: "Misteri / Detektif",
    tags: ["Misteri / Detektif", "Polisi", "Kapten detektif", "Polisi kriminal", "Jaksa", "Hakim", "Penyelidik gaib", "Misteri ringan", "Menegangkan & Misteri"],
    genres: ["Misteri", "Detektif", "Kriminal", "Misteri / Supranatural", "Misteri & Supranatural", "Thriller Psikologis", "Misteri / Sci-Fi"],
    kws: ["detektif", "misteri", "investigasi", "penyidik"]
  };
  var GENRE_PICK = M.ERA.concat([MISTERI]);

  function inGenre(book, rule) {
    return M.matchRule(book, rule);
  }

  function splitLayers(pool) {
    var liked = pool.filter(function (b) { return (b.likes || 0) > 0; }).sort(function (a, b) { return b.likes - a.likes || b.synLen - a.synLen; });
    var cut = Math.max(1, Math.ceil(liked.length * 0.3));
    if (!liked.length) cut = 0;
    var top = liked.slice(0, cut);
    var mid = liked.slice(cut);
    var quiet = pool.filter(function (b) {
      return !(b.likes || 0) && (b.tags || []).length >= 3 && (b.synLen || 0) >= 400;
    });
    return { populer: top, menengah: mid, sunyi: quiet, all: pool };
  }

  function bootLapisan() {
    var counts = {};
    GENRE_PICK.forEach(function (g) {
      var n = 0;
      CAT.books.forEach(function (b) { if (inGenre(b, g)) n++; });
      counts[g.id] = n;
    });
    var state = { genre: "minguo", layer: "populer", sort: "suka", page: 1, seed: Date.now(), q: "" };

    function currentRule() {
      return GENRE_PICK.filter(function (g) { return g.id === state.genre; })[0] || GENRE_PICK[0];
    }
    function layersNow() {
      var rule = currentRule();
      var pool = CAT.books.filter(function (b) { return inGenre(b, rule); });
      return splitLayers(pool);
    }
    function filtered() {
      var layers = layersNow();
      var list = (layers[state.layer] || []).filter(function (b) { return C.matchesQuery(b, state.q); });
      if (state.sort === "acak") return C.shuffle(list, state.seed);
      if (state.layer === "sunyi" && state.sort === "suka") return U.sortBooks(list, "sinopsis");
      return U.sortBooks(list, state.sort);
    }

    function draw() {
      var html = '<div class="gy-panel"><h2>Pilih genre atau era</h2>';
      html += '<p class="gy-help">Setiap genre dibelah menjadi tiga lapisan. Lapisan 1 mengambil suka tertinggi, lapisan 2 menyimpan novel yang sudah punya suka tetapi belum di puncak, lapisan 3 mengumpulkan harta 0 suka yang tetap kaya tag dan sinopsis.</p></div>';
      html += '<div class="gy-filters"><div class="gy-frow"><div class="gy-flabel">Genre</div>' +
        U.chipsHtml(GENRE_PICK.map(function (g) { return { id: g.id, label: g.label, count: counts[g.id] }; }), state.genre, "genre") +
        '</div></div>';
      var layers = layersNow();
      var rule = currentRule();
      html += '<div class="gy-sumbar"><b>' + U.esc(rule.label) + '</b><span>' + C.fmt(layers.all.length) + ' novel di genre ini · tiga lapisan siap dibuka.</span></div>';
      html += '<div class="bm-layers">';
      html += '<button type="button" class="bm-layer' + (state.layer === "populer" ? " on" : "") + '" data-layer="populer"><b>Lapisan 1 · Paling Populer</b><span>Suka tertinggi di genre ini</span><div class="cnt">' + C.fmt(layers.populer.length) + ' novel</div></button>';
      html += '<button type="button" class="bm-layer' + (state.layer === "menengah" ? " on" : "") + '" data-layer="menengah"><b>Lapisan 2 · Kelas Menengah</b><span>Punya suka, masih di persentil tengah</span><div class="cnt">' + C.fmt(layers.menengah.length) + ' novel</div></button>';
      html += '<button type="button" class="bm-layer' + (state.layer === "sunyi" ? " on" : "") + '" data-layer="sunyi"><b>Lapisan 3 · Harta Karun Sunyi</b><span>0 suka, tetapi tag dan sinopsisnya kaya</span><div class="cnt">' + C.fmt(layers.sunyi.length) + ' novel</div></button>';
      html += '</div>';
      html += searchBox("lp-q", "Cari judul, penulis, atau kata di sinopsis…", "Cari novel");
      html += '<div class="gy-filters">' + sortRow(state.sort) + '</div>';
      html += '<div class="gy-hero-actions"><button type="button" class="gy-refresh alt" id="lp-rand">↻ Acak Lapisan Ini</button></div>';
      html += '<div id="lp-list"></div>';
      app.innerHTML = html;
      $("#lp-q").value = state.q;
      var gemMap = { populer: "Lapisan 1 · Paling Populer", menengah: "Lapisan 2 · Kelas Menengah", sunyi: "Lapisan 3 · Harta Karun Sunyi" };
      var sl = renderList($("#lp-list"), filtered(), state.page, function (b, n) {
        return { rank: n, gem: gemMap[state.layer] };
      });
      state.page = sl.page;
      U.bindPager($("#lp-list"), function (p) { state.page = p; draw(); window.scrollTo(0, 0); });
      app.querySelectorAll("[data-genre]").forEach(function (btn) {
        btn.addEventListener("click", function () { state.genre = btn.getAttribute("data-genre"); state.page = 1; draw(); });
      });
      app.querySelectorAll("[data-layer]").forEach(function (btn) {
        btn.addEventListener("click", function () { state.layer = btn.getAttribute("data-layer"); state.page = 1; draw(); });
      });
      bindSort(app, state, draw);
      on($("#lp-rand"), "click", function () { state.sort = "acak"; state.seed = Date.now(); state.page = 1; draw(); });
      on($("#lp-q"), "input", function (e) { state.q = e.target.value; state.page = 1; draw(); keepFocus("#lp-q"); });
      on($("#lp-q-clear"), "click", function () { state.q = ""; state.page = 1; draw(); });
    }
    draw();
  }

  C.loadCatalog({ needSyn: true }).then(function (cat) {
    CAT = cat;
    if (PAGE === "sifat") bootSifat();
    else if (PAGE === "skala") bootSkala();
    else if (PAGE === "pindah") bootPindah();
    else if (PAGE === "pembuka") bootPembuka();
    else if (PAGE === "lapisan") bootLapisan();
    else app.innerHTML = '<div class="gy-alert">Rak tidak dikenali.</div>';
  }).catch(function (err) {
    app.innerHTML = '<div class="gy-alert">Katalog gagal dimuat: ' + U.esc(err.message || String(err)) + '</div>';
  });
})();
