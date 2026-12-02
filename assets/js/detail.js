/* ============================================================
   SUARAKU — detail.js
   Logika halaman detail laporan:
   - Mengambil id dari query string (URLSearchParams)
   - Render data laporan, galeri foto, timeline, komentar
   - Vote (toggle) + update skor prioritas langsung
   - Lightbox sederhana untuk memperbesar foto
   ============================================================ */

let laporanAktif = null;

document.addEventListener("DOMContentLoaded", inisialisasiDetail);

function inisialisasiDetail() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");

  laporanAktif = id ? cariLaporan(id) : null;

  if (!laporanAktif) {
    tampilkanTidakDitemukan();
    return;
  }

  document.title = `${laporanAktif.judul} — SUARAKU`;

  renderHeaderDetail();
  renderGaleriFoto();
  renderTimeline();
  renderKomentar();
  renderVotePanel();
  renderInfoLaporan();

  pasangEventDetail();
}

/* ---------- Kondisi laporan tidak ditemukan ---------- */
function tampilkanTidakDitemukan() {
  document.getElementById("detailContent").classList.add("hidden");
  document.getElementById("notFound").classList.remove("hidden");
}

/* ---------- Render judul, badge, dan meta ---------- */
function renderHeaderDetail() {
  const ikon = IKON_KATEGORI[laporanAktif.kategori] || "fa-tag";
  const lokasiLengkap = laporanAktif.detailLokasi
    ? `${esc(laporanAktif.lokasi)} &middot; ${esc(laporanAktif.detailLokasi)}`
    : esc(laporanAktif.lokasi);

  document.getElementById("detailBadges").innerHTML = `
    ${badgeStatus(laporanAktif.status)}
    ${badgePrioritas(laporanAktif, "no-dot")}
  `;

  document.getElementById("detailJudul").textContent = laporanAktif.judul;
  document.getElementById("detailDeskripsi").textContent = laporanAktif.deskripsi;

  document.getElementById("detailMeta").innerHTML = `
    <span><i class="fa-solid ${ikon}" aria-hidden="true"></i> ${esc(laporanAktif.kategori)}</span>
    <span><i class="fa-solid fa-location-dot" aria-hidden="true"></i> ${lokasiLengkap}</span>
    <span><i class="fa-regular fa-user" aria-hidden="true"></i> ${esc(laporanAktif.pelapor)}</span>
    <span><i class="fa-regular fa-calendar" aria-hidden="true"></i> ${formatTanggal(laporanAktif.tanggal)}</span>
    <span><i class="fa-solid fa-bolt" aria-hidden="true"></i> Urgensi ${esc(laporanAktif.urgensi)}</span>
  `;
}

/* ---------- Galeri foto + lightbox ---------- */
function renderGaleriFoto() {
  const wadah = document.getElementById("galeriFoto");
  const foto = laporanAktif.foto;

  if (!foto || foto.length === 0) {
    wadah.innerHTML = `
      <div class="no-foto">
        <i class="fa-regular fa-image" aria-hidden="true"></i>
        <span>Pelapor tidak melampirkan foto bukti.</span>
      </div>`;
    return;
  }

  wadah.innerHTML = `
    <div class="galeri ${foto.length === 1 ? "single" : ""}">
      ${foto
        .map(
          (src, indeks) => `
          <button type="button" data-foto="${indeks}" aria-label="Perbesar foto bukti ${indeks + 1}">
            <img src="${src}" alt="Foto bukti ${indeks + 1} laporan ${esc(laporanAktif.judul)}" loading="lazy" />
          </button>`
        )
        .join("")}
    </div>`;
}

