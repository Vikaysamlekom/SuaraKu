/* ============================================================
   SUARAKU — data.js
   Berisi data dummy (seed), konstanta, dan seluruh fungsi
   yang berhubungan dengan localStorage.

   Catatan: karena project ini frontend-only, "database" kita
   adalah localStorage browser. Semua fungsi ditulis modular
   agar mudah dibaca dan dikembangkan.
   ============================================================ */

/* ---------- Konstanta ---------- */
const STORAGE_KEY = "suaraku_laporan";
const USER_KEY = "suaraku_user";
const THEME_KEY = "suaraku_theme";
const ADMIN_KEY = "suaraku_admin";
const FLASH_KEY = "suaraku_flash";

// Daftar kategori sesuai brief
const KATEGORI_LIST = [
  "Jaringan/Wi-Fi",
  "Fasilitas Kelas",
  "Parkir",
  "Kebersihan",
  "Keamanan",
  "Toilet",
  "Kantin",
  "Perpustakaan",
  "Lainnya",
];

// Daftar lokasi/gedung kampus
const LOKASI_LIST = [
  "Gedung A",
  "Gedung B",
  "Gedung C",
  "Gedung D",
  "Perpustakaan",
  "Parkiran Utara",
  "Parkiran Selatan",
  "Kantin",
  "Auditorium",
  "Lapangan",
];

// Alur status tindak lanjut
const STATUS_LIST = ["Dikirim", "Diverifikasi", "Sedang Diproses", "Selesai", "Ditolak"];

// Bobot urgensi untuk menghitung skor prioritas
const BOBOT_URGENSI = { Rendah: 1, Sedang: 3, Tinggi: 5 };

// Peta tampilan status (kelas CSS + ikon Font Awesome)
const PETA_STATUS = {
  Dikirim: { kelas: "status-dikirim", timeline: "tl-dikirim", ikon: "fa-paper-plane" },
  Diverifikasi: { kelas: "status-verifikasi", timeline: "tl-verifikasi", ikon: "fa-clipboard-check" },
  "Sedang Diproses": { kelas: "status-proses", timeline: "tl-proses", ikon: "fa-gears" },
  Selesai: { kelas: "status-selesai", timeline: "tl-selesai", ikon: "fa-circle-check" },
  Ditolak: { kelas: "status-ditolak", timeline: "tl-ditolak", ikon: "fa-circle-xmark" },
};

/* ---------- Helper tanggal ---------- */
// Mengambil tanggal hari ini dalam format YYYY-MM-DD (zona waktu lokal)
function hariIni() {
  const sekarang = new Date();
  const lokal = new Date(sekarang.getTime() - sekarang.getTimezoneOffset() * 60000);
  return lokal.toISOString().slice(0, 10);
}

// Menambah n hari pada tanggal berformat YYYY-MM-DD
function tambahHari(tanggal, jumlahHari) {
  const d = new Date(tanggal + "T00:00:00");
  d.setDate(d.getDate() + jumlahHari);
  const lokal = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return lokal.toISOString().slice(0, 10);
}

