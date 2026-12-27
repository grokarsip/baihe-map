(function () {
  "use strict";
  var C = window.BaiheCatalog;
  var M = window.BaiheMatchers;
  var U = window.BaiheUI;

  var SHELVES = [
    { href: "./pages/jjwxc-segar-2026.html", icon: "🌸", title: "Pilihan Segar JJWXC 2026 (Di Luar 52shuku)", desc: "Sepuluh novel baihe JJWXC rilisan Agustus–Desember 2026 yang belum masuk katalog 52shuku, lengkap dengan sinopsis Indonesia dan tautan langsung.", acc: "#0f5c57", scope: "10 novel · Agu–Des 2026" },
    { href: "./pages/arena-duel.html", icon: "⚔️", title: "Arena Duel Novel", desc: "Turnamen pilih bacaan: adu dua novel bersinopsis utuh sampai tersisa satu juara.", acc: "#0f5c57", scope: "8 atau 16 peserta" },
    { href: "./pages/kencan-buta.html", icon: "💌", title: "Kencan Buta Novel", desc: "Sinopsis dulu, sampul ditutup. Tebak dari cerita dan petunjuk trope, baru buka judulnya.", acc: "#1f6f68", scope: "12 kartu tersegel" },
    { href: "./pages/permata-tersembunyi.html", icon: "💎", title: "Permata Tersembunyi", desc: "Hidden gems yang belum banyak disorot, dengan sinopsis panjang dan saringan halaman.", acc: "#b08948", scope: "0–300 suka" },
    { href: "./pages/dinamika-cp.html", icon: "💞", title: "Peta Dinamika Pasangan", desc: "Jelajahi 8 dinamika CP: rival, dingin × ceria, atasan–bawahan, dan lainnya.", acc: "#245e6a", scope: "8 dinamika CP" },
    { href: "./pages/waktu-luang.html", icon: "⏳", title: "Bisa Tamat Hari Ini", desc: "Pilih sesuai waktu luang: selingan cepat, tamat semalam, akhir pekan, atau maraton libur.", acc: "#176b64", scope: "4 jatah waktu" },
    { href: "./pages/profesi-tokoh.html", icon: "🎭", title: "Peta Profesi Tokoh", desc: "Cari novel lewat peran tokoh: aktris, CEO, dokter, detektif, jenderal, bangsawan, atau guru.", acc: "#3e5368", scope: "7 peran tokoh" },
    { href: "./pages/kuis-pembaca.html", icon: "📝", title: "Kuis Tipe Pembaca", desc: "Lima pertanyaan singkat, lalu 50 novel yang paling cocok dengan tipe pembaca Baihe-mu.", acc: "#0f5c57", scope: "5 pertanyaan" },
    { href: "./pages/tukar-selera.html", icon: "🔀", title: "Mesin Tukar Selera", desc: "Keluar dari zona nyaman: pilih selera biasa, lalu dapat kejutan dari genre dan trope seberang.", acc: "#1f6f68", scope: "933 trope" },
    { href: "./pages/papan-bingo.html", icon: "🎯", title: "Papan Bingo Bacaan 5×5", desc: "Dua puluh lima tantangan dari trope, halaman, dan permata katalog. Centang kotak, kejar garis bingo.", acc: "#0f5c57", scope: "25 kotak tantangan" },
    { href: "./pages/radar-sinopsis.html", icon: "📡", title: "Radar Sinopsis", desc: "Cari adegan di 10.600 sinopsis utuh. Mode semua kata atau salah satu kata, plus sorotan langsung di cerita.", acc: "#0f5c57", scope: "pencarian sinopsis utuh" },
    { href: "./pages/sidik-jari-penulis.html", icon: "🪪", title: "Sidik Jari Penulis", desc: "Direktori penulis produktif, DNA trope, penulis bergaya mirip, dan perbandingan dua pena.", acc: "#3e5368", scope: "4.769 penulis" },
    { href: "./pages/peta-koneksi-trope.html", icon: "🕸️", title: "Peta Koneksi Trope", desc: "Lihat trope yang paling sering atau paling jarang muncul bersama, lalu buka novel yang memuat pasangan itu.", acc: "#0f5c57", scope: "933 trope" },
    { href: "./pages/rantai-estafet.html", icon: "🐇", title: "Rantai Estafet Novel", desc: "Mulai dari satu judul, lalu lompat lewat penulis, trope, latar, atau panjang cerita yang berdekatan.", acc: "#1f6f68", scope: "jejak estafet" },
    { href: "./pages/koleksi-anti-klise.html", icon: "🎭", title: "Koleksi Anti-Klise", desc: "Novel yang mematahkan pola genrenya: istana ringan, kiamat santai, kampus misterius, dan pembalik lain.", acc: "#245e6a", scope: "8 kategori" },
    { href: "./pages/radar-ritme-cerita.html", icon: "💓", title: "Radar Ritme Cerita", desc: "Pilah fast burn, slow burn, slice of life, atau rollercoaster dari trope, halaman, dan sinopsis.", acc: "#0f5c57", scope: "4 jalur ritme" },
    { href: "./pages/satu-premis-banyak-versi.html", icon: "🪞", title: "Satu Premis, Banyak Versi", desc: "Bandingkan novel berpremis serupa dengan latar dan gaya berbeda, plus tiga versi sorotan yang bisa diacak.", acc: "#8a6232", scope: "9 premis" },
    { href: "./pages/peta-sifat-tokoh.html", icon: "❄️", title: "Peta Sifat & Arketipe Tokoh", desc: "Cari novel lewat watak tokoh: dingin tapi perhatian, licik, tenang, ceria, posesif, polos tapi tajam, dan lainnya.", acc: "#0f5c57", scope: "8 arketipe sifat" },
    { href: "./pages/rak-skala-konflik.html", icon: "⚖️", title: "Rak Skala Konflik", desc: "Pilah seluruh katalog dari urusan hati sehari-hari sampai takhta, perang, dan kiamat.", acc: "#245e6a", scope: "4 skala konflik" },
    { href: "./pages/mesin-pindah-latar.html", icon: "🧭", title: "Mesin Pindah Latar", desc: "Pilih novel acuan, lalu temukan padanan rasa dan trope di latar cerita yang berbeda.", acc: "#0f5c57", scope: "8 latar tujuan" },
    { href: "./pages/uji-kalimat-pembuka.html", icon: "📖", title: "Uji Kalimat Pembuka", desc: "Baca 1–2 kalimat pertama sinopsis tanpa melihat judul, lalu buka kartu lengkap jika tertarik.", acc: "#1f6f68", scope: "feed 10 pembuka" },
    { href: "./pages/peta-tiga-lapisan-genre.html", icon: "🗂️", title: "Peta 3 Lapisan per Genre", desc: "Setiap genre dibuka tiga lapis: paling populer, kelas menengah, dan harta karun sunyi 0 suka.", acc: "#8a6232", scope: "3 lapisan genre" },
    { href: "./pages/pemburu-kembaran-favorit.html", icon: "🪞", title: "Pemburu Kembaran Favorit", desc: "Pilih 1–3 Favorit Baihe Link, lalu buru kembaran rasa di luar rak itu lengkap dengan alasan kecocokan.", acc: "#0f5c57", scope: "1.982 favorit · belum dibaca" },
    { href: "./pages/peta-hierarki-kuasa.html", icon: "👑", title: "Peta Hierarki & Ketimpangan Kuasa", desc: "Jelajahi atasan–bawahan, guru–murid, putri dan pengawal, senior–junior, beda usia, sampai penguasa dan rakyat.", acc: "#3e5368", scope: "6 relasi kuasa" },
    { href: "./pages/radar-tingkat-luka.html", icon: "💗", title: "Radar Tingkat Luka & Arah Ending", desc: "Geser seberapa kuat hati hari ini, dari manis ringan sampai bittersweet, open, atau bad ending.", acc: "#1f6f68", scope: "5 tingkat luka" },
    { href: "./pages/rak-tarik-ulur.html", icon: "🪢", title: "Rak Tarik-Ulur, Gengsi & Kejar Balik", desc: "Nikah kontrak, pura-pura pacaran, salah paham, rujuk, krematorium kejar istri, dan kabur membawa anak.", acc: "#245e6a", scope: "6 dinamika tarik-ulur" },
    { href: "./pages/peta-gimmick-dunia.html", icon: "🧿", title: "Peta Gimmick & Aturan Dunia Unik", desc: "Sistem, baca pikiran, tukar tubuh, rebirth, infinite flow, serta kutukan dan kemampuan gaib.", acc: "#0f5c57", scope: "6 gimmick dunia" }
  ];

  var PAGE_SIZE_1 = 12;
  var state = { page: 1, q: "", scopes: {}, synLong: 0, books: 0, tags: 0 };

  function hubPageCount() {
    return Math.max(1, Math.ceil(SHELVES.length / PAGE_SIZE_1));
  }

  function currentPageFromUrl() {
    var pages = hubPageCount();
    var p = Number(new URLSearchParams(location.search).get("page") || "1");
    if (!p || p < 1) return 1;
    if (p > pages) return pages;
    return p;
  }

  function setUrlPage(page) {
    var url = new URL(location.href);
    url.searchParams.set("page", String(page));
    history.replaceState(null, "", url.pathname + url.search);
  }

  function shelfHay(sh) {
    return (sh.title + " " + sh.desc + " " + sh.scope + " " + (state.scopes[sh.href] || "")).toLowerCase();
  }

  function visibleShelves() {
    var q = state.q.trim().toLowerCase();
    if (q) {
      return SHELVES.filter(function (sh) { return shelfHay(sh).indexOf(q) >= 0; });
    }
    var start = (state.page - 1) * PAGE_SIZE_1;
    return SHELVES.slice(start, start + PAGE_SIZE_1);
  }

  function pagerHtml() {
    var pages = hubPageCount();
    var html = '<div class="bm-hub-pager" data-hub-pager="1">';
    html += '<button type="button" class="gy-pagebtn" data-hub-page="' + (state.page - 1) + '"' + (state.page <= 1 ? " disabled" : "") + '>← Sebelumnya</button>';
    for (var n = 1; n <= pages; n++) {
      html += '<button type="button" class="gy-pagebtn' + (state.page === n ? " on" : "") + '" data-hub-page="' + n + '">Halaman ' + n + '</button>';
    }
    html += '<button type="button" class="gy-pagebtn" data-hub-page="' + (state.page + 1) + '"' + (state.page >= pages ? " disabled" : "") + '>Berikutnya →</button>';
    html += '</div>';
    return html;
  }

  function shelfHtml(sh) {
    var html = '<a class="bm-shelf" href="' + sh.href + '" style="--acc:' + sh.acc + '">';
    html += '<div class="bm-shelf-top"><div class="bm-ico">' + sh.icon + '</div><div><h2>' + sh.title + '</h2></div></div>';
    html += '<p>' + sh.desc + '</p>';
    html += '<div class="bm-scope"><span class="gy-b gy-b-genre">' + sh.scope + '</span><span class="gy-b gy-b-rak">' + (state.scopes[sh.href] || "") + '</span></div>';
    html += '<div class="bm-go">Lihat koleksi →</div></a>';
    return html;
  }

  function drawShelves(scroll) {
    var list = visibleShelves();
    var searching = !!state.q.trim();
    var html = "";
    html += '<div class="bm-hub-tools gy-search"><div class="gy-searchbox"><span class="gy-ico">⌕</span>';
    html += '<input class="gy-input" id="hub-q" type="search" placeholder="Cari rak dari 27 koleksi…" aria-label="Cari rak" value="' + U.esc(state.q) + '">';
    html += '<button type="button" class="gy-clear" id="hub-q-clear">Hapus</button></div></div>';
    html += '<p class="bm-hub-meta" id="hub-grid-top">';
    if (searching) html += 'Hasil cari rak: ' + C.fmt(list.length) + ' dari 27 rak. Paginasi disembunyikan selama pencarian.';
    else html += 'Halaman ' + state.page + ' · menampilkan ' + list.length + ' rak dari 27.';
    html += '</p>';
    html += '<div class="bm-shelves" id="hub-grid">';
    if (!list.length) html += '<div class="gy-empty">Tidak ada rak yang cocok dengan pencarian itu.</div>';
    for (var s = 0; s < list.length; s++) html += shelfHtml(list[s]);
    html += '</div>';
    if (!searching) html += pagerHtml();
    document.getElementById("hub-shelves").innerHTML = html;
    var input = document.getElementById("hub-q");
    if (input) {
      input.addEventListener("input", function () {
        state.q = input.value;
        drawShelves(false);
        var again = document.getElementById("hub-q");
        if (again) {
          again.focus();
          try { again.selectionStart = again.selectionEnd = again.value.length; } catch (e) {}
        }
      });
    }
    var clear = document.getElementById("hub-q-clear");
    if (clear) clear.addEventListener("click", function () { state.q = ""; drawShelves(false); });
    document.querySelectorAll("[data-hub-page]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (btn.disabled) return;
        var next = Number(btn.getAttribute("data-hub-page"));
        if (next < 1 || next > hubPageCount() || next === state.page) return;
        state.page = next;
        setUrlPage(state.page);
        drawShelves(true);
      });
    });
    if (scroll) {
      var top = document.getElementById("hub-grid-top") || document.getElementById("hub-shelves");
      if (top && top.scrollIntoView) top.scrollIntoView({ behavior: "smooth", block: "start" });
      else window.scrollTo(0, 0);
    }
  }

  function render(cat) {
    var books = cat.books;
    var likes0 = 0, synLong = 0;
    var time = { cepat: 0, semalam: 0, pekan: 0, maraton: 0 };
    for (var i = 0; i < books.length; i++) {
      if (!books[i].likes) likes0++;
      if (books[i].synLen >= 500) synLong++;
      time[C.timeBucket(books[i].pages)]++;
    }
    var cp = M.countAll(books, M.CP);
    var prof = M.countAll(books, M.PROF);
    var cpSum = 0, profSum = 0;
    Object.keys(cp).forEach(function (k) { cpSum += cp[k]; });
    Object.keys(prof).forEach(function (k) { profSum += prof[k]; });

    state.scopes = {
      "./pages/jjwxc-segar-2026.html": "10 judul JJWXC · di luar 52shuku",
      "./pages/arena-duel.html": C.fmt(books.length) + " novel siap diadu",
      "./pages/kencan-buta.html": C.fmt(books.length) + " sampul bisa disegel",
      "./pages/permata-tersembunyi.html": C.fmt(likes0) + " novel belum disorot",
      "./pages/dinamika-cp.html": "8 dinamika · " + C.fmt(cp.rival) + " rival jadi cinta",
      "./pages/waktu-luang.html": C.fmt(time.cepat) + " selingan cepat · " + C.fmt(time.maraton) + " maraton",
      "./pages/profesi-tokoh.html": "7 peran · " + C.fmt(prof.ceo) + " CEO / bos",
      "./pages/kuis-pembaca.html": "50 rekomendasi dari " + C.fmt(books.length) + " novel",
      "./pages/tukar-selera.html": C.fmt(cat.tags.length) + " trope siap ditukar",
      "./pages/papan-bingo.html": "25 kotak · " + C.fmt(books.length) + " novel di katalog",
      "./pages/radar-sinopsis.html": C.fmt(books.length) + " sinopsis siap dipindai",
      "./pages/sidik-jari-penulis.html": C.fmt(cat.authors.length) + " nama penulis di katalog",
      "./pages/peta-koneksi-trope.html": C.fmt(cat.tags.length) + " trope · kemunculan bersama",
      "./pages/rantai-estafet.html": C.fmt(books.length) + " novel siap dilompati",
      "./pages/koleksi-anti-klise.html": "8 kategori pembalik ekspektasi",
      "./pages/radar-ritme-cerita.html": "4 ritme · " + C.fmt(books.length) + " novel terpilah",
      "./pages/satu-premis-banyak-versi.html": "9 premis · 3 versi sorotan",
      "./pages/peta-sifat-tokoh.html": "8 sifat · kombinasi Tokoh A × Tokoh B",
      "./pages/rak-skala-konflik.html": C.fmt(books.length) + " novel terpilah 4 skala",
      "./pages/mesin-pindah-latar.html": C.fmt(books.length) + " judul bisa dipindah latar",
      "./pages/uji-kalimat-pembuka.html": C.fmt(books.length) + " pembuka sinopsis",
      "./pages/peta-tiga-lapisan-genre.html": "9 genre · 3 lapisan",
      "./pages/pemburu-kembaran-favorit.html": C.fmt(books.filter(function (b) { return b.favLink; }).length) + " favorit · cari yang belum dibaca",
      "./pages/peta-hierarki-kuasa.html": "6 relasi · posisi dan ketimpangan kuasa",
      "./pages/radar-tingkat-luka.html": "5 level · dari manis sampai BE/OE",
      "./pages/rak-tarik-ulur.html": "6 dinamika · gengsi dan kejar balik",
      "./pages/peta-gimmick-dunia.html": "6 gimmick · aturan dunia unik"
    };
    state.books = books.length;
    state.tags = cat.tags.length;
    state.synLong = synLong;
    state.page = currentPageFromUrl();
    setUrlPage(state.page);

    document.getElementById("hub-status").innerHTML = "";
    document.getElementById("hub-stats").innerHTML =
      '<div class="gy-stat"><b>' + C.fmt(books.length) + '</b><span>novel Baihe</span></div>' +
      '<div class="gy-stat"><b>' + C.fmt(cat.tags.length) + '</b><span>trope</span></div>' +
      '<div class="gy-stat"><b>27</b><span>rak interaktif</span></div>' +
      '<div class="gy-stat"><b>' + C.fmt(synLong) + '</b><span>sinopsis ≥ 500 karakter</span></div>';
    drawShelves(false);
  }

  C.loadCatalog({ needSyn: true }).then(render).catch(function (err) {
    document.getElementById("hub-status").innerHTML = '<div class="gy-alert">Katalog gagal dimuat: ' + U.esc(err.message || err) + '</div>';
  });
})();