function pasangLightbox() {
  const lightbox = document.getElementById("lightbox");
  const gambar = document.getElementById("lightboxImg");
  const caption = document.getElementById("lightboxCaption");
  const tombolTutup = document.getElementById("lightboxClose");

  const buka = (indeks) => {
    const src = laporanAktif.foto[indeks];
    if (!src) return;

    gambar.src = src;
    gambar.alt = `Foto bukti ${indeks + 1} laporan ${laporanAktif.judul}`;
    caption.textContent = `Foto ${indeks + 1} dari ${laporanAktif.foto.length}`;
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    tombolTutup.focus();
  };

  const tutup = () => {
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    gambar.removeAttribute("src");
    document.body.style.overflow = "";
  };

  document.getElementById("galeriFoto").addEventListener("click", (event) => {
    const tombol = event.target.closest("[data-foto]");
    if (!tombol) return;
    buka(Number(tombol.dataset.foto));
  });

  tombolTutup.addEventListener("click", tutup);
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) tutup();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && lightbox.classList.contains("open")) tutup();
  });
}

/* ---------- Timeline status ---------- */
function renderTimeline() {
  const timeline = document.getElementById("timelineStatus");

  timeline.innerHTML = laporanAktif.riwayat
    .map((item) => {
      const info = PETA_STATUS[item.status] || PETA_STATUS.Dikirim;
      return `
        <li class="${info.timeline}">
          <div class="tl-head">
            <strong>${esc(item.status)}</strong>
            <span class="tl-date">${formatTanggal(item.tanggal)}</span>
          </div>
          ${item.catatan ? `<p class="tl-note">${esc(item.catatan)}</p>` : ""}
        </li>`;
    })
    .join("");
}

/* ---------- Komentar ---------- */
function renderKomentar() {
  const daftar = document.getElementById("komentarList");
  const jumlah = laporanAktif.komentar.length;
  document.getElementById("jumlahKomentar").textContent = jumlah;

  if (jumlah === 0) {
    daftar.innerHTML = `
      <p class="comment-empty">
        Belum ada komentar. Jadilah yang pertama memberikan pendapat atau informasi tambahan.
      </p>`;
    return;
  }

  daftar.innerHTML = laporanAktif.komentar
    .map((komentar, indeks) => {
      const balasan = Array.isArray(komentar.balasan) ? komentar.balasan : [];
      const formAdmin = sedangLoginAdmin()
        ? `
          <form class="detail-reply-form" data-balasan-detail data-komentar="${indeks}">
            <label class="sr-only" for="balasan-detail-${indeks}">Balas komentar ${esc(komentar.nama || "Mahasiswa")}</label>
            <textarea class="form-control" id="balasan-detail-${indeks}" name="balasan" rows="2" minlength="3" maxlength="500" required placeholder="Tulis balasan sebagai admin..."></textarea>
            <button class="btn btn-primary btn-sm" type="submit">
              <i class="fa-solid fa-reply" aria-hidden="true"></i> Balas
            </button>
          </form>`
        : "";
      return `
      <div class="comment-item">
        <div class="avatar" aria-hidden="true">${esc((komentar.nama || "M").charAt(0))}</div>
        <div class="comment-body">
          <div class="comment-head">
            <strong>${esc(komentar.nama || "Mahasiswa")}</strong>
            <time datetime="${esc(komentar.tanggal)}">${formatTanggal(komentar.tanggal)}</time>
          </div>
          <p>${esc(komentar.isi)}</p>
          ${
            balasan.length
              ? `<div class="detail-replies">
                  ${balasan
                    .map(
                      (item) => `
                        <div class="detail-reply">
                          <div class="comment-head">
                            <strong>${esc(item.nama || "Admin SUARAKU")}</strong>
                            <time datetime="${esc(item.tanggal)}">${formatTanggal(item.tanggal)}</time>
                          </div>
                          <p>${esc(item.isi)}</p>
                        </div>`
                    )
                    .join("")}
                </div>`
              : ""
          }
          ${formAdmin}
        </div>
      </div>`;
    })
    .join("");
}

/* ---------- Panel vote & skor prioritas ---------- */
function renderVotePanel() {
  const voted = sudahVote(laporanAktif);
  const info = infoPrioritas(laporanAktif);
  const tombol = document.getElementById("btnVote");
  const label = document.getElementById("labelPrioritas");

  document.getElementById("voteCount").textContent = laporanAktif.vote;

  tombol.classList.toggle("aktif", voted);
  tombol.setAttribute("aria-pressed", String(voted));
  tombol.innerHTML = voted
    ? '<i class="fa-solid fa-circle-check" aria-hidden="true"></i> <span>Batalkan Vote</span>'
    : '<i class="fa-solid fa-thumbs-up" aria-hidden="true"></i> <span>Vote Laporan Ini</span>';

  document.getElementById("skorValue").textContent = info.skor;
  document.getElementById("skorBar").style.width = Math.min(100, info.skor) + "%";

  label.className = `badge ${info.kelas} no-dot`;
  label.textContent = info.label;
}