// Format tanggal menjadi contoh: "21 Okt 2026"
function formatTanggal(tanggal) {
  if (!tanggal) return "-";
  const d = new Date(tanggal.length === 10 ? tanggal + "T00:00:00" : tanggal);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

// Format tanggal panjang: "Sabtu, 21 Oktober 2026"
function formatTanggalPanjang(tanggal) {
  if (!tanggal) return "-";
  const d = new Date(tanggal.length === 10 ? tanggal + "T00:00:00" : tanggal);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

/* ---------- Helper penyimpanan (localStorage) ---------- */
// Membaca data JSON dari localStorage dengan aman (try/catch)
function bacaPenyimpanan(kunci, cadangan = null) {
  try {
    const mentah = localStorage.getItem(kunci);
    return mentah === null ? cadangan : JSON.parse(mentah);
  } catch (error) {
    console.warn("Gagal membaca localStorage:", error);
    return cadangan;
  }
}

// Menyimpan data JSON ke localStorage + memberi sinyal perubahan data
function tulisPenyimpanan(kunci, nilai) {
  try {
    localStorage.setItem(kunci, JSON.stringify(nilai));
    // Event ini dipakai dashboard agar grafik ikut ter-update
    window.dispatchEvent(new CustomEvent("suaraku:dataBerubah", { detail: { kunci } }));
    return true;
  } catch (error) {
    console.error("Gagal menyimpan ke localStorage:", error);
    return false;
  }
}

/* ---------- Foto demo (SVG Base64/Data URI) ---------- */
// Membuat gambar placeholder demo agar kartu laporan punya foto.
// File asli hasil upload pengguna tetap memakai FileReader (data URL).
function buatFotoDemo(teks, warnaA, warnaB) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
      <defs>
        <linearGradient id="grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="${warnaA}" />
          <stop offset="1" stop-color="${warnaB}" />
        </linearGradient>
      </defs>
      <rect width="800" height="500" fill="url(#grad)" />
      <circle cx="120" cy="80" r="150" fill="#ffffff" opacity="0.07" />
      <circle cx="700" cy="430" r="190" fill="#ffffff" opacity="0.06" />
      <rect x="70" y="150" width="660" height="200" rx="22" fill="#ffffff" opacity="0.12" />
      <text x="400" y="238" font-family="Arial, Helvetica, sans-serif" font-size="30" font-weight="bold"
        fill="#ffffff" text-anchor="middle">${teks}</text>
      <text x="400" y="280" font-family="Arial, Helvetica, sans-serif" font-size="18"
        fill="#ffffff" opacity="0.8" text-anchor="middle">Foto Bukti Demo — SUARAKU</text>
    </svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.trim());
}

/* ---------- Riwayat status otomatis untuk seed ---------- */
// Membuat riwayat timeline berdasarkan status akhir sebuah laporan.
function buatRiwayat(tanggalDikirim, statusAkhir, catatanAkhir = "") {
  const riwayat = [
    {
      status: "Dikirim",
      tanggal: tanggalDikirim,
      catatan: "Laporan diterima oleh sistem SUARAKU.",
    },
  ];

  if (statusAkhir === "Dikirim") return riwayat;

  if (statusAkhir === "Ditolak") {
    riwayat.push({
      status: "Ditolak",
      tanggal: tambahHari(tanggalDikirim, 2),
      catatan: catatanAkhir || "Laporan ditolak karena tidak sesuai kriteria.",
    });
    return riwayat;
  }

  riwayat.push({
    status: "Diverifikasi",
    tanggal: tambahHari(tanggalDikirim, 1),
    catatan: "Laporan diverifikasi petugas dan diteruskan ke unit terkait.",
  });

  if (statusAkhir === "Diverifikasi") return riwayat;

  riwayat.push({
    status: "Sedang Diproses",
    tanggal: tambahHari(tanggalDikirim, 3),
    catatan:
      statusAkhir === "Sedang Diproses" && catatanAkhir
        ? catatanAkhir
        : "Perbaikan sedang dikerjakan oleh unit terkait.",
  });

  if (statusAkhir === "Sedang Diproses") return riwayat;

  riwayat.push({
    status: "Selesai",
    tanggal: tambahHari(tanggalDikirim, 7),
    catatan: catatanAkhir || "Masalah telah ditangani dan laporan ditutup.",
  });

  return riwayat;
}

