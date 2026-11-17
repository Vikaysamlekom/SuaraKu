/* ============================================================
   SUARAKU — main.js
   Fungsi umum yang dipakai di semua halaman:
   - Tema gelap/terang
   - Navbar responsif
   - Toast notification & modal konfirmasi
   - Animasi count-up & reveal on scroll
   - Render konten landing page (statistik, top 5, kategori)
   ============================================================ */

/* ---------- Tema (dimuat sebelum render agar tidak berkedip) ---------- */
(function terapkanTemaAwal() {
  const temaTersimpan = bacaPenyimpanan(THEME_KEY, "light");
  document.documentElement.dataset.theme = temaTersimpan === "dark" ? "dark" : "light";
})();

/* ---------- Helper umum ---------- */
// Mengamankan teks sebelum dimasukkan ke innerHTML (mencegah HTML injection)
function esc(teks) {
  return String(teks ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Ikon Font Awesome untuk setiap kategori
const IKON_KATEGORI = {
  "Jaringan/Wi-Fi": "fa-wifi",
  "Fasilitas Kelas": "fa-chalkboard-user",
  Parkir: "fa-square-parking",
  Kebersihan: "fa-broom",
  Keamanan: "fa-shield-halved",
  Toilet: "fa-restroom",
  Kantin: "fa-utensils",
  Perpustakaan: "fa-book-open",
  Lainnya: "fa-ellipsis",
};

// Mengambil gambar pertama laporan, atau placeholder jika tidak ada
function fotoUtama(laporan) {
  return laporan.foto && laporan.foto.length > 0 ? laporan.foto[0] : "assets/img/placeholder.svg";
}

// Membuat badge status siap pakai
function badgeStatus(status, kelasTambahan = "") {
  const info = PETA_STATUS[status] || PETA_STATUS.Dikirim;
  return `<span class="badge ${info.kelas} ${kelasTambahan}">${esc(status)}</span>`;
}

// Membuat badge prioritas siap pakai
function badgePrioritas(laporan, kelasTambahan = "") {
  const info = infoPrioritas(laporan);
  return `<span class="badge ${info.kelas} ${kelasTambahan}">${esc(info.label)}</span>`;
}

// Inisialisasi awal setelah DOM siap
document.addEventListener("DOMContentLoaded", () => {
  inisialisasiNavbar();
  inisialisasiToggleTema();
  inisialisasiTombolReset();
  inisialisasiReveal();
  tampilkanFlashMessage();
  isiTahunFooter();
  inisialisasiBeranda();
});

/* ---------- Navbar responsif ---------- */
function inisialisasiNavbar() {
  const tombol = document.getElementById("navToggle");
  const menu = document.getElementById("navMenu");
  const header = document.querySelector(".site-header");

  if (tombol && menu) {
    const tutupMenu = () => {
      menu.classList.remove("open");
      tombol.classList.remove("is-active");
      tombol.setAttribute("aria-expanded", "false");
    };

    tombol.addEventListener("click", () => {
      const terbuka = menu.classList.toggle("open");
      tombol.classList.toggle("is-active", terbuka);
      tombol.setAttribute("aria-expanded", String(terbuka));
    });

    // Tutup menu saat link diklik
    menu.querySelectorAll("a").forEach((link) => link.addEventListener("click", tutupMenu));

    // Tutup menu saat klik di luar area navbar
    document.addEventListener("click", (event) => {
      if (!menu.classList.contains("open")) return;
      if (!menu.contains(event.target) && !tombol.contains(event.target)) tutupMenu();
    });

    // Tutup menu dengan tombol Escape
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") tutupMenu();
    });
  }

  // Bayangan navbar saat halaman digulir
  if (header) {
    const aturBayangan = () => header.classList.toggle("scrolled", window.scrollY > 8);
    aturBayangan();
    window.addEventListener("scroll", aturBayangan, { passive: true });
  }
}

/* ---------- Toggle tema gelap ---------- */
function inisialisasiToggleTema() {
  const tombol = document.getElementById("themeToggle");
  if (!tombol) return;

  perbaruiIkonTema(tombol);

  tombol.addEventListener("click", () => {
    const temaBaru = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = temaBaru;
    try {
      localStorage.setItem(THEME_KEY, JSON.stringify(temaBaru));
    } catch (error) {
      console.warn("Gagal menyimpan tema:", error);
    }
    perbaruiIkonTema(tombol);
    // Beri tahu halaman lain (misalnya dashboard) agar warna grafik ikut berubah
    window.dispatchEvent(new CustomEvent("temaBerubah", { detail: { tema: temaBaru } }));
  });
}

function perbaruiIkonTema(tombol) {
  const gelap = document.documentElement.dataset.theme === "dark";
  tombol.innerHTML = `<i class="fa-solid ${gelap ? "fa-sun" : "fa-moon"}" aria-hidden="true"></i>`;
  tombol.setAttribute("aria-label", gelap ? "Aktifkan tema terang" : "Aktifkan tema gelap");
  tombol.setAttribute("title", gelap ? "Tema terang" : "Tema gelap");
}