/* ---------- Info samping ---------- */
function renderInfoLaporan() {
  const lokasi = laporanAktif.detailLokasi
    ? `${laporanAktif.lokasi} — ${laporanAktif.detailLokasi}`
    : laporanAktif.lokasi;

  document.getElementById("infoKategori").textContent = laporanAktif.kategori;
  document.getElementById("infoLokasi").textContent = lokasi;
  document.getElementById("infoUrgensi").textContent = laporanAktif.urgensi;
  document.getElementById("infoPelapor").textContent = laporanAktif.anonim ? "Anonim" : laporanAktif.pelapor;
  document.getElementById("infoTanggal").textContent = formatTanggalPanjang(laporanAktif.tanggal);
  document.getElementById("infoStatus").innerHTML = badgeStatus(laporanAktif.status);
}

/* ---------- Event vote & komentar ---------- */
function pasangEventDetail() {
  // Vote toggle
  document.getElementById("btnVote").addEventListener("click", () => {
    const hasil = toggleVote(laporanAktif.id);
    if (!hasil) {
      tampilkanToast("Laporan tidak ditemukan.", "error");
      return;
    }

    laporanAktif = cariLaporan(laporanAktif.id);
    renderVotePanel();
    renderHeaderDetail();

    tampilkanToast(
      hasil.voted
        ? "Vote berhasil ditambahkan. Terima kasih sudah mendukung laporan ini!"
        : "Vote berhasil dibatalkan.",
      hasil.voted ? "sukses" : "info",
      hasil.voted ? "Vote Tercatat" : "Vote Dibatalkan"
    );
  });

  // Form komentar + validasi manual
  const form = document.getElementById("komentarForm");
  const isi = document.getElementById("komentarIsi");
  const nama = document.getElementById("komentarNama");
  const grup = document.getElementById("komentarGroup");

  isi.addEventListener("input", () => {
    grup.classList.remove("has-error");
    isi.classList.remove("is-invalid");
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const teks = isi.value.trim();
    if (teks.length < 3) {
      grup.classList.add("has-error");
      isi.classList.add("is-invalid");
      isi.focus();
      return;
    }

    tambahKomentar(laporanAktif.id, nama.value, teks);
    laporanAktif = cariLaporan(laporanAktif.id);

    form.reset();
    grup.classList.remove("has-error");
    isi.classList.remove("is-invalid");
    renderKomentar();

    tampilkanToast("Komentar kamu berhasil ditambahkan.", "sukses", "Komentar Terkirim");
  });

  document.getElementById("komentarList").addEventListener("submit", (event) => {
    const formBalasan = event.target.closest("[data-balasan-detail]");
    if (!formBalasan) return;

    event.preventDefault();
    if (!sedangLoginAdmin()) {
      tampilkanToast("Login sebagai admin untuk membalas komentar.", "error", "Akses Admin Diperlukan");
      return;
    }

    const input = formBalasan.elements.balasan;
    const teks = input.value.trim();
    if (teks.length < 3 || teks.length > 500) {
      input.classList.add("is-invalid");
      input.focus();
      tampilkanToast("Balasan harus berisi 3 sampai 500 karakter.", "error", "Balasan Belum Valid");
      return;
    }

    const hasil = tambahBalasanAdmin(
      laporanAktif.id,
      formBalasan.dataset.komentar,
      teks
    );
    if (!hasil) {
      tampilkanToast("Balasan gagal disimpan. Coba lagi.", "error");
      return;
    }

    laporanAktif = cariLaporan(laporanAktif.id);
    renderKomentar();
    tampilkanToast("Balasan admin berhasil dikirim.", "sukses", "Balasan Terkirim");
  });

  pasangLightbox();
}
