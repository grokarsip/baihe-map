/* Katalog Baihe Map — muat gzip lokal, tanpa lintas-origin. */
(function (global) {
  "use strict";

  var PAGE_SIZE = 50;
  var CATALOG = null;
  var LOADING = null;

  function basePath() {
    return /\/pages\//.test(location.pathname) ? "../" : "./";
  }

  function dataUrl(name) {
    return new URL(basePath() + "data/" + name, location.href).href;
  }

  function inflateGzip(buf) {
    var bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    if (!(bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b)) {
      return Promise.resolve(new TextDecoder("utf-8").decode(bytes));
    }
    if (typeof DecompressionStream !== "undefined") {
      var stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
      return new Response(stream).text();
    }
    if (global.pako && typeof global.pako.inflate === "function") {
      var out = global.pako.inflate(bytes);
      return Promise.resolve(new TextDecoder("utf-8").decode(out));
    }
    return Promise.reject(new Error("Peramban ini belum bisa membuka berkas gzip."));
  }

  function loadGzJson(url) {
    return fetch(url, { cache: "force-cache" }).then(function (r) {
      if (!r.ok) throw new Error("Gagal memuat " + url + " (HTTP " + r.status + ")");
      return r.arrayBuffer();
    }).then(inflateGzip).then(function (t) { return JSON.parse(t); });
  }

  function fmt(n) {
    if (n === null || n === undefined || n === "") return "";
    return Number(n).toLocaleString("id-ID");
  }

  function hoursLabel(pages) {
    var h = (pages || 0) / 30;
    var rounded = Math.round(h * 2) / 2;
    var txt = String(rounded).replace(".", ",");
    return "⏱ ~" + txt + " jam baca";
  }

  function pageBucket(p) {
    if (p <= 100) return "ringkas";
    if (p <= 250) return "sedang";
    return "tebal";
  }

  function timeBucket(p) {
    if (p <= 60) return "cepat";
    if (p <= 120) return "semalam";
    if (p <= 240) return "pekan";
    return "maraton";
  }

  function rarityOf(book) {
    if ((book.likes || 0) >= 1000 || (book.pages || 0) >= 400) return "SSR";
    if ((book.likes || 0) >= 50 || (book.pages || 0) >= 250 || (book.synLen || 0) >= 2200) return "SR";
    return "R";
  }

  function rarityLabel(r) {
    if (r === "SSR") return "SSR · Legendaris";
    if (r === "SR") return "SR · Pilihan Langka";
    return "R · Bacaan Seru";
  }

  function shelfName(idx, shelves) {
    if (!shelves || !shelves.length) return "";
    var first = shelves[0];
    var i = Array.isArray(first) ? first[0] : first;
    var row = idx.shelves[i];
    return row ? row[1] : "";
  }

  /* Novel Favorit Baihe Link: cek SEMUA entri rak, bukan hanya rak pertama.
     Tipe rak ada di index.shelves[shelfIdx][2] === 'fav' (Rak Favorit 01–05). */
  function isFavLinkBook(idx, shelves) {
    if (!shelves || !shelves.length) return false;
    var rows = (idx && idx.shelves) || [];
    for (var s = 0; s < shelves.length; s++) {
      var entry = shelves[s];
      if (Array.isArray(entry) && entry[2] === "fav") return true;
      var shelfIdx = Array.isArray(entry) ? entry[0] : entry;
      var row = rows[shelfIdx];
      if (row && row[2] === "fav") return true;
    }
    return false;
  }

  function hasQuickWearTag(tag) {
    var t = String(tag || "");
    var low = t.toLowerCase();
    return t === "Cepat Lewat" || low.indexOf("quick wear") >= 0 ||
      low.indexOf("transmigrasi cepat") >= 0 || t.indexOf("快穿") >= 0;
  }

  function isQuickWearGenre(genre) {
    var g = String(genre || "");
    var low = g.toLowerCase();
    return g === "Lintas Dunia Cepat" || g === "Quick Wear" ||
      g === "Transmigrasi / Quick Wear" || low.indexOf("quick wear") >= 0 ||
      low.indexOf("lintas dunia cepat") >= 0;
  }

  /* Quick Wear / Transmigrasi Cepat: tag, genre, atau judul. */
  function isQuickWearBook(title, orig, genre, tagNames) {
    var tags = tagNames || [];
    for (var i = 0; i < tags.length; i++) {
      if (hasQuickWearTag(tags[i])) return true;
    }
    if (isQuickWearGenre(genre)) return true;
    if (String(orig || "").indexOf("快穿") >= 0) return true;
    var idTitle = String(title || "").toLowerCase();
    return idTitle.indexOf("quick wear") >= 0 ||
      idTitle.indexOf("transmigrasi cepat") >= 0 ||
      idTitle.indexOf("cepat lewat") >= 0;
  }

  function decode(index, syn) {
    var tags = index.tags || [];
    var genres = index.genres || [];
    var authors = index.authors || [];
    var statuses = index.statuses || ["Tamat", "Berlanjut", "Dihentikan"];
    var byId = (syn && syn.byId) || {};
    var books = [];
    for (var i = 0; i < index.books.length; i++) {
      var raw = index.books[i];
      var tagIdx = raw[8] || [];
      var tagNames = [];
      for (var t = 0; t < tagIdx.length; t++) tagNames.push(tags[tagIdx[t]]);
      var synText = byId[raw[11]] || "";
      var book = {
        n: i + 1,
        title: raw[0] || "",
        orig: raw[1] || "",
        author: authors[raw[2]] || "Tidak tercatat",
        genre: genres[raw[3]] || "",
        pages: raw[4] || 0,
        likes: raw[5] || 0,
        fav: raw[6] || 0,
        status: statuses[raw[7]] || "Tamat",
        tags: tagNames,
        tagSet: null,
        shelves: raw[9] || [],
        rak: shelfName(index, raw[9]),
        favLink: isFavLinkBook(index, raw[9]),
        quickWear: isQuickWearBook(raw[0] || "", raw[1] || "", genres[raw[3]] || "", tagNames),
        url: raw[10] || "",
        id: raw[11] || ("b-" + i),
        syn: synText,
        synLen: synText.length,
        extra: raw[13] || {}
      };
      book.tagSet = new Set(tagNames);
      book.blob = (
        book.title + " " + book.orig + " " + book.author + " " + book.genre + " " +
        tagNames.join(" ") + " " + synText
      ).toLowerCase();
      book.search = (book.title + " " + book.orig + " " + book.author + " " + book.url).toLowerCase();
      books.push(book);
    }
    return {
      v: index.v,
      tags: tags,
      tagCounts: index.tagCounts || [],
      genres: genres,
      authors: authors,
      statuses: statuses,
      shelves: index.shelves || [],
      books: books
    };
  }

  function loadCatalog(opts) {
    opts = opts || {};
    if (CATALOG && (!opts.needSyn || CATALOG.hasSyn)) return Promise.resolve(CATALOG);
    if (LOADING) return LOADING;
    var needSyn = opts.needSyn !== false;
    LOADING = Promise.all([
      loadGzJson(dataUrl("filter-index.json.gz")),
      needSyn ? loadGzJson(dataUrl("synopses.json.gz")) : Promise.resolve({ byId: {} })
    ]).then(function (pair) {
      CATALOG = decode(pair[0], pair[1]);
      CATALOG.hasSyn = needSyn;
      CATALOG.tagCountMap = {};
      for (var i = 0; i < CATALOG.tags.length; i++) {
        CATALOG.tagCountMap[CATALOG.tags[i]] = CATALOG.tagCounts[i] || 0;
      }
      LOADING = null;
      return CATALOG;
    }).catch(function (err) {
      LOADING = null;
      throw err;
    });
    return LOADING;
  }

  function shuffle(arr, seed) {
    var a = arr.slice();
    var s = seed == null ? (Date.now() % 2147483647) : seed;
    function rnd() {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    }
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function matchesQuery(book, q) {
    if (!q) return true;
    var s = q.trim().toLowerCase();
    if (!s) return true;
    return book.search.indexOf(s) >= 0 || book.blob.indexOf(s) >= 0;
  }

  function matchesPages(book, mode) {
    if (!mode || mode === "semua") return true;
    return pageBucket(book.pages) === mode;
  }

  global.BaiheCatalog = {
    PAGE_SIZE: PAGE_SIZE,
    basePath: basePath,
    loadCatalog: loadCatalog,
    fmt: fmt,
    hoursLabel: hoursLabel,
    pageBucket: pageBucket,
    timeBucket: timeBucket,
    rarityOf: rarityOf,
    rarityLabel: rarityLabel,
    shuffle: shuffle,
    matchesQuery: matchesQuery,
    matchesPages: matchesPages,
    isFavLinkBook: isFavLinkBook,
    isQuickWearBook: isQuickWearBook
  };
})(window);