/* ---------- Data dummy (seed) ---------- */
// ±15 laporan realistis dengan kategori, lokasi, status, dan vote berbeda.
const SEED_LAPORAN = [
  {
    id: 1,
    judul: "Wi-Fi Gedung B sering putus saat jam kuliah",
    deskripsi:
      "Koneksi Wi-Fi di Gedung B terutama lantai 2 sering terputus saat jam kuliah ramai. Mahasiswa jadi kesulitan mengakses materi daring, mengirim tugas, dan membuka portal akademik. Gangguan terjadi hampir setiap hari pada pukul 09.00–12.00.",
    kategori: "Jaringan/Wi-Fi",
    lokasi: "Gedung B",
    detailLokasi: "Lantai 2, koridor dekat ruang B204",
    urgensi: "Tinggi",
    status: "Sedang Diproses",
    anonim: false,
    pelapor: "Rina",
    foto: [buatFotoDemo("Wi-Fi Gedung B", "#4f46e5", "#312e81")],
    vote: 34,
    votedBy: [],
    komentar: [
      {
        nama: "Bagas",
        isi: "Saya juga mengalami hal yang sama. Saat presentasi kelompok malah tiba-tiba terputus.",
        tanggal: "2026-10-22",
      },
      {
        nama: "Rina",
        isi: "Update: access point lantai 2 sudah dicek, katanya menunggu penggantian perangkat.",
        tanggal: "2026-10-27",
      },
    ],
    riwayat: buatRiwayat(
      "2026-10-21",
      "Sedang Diproses",
      "Tim IT sudah mengecek access point lantai 2 dan menunggu penggantian perangkat."
    ),
    tanggal: "2026-10-21",
  },
  {
    id: 2,
    judul: "Proyektor ruang A203 tidak menyala",
    deskripsi:
      "Proyektor di ruang A203 tidak menyala sejak minggu lalu. Dosen terpaksa memakai papan tulis dan mahasiswa tidak bisa melihat materi presentasi. Sudah dicoba mengganti kabel HDMI tetapi tetap tidak ada gambar.",
    kategori: "Fasilitas Kelas",
    lokasi: "Gedung A",
    detailLokasi: "Ruang A203, lantai 2",
    urgensi: "Tinggi",
    status: "Diverifikasi",
    anonim: false,
    pelapor: "Bagas",
    foto: [buatFotoDemo("Proyektor A203", "#0f766e", "#134e4a")],
    vote: 18,
    votedBy: [],
    komentar: [
      {
        nama: "Dosen Pengampu",
        isi: "Mohon segera diperbaiki karena ruang ini dipakai untuk ujian presentasi minggu depan.",
        tanggal: "2026-10-26",
      },
    ],
    riwayat: buatRiwayat("2026-10-24", "Diverifikasi"),
    tanggal: "2026-10-24",
  },
  {
    id: 3,
    judul: "Parkiran utara penuh sebelum jam 8 pagi",
    deskripsi:
      "Area parkir utara sudah penuh sebelum pukul 08.00, sehingga mahasiswa yang datang lebih siang terpaksa memarkir kendaraan di bahu jalan. Kondisi ini membuat akses keluar-masuk kampus tersendat dan rawan kecelakaan.",
    kategori: "Parkir",
    lokasi: "Parkiran Utara",
    detailLokasi: "Area motor dan mobil",
    urgensi: "Sedang",
    status: "Dikirim",
    anonim: true,
    pelapor: "Anonim",
    foto: [buatFotoDemo("Parkiran Utara", "#b45309", "#78350f")],
    vote: 27,
    votedBy: [],
    komentar: [
      {
        nama: "Andi",
        isi: "Sebaiknya dibuat sistem parkir bertingkat atau penambahan lahan di sisi timur.",
        tanggal: "2026-11-03",
      },
    ],
    riwayat: buatRiwayat("2026-11-02", "Dikirim"),
    tanggal: "2026-11-02",
  },
  {
    id: 4,
    judul: "AC ruang kelas C101 tidak dingin",
    deskripsi:
      "AC di ruang C101 hanya mengeluarkan angin tanpa dingin. Ruangan menjadi sangat panas terutama saat kuliah siang, sehingga mahasiswa sulit berkonsentrasi. Suara AC juga berisik dan mengganggu saat presentasi.",
    kategori: "Fasilitas Kelas",
    lokasi: "Gedung C",
    detailLokasi: "Ruang C101, lantai 1",
    urgensi: "Sedang",
    status: "Selesai",
    anonim: false,
    pelapor: "Dinda",
    foto: [buatFotoDemo("AC C101", "#0369a1", "#0c4a6e")],
    vote: 21,
    votedBy: [],
    komentar: [
      {
        nama: "Dinda",
        isi: "Terima kasih, AC sudah dingin lagi setelah teknisi datang kemarin.",
        tanggal: "2026-10-23",
      },
    ],
    riwayat: buatRiwayat("2026-10-14", "Selesai", "AC sudah dibersihkan dan freon ditambah oleh teknisi."),
    tanggal: "2026-10-14",
  },
  {
    id: 5,
    judul: "Toilet lantai 1 Gedung D bau dan air keran mati",
    deskripsi:
      "Toilet lantai 1 Gedung D berbau tidak sedap sejak beberapa hari lalu dan air keran tidak mengalir. Banyak mahasiswa harus naik ke lantai lain. Kebersihan toilet juga kurang terjaga karena tempat sampah sudah penuh.",
    kategori: "Toilet",
    lokasi: "Gedung D",
    detailLokasi: "Toilet lantai 1, sayap kanan",
    urgensi: "Tinggi",
    status: "Sedang Diproses",
    anonim: true,
    pelapor: "Anonim",
    foto: [buatFotoDemo("Toilet Gedung D", "#7c3aed", "#4c1d95")],
    vote: 30,
    votedBy: [],
    komentar: [
      {
        nama: "Sari",
        isi: "Semoga segera diperbaiki, ini sudah mengganggu kegiatan di lantai 1.",
        tanggal: "2026-10-29",
      },
    ],
    riwayat: buatRiwayat("2026-10-27", "Sedang Diproses", "Petugas kebersihan sudah melakukan penyemprotan dan pengecekan pompa air."),
    tanggal: "2026-10-27",
  },
  {
    id: 6,
    judul: "Lampu koridor perpustakaan mati",
    deskripsi:
      "Beberapa lampu di koridor lantai 2 perpustakaan mati sehingga area baca menjadi gelap. Mahasiswa yang belajar sampai sore kesulitan membaca buku. Mohon dilakukan pengecekan instalasi listrik.",
    kategori: "Perpustakaan",
    lokasi: "Perpustakaan",
    detailLokasi: "Lantai 2, koridor rak buku",
    urgensi: "Sedang",
    status: "Diverifikasi",
    anonim: false,
    pelapor: "Fajar",
    foto: [buatFotoDemo("Lampu Perpustakaan", "#1d4ed8", "#1e3a8a")],
    vote: 12,
    votedBy: [],
    komentar: [],
    riwayat: buatRiwayat("2026-10-30", "Diverifikasi"),
    tanggal: "2026-10-30",
  },
  {
    id: 7,
    judul: "Kantin kampus buka terlalu siang",
    deskripsi:
      "Kantin kampus baru buka pukul 10.00 padahal banyak mahasiswa sudah mulai kuliah pukul 07.30. Mahasiswa yang belum sarapan kesulitan membeli makanan pada jam istirahat pertama.",
    kategori: "Kantin",
    lokasi: "Kantin",
    detailLokasi: "Kantin utama, depan Gedung B",
    urgensi: "Rendah",
    status: "Ditolak",
    anonim: false,
    pelapor: "Sari",
    foto: [],
    vote: 5,
    votedBy: [],
    komentar: [
      {
        nama: "Admin SUARAKU",
        isi: "Laporan ditolak karena jam operasional kantin merupakan kewenangan mitra pengelola, bukan unit fasilitas kampus.",
        tanggal: "2026-10-21",
      },
    ],
    riwayat: buatRiwayat(
      "2026-10-19",
      "Ditolak",
      "Jam operasional kantin dikelola mitra, silakan sampaikan langsung ke pengelola kantin."
    ),
    tanggal: "2026-10-19",
  },
  {
    id: 8,
    judul: "Sampah menumpuk di belakang Gedung A",
    deskripsi:
      "Tumpukan sampah di area belakang Gedung A sudah tidak tertampung dan menimbulkan bau menyengat. Sampah juga berserakan hingga ke area parkir sepeda. Perlu penambahan bak sampah dan jadwal pengangkutan yang lebih rutin.",
    kategori: "Kebersihan",
    lokasi: "Gedung A",
    detailLokasi: "Area belakang gedung, dekat parkir sepeda",
    urgensi: "Tinggi",
    status: "Selesai",
    anonim: true,
    pelapor: "Anonim",
    foto: [
      buatFotoDemo("Sampah Gedung A", "#15803d", "#14532d"),
      buatFotoDemo("Area Parkir Sepeda", "#166534", "#052e16"),
    ],
    vote: 40,
    votedBy: [],
    komentar: [
      {
        nama: "Yusuf",
        isi: "Setuju, baunya sampai ke ruang kelas lantai 1 kalau siang.",
        tanggal: "2026-10-17",
      },
      {
        nama: "Admin SUARAKU",
        isi: "Sampah sudah diangkut dan bak tambahan sudah dipasang di area tersebut.",
        tanggal: "2026-10-23",
      },
    ],
    riwayat: buatRiwayat("2026-10-16", "Selesai", "Sampah telah diangkut dan ditambahkan dua bak sampah baru."),
    tanggal: "2026-10-16",
  },
  {
    id: 9,
    judul: "Parkir motor liar menutup jalur pejalan kaki",
    deskripsi:
      "Banyak motor diparkir di sepanjang jalur pejalan kaki dekat gerbang selatan. Pejalan kaki terpaksa turun ke jalan kendaraan sehingga rawan terserempet. Perlu rambu larangan parkir dan penataan ulang area parkir.",
    kategori: "Keamanan",
    lokasi: "Parkiran Selatan",
    detailLokasi: "Jalur pejalan kaki dekat gerbang selatan",
    urgensi: "Sedang",
    status: "Dikirim",
    anonim: false,
    pelapor: "Andi",
    foto: [buatFotoDemo("Jalur Pejalan Kaki", "#dc2626", "#7f1d1d")],
    vote: 16,
    votedBy: [],
    komentar: [],
    riwayat: buatRiwayat("2026-11-05", "Dikirim"),
    tanggal: "2026-11-05",
  },
  {
    id: 10,
    judul: "Koneksi Wi-Fi di perpustakaan sangat lambat",
    deskripsi:
      "Wi-Fi di perpustakaan lantai 3 sangat lambat saat digunakan untuk mengunduh jurnal. Kecepatan turun drastis pada jam sibuk dan sering gagal terhubung ke portal jurnal kampus.",
    kategori: "Jaringan/Wi-Fi",
    lokasi: "Perpustakaan",
    detailLokasi: "Lantai 3, area diskusi",
    urgensi: "Sedang",
    status: "Dikirim",
    anonim: false,
    pelapor: "Nadia",
    foto: [],
    vote: 14,
    votedBy: [],
    komentar: [],
    riwayat: buatRiwayat("2026-11-07", "Dikirim"),
    tanggal: "2026-11-07",
  },
  {
    id: 11,
    judul: "Kursi kuliah banyak yang rusak di Gedung C",
    deskripsi:
      "Kursi di ruang C302 banyak yang sandarannya patah dan tidak bisa ditegakkan. Mahasiswa harus duduk hati-hati agar tidak terjatuh. Setidaknya ada delapan kursi yang perlu diganti.",
    kategori: "Fasilitas Kelas",
    lokasi: "Gedung C",
    detailLokasi: "Ruang C302, lantai 3",
    urgensi: "Tinggi",
    status: "Sedang Diproses",
    anonim: false,
    pelapor: "Yusuf",
    foto: [buatFotoDemo("Kursi C302", "#c2410c", "#7c2d12")],
    vote: 23,
    votedBy: [],
    komentar: [
      {
        nama: "Melati",
        isi: "Kursi paling belakang juga goyang, semoga bisa diganti sebelum ujian.",
        tanggal: "2026-11-01",
      },
    ],
    riwayat: buatRiwayat("2026-10-29", "Sedang Diproses", "Pengadaan kursi pengganti sedang diproses bagian sarana prasarana."),
    tanggal: "2026-10-29",
  },
  {
    id: 12,
    judul: "Penerangan parkiran selatan minim",
    deskripsi:
      "Lampu di area parkiran selatan hanya menyala sebagian. Saat pulang malam, area parkir menjadi gelap dan rawan tindak kejahatan. Mahasiswa merasa tidak aman mengambil kendaraan sendirian.",
    kategori: "Keamanan",
    lokasi: "Parkiran Selatan",
    detailLokasi: "Area parkir motor, sisi timur",
    urgensi: "Tinggi",
    status: "Diverifikasi",
    anonim: true,
    pelapor: "Anonim",
    foto: [buatFotoDemo("Parkiran Selatan", "#475569", "#1e293b")],
    vote: 25,
    votedBy: [],
    komentar: [
      {
        nama: "Reza",
        isi: "Sangat setuju, kemarin saya pulang jam 19.00 dan area parkir sudah gelap.",
        tanggal: "2026-11-02",
      },
    ],
    riwayat: buatRiwayat("2026-11-01", "Diverifikasi"),
    tanggal: "2026-11-01",
  },
  {
    id: 13,
    judul: "Buku referensi perpustakaan banyak yang hilang",
    deskripsi:
      "Beberapa buku referensi wajib di rak lantai 2 tidak ditemukan padahal statusnya tersedia di katalog. Mahasiswa kesulitan meminjam buku untuk tugas akhir. Mohon dilakukan pendataan ulang koleksi.",
    kategori: "Perpustakaan",
    lokasi: "Perpustakaan",
    detailLokasi: "Lantai 2, rak referensi",
    urgensi: "Rendah",
    status: "Dikirim",
    anonim: false,
    pelapor: "Melati",
    foto: [],
    vote: 8,
    votedBy: [],
    komentar: [],
    riwayat: buatRiwayat("2026-11-08", "Dikirim"),
    tanggal: "2026-11-08",
  },
  {
    id: 14,
    judul: "Antrean kantin terlalu panjang saat jam istirahat",
    deskripsi:
      "Antrean di kantin sangat panjang pada jam istirahat sehingga mahasiswa tidak sempat makan sebelum kelas berikutnya. Diperlukan penambahan loket atau pengaturan alur antrean yang lebih baik.",
    kategori: "Kantin",
    lokasi: "Kantin",
    detailLokasi: "Loket utama",
    urgensi: "Sedang",
    status: "Selesai",
    anonim: false,
    pelapor: "Reza",
    foto: [buatFotoDemo("Antrean Kantin", "#ea580c", "#9a3412")],
    vote: 19,
    votedBy: [],
    komentar: [
      {
        nama: "Admin SUARAKU",
        isi: "Sudah ditambah dua loket pembayaran dan alur antrean dipisahkan.",
        tanggal: "2026-11-06",
      },
    ],
    riwayat: buatRiwayat("2026-11-04", "Selesai", "Ditambahkan dua loket pembayaran untuk mengurangi antrean."),
    tanggal: "2026-11-04",
  },
  {
    id: 15,
    judul: "Genangan air di depan Gedung B saat hujan",
    deskripsi:
      "Saat hujan deras, air menggenang di halaman depan Gedung B hingga setinggi mata kaki. Mahasiswa harus melewati genangan untuk masuk ke gedung. Diduga saluran drainase tersumbat daun dan sampah.",
    kategori: "Kebersihan",
    lokasi: "Gedung B",
    detailLokasi: "Halaman depan, jalur masuk utama",
    urgensi: "Sedang",
    status: "Sedang Diproses",
    anonim: true,
    pelapor: "Anonim",
    foto: [buatFotoDemo("Genangan Gedung B", "#0891b2", "#164e63")],
    vote: 22,
    votedBy: [],
    komentar: [],
    riwayat: buatRiwayat("2026-10-25", "Sedang Diproses", "Saluran drainase sedang dibersihkan oleh petugas kebersihan."),
    tanggal: "2026-10-25",
  },
];

