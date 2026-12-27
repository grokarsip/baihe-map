/* Sepuluh rak interaktif Baihe Map. */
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

  function searchBox(id, placeholder) {
    return '<div class="gy-search"><div class="gy-searchbox"><span class="gy-ico">⌕</span>' +
      '<input class="gy-input" id="' + id + '" type="search" placeholder="' + placeholder + '" aria-label="Cari novel">' +
      '<button type="button" class="gy-clear" id="' + id + '-clear">Hapus</button></div></div>';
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

  /* ---------- Arena Duel ---------- */
  function bootArena() {
    var state = { size: 8, genre: "", era: "", trope: "", pool: CAT.books.slice(), bracket: [], round: 0, match: 0, winners: [], history: [], champ: null, seed: Date.now() };

    function filteredPool() {
      return CAT.books.filter(function (b) {
        if (state.genre && b.genre !== state.genre) return false;
        if (state.era) {
          var era = M.ERA.filter(function (e) { return e.id === state.era; })[0];
          if (era && !M.matchRule(b, era)) return false;
        }
        if (state.trope && !b.tagSet.has(state.trope)) return false;
        return true;
      });
    }

    function roundName(remaining) {
      if (remaining === 2) return "Final";
      if (remaining === 4) return "Semifinal";
      if (remaining === 8) return "Perempat Final";
      if (remaining === 16) return "Babak 16 Besar";
      return "Babak " + remaining + " Besar";
    }

    function startTournament(reshuffle) {
      state.pool = filteredPool();
      if (state.pool.length < state.size) {
        app.querySelector("#arena-msg").innerHTML = '<div class="gy-alert">Kolam ini hanya berisi ' + C.fmt(state.pool.length) + ' novel. Longgarkan saringan atau pilih bagan lebih kecil.</div>';
        return;
      }
      if (reshuffle) state.seed = Date.now();
      var picked = C.shuffle(state.pool, state.seed).slice(0, state.size);
      state.bracket = picked;
      state.round = 0;
      state.match = 0;
      state.winners = [];
      state.history = [];
      state.champ = null;
      draw();
    }

    function pickWinner(id) {
      var a = state.bracket[state.match * 2];
      var b = state.bracket[state.match * 2 + 1];
      var win = a.id === id ? a : b;
      var lose = a.id === id ? b : a;
      state.winners.push(win);
      state.history.push({ round: roundName(state.bracket.length), win: win.title, lose: lose.title });
      state.match++;
      if (state.match * 2 >= state.bracket.length) {
        if (state.winners.length === 1) {
          state.champ = state.winners[0];
          state.bracket = [];
        } else {
          state.bracket = state.winners;
          state.winners = [];
          state.match = 0;
          state.round++;
        }
      }
      draw();
    }

    function drawSetup() {
      var genres = ['<option value="">Semua genre</option>'].concat(CAT.genres.map(function (g) {
        return '<option value="' + U.esc(g) + '"' + (state.genre === g ? " selected" : "") + '>' + U.esc(g) + '</option>';
      })).join("");
      var html = '<div class="gy-panel"><h2>Siapkan turnamen</h2>';
      html += '<p class="gy-help">Pilih ukuran bagan, lalu saring peserta jika mau. Kosongkan saringan untuk mengadu seluruh 10.600 novel.</p>';
      html += '<div class="gy-filters">';
      html += '<div class="gy-frow"><div class="gy-flabel">Bagan</div>' + U.chipsHtml([{ id: "8", label: "8 Novel" }, { id: "16", label: "16 Novel" }], String(state.size), "size") + '</div>';
      html += '<div class="gy-frow"><div class="gy-flabel">Genre</div><select class="gy-select" id="arena-genre">' + genres + '</select></div>';
      html += '<div class="gy-frow"><div class="gy-flabel">Era</div>' + U.chipsHtml([{ id: "", label: "Semua era" }].concat(M.ERA.map(function (e) { return { id: e.id, label: e.label }; })), state.era, "era") + '</div>';
      html += '<div class="gy-frow"><div class="gy-flabel">Trope</div><select class="gy-select" id="arena-trope"><option value="">Semua trope</option>' +
        CAT.tags.map(function (t, i) { return '<option value="' + U.esc(t) + '"' + (state.trope === t ? " selected" : "") + '>' + U.esc(t) + ' · ' + C.fmt(CAT.tagCounts[i]) + '</option>'; }).join("") +
        '</select></div></div>';
      html += '<div class="gy-hero-actions"><button type="button" class="gy-refresh" id="arena-start">Mulai Turnamen</button>';
      html += '<button type="button" class="gy-refresh alt" id="arena-shuffle">↻ Acak Peserta</button></div>';
      html += '<div id="arena-msg"></div></div>';
      return html;
    }

    function draw() {
      if (state.champ) {
        var html = '<div class="gy-sumbar"><b>Juara turnamen</b><span>Novel ini mengalahkan ' + state.history.length + ' lawan sampai berdiri di puncak.</span></div>';
        html += U.cardHtml(state.champ, { rank: 1 });
        html += '<h2 class="gy-sec-title">Riwayat duel</h2><ul class="bm-history">';
        state.history.forEach(function (h) {
          html += '<li><b>' + U.esc(h.win) + '</b> mengalahkan ' + U.esc(h.lose) + ' · ' + U.esc(h.round) + '</li>';
        });
        html += '</ul><div class="gy-hero-actions"><button type="button" class="gy-refresh" id="arena-again">Main Turnamen Lagi</button></div>';
        app.innerHTML = html;
        U.bindCards(app);
        on($("#arena-again"), "click", function () { state.champ = null; state.bracket = []; draw(); });
        return;
      }
      if (!state.bracket.length) {
        app.innerHTML = drawSetup();
        app.querySelectorAll("[data-size]").forEach(function (btn) {
          btn.addEventListener("click", function () { state.size = Number(btn.getAttribute("data-size")); draw(); });
        });
        app.querySelectorAll("[data-era]").forEach(function (btn) {
          btn.addEventListener("click", function () { state.era = btn.getAttribute("data-era"); draw(); });
        });
        on($("#arena-genre"), "change", function (e) { state.genre = e.target.value; });
        on($("#arena-trope"), "change", function (e) { state.trope = e.target.value; });
        on($("#arena-start"), "click", function () { startTournament(false); });
        on($("#arena-shuffle"), "click", function () { startTournament(true); });
        return;
      }
      var a = state.bracket[state.match * 2];
      var b = state.bracket[state.match * 2 + 1];
      var total = state.bracket.length / 2;
      var html = '<div class="bm-round">' + roundName(state.bracket.length) + ' · Duel ' + (state.match + 1) + '/' + total + '</div>';
      html += '<div class="bm-duel">';
      html += U.cardHtml(a, { rank: state.match * 2 + 1, pickLabel: "Pilih Novel Ini" });
      html += U.cardHtml(b, { rank: state.match * 2 + 2, pickLabel: "Pilih Novel Ini" });
      html += '</div>';
      app.innerHTML = html;
      U.bindCards(app);
      app.querySelectorAll("[data-pick]").forEach(function (btn) {
        btn.addEventListener("click", function () { pickWinner(btn.getAttribute("data-pick")); });
      });
    }
    draw();
  }

  /* ---------- Kencan Buta ---------- */
  function bootKencan() {
    var state = { pages: "semua", seed: Date.now(), opened: {}, batch: [] };

    function pool() {
      return CAT.books.filter(function (b) { return C.matchesPages(b, state.pages); });
    }
    function reshuffle() {
      state.seed = Date.now();
      state.opened = {};
      state.batch = C.shuffle(pool(), state.seed).slice(0, 12);
      draw();
    }
    function draw() {
      if (!state.batch.length) state.batch = C.shuffle(pool(), state.seed).slice(0, 12);
      var html = '<div class="gy-tools">';
      html += '<button type="button" class="gy-tool" id="kb-new">↻ Acak Kencan Baru</button>';
      html += '<button type="button" class="gy-tool" id="kb-open">Buka Semua Sampul</button>';
      html += '<button type="button" class="gy-tool" id="kb-close">Tutup Semua</button></div>';
      html += '<div class="gy-filters">' + pageFilterRow(state.pages) + '</div>';
      html += '<div class="gy-count">' + C.fmt(state.batch.length) + ' kencan dari ' + C.fmt(pool().length) + ' novel · sinopsis tetap utuh meski sampul tertutup</div>';
      html += '<div class="gy-grid">';
      state.batch.forEach(function (b, i) {
        var sealed = !state.opened[b.id];
        html += U.cardHtml(b, { rank: i + 1, mysteryNo: i + 1, sealed: sealed, clueTags: sealed });
      });
      html += '</div>';
      app.innerHTML = html;
      U.bindCards(app);
      app.querySelectorAll("[data-pages]").forEach(function (btn) {
        btn.addEventListener("click", function () { state.pages = btn.getAttribute("data-pages"); state.batch = []; reshuffle(); });
      });
      app.querySelectorAll("[data-open]").forEach(function (btn) {
        btn.addEventListener("click", function () { state.opened[btn.getAttribute("data-open")] = 1; draw(); });
      });
      on($("#kb-new"), "click", reshuffle);
      on($("#kb-open"), "click", function () { state.batch.forEach(function (b) { state.opened[b.id] = 1; }); draw(); });
      on($("#kb-close"), "click", function () { state.opened = {}; draw(); });
    }
    reshuffle();
  }

  /* ---------- Permata ---------- */
  function bootPermata() {
    var state = { likes: "0", pages: "semua", syn: true, q: "", sort: "sinopsis", page: 1, seed: Date.now() };
    function filtered() {
      var list = CAT.books.filter(function (b) {
        if (state.likes === "0" && b.likes !== 0) return false;
        if (state.likes === "1-100" && !(b.likes >= 1 && b.likes <= 100)) return false;
        if (state.likes === "300" && b.likes > 300) return false;
        if (!C.matchesPages(b, state.pages)) return false;
        if (state.syn && b.synLen < 500) return false;
        if (!C.matchesQuery(b, state.q)) return false;
        return true;
      });
      if (state.sort === "acak") return C.shuffle(list, state.seed);
      return U.sortBooks(list, state.sort);
    }
    function draw() {
      var list = filtered();
      var html = searchBox("pm-q", "Cari judul, penulis, atau tautan 52shuku…");
      html += '<div class="gy-filters">';
      html += '<div class="gy-frow"><div class="gy-flabel">Suka</div>' + U.chipsHtml([
        { id: "0", label: "0 suka (Belum Disorot)" },
        { id: "1-100", label: "1–100 suka" },
        { id: "300", label: "≤ 300 suka" },
        { id: "semua", label: "Semua" }
      ], state.likes, "likes") + '</div>';
      html += pageFilterRow(state.pages);
      html += '<div class="gy-frow"><div class="gy-flabel">Sinopsis</div><div class="gy-chips"><button type="button" class="gy-chip gy-toggle' + (state.syn ? " on" : "") + '" id="pm-syn">Minimal sinopsis ≥ 500 karakter</button></div></div>';
      html += '<div class="gy-frow"><div class="gy-flabel">Urutkan</div>' + U.chipsHtml([
        { id: "sinopsis", label: "Sinopsis Terkaya" },
        { id: "underrated", label: "Paling Underrated" },
        { id: "halaman", label: "Halaman Terbanyak" },
        { id: "acak", label: "Acak" }
      ], state.sort, "sort") + '</div></div>';
      html += '<div class="gy-hero-actions"><button type="button" class="gy-refresh alt" id="pm-rand">↻ Acak Permata</button></div>';
      html += '<div id="pm-list"></div>';
      app.innerHTML = html;
      $("#pm-q").value = state.q;
      var sl = renderList($("#pm-list"), list, state.page, function (b, n) {
        var bits = ["Permata"];
        bits.push(b.likes ? C.fmt(b.likes) + " Suka" : "0 Suka");
        if (b.synLen >= 500) bits.push("Sinopsis Panjang");
        return { rank: n, gem: bits.join(" · ") };
      });
      state.page = sl.page;
      U.bindPager($("#pm-list"), function (p) { state.page = p; draw(); window.scrollTo(0, 0); });
      app.querySelectorAll("[data-likes]").forEach(function (btn) { btn.addEventListener("click", function () { state.likes = btn.getAttribute("data-likes"); state.page = 1; draw(); }); });
      app.querySelectorAll("[data-pages]").forEach(function (btn) { btn.addEventListener("click", function () { state.pages = btn.getAttribute("data-pages"); state.page = 1; draw(); }); });
      app.querySelectorAll("[data-sort]").forEach(function (btn) { btn.addEventListener("click", function () { state.sort = btn.getAttribute("data-sort"); state.page = 1; draw(); }); });
      on($("#pm-syn"), "click", function () { state.syn = !state.syn; state.page = 1; draw(); });
      on($("#pm-rand"), "click", function () { state.sort = "acak"; state.seed = Date.now(); state.page = 1; draw(); });
      on($("#pm-q"), "input", function (e) { state.q = e.target.value; state.page = 1; draw(); $("#pm-q").focus(); });
      on($("#pm-q-clear"), "click", function () { state.q = ""; state.page = 1; draw(); });
    }
    draw();
  }

  /* ---------- Shared catalog browser for CP / Profesi ---------- */
  function bootBrowser(kind) {
    var rules = kind === "cp" ? M.CP : M.PROF;
    var counts = M.countAll(CAT.books, rules);
    var state = { cat: rules[0].id, q: "", pages: "semua", sort: "sinopsis", page: 1, seed: Date.now() };
    function filtered() {
      var list = M.filterBy(CAT.books, rules, state.cat).filter(function (b) {
        return C.matchesPages(b, state.pages) && C.matchesQuery(b, state.q);
      });
      if (state.sort === "acak") return C.shuffle(list, state.seed);
      return U.sortBooks(list, state.sort);
    }
    function draw() {
      var items = rules.map(function (r) { return { id: r.id, label: r.label, count: counts[r.id] }; });
      var html = '<div class="gy-filters"><div class="gy-frow"><div class="gy-flabel">Pilih</div>' + U.chipsHtml(items, state.cat, "cat") + '</div>';
      html += pageFilterRow(state.pages);
      html += '<div class="gy-frow"><div class="gy-flabel">Urutkan</div>' + U.chipsHtml([
        { id: "sinopsis", label: "Sinopsis Terkaya" },
        { id: "suka", label: "Paling Populer" },
        { id: "halaman", label: "Halaman Terbanyak" },
        { id: "acak", label: "Acak" }
      ], state.sort, "sort") + '</div></div>';
      html += searchBox("br-q", "Cari judul, penulis, atau tautan 52shuku…");
      html += '<div id="br-list"></div>';
      app.innerHTML = html;
      $("#br-q").value = state.q;
      var list = filtered();
      var sl = renderList($("#br-list"), list, state.page);
      state.page = sl.page;
      U.bindPager($("#br-list"), function (p) { state.page = p; draw(); window.scrollTo(0, 0); });
      app.querySelectorAll("[data-cat]").forEach(function (btn) { btn.addEventListener("click", function () { state.cat = btn.getAttribute("data-cat"); state.page = 1; draw(); }); });
      app.querySelectorAll("[data-pages]").forEach(function (btn) { btn.addEventListener("click", function () { state.pages = btn.getAttribute("data-pages"); state.page = 1; draw(); }); });
      app.querySelectorAll("[data-sort]").forEach(function (btn) { btn.addEventListener("click", function () { state.sort = btn.getAttribute("data-sort"); if (state.sort === "acak") state.seed = Date.now(); state.page = 1; draw(); }); });
      on($("#br-q"), "input", function (e) { state.q = e.target.value; state.page = 1; draw(); $("#br-q").focus(); });
      on($("#br-q-clear"), "click", function () { state.q = ""; state.page = 1; draw(); });
    }
    draw();
  }

  /* ---------- Waktu luang ---------- */
  function bootWaktu() {
    var counts = { cepat: 0, semalam: 0, pekan: 0, maraton: 0 };
    CAT.books.forEach(function (b) { counts[C.timeBucket(b.pages)]++; });
    var state = { bucket: "cepat", q: "", genre: "", sort: "ringkas", page: 1, seed: Date.now() };
    var labels = {
      cepat: "Selingan Cepat (≤ 60 hal · ~1–2 jam)",
      semalam: "Tamat Semalam (61–120 hal · ~2–4 jam)",
      pekan: "Akhir Pekan (121–240 hal · ~4–8 jam)",
      maraton: "Maraton Libur Panjang (> 240 hal · 8+ jam)"
    };
    function filtered() {
      var list = CAT.books.filter(function (b) {
        if (C.timeBucket(b.pages) !== state.bucket) return false;
        if (state.genre && b.genre !== state.genre) return false;
        return C.matchesQuery(b, state.q);
      });
      if (state.sort === "acak") return C.shuffle(list, state.seed);
      if (state.sort === "suka") return U.sortBooks(list, "suka");
      return U.sortBooks(list, "ringkas");
    }
    function draw() {
      var html = '<div class="bm-times">';
      ["cepat","semalam","pekan","maraton"].forEach(function (id) {
        html += '<button type="button" class="bm-time' + (state.bucket === id ? " on" : "") + '" data-bucket="' + id + '"><b>' + labels[id] + '</b><span>Cocok untuk ritme bacamu hari ini</span><div class="cnt">' + C.fmt(counts[id]) + ' novel</div></button>';
      });
      html += '</div>';
      html += searchBox("wk-q", "Cari judul, penulis, atau tautan 52shuku…");
      html += '<div class="gy-filters"><div class="gy-frow"><div class="gy-flabel">Genre</div><select class="gy-select" id="wk-genre"><option value="">Semua genre</option>' +
        CAT.genres.map(function (g) { return '<option value="' + U.esc(g) + '"' + (state.genre === g ? " selected" : "") + '>' + U.esc(g) + '</option>'; }).join("") +
        '</select></div>';
      html += '<div class="gy-frow"><div class="gy-flabel">Urutkan</div>' + U.chipsHtml([
        { id: "ringkas", label: "Paling Ringkas" },
        { id: "suka", label: "Paling Populer" },
        { id: "acak", label: "Acak" }
      ], state.sort, "sort") + '</div></div>';
      html += '<div id="wk-list"></div>';
      app.innerHTML = html;
      $("#wk-q").value = state.q;
      var sl = renderList($("#wk-list"), filtered(), state.page, function (b, n) {
        return { rank: n, time: C.hoursLabel(b.pages) };
      });
      state.page = sl.page;
      U.bindPager($("#wk-list"), function (p) { state.page = p; draw(); window.scrollTo(0, 0); });
      app.querySelectorAll("[data-bucket]").forEach(function (btn) { btn.addEventListener("click", function () { state.bucket = btn.getAttribute("data-bucket"); state.page = 1; draw(); }); });
      app.querySelectorAll("[data-sort]").forEach(function (btn) { btn.addEventListener("click", function () { state.sort = btn.getAttribute("data-sort"); if (state.sort === "acak") state.seed = Date.now(); state.page = 1; draw(); }); });
      on($("#wk-genre"), "change", function (e) { state.genre = e.target.value; state.page = 1; draw(); });
      on($("#wk-q"), "input", function (e) { state.q = e.target.value; state.page = 1; draw(); $("#wk-q").focus(); });
      on($("#wk-q-clear"), "click", function () { state.q = ""; state.page = 1; draw(); });
    }
    draw();
  }

  /* ---------- Kuis ---------- */
  var QUIZ = [
    { q: "Kalau punya waktu luang, tempo cerita seperti apa yang paling kamu cari?", opts: [
      { id: "manis", label: "Manis dan hangat, bikin hati adem" },
      { id: "serius", label: "Serius, dalam, dan pelan-pelan mengena" },
      { id: "kocak", label: "Ringan, kocak, dan tidak melelahkan" },
      { id: "tegang", label: "Menegangkan, penuh teka-teki atau bahaya" }
    ]},
    { q: "Ragam latar mana yang paling ingin kamu masuki malam ini?", opts: [
      { id: "modern", label: "Kota modern dan kehidupan sehari-hari" },
      { id: "kuno", label: "Istana, kerajaan, atau era lama" },
      { id: "fantasi", label: "Kultivasi, siluman, atau dunia fantasi" },
      { id: "scifi", label: "Kiamat, antarbintang, atau masa depan" }
    ]},
    { q: "Dinamika pasangan mana yang paling membuatmu betah?", opts: [
      { id: "rival", label: "Rival yang pelan-pelan jadi cinta" },
      { id: "dingin", label: "Yang dingin bertemu yang ceria" },
      { id: "atasan", label: "Atasan dan bawahan" },
      { id: "mantan", label: "Mantan yang balikan" },
      { id: "kecil", label: "Teman masa kecil" }
    ]},
    { q: "Berapa panjang naskah yang terasa pas?", opts: [
      { id: "ringkas", label: "Ringkas, bisa tamat dalam sekali duduk" },
      { id: "sedang", label: "Sedang, cukup untuk satu atau dua malam" },
      { id: "tebal", label: "Tebal, biar bisa tenggelam lama" },
      { id: "bebas", label: "Bebas, yang penting ceritanya kena" }
    ]},
    { q: "Kamu lebih percaya judul yang sudah ramai, atau yang masih sepi?", opts: [
      { id: "populer", label: "Yang sudah banyak disukai pembaca" },
      { id: "sepi", label: "Permata sepi yang belum banyak disorot" },
      { id: "campur", label: "Campuran keduanya" }
    ]}
  ];
  var ARCH = {
    manis: { title: "Penjaga Hati yang Hangat", desc: "Kamu membaca untuk pulang. Cerita yang lembut, setia, dan pelan-pelan merawat hati biasanya paling lama tinggal di pikiranmu." },
    serius: { title: "Penyelam Riwayat yang Dalam", desc: "Kamu suka naskah yang berani diam sejenak. Konflik batin, pilihan sulit, dan rasa yang tumbuh pelan adalah rumahmu." },
    kocak: { title: "Pengumpul Tawa Ringan", desc: "Bacaan terbaikmu adalah yang membuat bahu turun. Kamu mencari kehangatan tanpa harus membawa pulang beban." },
    tegang: { title: "Pemburu Denyut Cerita", desc: "Kamu hidup di halaman yang membuat napas tertahan. Misteri, bahaya, dan pertanyaan yang belum terjawab membuatmu terus membaca." }
  };

  function bootKuis() {
    var state = { step: 0, ans: [], seed: Date.now(), recs: [] };
    function scoreBook(b) {
      var s = 0;
      var a = state.ans;
      if (a[0] === "manis" && (b.tagSet.has("Romantis Manis") || b.blob.indexOf("manis") >= 0)) s += 5;
      if (a[0] === "serius" && (b.tagSet.has("Drama Serius") || b.tagSet.has("Cinta Penuh Derita"))) s += 5;
      if (a[0] === "kocak" && (b.tagSet.has("Kocak") || b.tagSet.has("Komedi") || b.tagSet.has("Ringan"))) s += 5;
      if (a[0] === "tegang" && (b.tagSet.has("Misteri / Detektif") || b.tagSet.has("Horor & Supranatural") || b.tagSet.has("Kiamat") || b.tagSet.has("Menegangkan"))) s += 5;
      if (a[1] === "modern" && M.matchRule(b, M.ERA[7])) s += 5;
      if (a[1] === "kuno" && (M.matchRule(b, M.ERA[0]) || M.matchRule(b, M.ERA[1]))) s += 5;
      if (a[1] === "fantasi" && M.matchRule(b, M.ERA[5])) s += 5;
      if (a[1] === "scifi" && (M.matchRule(b, M.ERA[4]) || M.matchRule(b, M.ERA[6]))) s += 5;
      var cpMap = { rival: "rival", dingin: "dingin", atasan: "atasan", mantan: "mantan", kecil: "kecil" };
      if (a[2] && cpMap[a[2]]) {
        var rule = M.CP.filter(function (r) { return r.id === cpMap[a[2]]; })[0];
        if (rule && M.matchRule(b, rule)) s += 6;
      }
      if (a[3] === "ringkas" && b.pages <= 100) s += 4;
      if (a[3] === "sedang" && b.pages >= 101 && b.pages <= 250) s += 4;
      if (a[3] === "tebal" && b.pages > 250) s += 4;
      if (a[3] === "bebas") s += 1;
      if (a[4] === "populer") s += Math.min(6, Math.log10((b.likes || 0) + 1) * 2);
      if (a[4] === "sepi") s += b.likes === 0 ? 6 : Math.max(0, 3 - Math.log10(b.likes + 1));
      if (a[4] === "campur") s += 2;
      s += Math.min(3, b.synLen / 1500);
      return s;
    }
    function buildRecs() {
      var ranked = CAT.books.map(function (b) { return { b: b, s: scoreBook(b) }; });
      ranked.sort(function (x, y) { return y.s - x.s || y.b.synLen - x.b.synLen; });
      var top = ranked.slice(0, 180).map(function (x) { return x.b; });
      state.recs = C.shuffle(top, state.seed).slice(0, 50);
    }
    function draw() {
      if (state.step < QUIZ.length) {
        var q = QUIZ[state.step];
        var html = '<div class="bm-progress"><i style="width:' + ((state.step) / QUIZ.length * 100) + '%"></i></div>';
        html += '<div class="gy-count">Pertanyaan ' + (state.step + 1) + ' dari ' + QUIZ.length + '</div>';
        html += '<div class="bm-q">' + q.q + '</div>';
        q.opts.forEach(function (op) {
          html += '<button type="button" class="bm-opt" data-ans="' + op.id + '">' + op.label + '</button>';
        });
        if (state.step > 0) html += '<button type="button" class="gy-refresh alt" id="qz-back">← Kembali</button>';
        app.innerHTML = html;
        app.querySelectorAll("[data-ans]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            state.ans[state.step] = btn.getAttribute("data-ans");
            state.step++;
            if (state.step === QUIZ.length) { state.seed = Date.now(); buildRecs(); }
            draw();
          });
        });
        on($("#qz-back"), "click", function () { state.step--; draw(); });
        return;
      }
      var arch = ARCH[state.ans[0]] || ARCH.manis;
      var html = '<div class="bm-progress"><i style="width:100%"></i></div>';
      html += '<div class="bm-arch"><h2>' + arch.title + '</h2><p>' + arch.desc + '</p></div>';
      html += '<div class="gy-hero-actions"><button type="button" class="gy-refresh" id="qz-again">↻ Ulangi Kuis</button>';
      html += '<button type="button" class="gy-refresh alt" id="qz-reshuf">↻ Acak 50 Cocok Lain</button></div>';
      html += '<h2 class="gy-sec-title">50 novel yang paling dekat dengan seleramu</h2><div class="gy-grid">';
      state.recs.forEach(function (b, i) { html += U.cardHtml(b, { rank: i + 1 }); });
      html += '</div>';
      app.innerHTML = html;
      U.bindCards(app);
      on($("#qz-again"), "click", function () { state.step = 0; state.ans = []; state.recs = []; draw(); });
      on($("#qz-reshuf"), "click", function () { state.seed = Date.now(); buildRecs(); draw(); });
    }
    draw();
  }

  /* ---------- Tukar Selera ---------- */
  function bootTukar() {
    var QUICK = [
      { id: "g:Modern", label: "Modern", kind: "genre", value: "Modern" },
      { id: "e:istana", label: "Istana Kuno", kind: "era", value: "istana" },
      { id: "e:kampus", label: "Kampus", kind: "era", value: "kampus" },
      { id: "e:hiburan", label: "Dunia Hiburan", kind: "era", value: "hiburan" },
      { id: "e:xianxia", label: "Xianxia", kind: "era", value: "xianxia" },
      { id: "e:scifi", label: "Sci-Fi", kind: "era", value: "scifi" },
      { id: "t:Romantis Manis", label: "Romantis Manis", kind: "trope", value: "Romantis Manis" },
      { id: "t:CEO / Dunia Kerja", label: "CEO / Dunia Kerja", kind: "trope", value: "CEO / Dunia Kerja" }
    ];
    var state = { picks: [], q: "", page: 1, seed: Date.now(), comboOpen: false, comboQ: "" };

    function bookMatchesPick(b, p) {
      if (p.kind === "genre") return b.genre === p.value;
      if (p.kind === "trope") return b.tagSet.has(p.value);
      if (p.kind === "era") {
        var era = M.ERA.filter(function (e) { return e.id === p.value; })[0];
        return era ? M.matchRule(b, era) : false;
      }
      return false;
    }
    function oppositeBoost(b) {
      var boost = 0;
      state.picks.forEach(function (p) {
        var key = p.kind === "era" ? p.value : (p.value === "Modern" ? "modern" : "");
        var opp = M.OPPOSITE[key] || [];
        opp.forEach(function (oid) {
          var era = M.ERA.filter(function (e) { return e.id === oid; })[0];
          if (era && M.matchRule(b, era)) boost += 4;
        });
        if (p.kind === "trope") {
          if (!b.tagSet.has(p.value)) boost += 1;
        }
      });
      return boost;
    }
    function results() {
      if (!state.picks.length) return [];
      var list = CAT.books.filter(function (b) {
        for (var i = 0; i < state.picks.length; i++) if (bookMatchesPick(b, state.picks[i])) return false;
        return b.synLen >= 500;
      });
      list = list.map(function (b) { return { b: b, s: oppositeBoost(b) + b.synLen / 800 + (b.likes ? 0 : 1) }; });
      list.sort(function (x, y) { return y.s - x.s; });
      var top = list.slice(0, 250).map(function (x) { return x.b; });
      return C.shuffle(top, state.seed);
    }
    function togglePick(p) {
      var i = state.picks.findIndex(function (x) { return x.id === p.id; });
      if (i >= 0) state.picks.splice(i, 1);
      else {
        if (state.picks.length >= 2) state.picks.shift();
        state.picks.push(p);
      }
      state.page = 1;
      state.seed = Date.now();
      draw();
    }
    function draw() {
      var html = '<div class="gy-panel"><h2>Zona nyamanmu</h2><p class="gy-help">Pilih 1–2 genre, era, atau trope yang biasa kamu baca. Maksimal dua pilihan.</p>';
      html += U.chipsHtml(QUICK, state.picks.map(function (p) { return p.id; }), "quick");
      html += '<div class="gy-combo' + (state.comboOpen ? " open" : "") + '" id="tk-combo">';
      html += '<button type="button" class="gy-combo-trigger' + (state.picks.length ? " on" : "") + '" id="tk-combo-btn"><span class="lbl">Cari di 933 trope…</span><span class="chev">▾</span></button>';
      if (state.comboOpen) {
        html += '<div class="gy-combo-menu"><input class="gy-combo-search" id="tk-combo-q" placeholder="Ketik nama trope…" value="' + U.esc(state.comboQ) + '"><div class="gy-combo-list" id="tk-combo-list"></div></div>';
      }
      html += '</div>';
      if (state.picks.length) {
        html += '<div class="gy-picked">' + state.picks.map(function (p) { return '<span class="gy-chip on">' + U.esc(p.label) + '</span>'; }).join("") + '</div>';
      }
      html += '</div>';
      if (!state.picks.length) {
        html += '<div class="gy-empty">Pilih dulu selera biasamu. Setelah itu, rak ini akan menyingkirkan zona nyaman dan menyodorkan kejutan.</div>';
        app.innerHTML = html;
      } else {
        var names = state.picks.map(function (p) { return p.label; }).join(" + ");
        html += '<div class="gy-sumbar"><b>Tukar selera: keluar dari ' + U.esc(names) + '</b><span>Semua novel yang cocok dengan pilihanmu disingkirkan. Yang tersisa adalah bacaan bersinopsis kaya dari genre dan trope seberang.</span></div>';
        html += '<div class="gy-hero-actions"><button type="button" class="gy-refresh alt" id="tk-rand">↻ Acak Kejutan Lain</button></div>';
        html += '<div id="tk-list"></div>';
        app.innerHTML = html;
        var sl = renderList($("#tk-list"), results(), state.page);
        state.page = sl.page;
        U.bindPager($("#tk-list"), function (p) { state.page = p; draw(); window.scrollTo(0, 0); });
        on($("#tk-rand"), "click", function () { state.seed = Date.now(); state.page = 1; draw(); });
      }
      app.querySelectorAll("[data-quick]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-quick");
          var p = QUICK.filter(function (x) { return x.id === id; })[0];
          togglePick(p);
        });
      });
      on($("#tk-combo-btn"), "click", function () { state.comboOpen = !state.comboOpen; draw(); });
      if (state.comboOpen) {
        var listEl = $("#tk-combo-list");
        var q = (state.comboQ || "").toLowerCase();
        var rows = [];
        for (var i = 0; i < CAT.tags.length; i++) {
          if (q && CAT.tags[i].toLowerCase().indexOf(q) < 0) continue;
          rows.push(i);
          if (rows.length >= 80) break;
        }
        if (!rows.length) listEl.innerHTML = '<div class="gy-combo-empty">Tidak ada trope yang cocok.</div>';
        else {
          listEl.innerHTML = rows.map(function (i) {
            var t = CAT.tags[i];
            var onp = state.picks.some(function (p) { return p.kind === "trope" && p.value === t; });
            return '<button type="button" class="gy-combo-item' + (onp ? " on" : "") + '" data-trope="' + U.esc(t) + '"><span class="mark">' + (onp ? "✓" : "") + '</span><span class="name">' + U.esc(t) + '</span><span class="cnt">' + C.fmt(CAT.tagCounts[i]) + '</span></button>';
          }).join("");
          listEl.querySelectorAll("[data-trope]").forEach(function (btn) {
            btn.addEventListener("click", function () {
              var t = btn.getAttribute("data-trope");
              togglePick({ id: "t:" + t, label: t, kind: "trope", value: t });
            });
          });
        }
        on($("#tk-combo-q"), "input", function (e) { state.comboQ = e.target.value; draw(); $("#tk-combo-q").focus(); var el = $("#tk-combo-q"); if (el) { el.selectionStart = el.selectionEnd = el.value.length; } });
      }
    }
    draw();
  }

  C.loadCatalog({ needSyn: true }).then(function (cat) {
    CAT = cat;
    if (PAGE === "arena") bootArena();
    else if (PAGE === "kencan") bootKencan();
    else if (PAGE === "permata") bootPermata();
    else if (PAGE === "cp") bootBrowser("cp");
    else if (PAGE === "profesi") bootBrowser("profesi");
    else if (PAGE === "waktu") bootWaktu();
    else if (PAGE === "kuis") bootKuis();
    else if (PAGE === "tukar") bootTukar();
    else app.innerHTML = '<div class="gy-alert">Rak tidak dikenali.</div>';
  }).catch(function (err) {
    app.innerHTML = '<div class="gy-alert">Katalog gagal dimuat: ' + U.esc(err.message || String(err)) + '</div>';
  });
})();
