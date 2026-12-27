/* Kartu novel, paginasi, salin tautan, dan utilitas UI bersama. */
(function (global) {
  "use strict";

  var C = global.BaiheCatalog;

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function copyText(text, btn) {
    function done(ok) {
      if (!btn) return;
      btn.textContent = ok ? "✓ Tersalin" : "Gagal menyalin";
      btn.classList.toggle("done", !!ok);
      clearTimeout(btn.__t);
      btn.__t = setTimeout(function () {
        btn.textContent = "Salin tautan";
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

  function cardHtml(book, opt) {
    opt = opt || {};
    var n = opt.rank || book.n;
    var top = n <= 3 && !opt.plainRank;
    var sealed = !!opt.sealed;
    var syn = book.syn || "Sinopsis belum tersedia untuk judul ini.";
    var tags = book.tags || [];
    if (opt.clueTags) tags = tags.slice(0, 4);
    var acc = top ? "#8a6232" : "#0f5c57";
    var html = '<article class="gy-card' + (top ? " gy-top3" : "") + (sealed ? " bm-sealed" : "") + '" style="--acc:' + acc + '" data-id="' + esc(book.id) + '">';
    if (sealed) {
      html += '<div class="bm-mystery"><b>Novel Misteri #' + esc(opt.mysteryNo || n) + '</b><span>Sampul masih tertutup. Baca sinopsisnya dulu, lalu buka jika penasaran.</span></div>';
      html += '<div class="gy-top"><span class="gy-rank">#' + esc(opt.mysteryNo || n) + '</span><div class="gy-h"><h3 class="gy-t">Novel Misteri #' + esc(opt.mysteryNo || n) + '</h3><div class="gy-o">Judul, penulis, dan jumlah suka masih disegel</div></div>';
      html += '<span class="gy-pages">' + C.fmt(book.pages) + ' halaman</span></div>';
    } else {
      html += '<div class="gy-top"><span class="gy-rank' + (top ? " top" : "") + '">#' + esc(n) + '</span><div class="gy-h"><h3 class="gy-t">' + esc(book.title) + '</h3>';
      if (book.orig) html += '<div class="gy-o">' + esc(book.orig) + '</div>';
      html += '</div><span class="gy-pages' + (book.pages ? "" : " none") + '">' + (book.pages ? C.fmt(book.pages) + " halaman" : "Halaman tidak tercatat") + '</span></div>';
      html += '<div class="gy-a">Penulis: <b>' + esc(book.author) + '</b></div>';
    }
    html += '<div class="gy-badges">';
    if (book.favLink) html += '<span class="gy-b gy-b-favlink">★ Favorit Baihe Link · Sudah Dibaca</span>';
    if (book.quickWear) html += '<span class="gy-b gy-b-quickwear">⚡ Quick Wear / Transmigrasi Cepat</span>';
    html += '<span class="gy-b gy-b-done">' + esc(book.status || "Tamat") + '</span>';
    if (!sealed) {
      if (book.likes) html += '<span class="gy-likes">👍 ' + C.fmt(book.likes) + ' suka</span>';
      else html += '<span class="gy-likes none">Belum disorot · 0 suka</span>';
      if (book.genre) html += '<span class="gy-b gy-b-genre">' + esc(book.genre) + '</span>';
      if (book.rak) html += '<span class="gy-b gy-b-rak">' + esc(book.rak) + '</span>';
    }
    if (opt.gem) html += '<span class="gy-b gy-b-gem">' + esc(opt.gem) + '</span>';
    if (opt.time) html += '<span class="gy-b gy-b-time">' + esc(opt.time) + '</span>';
    if (opt.rarity) {
      var rc = opt.rarity === "SSR" ? "gy-b-ssr" : opt.rarity === "SR" ? "gy-b-sr" : "gy-b-r";
      html += '<span class="gy-b ' + rc + '">' + esc(C.rarityLabel(opt.rarity)) + '</span>';
    }
    html += '</div>';
    html += '<p class="gy-syn">' + esc(syn) + '</p>';
    if (tags.length) {
      var hit = {};
      if (opt.hitTags && opt.hitTags.length) {
        for (var h = 0; h < opt.hitTags.length; h++) hit[opt.hitTags[h]] = 1;
      }
      html += '<div class="gy-tags">';
      for (var i = 0; i < tags.length; i++) html += '<span class="gy-tag' + (hit[tags[i]] ? " hit" : "") + '">' + esc(tags[i]) + '</span>';
      html += '</div>';
    }
    html += '<div class="gy-actions">';
    if (sealed) {
      html += '<button type="button" class="gy-btn gy-pick" data-open="' + esc(book.id) + '">Buka Sampulnya</button>';
    } else {
      if (book.url) {
        var readCls = book.url.indexOf("52shuku.net") >= 0 ? "gy-btn gy-read" : "gy-btn gy-altread";
        html += '<a class="' + readCls + '" href="' + esc(book.url) + '" target="_blank" rel="noopener noreferrer">Baca di 52shuku</a>';
        html += '<button type="button" class="gy-btn gy-copy" data-copy="' + esc(book.url) + '">Salin tautan</button>';
      }
      if (opt.pickLabel) html += '<button type="button" class="gy-btn gy-pick" data-pick="' + esc(book.id) + '">' + esc(opt.pickLabel) + '</button>';
    }
    html += '</div></article>';
    return html;
  }

  function bindCards(root) {
    root.querySelectorAll("[data-copy]").forEach(function (btn) {
      btn.addEventListener("click", function () { copyText(btn.getAttribute("data-copy"), btn); });
    });
  }

  function pagerHtml(page, pages) {
    if (pages <= 1) return "";
    var html = '<div class="gy-pager">';
    html += '<button type="button" class="gy-pagebtn" data-page="' + (page - 1) + '"' + (page <= 1 ? " disabled" : "") + '>← Sebelumnya</button>';
    var shown = {};
    function add(n) {
      if (n < 1 || n > pages || shown[n]) return;
      shown[n] = 1;
      html += '<button type="button" class="gy-pagebtn' + (n === page ? " on" : "") + '" data-page="' + n + '">' + n + '</button>';
    }
    add(1);
    for (var i = page - 1; i <= page + 1; i++) add(i);
    add(pages);
    html += '<button type="button" class="gy-pagebtn" data-page="' + (page + 1) + '"' + (page >= pages ? " disabled" : "") + '>Berikutnya →</button>';
    html += '</div>';
    return html;
  }

  function bindPager(root, onPage) {
    root.querySelectorAll("[data-page]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (btn.disabled) return;
        onPage(Number(btn.getAttribute("data-page")));
      });
    });
  }

  function chipsHtml(items, active, attr) {
    var html = '<div class="gy-chips">';
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var on = (active === it.id) || (Array.isArray(active) && active.indexOf(it.id) >= 0);
      html += '<button type="button" class="gy-chip' + (on ? " on" : "") + '" data-' + attr + '="' + esc(it.id) + '">' + esc(it.label);
      if (it.count != null) html += '<span class="cnt">' + C.fmt(it.count) + '</span>';
      html += '</button>';
    }
    html += '</div>';
    return html;
  }

  function setStatus(el, msg, isErr) {
    if (!el) return;
    el.innerHTML = '<div class="' + (isErr ? "gy-alert" : "gy-loading") + '">' + esc(msg) + '</div>';
  }

  function sortBooks(list, mode) {
    var a = list.slice();
    if (mode === "suka") a.sort(function (x, y) { return (y.likes - x.likes) || (y.synLen - x.synLen); });
    else if (mode === "halaman") a.sort(function (x, y) { return (y.pages - x.pages) || (y.synLen - x.synLen); });
    else if (mode === "ringkas") a.sort(function (x, y) { return (x.pages - y.pages) || (y.synLen - x.synLen); });
    else if (mode === "sinopsis") a.sort(function (x, y) { return (y.synLen - x.synLen) || (x.likes - y.likes); });
    else if (mode === "underrated") a.sort(function (x, y) { return (x.likes - y.likes) || (y.synLen - x.synLen) || (y.pages - x.pages); });
    else if (mode === "acak") a = C.shuffle(a);
    else a.sort(function (x, y) { return (y.synLen - x.synLen); });
    return a;
  }

  global.BaiheUI = {
    esc: esc,
    copyText: copyText,
    cardHtml: cardHtml,
    bindCards: bindCards,
    pagerHtml: pagerHtml,
    bindPager: bindPager,
    chipsHtml: chipsHtml,
    setStatus: setStatus,
    sortBooks: sortBooks
  };
})(window);