/* ---------- Fungsi data laporan ---------- */
// Deep copy seed supaya objek asli tidak ikut termutasi
function salinSeed() {
  return JSON.parse(JSON.stringify(SEED_LAPORAN));
}

// Memastikan setiap laporan punya field lengkap (antisipasi data lama/rusak)
function normalisasiLaporan(laporan) {
  return {
    id: Number(laporan.id) || 0,
    judul: laporan.judul || "Tanpa judul",
    deskripsi: laporan.deskripsi || "",
    kategori: laporan.kategori || "Lainnya",
    lokasi: laporan.lokasi || "-",
    detailLokasi: laporan.detailLokasi || "",
    urgensi: BOBOT_URGENSI[laporan.urgensi] ? laporan.urgensi : "Sedang",
    status: PETA_STATUS[laporan.status] ? laporan.status : "Dikirim",
    anonim: Boolean(laporan.anonim),
    pelapor: laporan.pelapor || (laporan.anonim ? "Anonim" : "Mahasiswa"),
    foto: Array.isArray(laporan.foto) ? laporan.foto : [],
    vote: Number(laporan.vote) || 0,
    votedBy: Array.isArray(laporan.votedBy) ? laporan.votedBy : [],
    komentar: Array.isArray(laporan.komentar) ? laporan.komentar : [],
    riwayat:
      Array.isArray(laporan.riwayat) && laporan.riwayat.length > 0
        ? laporan.riwayat
        : [
            {
              status: laporan.status || "Dikirim",
              tanggal: laporan.tanggal || hariIni(),
              catatan: "",
            },
          ],
    tanggal: laporan.tanggal || hariIni(),
  };
}

