/* Rak 14–18: Peta Koneksi Trope, Rantai Estafet, Anti-Klise, Radar Ritme, Satu Premis Banyak Versi. */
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

  function copyPlain(text, btn, idle) {
    function done(ok) {
      if (!btn) return;
      btn.textContent = ok ? "✓ Tersalin" : "Gagal menyalin";
      btn.classList.toggle("done", !!ok);
      clearTimeout(btn.__t);
      btn.__t = setTimeout(function () {
        btn.textContent = idle;
        btn.classList.remove("done");
      }, 1500);
    }
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;border:0";
      document.body.appendChild(ta);
      var ok = false;
      try { ta.select(); ok = document.execCommand("copy"); } catch (e) { ok = false; }
      ta.remove();
      done(ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
    } else fallback();
  }

  function eraOf(book) {
    for (var i = 0; i < M.ERA.length; i++) {
      if (M.matchRule(book, M.ERA[i])) return M.ERA[i];
    }
    return null;
  }

  function flavorOf(book) {
    if (M.matchRule(book, M.ERA[0]) || M.matchRule(book, M.ERA[1])) return { id: "kuno", label: "Sejarah / kuno" };
    if (M.matchRule(book, M.ERA[5])) return { id: "fantasi", label: "Fantasi / kultivasi" };
    if (M.matchRule(book, M.ERA[4]) || M.matchRule(book, M.ERA[6]) || book.tagSet.has("ABO")) return { id: "unik", label: "Kiamat / sci-fi / unik" };
    if (M.matchRule(book, M.ERA[7]) || book.tagSet.has("Modern") || book.genre === "Modern" || book.genre === "Romansa Modern") {
      return { id: "modern", label: "Modern" };
    }
    if (M.matchRule(book, M.ERA[2])) return { id: "kampus", label: "Kampus / muda" };
    if (M.matchRule(book, M.ERA[3])) return { id: "hiburan", label: "Dunia hiburan" };
    return { id: "lain", label: book.genre || "Gaya lain" };
  }

  function moodOf(book) {
    var light = hasTag(book, ["Romantis Manis", "Ringan", "Kocak", "Komedi", "Kehidupan Sehari-hari", "Cepat Lewat"]);
    var heavy = hasTag(book, ["Drama Serius", "Cinta Penuh Derita", "Kisah Penuh Derita", "Tragedi", "Horor & Supranatural", "Misteri / Detektif", "Kiamat"]);
    if (light && !heavy) return "ringan";
    if (heavy && !light) return "berat";
    if (light && heavy) return "campur";
    return "netral";
  }

  /* ---------- Rak 14 · Peta Koneksi Trope ---------- */
  function bootKoneksi() {
    var booksByTag = {};
    var pairCount = {};
    var rarePairs = [];
    CAT.tags.forEach(function (t) { booksByTag[t] = []; });
    CAT.books.forEach(function (b) {
      var tl = (b.tags || []).slice().sort();
      for (var i = 0; i < tl.length; i++) {
        if (!booksByTag[tl[i]]) booksByTag[tl[i]] = [];
        booksByTag[tl[i]].push(b);
        for (var j = i + 1; j < tl.length; j++) {
          var key = tl[i] + "\t" + tl[j];
          pairCount[key] = (pairCount[key] || 0) + 1;
        }
      }
    });
    Object.keys(pairCount).forEach(function (key) {
      var n = pairCount[key];
      if (n >= 1 && n <= 5) {
        var parts = key.split("\t");
        rarePairs.push({ a: parts[0], b: parts[1], n: n });
      }
    });

    function pairKey(a, b) { return a < b ? a + "\t" + b : b + "\t" + a; }
    function coCount(a, b) { return pairCount[pairKey(a, b)] || 0; }

    var popular = CAT.tags.map(function (t, i) { return { t: t, c: CAT.tagCounts[i] || 0 }; });
    popular.sort(function (x, y) { return y.c - x.c; });
    var chips = popular.slice(0, 10).map(function (r) { return { id: r.t, label: r.t, count: r.c }; });

    var state = {
      trope: popular[0] ? popular[0].t : "",
      mode: "populer",
      comboOpen: false,
      comboQ: "",
      pair: "",
      sort: "suka",
      page: 1,
      seed: Date.now(),
      pairPage: 1
    };

    function holders(trope) { return booksByTag[trope] || []; }

    function partners(trope) {
      var map = {};
      holders(trope).forEach(function (b) {
        (b.tags || []).forEach(function (t) {
          if (t !== trope) map[t] = (map[t] || 0) + 1;
        });
      });
      return Object.keys(map).map(function (t) {
        var n = map[t];
        var base = holders(trope).length || 1;
        return { t: t, n: n, pct: (n / base) * 100 };
      });
    }

    function popularPartners(trope) {
      return partners(trope).sort(function (x, y) { return y.n - x.n || x.t.localeCompare(y.t, "id"); });
    }
    function rarePartners(trope) {
      return partners(trope).filter(function (r) { return r.n >= 1 && r.n <= 5; })
        .sort(function (x, y) { return x.n - y.n || x.t.localeCompare(y.t, "id"); });
    }

    function pairBooks() {
      if (!state.trope || !state.pair) return [];
      var list = holders(state.trope).filter(function (b) { return b.tagSet.has(state.pair); });
      if (state.sort === "acak") return C.shuffle(list, state.seed);
      return U.sortBooks(list, state.sort);
    }

    function setTrope(t) {
      state.trope = t;
      state.pair = "";
      state.page = 1;
      state.pairPage = 1;
      state.comboOpen = false;
      draw();
    }

    function drawCombo() {
      var html = '<div class="gy-combo' + (state.comboOpen ? " open" : "") + '" id="kk-combo">';
      html += '<button type="button" class="gy-combo-trigger' + (state.trope ? " on" : "") + '" id="kk-combo-btn"><span class="lbl">' +
        (state.trope ? U.esc(state.trope) : "Cari di 933 trope…") + '</span><span class="chev">▾</span></button>';
      if (state.comboOpen) {
        html += '<div class="gy-combo-menu"><input class="gy-combo-search" id="kk-combo-q" placeholder="Ketik nama trope…" value="' + U.esc(state.comboQ) + '"><div class="gy-combo-list" id="kk-combo-list"></div></div>';
      }
      html += '</div>';
      return html;
    }

    function fillCombo() {
      var listEl = $("#kk-combo-list");
      if (!listEl) return;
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
          var onp = state.trope === t;
          return '<button type="button" class="gy-combo-item' + (onp ? " on" : "") + '" data-trope="' + U.esc(t) + '"><span class="mark">' + (onp ? "✓" : "") + '</span><span class="name">' + U.esc(t) + '</span><span class="cnt">' + C.fmt(CAT.tagCounts[i]) + '</span></button>';
        }).join("");
        listEl.querySelectorAll("[data-trope]").forEach(function (btn) {
          btn.addEventListener("click", function () { setTrope(btn.getAttribute("data-trope")); });
        });
      }
    }

    function draw() {
      var html = '<div class="gy-panel"><h2>Pilih trope utama</h2>';
      html += '<p class="gy-help">Cari salah satu dari 933 trope, ketuk chip populer, atau biarkan rak memilih secara acak. Semua hitungan diambil dari kemunculan bersama di katalog.</p>';
      html += drawCombo();
      html += '<div class="gy-frow" style="margin-top:8px"><div class="gy-flabel">Populer</div>' + U.chipsHtml(chips, state.trope, "chip") + '</div>';
      html += '<div class="gy-hero-actions"><button type="button" class="gy-refresh alt" id="kk-rand">↻ Trope Acak</button></div></div>';

      if (!state.trope) {
        html += '<div class="gy-empty">Pilih satu trope utama untuk membuka peta koneksinya.</div>';
        app.innerHTML = html;
        bindKoneksi();
        return;
      }

      var holdN = holders(state.trope).length;
      var pop = popularPartners(state.trope);
      var rare = rarePartners(state.trope);
      html += '<div class="gy-sumbar"><b>' + U.esc(state.trope) + '</b><span>' + C.fmt(holdN) + ' novel memakai trope ini · ' +
        C.fmt(pop.length) + ' pasangan tercatat · ' + C.fmt(rare.length) + ' kombinasi langka (1–5 novel)</span></div>';
      html += '<div class="bm-tabs">';
      html += '<button type="button" class="bm-tab' + (state.mode === "populer" ? " on" : "") + '" data-mode="populer">Pasangan Populer<span>Trope yang paling sering muncul bareng</span></button>';
      html += '<button type="button" class="bm-tab' + (state.mode === "langka" ? " on" : "") + '" data-mode="langka">Kombinasi Langka (1–5 novel)<span>Pasangan super langka di seluruh katalog</span></button>';
      html += '</div>';
      if (state.mode === "langka") {
        html += '<div class="gy-hero-actions"><button type="button" class="gy-refresh" id="kk-rand-rare">↻ Acak Kombinasi Langka</button></div>';
      }

      var rows = state.mode === "langka" ? rare : pop;
      var slp = pageSlice(rows, state.pairPage);
      state.pairPage = slp.page;
      if (!rows.length) {
        html += '<div class="gy-empty">Belum ada pasangan untuk mode ini. Coba trope lain atau ganti tab.</div>';
      } else {
        html += '<div class="gy-count">Menampilkan ' + C.fmt(slp.start + 1) + '–' + C.fmt(slp.start + slp.items.length) + ' dari ' + C.fmt(rows.length) + ' pasangan</div>';
        html += '<div id="kk-pair-pager">' + U.pagerHtml(slp.page, slp.pages) + '</div>';
        html += '<div class="bm-pairs" id="kk-pairs">';
        var maxN = rows[0].n || 1;
        slp.items.forEach(function (r) {
          var pct = r.pct.toFixed(1).replace(".", ",");
          html += '<button type="button" class="bm-pair' + (state.pair === r.t ? " on" : "") + '" data-pair="' + U.esc(r.t) + '">';
          html += '<div><div class="nm">' + U.esc(r.t) + '</div><div class="meta">' + C.fmt(r.n) + ' novel bersama · ' + pct + '% dari novel bertrope utama</div></div>';
          html += '<div class="bm-pair-bar"><i style="width:' + Math.max(6, Math.round(r.n / maxN * 100)) + '%"></i></div>';
          html += '<div class="pc">' + pct + '%</div></button>';
        });
        html += '</div>';
        html += '<div id="kk-pair-pager-b">' + U.pagerHtml(slp.page, slp.pages) + '</div>';
      }

      if (state.pair) {
        var nBoth = coCount(state.trope, state.pair);
        html += '<div class="gy-sumbar"><b>' + U.esc(state.trope) + ' + ' + U.esc(state.pair) + '</b><span>' +
          C.fmt(nBoth) + ' novel memiliki kedua trope ini. Sinopsis ditampilkan utuh.</span></div>';
        html += '<div class="gy-filters"><div class="gy-frow"><div class="gy-flabel">Urutkan</div>' + U.chipsHtml([
          { id: "suka", label: "Suka terbanyak" },
          { id: "ringkas", label: "Halaman terpendek" },
          { id: "halaman", label: "Halaman terpanjang" },
          { id: "sinopsis", label: "Sinopsis terkaya" },
          { id: "acak", label: "Acak" }
        ], state.sort, "sort") + '</div></div>';
        html += '<div id="kk-list"></div>';
      } else {
        html += '<div class="gy-empty">Ketuk salah satu pasangan trope untuk membuka semua novel yang memuat keduanya.</div>';
      }

      app.innerHTML = html;
      if (state.pair) {
        var sl = renderList($("#kk-list"), pairBooks(), state.page, function (b, n) {
          return { rank: n, gem: "Dua trope · " + state.trope + " + " + state.pair };
        });
        state.page = sl.page;
        U.bindPager($("#kk-list"), function (p) { state.page = p; draw(); window.scrollTo(0, 0); });
      }
      function onPairPage(p) { state.pairPage = p; draw(); window.scrollTo(0, 0); }
      if ($("#kk-pair-pager")) U.bindPager($("#kk-pair-pager"), onPairPage);
      if ($("#kk-pair-pager-b")) U.bindPager($("#kk-pair-pager-b"), onPairPage);
      bindKoneksi();
      fillCombo();
    }

    function bindKoneksi() {
      on($("#kk-combo-btn"), "click", function () { state.comboOpen = !state.comboOpen; draw(); });
      on($("#kk-combo-q"), "input", function (e) {
        state.comboQ = e.target.value;
        fillCombo();
      });
      app.querySelectorAll("[data-chip]").forEach(function (btn) {
        btn.addEventListener("click", function () { setTrope(btn.getAttribute("data-chip")); });
      });
      app.querySelectorAll("[data-mode]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.mode = btn.getAttribute("data-mode");
          state.pairPage = 1;
          state.pair = "";
          state.page = 1;
          draw();
        });
      });
      app.querySelectorAll("[data-pair]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.pair = btn.getAttribute("data-pair");
          state.page = 1;
          draw();
          var list = document.getElementById("kk-list");
          if (list) list.scrollIntoView({ behavior: "smooth", block: "start" });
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
      on($("#kk-rand"), "click", function () {
        var pick = CAT.tags[Math.floor(Math.random() * CAT.tags.length)];
        setTrope(pick);
      });
      on($("#kk-rand-rare"), "click", function () {
        if (!rarePairs.length) return;
        var row = rarePairs[Math.floor(Math.random() * rarePairs.length)];
        state.mode = "langka";
        state.trope = Math.random() < 0.5 ? row.a : row.b;
        state.pair = state.trope === row.a ? row.b : row.a;
        state.page = 1;
        state.pairPage = 1;
        draw();
        var list = document.getElementById("kk-list");
        if (list) list.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
    draw();
  }

  /* ---------- Rak 15 · Rantai Estafet ---------- */
  function bootEstafet() {
    var byAuthor = {};
    CAT.books.forEach(function (b) {
      var name = b.author || "Tidak tercatat";
      if (!byAuthor[name]) byAuthor[name] = [];
      byAuthor[name].push(b);
    });

    var state = {
      q: "",
      trail: [],
      path: "",
      seed: Date.now()
    };

    function current() { return state.trail.length ? state.trail[state.trail.length - 1].book : null; }
    function usedIds() {
      var s = {};
      state.trail.forEach(function (step) { s[step.book.id] = 1; });
      return s;
    }

    function candidates(book, pathId) {
      var used = usedIds();
      var out = [];
      if (pathId === "penulis") {
        (byAuthor[book.author] || []).forEach(function (b) {
          if (b.id !== book.id && !used[b.id] && book.author && book.author !== "Tidak tercatat") out.push(b);
        });
      } else if (pathId === "trope") {
        CAT.books.forEach(function (b) {
          if (b.id === book.id || used[b.id]) return;
          var n = 0;
          book.tags.forEach(function (t) { if (b.tagSet.has(t)) n++; });
          if (n >= 2) out.push({ b: b, n: n });
        });
        out.sort(function (x, y) { return y.n - x.n || y.b.likes - x.b.likes; });
        return out.map(function (r) { return r.b; });
      } else if (pathId === "latar") {
        var era = eraOf(book);
        var mood = moodOf(book);
        CAT.books.forEach(function (b) {
          if (b.id === book.id || used[b.id]) return;
          var sameEra = era ? M.matchRule(b, era) : (b.genre && b.genre === book.genre);
          if (!sameEra) return;
          var shared = 0;
          book.tags.forEach(function (t) { if (b.tagSet.has(t)) shared++; });
          var styleDiff = (b.genre && book.genre && b.genre !== book.genre) || moodOf(b) !== mood || shared <= 1;
          if (styleDiff) out.push(b);
        });
      } else if (pathId === "panjang") {
        var pages = book.pages || 0;
        var mood2 = moodOf(book);
        CAT.books.forEach(function (b) {
          if (b.id === book.id || used[b.id]) return;
          if (!pages || !b.pages) return;
          var ratio = b.pages / pages;
          if (ratio < 0.75 || ratio > 1.25) return;
          if (moodOf(b) !== mood2 && mood2 !== "netral") return;
          out.push(b);
        });
      }
      return out;
    }

    function pathDefs(book) {
      var defs = [
        { id: "penulis", label: "Penulis Sama", desc: "Karya lain dari pena yang sama, jika penulisnya tercatat." },
        { id: "trope", label: "Berbagi Trope Terbanyak", desc: "Novel lain yang berbagi minimal 2 trope identik." },
        { id: "latar", label: "Latar/Tema Sama tapi Gaya Beda", desc: "Ragam latar serupa, tetapi genre atau nuansa olahannya berbeda." },
        { id: "panjang", label: "Panjang & Nuansa Serupa", desc: "Jumlah halaman berdekatan dan suasana cerita yang sejenis." }
      ];
      return defs.map(function (d) {
        d.count = candidates(book, d.id).length;
        return d;
      }).filter(function (d) { return d.id !== "penulis" || d.count > 0; });
    }

    function startBook(book, how) {
      state.trail = [{ book: book, how: how || "Titik mulai" }];
      state.path = "";
      state.q = "";
      draw();
    }

    function jumpTo(book, how) {
      state.trail.push({ book: book, how: how });
      state.path = "";
      draw();
      window.scrollTo(0, 0);
    }

    function routeText() {
      return state.trail.map(function (step, i) {
        return (i + 1) + ". " + step.book.title + " — " + step.book.author + " (" + step.how + ")";
      }).join("\n");
    }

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

    function draw() {
      var html = "";
      if (state.trail.length) {
        html += '<div class="gy-panel"><h2>Jejak Estafet</h2>';
        html += '<p class="gy-help">Ketuk nomor untuk mundur ke langkah itu. Kamu juga bisa mengulang dari awal atau menyalin ringkasan rute.</p>';
        html += '<div class="bm-trail">';
        state.trail.forEach(function (step, i) {
          html += '<button type="button" class="bm-trail-step' + (i === state.trail.length - 1 ? " on" : "") + '" data-step="' + i + '">' +
            (i + 1) + ". " + U.esc(step.book.title) + '</button>';
        });
        html += '</div>';
        html += '<div class="gy-hero-actions">';
        html += '<button type="button" class="gy-refresh alt" id="es-replay">↻ Ulangi dari awal</button>';
        html += '<button type="button" class="gy-refresh alt" id="es-copy">Salin ringkasan rute</button>';
        html += '<button type="button" class="gy-refresh" id="es-new">Mulai rantai baru</button>';
        html += '</div></div>';
      }

      if (!state.trail.length) {
        html += '<div class="gy-panel"><h2>Pilih novel pembuka</h2>';
        html += '<p class="gy-help">Cari judul, atau biarkan rak memilih satu novel secara acak dari 10.600 koleksi.</p>';
        html += searchBox("es-q", "Cari judul novel…", "Cari judul");
        html += '<div class="gy-hero-actions"><button type="button" class="gy-refresh" id="es-rand">↻ Mulai Acak</button></div>';
        html += '<div id="es-hits"></div></div>';
        app.innerHTML = html;
        $("#es-q").value = state.q;
        var hits = searchHits();
        var box = $("#es-hits");
        if (state.q.trim()) {
          if (!hits.length) box.innerHTML = '<div class="gy-empty">Tidak ada judul yang cocok. Coba kata lain atau mulai acak.</div>';
          else {
            box.innerHTML = '<div class="bm-hits">' + hits.map(function (b) {
              return '<button type="button" class="bm-hitbtn" data-start="' + U.esc(b.id) + '">' + U.esc(b.title) +
                '<span>' + U.esc(b.author) + " · " + C.fmt(b.pages) + " halaman</span></button>";
            }).join("") + '</div>';
          }
        }
        bindEstafet();
        return;
      }

      var book = current();
      html += '<div class="gy-sumbar"><b>Novel aktif · langkah ' + state.trail.length + '</b><span>' +
        U.esc(state.trail[state.trail.length - 1].how) + '. Pilih salah satu jalur lompatan di bawah.</span></div>';
      html += U.cardHtml(book, { rank: state.trail.length, gem: "Langkah " + state.trail.length });
      var paths = pathDefs(book);
      html += '<h2 class="gy-sec-title">Jalur lompatan</h2><div class="bm-paths">';
      paths.forEach(function (p) {
        html += '<button type="button" class="bm-path' + (state.path === p.id ? " on" : "") + '" data-path="' + p.id + '"><b>' +
          U.esc(p.label) + '</b><span>' + U.esc(p.desc) + '</span><div class="cnt">' + C.fmt(p.count) + ' kandidat</div></button>';
      });
      html += '</div>';
      if (state.path) {
        var list = candidates(book, state.path).slice(0, 12);
        var label = (paths.filter(function (p) { return p.id === state.path; })[0] || {}).label || "Jalur";
        html += '<h2 class="gy-sec-title">Kandidat · ' + U.esc(label) + '</h2>';
        if (!list.length) html += '<div class="gy-empty">Jalur ini sedang kosong. Pilih jalur lain.</div>';
        else {
          html += '<div class="gy-grid">';
          list.forEach(function (b, i) {
            html += U.cardHtml(b, { rank: i + 1, pickLabel: "Lompat ke Novel Ini", gem: label });
          });
          html += '</div>';
        }
      }
      app.innerHTML = html;
      U.bindCards(app);
      bindEstafet();
    }

    function bindEstafet() {
      on($("#es-q"), "input", function (e) { state.q = e.target.value; draw(); $("#es-q").focus(); var el = $("#es-q"); if (el) el.selectionStart = el.selectionEnd = el.value.length; });
      on($("#es-q-clear"), "click", function () { state.q = ""; draw(); });
      on($("#es-rand"), "click", function () {
        var pick = CAT.books[Math.floor(Math.random() * CAT.books.length)];
        startBook(pick, "Mulai acak");
      });
      app.querySelectorAll("[data-start]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-start");
          var book = CAT.books.filter(function (b) { return b.id === id; })[0];
          if (book) startBook(book, "Dipilih dari pencarian");
        });
      });
      app.querySelectorAll("[data-step]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var i = Number(btn.getAttribute("data-step"));
          state.trail = state.trail.slice(0, i + 1);
          state.path = "";
          draw();
        });
      });
      app.querySelectorAll("[data-path]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.path = btn.getAttribute("data-path");
          draw();
        });
      });
      app.querySelectorAll("[data-pick]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-pick");
          var book = CAT.books.filter(function (b) { return b.id === id; })[0];
          var label = state.path === "penulis" ? "Penulis Sama" :
            state.path === "trope" ? "Berbagi Trope Terbanyak" :
            state.path === "latar" ? "Latar/Tema Sama tapi Gaya Beda" : "Panjang & Nuansa Serupa";
          if (book) jumpTo(book, label);
        });
      });
      on($("#es-replay"), "click", function () {
        if (!state.trail.length) return;
        state.trail = [state.trail[0]];
        state.path = "";
        draw();
      });
      on($("#es-copy"), "click", function () { copyPlain(routeText(), $("#es-copy"), "Salin ringkasan rute"); });
      on($("#es-new"), "click", function () { state.trail = []; state.path = ""; state.q = ""; draw(); });
    }
    draw();
  }

  /* ---------- Rak 16 · Koleksi Anti-Klise ---------- */
  var HEAVY_DRAMA = ["Drama Serius", "Cinta Penuh Derita", "Kisah Penuh Derita", "Tragedi", "Akhir Tragis", "Menegangkan", "Thriller Psikologis", "Melodrama"];
  var LIGHT_TAGS = ["Romantis Manis", "Ringan", "Kocak", "Komedi", "Kehidupan Sehari-hari", "Cepat Lewat"];

  function setIstana(b) {
    return hasTag(b, ["Kuno / Kerajaan", "Putri", "Kaisar", "Kaisar perempuan", "Putri Sulung", "Bangsawan", "Novel Kuno", "Kuno Dunia Alternatif"]) ||
      hasGenre(b, ["Istana & Kerajaan", "Sejarah", "Historical / Istana", "Istana", "Kerajaan", "Putri & Bangsawan", "Kuno", "Sejarah & Istana"]) ||
      synHas(b, ["istana", "kaisar", "kerajaan", "dinasti", "permaisuri"]);
  }
  function setMinguo(b) {
    return hasTag(b, ["Era Republik Tiongkok", "Era republik"]) || synHas(b, ["minguo", "era republik", "masa republik"]);
  }
  function setKampus(b) {
    return M.matchRule(b, M.ERA[2]);
  }
  function setHiburan(b) {
    return hasTag(b, ["Dunia Hiburan", "Influencer", "Siaran Langsung", "Hiburan Korea", "Akting", "Streamer"]) ||
      hasGenre(b, ["Dunia Hiburan", "Modern / Entertainment", "Aktris & Film", "Aktris", "Entertainment / Idola", "Idola"]) ||
      synHas(b, ["dunia hiburan", "aktris", "idola", "selebriti"]);
  }
  function setKiamat(b) {
    return hasTag(b, ["Kiamat", "Kiamat & Sci-Fi", "Bertahan Hidup", "Aliran Tak Terbatas", "Bertahan di Alam Liar"]) ||
      hasGenre(b, ["Kiamat", "Dunia Kiamat", "Infinite Flow / Survival", "Zombie", "Tanah Tandus"]) ||
      synHas(b, ["kiamat", "zombie", "apokalips"]);
  }
  function setXianxia(b) {
    return hasTag(b, ["Kultivasi / Xianxia", "Wuxia / Persilatan", "Siluman & Iblis"]) ||
      hasGenre(b, ["Kultivasi & Xianxia", "Kultivasi", "Xianxia", "Xianxia / Kultivasi", "Fantasi & Kultivasi", "Fantasi / Kultivasi", "Wuxia & Persilatan", "Dunia Persilatan"]) ||
      synHas(b, ["kultivasi", "xianxia", "kultivator"]);
  }

  var ANTI = [
    {
      id: "istana",
      label: "Istana Kuno tapi Ringan/Komedi",
      why: "Istana biasanya identik dengan intrik berat. Di sini yang masuk justru naskah kerajaan yang tetap manis, ringan, atau kocak.",
      match: function (b) { return setIstana(b) && (hasTag(b, ["Romantis Manis", "Ringan", "Kocak", "Komedi"]) || synHas(b, ["kocak", "komedi", "lucu"])); }
    },
    {
      id: "kiamat",
      label: "Kiamat tapi Santai/Bertani",
      why: "Kiamat lazimnya dikejar survival. Kategori ini mengumpulkan yang justru bertani, menimbun bekal, atau hidup lebih pelan di ujung dunia.",
      match: function (b) {
        return setKiamat(b) && (hasTag(b, ["Bercocok Tanam", "Kuliner", "Kehidupan Sehari-hari", "Santai tanpa ambisi", "Si Pemalas", "Romantis Manis", "Ringan", "Ruang Penyimpanan", "Menimbun Persediaan"]) ||
          synHas(b, ["bertani", "bercocok tanam", "berkebun", "hidup santai"]));
      }
    },
    {
      id: "kampus",
      label: "Kampus tapi Penuh Misteri/Aksi",
      why: "Kampus sering dibaca sebagai romansa muda. Di rak ini kampus justru bertemu misteri, kasus, horor, atau aliran berbahaya.",
      match: function (b) {
        return setKampus(b) && (hasTag(b, ["Misteri / Detektif", "Horor & Supranatural", "Menegangkan", "Thriller Psikologis", "Aliran Tak Terbatas", "Polisi", "Kekuatan Super"]) ||
          synHas(b, ["misteri", "detektif", "investigasi", "kasus", "pembunuhan", "horor"]));
      }
    },
    {
      id: "hiburan",
      label: "Dunia Hiburan tanpa Drama Berat",
      why: "Dunia hiburan kerap dijual lewat skandal. Yang lolos di sini tetap di panggung, tetapi nadanya manis atau ringan, tanpa trope drama berat.",
      match: function (b) { return setHiburan(b) && !hasTag(b, HEAVY_DRAMA) && hasTag(b, LIGHT_TAGS); }
    },
    {
      id: "xianxia",
      label: "Xianxia/Kultivasi tapi Santai/Fluff",
      why: "Kultivasi biasanya soal naik level dan pertarungan. Kategori ini mencari yang tetap di dunia itu, tetapi lebih santai, manis, atau sehari-hari.",
      match: function (b) { return setXianxia(b) && hasTag(b, ["Romantis Manis", "Ringan", "Kocak", "Komedi", "Kehidupan Sehari-hari", "Bercocok Tanam", "Santai tanpa ambisi"]); }
    },
    {
      id: "sejarah",
      label: "Minguo/Sejarah tapi Manis",
      why: "Latar sejarah atau minguo sering dibayangkan getir. Di sini latar lama itu justru dibaca lewat romansa manis atau nada ringan.",
      match: function (b) { return (setMinguo(b) || setIstana(b)) && hasTag(b, ["Romantis Manis", "Ringan"]); }
    },
    {
      id: "penjahat",
      label: "Penjahat/Antagonis tapi Penyembuhan",
      why: "Tokoh penjahat biasanya membawa luka dan balasan. Kategori ini mengumpulkan kisah antagonis yang berbelok ke penyembuhan, penebusan, atau kehangatan.",
      match: function (b) {
        var vill = hasTag(b, ["Penjahat", "Penjahat Wanita", "Antagonis", "Tokoh Antagonis", "Tokoh pendukung jahat", "Tokoh Pendukung Wanita", "Penjahat Besar"]) ||
          synHas(b, ["penjahat wanita", "tokoh penjahat", "sang penjahat", "antagonis", "penjahat"]);
        var heal = hasTag(b, ["Menyembuhkan Hati", "Penebusan", "Penyembuhan", "Saling Menyembuhkan", "Menghangatkan Hati", "Romantis Manis", "Kehidupan Sehari-hari"]) ||
          synHas(b, ["menyembuhkan", "penebusan", "sembuhkan hati", "menebus"]);
        return vill && heal;
      }
    },
    {
      id: "horor",
      label: "Horor tapi Manis",
      why: "Horor biasanya menahan napas. Yang masuk ke sini tetap membawa unsur gaib, tetapi dibungkus romansa manis atau nada ringan.",
      match: function (b) { return b.tagSet.has("Horor & Supranatural") && hasTag(b, ["Romantis Manis", "Ringan", "Kocak", "Komedi"]); }
    }
  ];

  function bootAnti() {
    var counts = {};
    ANTI.forEach(function (cat) {
      var n = 0;
      for (var i = 0; i < CAT.books.length; i++) if (cat.match(CAT.books[i])) n++;
      counts[cat.id] = n;
    });
    var state = { cat: ANTI[0].id, sort: "suka", page: 1, seed: Date.now(), q: "" };

    function currentCat() {
      return ANTI.filter(function (c) { return c.id === state.cat; })[0] || ANTI[0];
    }
    function filtered() {
      var cat = currentCat();
      var list = CAT.books.filter(function (b) { return cat.match(b) && C.matchesQuery(b, state.q); });
      if (state.sort === "acak") return C.shuffle(list, state.seed);
      return U.sortBooks(list, state.sort);
    }
    function draw() {
      var html = '<div class="gy-panel"><h2>Pilih pembalik ekspektasi</h2>';
      html += '<p class="gy-help">Setiap kategori dicek langsung di 933 trope dan sinopsis utuh. Jumlah di kartu adalah novel nyata di katalog.</p></div>';
      html += '<div class="bm-anti">';
      ANTI.forEach(function (cat) {
        html += '<button type="button" class="bm-anti-card' + (state.cat === cat.id ? " on" : "") + '" data-anti="' + cat.id + '"><b>' +
          U.esc(cat.label) + '</b><span>' + U.esc(cat.why) + '</span><div class="cnt">' + C.fmt(counts[cat.id]) + ' novel</div></button>';
      });
      html += '</div>';
      var cat = currentCat();
      html += '<div class="gy-sumbar"><b>' + U.esc(cat.label) + '</b><span>' + U.esc(cat.why) + ' · ' + C.fmt(counts[cat.id]) + ' novel cocok.</span></div>';
      html += searchBox("ak-q", "Cari judul, penulis, trope, atau kata di sinopsis…", "Cari novel");
      html += '<div class="gy-filters"><div class="gy-frow"><div class="gy-flabel">Urutkan</div>' + U.chipsHtml([
        { id: "suka", label: "Suka terbanyak" },
        { id: "ringkas", label: "Halaman terpendek" },
        { id: "halaman", label: "Halaman terpanjang" },
        { id: "sinopsis", label: "Sinopsis terkaya" },
        { id: "acak", label: "Acak" }
      ], state.sort, "sort") + '</div></div>';
      html += '<div class="gy-hero-actions"><button type="button" class="gy-refresh alt" id="ak-rand">↻ Acak Kategori Ini</button></div>';
      html += '<div id="ak-list"></div>';
      app.innerHTML = html;
      $("#ak-q").value = state.q;
      var sl = renderList($("#ak-list"), filtered(), state.page, function (b, n) {
        return { rank: n, gem: "Anti-klise · " + cat.label };
      });
      state.page = sl.page;
      U.bindPager($("#ak-list"), function (p) { state.page = p; draw(); window.scrollTo(0, 0); });
      app.querySelectorAll("[data-anti]").forEach(function (btn) {
        btn.addEventListener("click", function () { state.cat = btn.getAttribute("data-anti"); state.page = 1; draw(); });
      });
      app.querySelectorAll("[data-sort]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.sort = btn.getAttribute("data-sort");
          if (state.sort === "acak") state.seed = Date.now();
          state.page = 1;
          draw();
        });
      });
      on($("#ak-rand"), "click", function () { state.sort = "acak"; state.seed = Date.now(); state.page = 1; draw(); });
      on($("#ak-q"), "input", function (e) { state.q = e.target.value; state.page = 1; draw(); $("#ak-q").focus(); var el = $("#ak-q"); if (el) el.selectionStart = el.selectionEnd = el.value.length; });
      on($("#ak-q-clear"), "click", function () { state.q = ""; state.page = 1; draw(); });
    }
    draw();
  }

  /* ---------- Rak 17 · Radar Ritme Cerita ---------- */
  var FAST_TAGS = ["Cepat Lewat", "Bikin Puas", "Cerita memuaskan", "Cinta pada Pandangan Pertama", "Nikah Dulu, Cinta Kemudian", "Pernikahan Kontrak"];
  var SLOW_TAGS = ["Slow Burn", "Cinta Tumbuh Seiring Waktu", "Lambat terjalin", "Cinta Diam-Diam", "Lambat berkembang", "Hubungan perlahan", "Pendewasaan"];
  var SLICE_TAGS = ["Kehidupan Sehari-hari", "Ringan", "Santai tanpa ambisi", "Hidup santai", "Bercocok Tanam", "Kuliner", "Si Pemalas", "Hewan Peliharaan Lucu", "Menghangatkan Hati", "Hangat", "Pedesaan", "Kehidupan Rakyat Biasa"];
  var ROLL_TAGS = ["Misteri / Detektif", "Horor & Supranatural", "Kiamat", "Kiamat & Sci-Fi", "Aliran Tak Terbatas", "Menegangkan", "Thriller Psikologis", "Intrik Kekuasaan", "Bertahan Hidup", "Balas Dendam", "Drama Serius", "Cinta Penuh Derita", "Licik & Penuh Siasat"];
  var FAST_KW = ["langsung", "sejak awal", "begitu bertemu", "kilat", "tancap"];
  var SLOW_KW = ["perlahan", "pelan-pelan", "sedikit demi sedikit", "bertahap", "lama-kelamaan", "cinta diam-diam"];
  var SLICE_KW = ["sehari-hari", "kehidupan sehari", "santai", "bertani", "memasak", "hangat", "tenang"];
  var ROLL_KW = ["misteri", "intrik", "bertahan hidup", "bahaya", "konspirasi", "pengkhianatan", "dendam", "kasus", "pembunuhan"];

  var RHYTHMS = [
    { id: "fast", label: "Fast Burn (Langsung Tancap Gas)", desc: "Konflik atau kedekatan bergerak cepat. Aksi atau romansa sudah berjalan sejak awal, sering pada naskah yang ringkas." },
    { id: "slow", label: "Slow Burn (Pelan & Mendalam)", desc: "Perkembangan bertahap, ketegangan halus, dan cerita yang panjang atau berproses." },
    { id: "slice", label: "Slice of Life (Santai Mengalir)", desc: "Keseharian hangat, konflik berat lebih sedikit, cocok dibaca dengan ritme rileks." },
    { id: "roll", label: "Rollercoaster (Penuh Ketegangan & Liku)", desc: "Intrik, misteri, bertahan hidup, atau konflik berlapis yang membuat halaman terus dikejar." }
  ];

  function rhythmScore(book) {
    var f = 0, s = 0, l = 0, r = 0, i;
    for (i = 0; i < FAST_TAGS.length; i++) if (book.tagSet.has(FAST_TAGS[i])) f += 3;
    for (i = 0; i < SLOW_TAGS.length; i++) if (book.tagSet.has(SLOW_TAGS[i])) s += 4;
    for (i = 0; i < SLICE_TAGS.length; i++) if (book.tagSet.has(SLICE_TAGS[i])) l += 3;
    for (i = 0; i < ROLL_TAGS.length; i++) if (book.tagSet.has(ROLL_TAGS[i])) r += 3;
    var syn = synLower(book);
    for (i = 0; i < FAST_KW.length; i++) if (syn.indexOf(FAST_KW[i]) >= 0) f += 1;
    for (i = 0; i < SLOW_KW.length; i++) if (syn.indexOf(SLOW_KW[i]) >= 0) s += 2;
    for (i = 0; i < SLICE_KW.length; i++) if (syn.indexOf(SLICE_KW[i]) >= 0) l += 1;
    for (i = 0; i < ROLL_KW.length; i++) if (syn.indexOf(ROLL_KW[i]) >= 0) r += 1;
    if (book.pages && book.pages <= 80) f += 2;
    if (book.pages && book.pages >= 250) s += 2;
    if (book.pages && book.pages > 80 && book.pages <= 180) l += 1;
    if (book.genre === "Slice of Life / Healing" || book.genre === "Modern / Slice of Life") l += 4;
    if (book.genre === "Infinite Flow / Survival" || book.genre === "Misteri" || book.genre === "Detektif" || book.genre === "Thriller Psikologis" || book.genre === "Kiamat" || book.genre === "Dunia Kiamat") r += 3;
    var scores = { fast: f, slow: s, slice: l, roll: r };
    var best = "slice";
    var max = -1;
    ["roll", "slow", "slice", "fast"].forEach(function (id) {
      if (scores[id] > max) { max = scores[id]; best = id; }
    });
    if (max <= 0) {
      if (book.pages && book.pages <= 100) best = "fast";
      else if (book.pages && book.pages >= 250) best = "slow";
      else best = "slice";
    }
    return { id: best, scores: scores, max: Math.max(max, 0) };
  }

  function bootRitme() {
    var assigned = { fast: [], slow: [], slice: [], roll: [] };
    CAT.books.forEach(function (b) {
      var row = rhythmScore(b);
      b._ritme = row;
      assigned[row.id].push(b);
    });
    var state = { ritme: "fast", q: "", pmin: "", pmax: "", sort: "suka", page: 1, seed: Date.now() };

    function filtered() {
      var minP = state.pmin === "" ? null : Number(state.pmin);
      var maxP = state.pmax === "" ? null : Number(state.pmax);
      var list = assigned[state.ritme].filter(function (b) {
        if (minP != null && !isNaN(minP) && (b.pages || 0) < minP) return false;
        if (maxP != null && !isNaN(maxP) && (b.pages || 0) > maxP) return false;
        return C.matchesQuery(b, state.q);
      });
      if (state.sort === "acak") return C.shuffle(list, state.seed);
      return U.sortBooks(list, state.sort);
    }

    function draw() {
      var html = '<div class="gy-panel"><h2>Cara skor dihitung</h2>';
      html += '<p class="gy-help">Setiap novel mendapat empat skor dari trope, jumlah halaman, genre, dan kata kunci sinopsis. Jalur dengan skor tertinggi menjadi ritme utamanya. Jika semua skor kosong, halaman pendek masuk fast burn, naskah tebal masuk slow burn, sisanya slice of life.</p></div>';
      html += '<div class="bm-rhythms">';
      RHYTHMS.forEach(function (r) {
        html += '<button type="button" class="bm-rhythm' + (state.ritme === r.id ? " on" : "") + '" data-ritme="' + r.id + '"><b>' +
          U.esc(r.label) + '</b><span>' + U.esc(r.desc) + '</span><div class="cnt">' + C.fmt(assigned[r.id].length) + ' novel</div></button>';
      });
      html += '</div>';
      var cur = RHYTHMS.filter(function (r) { return r.id === state.ritme; })[0];
      html += '<div class="gy-sumbar"><b>' + U.esc(cur.label) + '</b><span>' + U.esc(cur.desc) + '</span></div>';
      html += searchBox("rt-q", "Cari judul, trope, atau kata di sinopsis…", "Cari novel atau trope");
      html += '<div class="gy-filters">';
      html += '<div class="gy-frow"><div class="gy-flabel">Halaman</div><input class="gy-select" id="rt-pmin" type="number" min="0" inputmode="numeric" placeholder="Minimal" value="' + U.esc(state.pmin) + '">';
      html += '<input class="gy-select" id="rt-pmax" type="number" min="0" inputmode="numeric" placeholder="Maksimal" value="' + U.esc(state.pmax) + '"></div>';
      html += '<div class="gy-frow"><div class="gy-flabel">Urutkan</div>' + U.chipsHtml([
        { id: "suka", label: "Suka terbanyak" },
        { id: "ringkas", label: "Halaman terpendek" },
        { id: "halaman", label: "Halaman terpanjang" },
        { id: "sinopsis", label: "Sinopsis terkaya" },
        { id: "acak", label: "Acak" }
      ], state.sort, "sort") + '</div></div>';
      html += '<div class="gy-hero-actions"><button type="button" class="gy-refresh alt" id="rt-rand">↻ Acak Jalur Ini</button></div>';
      html += '<div id="rt-list"></div>';
      app.innerHTML = html;
      $("#rt-q").value = state.q;
      var sl = renderList($("#rt-list"), filtered(), state.page, function (b, n) {
        var lab = RHYTHMS.filter(function (r) { return r.id === b._ritme.id; })[0];
        return { rank: n, gem: (lab ? lab.label.split(" (")[0] : "Ritme") + " · skor " + b._ritme.max };
      });
      state.page = sl.page;
      U.bindPager($("#rt-list"), function (p) { state.page = p; draw(); window.scrollTo(0, 0); });
      app.querySelectorAll("[data-ritme]").forEach(function (btn) {
        btn.addEventListener("click", function () { state.ritme = btn.getAttribute("data-ritme"); state.page = 1; draw(); });
      });
      app.querySelectorAll("[data-sort]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.sort = btn.getAttribute("data-sort");
          if (state.sort === "acak") state.seed = Date.now();
          state.page = 1;
          draw();
        });
      });
      on($("#rt-rand"), "click", function () { state.sort = "acak"; state.seed = Date.now(); state.page = 1; draw(); });
      on($("#rt-q"), "input", function (e) { state.q = e.target.value; state.page = 1; draw(); $("#rt-q").focus(); var el = $("#rt-q"); if (el) el.selectionStart = el.selectionEnd = el.value.length; });
      on($("#rt-q-clear"), "click", function () { state.q = ""; state.page = 1; draw(); });
      on($("#rt-pmin"), "change", function (e) { state.pmin = e.target.value; state.page = 1; draw(); });
      on($("#rt-pmax"), "change", function (e) { state.pmax = e.target.value; state.page = 1; draw(); });
    }
    draw();
  }

  /* ---------- Rak 18 · Satu Premis, Banyak Versi ---------- */
  var PREMIS = [
    { id: "kontrak", label: "Kontrak / Perjanjian Nikah", match: function (b) {
      return hasTag(b, ["Pernikahan Kontrak", "Nikah Dulu, Cinta Kemudian", "Nikah Dulu Cinta Kemudian", "Pasangan kontrak", "Kekasih Kontrak", "Kontrak"]) ||
        hasGenre(b, ["Pernikahan Kontrak", "Pernikahan Kontrak / Manis"]) ||
        synHas(b, ["pernikahan kontrak", "kontrak pernikahan", "nikah kontrak", "perjanjian pernikahan"]);
    }},
    { id: "amnesia", label: "Pura-Pura Lupa Ingatan / Amnesia", match: function (b) {
      return b.tagSet.has("Amnesia") || synHas(b, ["amnesia", "hilang ingatan", "kehilangan ingatan", "lupa ingatan"]);
    }},
    { id: "musuh", label: "Musuh Jadi Sekutu", match: function (b) {
      return hasTag(b, ["Musuh Jadi Cinta", "Musuh Jadi Kekasih", "Rival", "Musuh bebuyutan", "Cinta & Benci", "Cinta dan benci"]) ||
        synHas(b, ["musuh jadi cinta", "dari musuh", "musuh jadi"]);
    }},
    { id: "trans", label: "Masuk ke Dunia Buku / Transmigrasi", match: function (b) {
      return hasTag(b, ["Masuk ke Novel", "Transmigrasi", "Masuk cerita"]) ||
        hasGenre(b, ["Masuk ke Novel", "Masuk Novel", "Transmigrasi"]) ||
        synHas(b, ["masuk ke novel", "masuk ke dalam novel", "transmigrasi", "masuk ke dunia novel"]);
    }},
    { id: "reuni", label: "Reuni Setelah Lama Berpisah", match: function (b) {
      return hasTag(b, ["Bertemu Lagi Setelah Lama Berpisah", "Pertemuan kembali", "Reuni", "Balikan", "Balikan setelah putus"]) ||
        synHas(b, ["bertemu lagi", "reuni", "lama berpisah", "bertemu kembali"]);
    }},
    { id: "identitas", label: "Identitas Rahasia / Penyamaran", match: function (b) {
      return hasTag(b, ["Menyamar Jadi Laki-Laki", "Menyamar Jadi Pria", "Menyamar", "Identitas Tersembunyi", "Identitas Rahasia", "Penyamaran"]) ||
        synHas(b, ["menyamar", "identitas rahasia", "identitas tersembunyi"]);
    }},
    { id: "tukar", label: "Bertukar Tubuh / Jiwa", match: function (b) {
      return hasTag(b, ["Tukar Jiwa", "Jiwa yang Berpindah", "Bertukar Gender", "Tukar Kehidupan"]) ||
        synHas(b, ["tukar jiwa", "bertukar tubuh", "jiwa tertukar", "bertukar jiwa"]);
    }},
    { id: "kembali", label: "Kembali ke Masa Lalu / Kelahiran Kembali", match: function (b) {
      return hasTag(b, ["Terlahir Kembali", "Lintas Waktu", "Kembali ke masa lalu", "Kehidupan Lampau & Kini"]) ||
        synHas(b, ["terlahir kembali", "lahir kembali", "kembali ke masa lalu", "kembali ke masa"]);
    }},
    { id: "balikan", label: "Mantan yang Datang Lagi", match: function (b) {
      return hasTag(b, ["Balikan", "Mantan Kekasih", "Balikan setelah putus", "Rujuk Kembali", "Kesempatan Kedua"]) ||
        synHas(b, ["mantan kekasih", "balikan", "rujuk"]);
    }}
  ];

  function bootPremis() {
    var pools = {};
    PREMIS.forEach(function (p) {
      pools[p.id] = CAT.books.filter(function (b) { return p.match(b); });
    });
    var state = { premis: PREMIS[0].id, sort: "suka", page: 1, seed: Date.now(), spotSeed: Date.now(), q: "" };

    function current() { return PREMIS.filter(function (p) { return p.id === state.premis; })[0] || PREMIS[0]; }
    function pool() { return pools[state.premis] || []; }

    function pickSpotlight() {
      var list = pool().slice();
      var shuffled = C.shuffle(list, state.spotSeed);
      var want = ["modern", "kuno", "fantasi", "unik", "kampus", "hiburan", "lain"];
      var picked = [];
      var used = {};
      want.forEach(function (fid) {
        if (picked.length >= 3) return;
        for (var i = 0; i < shuffled.length; i++) {
          var b = shuffled[i];
          if (used[b.id]) continue;
          if (flavorOf(b).id === fid) {
            picked.push(b);
            used[b.id] = 1;
            break;
          }
        }
      });
      for (var j = 0; j < shuffled.length && picked.length < 3; j++) {
        if (!used[shuffled[j].id]) {
          picked.push(shuffled[j]);
          used[shuffled[j].id] = 1;
        }
      }
      return picked;
    }

    function filtered() {
      var list = pool().filter(function (b) { return C.matchesQuery(b, state.q); });
      if (state.sort === "acak") return C.shuffle(list, state.seed);
      return U.sortBooks(list, state.sort);
    }

    function draw() {
      var items = PREMIS.map(function (p) { return { id: p.id, label: p.label, count: pools[p.id].length }; });
      var html = '<div class="gy-panel"><h2>Pilih premis</h2>';
      html += '<p class="gy-help">Setiap premis dicek dari trope dan kata kunci sinopsis. Panel sorotan memilih tiga versi dengan latar atau nuansa berbeda.</p>';
      html += '<div class="gy-frow"><div class="gy-flabel">Premis</div>' + U.chipsHtml(items, state.premis, "premis") + '</div></div>';
      var cur = current();
      html += '<div class="gy-sumbar"><b>' + U.esc(cur.label) + '</b><span>' + C.fmt(pool().length) + ' novel memakai premis ini. Bandingkan tiga versi di bawah, lalu telusuri daftar lengkapnya.</span></div>';
      html += '<div class="gy-hero-actions"><button type="button" class="gy-refresh" id="pr-reshuf">↻ Acak 3 Versi Lain</button></div>';
      html += '<h2 class="gy-sec-title">Panel Sorotan Perbandingan · 3 Versi Berbeda</h2>';
      var spots = pickSpotlight();
      if (!spots.length) html += '<div class="gy-empty">Premis ini belum punya novel untuk dibandingkan.</div>';
      else {
        html += '<div class="bm-spot">';
        spots.forEach(function (b, i) {
          var fl = flavorOf(b);
          html += '<div>' + U.cardHtml(b, { rank: i + 1, gem: fl.label }) + '</div>';
        });
        html += '</div>';
      }
      html += '<h2 class="gy-sec-title">Daftar lengkap premis ini</h2>';
      html += searchBox("pr-q", "Cari judul, penulis, atau kata di sinopsis…", "Cari novel");
      html += '<div class="gy-filters"><div class="gy-frow"><div class="gy-flabel">Urutkan</div>' + U.chipsHtml([
        { id: "suka", label: "Suka terbanyak" },
        { id: "ringkas", label: "Halaman terpendek" },
        { id: "halaman", label: "Halaman terpanjang" },
        { id: "sinopsis", label: "Sinopsis terkaya" },
        { id: "acak", label: "Acak" }
      ], state.sort, "sort") + '</div></div>';
      html += '<div id="pr-list"></div>';
      app.innerHTML = html;
      $("#pr-q").value = state.q;
      var sl = renderList($("#pr-list"), filtered(), state.page, function (b, n) {
        return { rank: n, gem: flavorOf(b).label };
      });
      state.page = sl.page;
      U.bindPager($("#pr-list"), function (p) { state.page = p; draw(); window.scrollTo(0, 0); });
      app.querySelectorAll("[data-premis]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.premis = btn.getAttribute("data-premis");
          state.page = 1;
          state.spotSeed = Date.now();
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
      on($("#pr-reshuf"), "click", function () { state.spotSeed = Date.now(); draw(); });
      on($("#pr-q"), "input", function (e) { state.q = e.target.value; state.page = 1; draw(); $("#pr-q").focus(); var el = $("#pr-q"); if (el) el.selectionStart = el.selectionEnd = el.value.length; });
      on($("#pr-q-clear"), "click", function () { state.q = ""; state.page = 1; draw(); });
    }
    draw();
  }

  C.loadCatalog({ needSyn: true }).then(function (cat) {
    CAT = cat;
    if (PAGE === "koneksi") bootKoneksi();
    else if (PAGE === "estafet") bootEstafet();
    else if (PAGE === "anti") bootAnti();
    else if (PAGE === "ritme") bootRitme();
    else if (PAGE === "premis") bootPremis();
    else app.innerHTML = '<div class="gy-alert">Rak tidak dikenali.</div>';
  }).catch(function (err) {
    app.innerHTML = '<div class="gy-alert">Katalog gagal dimuat: ' + U.esc(err.message || String(err)) + '</div>';
  });
})();