/* ---------- Toast notification ---------- */
function pastikanWadahToast() {
  let wadah = document.querySelector(".toast-container");
  if (!wadah) {
    wadah = document.createElement("div");
    wadah.className = "toast-container";
    wadah.setAttribute("role", "status");
    wadah.setAttribute("aria-live", "polite");
    document.body.appendChild(wadah);
  }
  return wadah;
}

function tampilkanToast(pesan, tipe = "sukses", judul = "") {
  const wadah = pastikanWadahToast();
  const ikon = {
    sukses: "fa-circle-check",
    error: "fa-circle-exclamation",
    info: "fa-circle-info",
  };
  const judulDefault = {
    sukses: "Berhasil",
    error: "Terjadi Kesalahan",
    info: "Informasi",
  };

  const toast = document.createElement("div");
  toast.className = `toast ${tipe}`;
  toast.innerHTML = `
    <span class="toast-icon"><i class="fa-solid ${ikon[tipe] || ikon.info}" aria-hidden="true"></i></span>
    <div class="toast-body">
      <strong>${esc(judul || judulDefault[tipe] || "Informasi")}</strong>
      <span>${esc(pesan)}</span>
    </div>
    <button type="button" class="toast-close" aria-label="Tutup notifikasi">
      <i class="fa-solid fa-xmark" aria-hidden="true"></i>
    </button>`;

  const tutup = () => {
    toast.classList.add("hide");
    setTimeout(() => toast.remove(), 250);
  };

  toast.querySelector(".toast-close").addEventListener("click", tutup);
  wadah.appendChild(toast);

  // Hilang otomatis setelah 4 detik
  setTimeout(tutup, 4000);
}

// Menampilkan pesan flash yang disimpan sebelum redirect antar halaman
function tampilkanFlashMessage() {
  const flash = ambilFlashMessage();
  if (flash && flash.pesan) {
    setTimeout(() => tampilkanToast(flash.pesan, flash.tipe || "sukses"), 250);
  }
}

/* ---------- Modal konfirmasi ---------- */
// Mengembalikan Promise<boolean> agar mudah dipakai dengan async/await
function konfirmasiAksi(judul, pesan, teksTombol = "Ya, lanjutkan") {
  return new Promise((resolve) => {
    const modal = document.createElement("div");
    modal.className = "modal open";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.innerHTML = `
      <div class="modal-box">
        <div class="modal-icon"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i></div>
        <h3>${esc(judul)}</h3>
        <p>${esc(pesan)}</p>
        <div class="modal-actions">
          <button type="button" class="btn btn-outline" data-batal>Batal</button>
          <button type="button" class="btn btn-danger" data-lanjut>${esc(teksTombol)}</button>
        </div>
      </div>`;

    const selesai = (hasil) => {
      modal.remove();
      document.removeEventListener("keydown", onEscape);
      resolve(hasil);
    };

    const onEscape = (event) => {
      if (event.key === "Escape") selesai(false);
    };

    modal.querySelector("[data-batal]").addEventListener("click", () => selesai(false));
    modal.querySelector("[data-lanjut]").addEventListener("click", () => selesai(true));
    modal.addEventListener("click", (event) => {
      if (event.target === modal) selesai(false);
    });
    document.addEventListener("keydown", onEscape);

    document.body.appendChild(modal);
    modal.querySelector("[data-lanjut]").focus();
  });
}

/* ---------- Tombol reset data demo ---------- */
function inisialisasiTombolReset() {
  document.querySelectorAll("[data-reset-demo]").forEach((tombol) => {
    tombol.addEventListener("click", async () => {
      const yakin = await konfirmasiAksi(
        "Reset Data Demo?",
        "Semua laporan, vote, dan komentar yang kamu buat akan dihapus dan diganti dengan data dummy awal.",
        "Ya, reset data"
      );
      if (!yakin) return;

      resetDataDemo();
      tampilkanToast("Data demo berhasil dimuat ulang.", "sukses", "Reset Berhasil");
      setTimeout(() => window.location.reload(), 800);
    });
  });
}

/* ---------- Animasi reveal saat digulir ---------- */
function inisialisasiReveal() {
  const elemen = document.querySelectorAll(".reveal");
  if (elemen.length === 0) return;

  if (!("IntersectionObserver" in window)) {
    elemen.forEach((el) => el.classList.add("visible"));
    return;
  }

  const pengamat = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          pengamat.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  elemen.forEach((el) => pengamat.observe(el));
}

/* ---------- Animasi angka count-up ---------- */
function animasiCountUp(elemen, target, suffix = "") {
  const durasi = 1400;
  const mulai = performance.now();

  function langkah(sekarang) {
    const progres = Math.min((sekarang - mulai) / durasi, 1);
    const easing = 1 - Math.pow(1 - progres, 3); // ease-out cubic
    const nilai = Math.round(target * easing);
    elemen.textContent = nilai.toLocaleString("id-ID") + suffix;
    if (progres < 1) requestAnimationFrame(langkah);
  }

  requestAnimationFrame(langkah);
}