// Mengambil semua laporan. Seed otomatis dimuat jika localStorage kosong.
function getSemuaLaporan() {
  let data = bacaPenyimpanan(STORAGE_KEY, null);

  if (!Array.isArray(data) || data.length === 0) {
    data = salinSeed();
    tulisPenyimpanan(STORAGE_KEY, data);
  }

  return data.map(normalisasiLaporan);
}

// Menyimpan seluruh array laporan
function simpanSemuaLaporan(daftar) {
  return tulisPenyimpanan(STORAGE_KEY, daftar);
}

// Mencari satu laporan berdasarkan id (string dari URL juga bisa)
function cariLaporan(id) {
  return getSemuaLaporan().find((laporan) => String(laporan.id) === String(id));
}

// Menambah laporan baru dari form
function tambahLaporan(dataBaru) {
  const semua = getSemuaLaporan();
  const idBaru = semua.reduce((maks, laporan) => Math.max(maks, Number(laporan.id) || 0), 0) + 1;
  const tanggal = dataBaru.tanggal || hariIni();

  const laporanBaru = {
    id: idBaru,
    judul: dataBaru.judul,
    deskripsi: dataBaru.deskripsi,
    kategori: dataBaru.kategori,
    lokasi: dataBaru.lokasi,
    detailLokasi: dataBaru.detailLokasi || "",
    urgensi: dataBaru.urgensi || "Sedang",
    status: "Dikirim",
    anonim: Boolean(dataBaru.anonim),
    pelapor: dataBaru.anonim ? "Anonim" : dataBaru.pelapor || "Mahasiswa",
    foto: Array.isArray(dataBaru.foto) ? dataBaru.foto : [],
    vote: 0,
    votedBy: [],
    komentar: [],
    riwayat: [
      {
        status: "Dikirim",
        tanggal,
        catatan: "Laporan baru dikirim melalui form SUARAKU.",
      },
    ],
    tanggal,
  };

  semua.push(laporanBaru);
  const berhasil = simpanSemuaLaporan(semua);
  return berhasil ? laporanBaru : null;
}

