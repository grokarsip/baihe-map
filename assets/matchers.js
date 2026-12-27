/* Pencocokan dinamika CP, latar/era, dan profesi di seluruh katalog. */
(function (global) {
  "use strict";

  function hasTag(book, list) {
    for (var i = 0; i < list.length; i++) if (book.tagSet.has(list[i])) return true;
    return false;
  }
  function hasGenre(book, list) {
    for (var i = 0; i < list.length; i++) if (book.genre === list[i]) return true;
    return false;
  }
  function hasKw(book, list) {
    var bl = book.blob;
    for (var i = 0; i < list.length; i++) if (bl.indexOf(list[i]) >= 0) return true;
    return false;
  }
  function hit(book, rule) {
    if (rule.tags && hasTag(book, rule.tags)) return true;
    if (rule.genres && hasGenre(book, rule.genres)) return true;
    if (rule.kws && hasKw(book, rule.kws)) return true;
    return false;
  }

  var CP = [
    { id: "rival", label: "Rival Jadi Cinta", tags: ["Musuh Jadi Cinta","Musuh Jadi Kekasih","Rival","Musuh bebuyutan","Cinta & Benci","Cinta dan benci","Dendam & Cinta","Saingan Cinta","Pertarungan Cinta","Musuh lama"], kws: ["rival","musuh jadi","dari musuh","saingan","bermusuhan","musuh bebuyutan"] },
    { id: "dingin", label: "Dingin × Ceria", custom: "dinginCeria" },
    { id: "atasan", label: "Atasan–Bawahan", tags: ["Atasan","Atasan & Bawahan","Atasan dan Bawahan","Atasan galak","Bos","Asisten"], genres: ["CEO & Dunia Kerja","CEO","CEO / Kantor","Dunia Kerja","Kantor"], kws: ["atasan","bawahan","sekretaris","asisten"] },
    { id: "mantan", label: "Mantan Balikan", tags: ["Balikan","Mantan Kekasih","Balikan setelah putus","Rujuk Kembali","Mantan","Mantan Istri","Mantan pacar","Mantan tunangan","Putus dan Kembali","Menyesal lalu mengejar kembali","Kesempatan Kedua"], genres: ["Mantan Kekasih"], kws: ["mantan","balikan","rujuk","kembali bersama"] },
    { id: "usia", label: "Age Gap", tags: ["Perbedaan Usia","Selisih usia","Pasangan Lebih Muda","Kakak Perempuan Dewasa"], kws: ["selisih usia","perbedaan usia","lebih tua darinya","jauh lebih muda","kakak perempuan dewasa"] },
    { id: "guru", label: "Guru–Murid", tags: ["Guru & Murid","Guru","Guru privat"], genres: ["Guru & Murid"], kws: ["guru","murid","dosen","pengajar"] },
    { id: "kecil", label: "Teman Masa Kecil", tags: ["Teman Masa Kecil","Cinta Masa Kecil","Diasuh sejak kecil","Cinta Pertama","Cinta pertama","Cinta Pertama yang Tak Terlupakan","Idola masa kecil"], genres: ["Teman Masa Kecil","Cinta Pertama"], kws: ["masa kecil","teman kecil","sahabat kecil","tumbuh bersama","sejak kecil"] },
    { id: "pura", label: "Pura-Pura Pacaran", tags: ["Pura-pura Pacaran","Pura-pura berpacaran","Pacar pura-pura","Kekasih Palsu","Tunangan palsu","Pernikahan pura-pura","Pura-pura Jadi Nyata","Pasangan kontrak","Pernikahan Kontrak","Nikah Dulu, Cinta Kemudian","Nikah Dulu Cinta Kemudian"], genres: ["Pernikahan Kontrak","Pernikahan Kontrak / Manis"], kws: ["pura-pura pacaran","pacaran palsu","pacar palsu","pura-pura berpacaran","pura pura pacaran"] }
  ];

  var ERA = [
    { id: "istana", label: "Istana & Kekaisaran Kuno", tags: ["Kuno / Kerajaan","Putri","Kaisar","Kaisar perempuan","Putri Sulung","Intrik Kekuasaan","Pernikahan politik","Ujian Kekaisaran","Ibu suri","Bangsawan","Novel Kuno","Kuno Dunia Alternatif"], genres: ["Istana & Kerajaan","Sejarah","Historical / Istana","Istana","Kerajaan","Putri & Bangsawan","Kuno","Sejarah & Istana"], kws: ["istana","kaisar","kerajaan","dinasti","permaisuri","kekaisaran"] },
    { id: "minguo", label: "Era Republik (Minguo)", tags: ["Era Republik Tiongkok"], kws: ["republik","minguo","民国","era republik","masa republik"] },
    { id: "kampus", label: "Kampus & Sekolah", tags: ["Sekolah / Kampus","Masa Remaja","Masa muda","Romansa Muda","Kakak kelas","Adik kelas","Teman sebangku","Universitas","Kampus Bangsawan"], genres: ["Kampus","Sekolah","Kampus & Sekolah","Kampus & Masa Muda","Masa Muda","Romansa Muda"], kws: ["kampus","sekolah","universitas","mahasiswa"] },
    { id: "hiburan", label: "Dunia Hiburan", tags: ["Dunia Hiburan","Influencer","Siaran Langsung","Hiburan Korea","Akting","Penyanyi","Streamer"], genres: ["Dunia Hiburan","Modern / Entertainment","Aktris & Film","Aktris","Entertainment / Idola","Idola","Musik"], kws: ["aktris","idola","selebriti","dunia hiburan","syuting"] },
    { id: "kiamat", label: "Kiamat & Survival", tags: ["Kiamat","Kiamat & Sci-Fi","Bertahan Hidup","Bertahan di Alam Liar","Bencana","Aliran Tak Terbatas"], genres: ["Kiamat","Dunia Kiamat","Infinite Flow / Survival","Zombie","Tanah Tandus"], kws: ["kiamat","zombie","bertahan hidup","apokalips","survival"] },
    { id: "xianxia", label: "Kultivasi & Xianxia", tags: ["Kultivasi / Xianxia","Wuxia / Persilatan","Siluman & Iblis","Jianghu"], genres: ["Kultivasi & Xianxia","Kultivasi","Xianxia","Xianxia / Kultivasi","Fantasi & Kultivasi","Fantasi / Kultivasi","Wuxia & Persilatan","Dunia Persilatan"], kws: ["kultivasi","xianxia","kultivator"] },
    { id: "scifi", label: "Interstellar & Sci-Fi", tags: ["Sci-Fi / Antarbintang","Masa Depan Alternatif","Dunia Masa Depan","Sentinel & Guide","Mecha"], genres: ["Sci-Fi","Antarbintang","Interstellar / Militer","ABO","Misteri / Sci-Fi","Dunia Masa Depan","Siberpunk","Mecha","Sentinel & Guide","Robot","Gim Holografik"], kws: ["antarbintang","interstellar","luar angkasa","sci-fi"] },
    { id: "modern", label: "Modern Urban", tags: ["Modern","Kehidupan Sehari-hari"], genres: ["Modern","Romansa Modern","Kota","Kehidupan Kota","Modern / Slice of Life"], kws: ["kota modern","kehidupan kota"] }
  ];

  var PROF = [
    { id: "aktris", label: "Aktris / Idol / Hiburan", tags: ["Dunia Hiburan","Influencer","Akting","Penyanyi","Streamer","Siaran Langsung"], genres: ["Dunia Hiburan","Aktris & Film","Aktris","Entertainment / Idola","Idola"], kws: ["aktris","aktor","idola","selebriti","penyanyi","sutradara"] },
    { id: "ceo", label: "CEO / Bos / Konglomerat", tags: ["CEO / Dunia Kerja","Bos","Keluarga Kaya","Konglomerat","Pengusaha","Direktur dingin","Atasan"], genres: ["CEO & Dunia Kerja","CEO","CEO / Kantor","Keluarga Kaya","Dunia Kerja"], kws: ["ceo","direktur","konglomerat","presiden direktur"] },
    { id: "dokter", label: "Dokter / Medis / Psikolog", tags: ["Dokter","Tabib","Rumah sakit","Psikiater","Dokter Forensik","Dokter dan Pasien"], kws: ["dokter","psikiater","psikolog","rumah sakit","perawat","tabib","klinik"] },
    { id: "detektif", label: "Detektif / Polisi / Investigasi", tags: ["Misteri / Detektif","Polisi","Kapten detektif","Polisi kriminal","Jaksa","Hakim","Penyelidik gaib"], genres: ["Detektif","Kriminal"], kws: ["detektif","polisi","investigasi","penyidik","kriminal"] },
    { id: "jenderal", label: "Jenderal / Pendekar / Militer", tags: ["Jenderal","Peperangan & Jenderal","Jenderal muda","Tentara","Kolonel","Marsekal","Wuxia / Persilatan"], genres: ["Peperangan & Jenderal","Jenderal","Interstellar / Militer","Wuxia & Persilatan"], kws: ["jenderal","pendekar","militer","tentara","panglima"] },
    { id: "bangsawan", label: "Kaisar / Putri / Bangsawan", tags: ["Kaisar","Kaisar perempuan","Putri","Putri Sulung","Bangsawan","Ibu suri","Adipati","Ratu"], genres: ["Putri & Bangsawan","Istana & Kerajaan","Kerajaan","Istana"], kws: ["kaisar","putri","permaisuri","bangsawan","ratu"] },
    { id: "guru", label: "Guru / Dosen / Pelajar", tags: ["Guru & Murid","Guru","Sekolah / Kampus","Universitas","Siswa teladan","Si Jenius Sekolah"], genres: ["Kampus","Sekolah","Guru & Murid","Kampus & Sekolah"], kws: ["guru","dosen","pelajar","mahasiswa","murid","pengajar"] }
  ];

  function dinginCeria(book) {
    var cold = hasTag(book, ["Si Dingin","Sosok dingin yang sulit didekati","Dingin di luar","Direktur dingin"]) || book.blob.indexOf("dingin") >= 0;
    var warm = hasKw(book, ["ceria","riang","hangat","periang","ceria hati"]);
    return cold && warm;
  }

  function matchRule(book, rule) {
    if (rule.custom === "dinginCeria") return dinginCeria(book);
    return hit(book, rule);
  }

  function countAll(books, rules) {
    var out = {};
    for (var r = 0; r < rules.length; r++) {
      var n = 0;
      for (var i = 0; i < books.length; i++) if (matchRule(books[i], rules[r])) n++;
      out[rules[r].id] = n;
    }
    return out;
  }

  function filterBy(books, rules, id) {
    var rule = null;
    for (var i = 0; i < rules.length; i++) if (rules[i].id === id) rule = rules[i];
    if (!rule) return books.slice();
    return books.filter(function (b) { return matchRule(b, rule); });
  }

  var OPPOSITE = {
    modern: ["istana","xianxia","kiamat","scifi"],
    istana: ["modern","hiburan","kampus"],
    kampus: ["istana","ceo","xianxia"],
    hiburan: ["kiamat","xianxia","detektif"],
    kiamat: ["modern","kampus","hiburan"],
    xianxia: ["modern","hiburan","kampus"],
    scifi: ["istana","kampus","modern"],
    minguo: ["modern","scifi","kampus"]
  };

  global.BaiheMatchers = {
    CP: CP,
    ERA: ERA,
    PROF: PROF,
    matchRule: matchRule,
    countAll: countAll,
    filterBy: filterBy,
    OPPOSITE: OPPOSITE,
    hasTag: hasTag,
    hasGenre: hasGenre,
    hasKw: hasKw
  };
})(window);