// Jalankan count-up ketika elemen terlihat di layar
function siapkanCountUp(elemen, target, suffix = "") {
  if (!elemen) return;

  if (!("IntersectionObserver" in window)) {
    animasiCountUp(elemen, target, suffix);
    return;
  }

  const pengamat = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animasiCountUp(elemen, target, suffix);
          pengamat.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.4 }
  );

  pengamat.observe(elemen);
}

/* ---------- Footer ---------- */
function isiTahunFooter() {
  document.querySelectorAll("[data-tahun]").forEach((el) => {
    el.textContent = new Date().getFullYear();
  });
}

/* ---------- Khusus halaman Beranda ---------- */
function inisialisasiBeranda() {
  const daftarTop = document.getElementById("top5List");
  const gridKategori = document.getElementById("kategoriGrid");
  const heroCard = document.getElementById("heroCard");

  // Hentikan jika bukan halaman beranda
  if (!daftarTop && !gridKategori && !heroCard) return;

  const semua = getSemuaLaporan();

  /* Statistik ringkas */
  const totalVote = semua.reduce((jumlah, laporan) => jumlah + laporan.vote, 0);
  const selesai = semua.filter((laporan) => laporan.status === "Selesai").length;
  const diproses = semua.filter(
    (laporan) => laporan.status === "Sedang Diproses" || laporan.status === "Diverifikasi"
  ).length;

  siapkanCountUp(document.getElementById("statTotal"), semua.length);
  siapkanCountUp(document.getElementById("statVote"), totalVote);
  siapkanCountUp(document.getElementById("statSelesai"), selesai);
  siapkanCountUp(document.getElementById("statProses"), diproses);

  /* Top 5 masalah prioritas */
  if (daftarTop) {
    const top5 = [...semua]
      .map((laporan) => ({ laporan, info: infoPrioritas(laporan) }))
      .sort((a, b) => b.info.skor - a.info.skor)
      .slice(0, 5);

    daftarTop.innerHTML = top5
      .map(
        ({ laporan, info }, indeks) => `
        <article class="top-item">
          <span class="top-rank">${indeks + 1}</span>
          <div class="top-content">
            <h3><a href="detail.html?id=${laporan.id}">${esc(laporan.judul)}</a></h3>
            <div class="top-meta">
              <span><i class="fa-solid fa-tag" aria-hidden="true"></i> ${esc(laporan.kategori)}</span>
              <span><i class="fa-solid fa-location-dot" aria-hidden="true"></i> ${esc(laporan.lokasi)}</span>
              ${badgeStatus(laporan.status)}
            </div>
          </div>
          <div class="top-score">
            <strong>${info.skor}</strong>
            <small>skor</small>
            ${badgePrioritas(laporan, "no-dot")}
          </div>
        </article>`
      )
      .join("");
  }

  /* Kartu kategori dengan jumlah laporan */
  if (gridKategori) {
    const hitungKategori = semua.reduce((hasil, laporan) => {
      hasil[laporan.kategori] = (hasil[laporan.kategori] || 0) + 1;
      return hasil;
    }, {});

    gridKategori.innerHTML = KATEGORI_LIST.map(
      (kategori) => `
      <a class="kategori-card" href="laporan.html?kategori=${encodeURIComponent(kategori)}">
        <span class="kategori-icon"><i class="fa-solid ${IKON_KATEGORI[kategori] || "fa-tag"}" aria-hidden="true"></i></span>
        <h3>${esc(kategori)}</h3>
        <small>${hitungKategori[kategori] || 0} laporan</small>
      </a>`
    ).join("");
  }

  /* Kartu laporan unggulan di hero */
  if (heroCard) {
    const unggulan = [...semua]
      .map((laporan) => ({ laporan, info: infoPrioritas(laporan) }))
      .sort((a, b) => b.info.skor - a.info.skor)[0];

    if (unggulan) {
      const { laporan, info } = unggulan;
      heroCard.innerHTML = `
        <div class="mock-head">
          <span class="mock-kategori"><i class="fa-solid ${IKON_KATEGORI[laporan.kategori] || "fa-tag"}" aria-hidden="true"></i> ${esc(laporan.kategori)}</span>
          ${badgePrioritas(laporan, "no-dot")}
        </div>
        <div class="mock-img">
          <img src="${fotoUtama(laporan)}" alt="Foto bukti laporan ${esc(laporan.judul)}" loading="lazy" />
        </div>
        <h3><a href="detail.html?id=${laporan.id}">${esc(laporan.judul)}</a></h3>
        <div class="mock-meta">
          <span><i class="fa-solid fa-location-dot" aria-hidden="true"></i> ${esc(laporan.lokasi)}</span>
          <span><i class="fa-solid fa-thumbs-up" aria-hidden="true"></i> ${laporan.vote} vote</span>
          <span><i class="fa-solid fa-bolt" aria-hidden="true"></i> Skor ${info.skor}</span>
        </div>
        <div class="mock-footer">
          ${badgeStatus(laporan.status)}
          <a class="btn btn-outline btn-sm" href="detail.html?id=${laporan.id}">Lihat Detail <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
        </div>`;
    }
  }
}