// Menghapus semua data lalu memuat ulang seed demo
function resetDataDemo() {
  const data = salinSeed();
  tulisPenyimpanan(STORAGE_KEY, data);
  return data;
}

/* ---------- Voting & prioritas ---------- */
// Skor prioritas = (vote × 2) + bobot urgensi
function hitungSkor(laporan) {
  const vote = Number(laporan.vote) || 0;
  const bobot = BOBOT_URGENSI[laporan.urgensi] || 1;
  return vote * 2 + bobot;
}

// Label prioritas mengikuti skor, tetapi tidak boleh di bawah urgensi pelapor
function labelPrioritas(skor, urgensi = "Rendah") {
  const labelSkor =
    skor <= 15 ? "Rendah" : skor <= 35 ? "Sedang" : skor <= 55 ? "Tinggi" : "Kritis";
  const urutan = ["Rendah", "Sedang", "Tinggi", "Kritis"];
  const indeksUrgensi = Math.max(0, urutan.indexOf(urgensi));
  const indeksLabel = Math.max(urutan.indexOf(labelSkor), indeksUrgensi);
  return urutan[indeksLabel];
}

// Mengembalikan skor + label + kelas CSS sekaligus
function infoPrioritas(laporan) {
  const skor = hitungSkor(laporan);
  const label = labelPrioritas(skor, laporan.urgensi);
  return {
    skor,
    label,
    kelas: "prioritas-" + label.toLowerCase(),
  };
}

// Membuat / mengambil ID pengguna acak (simulasi tanpa login)
function getUserId() {
  let id = bacaPenyimpanan(USER_KEY, null);
  if (!id) {
    id = "user-" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    tulisPenyimpanan(USER_KEY, id);
  }
  return id;
}

// Cek apakah pengguna sekarang sudah vote laporan ini
function sudahVote(laporan) {
  return laporan.votedBy.includes(getUserId());
}

// Toggle vote: vote jika belum, batalkan jika sudah pernah vote
function toggleVote(idLaporan) {
  const semua = getSemuaLaporan();
  const laporan = semua.find((item) => String(item.id) === String(idLaporan));
  if (!laporan) return null;

  const userId = getUserId();
  const posisi = laporan.votedBy.indexOf(userId);
  let voted;

  if (posisi >= 0) {
    // Batalkan vote
    laporan.votedBy.splice(posisi, 1);
    laporan.vote = Math.max(0, laporan.vote - 1);
    voted = false;
  } else {
    // Tambah vote
    laporan.votedBy.push(userId);
    laporan.vote += 1;
    voted = true;
  }

  simpanSemuaLaporan(semua);

  const skor = hitungSkor(laporan);
  return {
    voted,
    vote: laporan.vote,
    skor,
    label: labelPrioritas(skor, laporan.urgensi),
  };
}

/* ---------- Komentar ---------- */
function tambahKomentar(idLaporan, nama, isi) {
  const semua = getSemuaLaporan();
  const laporan = semua.find((item) => String(item.id) === String(idLaporan));
  if (!laporan) return null;

  const komentarBaru = {
    nama: nama && nama.trim() ? nama.trim() : "Mahasiswa",
    isi: isi.trim(),
    tanggal: hariIni(),
  };

  laporan.komentar.push(komentarBaru);
  simpanSemuaLaporan(semua);
  return komentarBaru;
}

function tambahBalasanAdmin(idLaporan, indeksKomentar, isi) {
  const teks = typeof isi === "string" ? isi.trim() : "";
  if (teks.length < 3 || teks.length > 500) return null;

  const semua = getSemuaLaporan();
  const laporan = semua.find((item) => String(item.id) === String(idLaporan));
  const komentar = laporan && laporan.komentar[Number(indeksKomentar)];
  if (!komentar) return null;

  if (!Array.isArray(komentar.balasan)) komentar.balasan = [];
  const balasan = {
    nama: "Admin SUARAKU",
    isi: teks,
    tanggal: hariIni(),
  };
  komentar.balasan.push(balasan);

  return simpanSemuaLaporan(semua) ? balasan : null;
}

/* ---------- Status tindak lanjut ---------- */
function ubahStatus(idLaporan, statusBaru, catatan = "") {
  if (!STATUS_LIST.includes(statusBaru)) return null;

  const semua = getSemuaLaporan();
  const laporan = semua.find((item) => String(item.id) === String(idLaporan));
  if (!laporan) return null;

  laporan.status = statusBaru;
  laporan.riwayat.push({
    status: statusBaru,
    tanggal: hariIni(),
    catatan: catatan.trim() || `Status diubah menjadi "${statusBaru}" oleh admin.`,
  });

  simpanSemuaLaporan(semua);
  return laporan;
}

/* ---------- Sesi admin (simulasi) ---------- */
const ADMIN_PASSWORD = "admin123"; // password statis, hanya untuk demo tugas

function cekLoginAdmin(password) {
  return password === ADMIN_PASSWORD;
}

function setSesiAdmin(aktif) {
  try {
    if (aktif) {
      sessionStorage.setItem(ADMIN_KEY, "aktif");
    } else {
      sessionStorage.removeItem(ADMIN_KEY);
    }
  } catch (error) {
    console.warn("sessionStorage tidak tersedia:", error);
  }
}

function sedangLoginAdmin() {
  try {
    return sessionStorage.getItem(ADMIN_KEY) === "aktif";
  } catch (error) {
    return false;
  }
}

/* ---------- Flash message antar halaman ---------- */
// Dipakai setelah submit form lalu redirect ke laporan.html
function setFlashMessage(pesan, tipe = "sukses") {
  try {
    sessionStorage.setItem(FLASH_KEY, JSON.stringify({ pesan, tipe }));
  } catch (error) {
    console.warn("Gagal menyimpan flash message:", error);
  }
}

function ambilFlashMessage() {
  try {
    const data = sessionStorage.getItem(FLASH_KEY);
    sessionStorage.removeItem(FLASH_KEY);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    return null;
  }
}
