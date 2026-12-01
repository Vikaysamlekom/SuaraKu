/* ============================================================
   SUARAKU — admin.js
   Simulasi panel admin:
   - Login sederhana dengan password statis (demo)
   -    Tabel semua laporan + pencarian & filter tanggal/status
   - Ubah status tindak lanjut + catatan
   - Setiap perubahan masuk ke riwayat laporan
   ============================================================ */

// State filter tabel admin
const stateAdmin = {
  q: "",
  status: "",
  tanggal: "",
};

document.addEventListener("DOMContentLoaded", inisialisasiAdmin);

function inisialisasiAdmin() {
  if (!document.getElementById("adminLogin")) return; // bukan halaman admin

  pasangEventLogin();
  pasangEventPanel();

  // Cek sesi admin di sessionStorage
  if (sedangLoginAdmin()) {
    tampilkanPanelAdmin();
  } else {
    tampilkanFormLogin();
  }
}

/* ---------- Login admin ---------- */
function pasangEventLogin() {
  const form = document.getElementById("loginForm");
  const input = document.getElementById("passwordAdmin");
  const grup = document.getElementById("grupPassword");
  const error = document.getElementById("errorPassword");

  const bersihkanError = () => {
    grup.classList.remove("has-error");
    input.classList.remove("is-invalid");
  };

  input.addEventListener("input", bersihkanError);

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const password = input.value;

    if (!password) {
      grup.classList.add("has-error");
      input.classList.add("is-invalid");
      error.textContent = "Password admin wajib diisi.";
      input.focus();
      return;
    }

    if (!cekLoginAdmin(password)) {
      grup.classList.add("has-error");
      input.classList.add("is-invalid");
      error.textContent = "Password salah. Gunakan password demo: admin123.";
      input.focus();
      tampilkanToast("Password admin salah.", "error", "Login Gagal");
      return;
    }

    bersihkanError();
    setSesiAdmin(true);
    form.reset();
    tampilkanPanelAdmin();
    tampilkanToast("Selamat datang, Administrator.", "sukses", "Login Berhasil");
  });

  // Tombol bantu untuk demo
  document.getElementById("isiDemo").addEventListener("click", () => {
    input.value = "admin123";
    bersihkanError();
    input.focus();
  });
}

function tampilkanFormLogin() {
  document.getElementById("adminLogin").classList.remove("hidden");
  document.getElementById("adminPanel").classList.add("hidden");

  const input = document.getElementById("passwordAdmin");
  input.value = "";
  document.getElementById("grupPassword").classList.remove("has-error");
  input.classList.remove("is-invalid");
}

function tampilkanPanelAdmin() {
  document.getElementById("adminLogin").classList.add("hidden");
  document.getElementById("adminPanel").classList.remove("hidden");
  renderTabelAdmin();
}

/* ---------- Event panel admin ---------- */
function pasangEventPanel() {
  const cari = document.getElementById("adminSearch");
  const filterTanggal = document.getElementById("adminFilterTanggal");
  const filterStatus = document.getElementById("adminFilterStatus");
  const tbody = document.getElementById("adminTableBody");

  cari.addEventListener("input", () => {
    stateAdmin.q = cari.value;
    renderTabelAdmin();
  });

  filterTanggal.addEventListener("change", () => {
    stateAdmin.tanggal = filterTanggal.value;
    renderTabelAdmin();
  });

  filterStatus.addEventListener("change", () => {
    stateAdmin.status = filterStatus.value;
    renderTabelAdmin();
  });

  document.getElementById("adminResetFilter").addEventListener("click", () => {
    stateAdmin.q = "";
    stateAdmin.status = "";
    stateAdmin.tanggal = "";
    cari.value = "";
    filterTanggal.value = "";
    filterStatus.value = "";
    renderTabelAdmin();
    tampilkanToast("Filter tabel admin direset.", "info", "Filter Direset");
  });

  document.getElementById("adminCommentList").addEventListener("submit", (event) => {
    const form = event.target.closest("[data-balasan-form]");
    if (!form) return;
    event.preventDefault();
    simpanBalasanKomentar(form);
  });

  // Event delegation tombol Simpan
  tbody.addEventListener("click", (event) => {
    const tombol = event.target.closest("[data-simpan]");
    if (!tombol) return;
    simpanPerubahanStatus(tombol);
  });

  // Logout dengan modal konfirmasi
  document.getElementById("btnLogout").addEventListener("click", async () => {
    const yakin = await konfirmasiAksi(
      "Keluar dari Panel Admin?",
      "Kamu perlu memasukkan password lagi untuk mengubah status laporan.",
      "Ya, keluar"
    );
    if (!yakin) return;

    setSesiAdmin(false);
    tampilkanFormLogin();
    tampilkanToast("Kamu telah keluar dari panel admin.", "info", "Logout Berhasil");
  });
}

/* ---------- Render tabel & ringkasan ---------- */
function renderTabelAdmin() {
  const semua = getSemuaLaporan();
  const tbody = document.getElementById("adminTableBody");

  renderKomentarAdmin(semua);

  // Ringkasan mini
  document.getElementById("adminTotal").textContent = semua.length;
  document.getElementById("adminDikirim").textContent = semua.filter(
    (laporan) => laporan.status === "Dikirim"
  ).length;
  document.getElementById("adminProses").textContent = semua.filter(
    (laporan) => laporan.status === "Sedang Diproses"
  ).length;
  document.getElementById("adminSelesai").textContent = semua.filter(
    (laporan) => laporan.status === "Selesai"
  ).length;

  // Filter pencarian, tanggal, dan status
  let hasil = [...semua];

  const kataKunci = stateAdmin.q.trim().toLowerCase();
  if (kataKunci) {
    hasil = hasil.filter((laporan) => {
      const gabungan = [
        laporan.judul,
        laporan.deskripsi,
        laporan.kategori,
        laporan.lokasi,
        laporan.pelapor,
      ]
        .join(" ")
        .toLowerCase();
      return gabungan.includes(kataKunci);
    });
  }

  if (stateAdmin.status) {
    hasil = hasil.filter((laporan) => laporan.status === stateAdmin.status);
  }

  if (stateAdmin.tanggal) {
    hasil = hasil.filter(
      (laporan) => String(laporan.tanggal || "").slice(0, 10) === stateAdmin.tanggal
    );
  }

  // Urutkan dari laporan terbaru
  hasil.sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal) || b.id - a.id);

  document.getElementById("adminHasil").textContent =
    `${hasil.length} dari ${semua.length} laporan`;

  if (hasil.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="10" class="text-center text-muted">
          Tidak ada laporan yang sesuai filter.
        </td>
      </tr>`;
    return;
  }

  tbody.innerHTML = hasil
    .map((laporan, indeks) => {
      const opsiStatus = STATUS_LIST.map(
        (status) =>
          `<option value="${esc(status)}" ${status === laporan.status ? "selected" : ""}>${esc(status)}</option>`
      ).join("");

      return `
        <tr>
          <td><span class="rank">${indeks + 1}</span></td>
          <td class="cell-title">
            <a href="detail.html?id=${laporan.id}">${esc(laporan.judul)}</a>
            <span class="cell-sub">${esc(laporan.kategori)} &middot; ${laporan.vote} vote</span>
          </td>
          <td>${esc(laporan.lokasi)}</td>
          <td>${esc(laporan.anonim ? "Anonim" : laporan.pelapor)}</td>
          <td>${formatTanggal(laporan.tanggal)}</td>
          <td class="vote-cell"><i class="fa-solid fa-thumbs-up" aria-hidden="true"></i>${laporan.vote}</td>
          <td>${badgePrioritas(laporan, "no-dot")}</td>
          <td>
            <select class="form-select" data-status="${laporan.id}" aria-label="Status laporan ${esc(laporan.judul)}">
              ${opsiStatus}
            </select>
          </td>
          <td>
            <input
              class="form-control catatan-input"
              type="text"
              data-catatan="${laporan.id}"
              placeholder="Catatan admin (opsional)"
              maxlength="160"
              aria-label="Catatan admin untuk laporan ${esc(laporan.judul)}"
            />
          </td>
          <td>
            <button class="btn btn-primary btn-sm btn-simpan" type="button" data-simpan="${laporan.id}">
              <i class="fa-solid fa-floppy-disk" aria-hidden="true"></i> Simpan
            </button>
          </td>
        </tr>`;
    })
    .join("");
}

/* ---------- Balasan komentar mahasiswa ---------- */
function renderKomentarAdmin(semua = getSemuaLaporan()) {
  const wadah = document.getElementById("adminCommentList");
  const komentarSemua = semua.flatMap((laporan) =>
    laporan.komentar.map((komentar, indeks) => ({ laporan, komentar, indeks }))
  );

  document.getElementById("adminKomentarJumlah").textContent =
    `${komentarSemua.length} komentar`;

  if (komentarSemua.length === 0) {
    wadah.innerHTML = '<p class="comment-empty">Belum ada komentar dari mahasiswa.</p>';
    return;
  }

  wadah.innerHTML = komentarSemua
    .map(({ laporan, komentar, indeks }) => {
      const balasan = Array.isArray(komentar.balasan) ? komentar.balasan : [];
      return `
        <article class="admin-comment-card">
          <div class="admin-comment-context">
            <a href="detail.html?id=${laporan.id}">${esc(laporan.judul)}</a>
            <span>${esc(laporan.kategori)} &middot; ${esc(laporan.lokasi)}</span>
          </div>
          <div class="admin-comment-message">
            <div class="comment-head">
              <strong>${esc(komentar.nama || "Mahasiswa")}</strong>
              <time>${formatTanggal(komentar.tanggal)}</time>
            </div>
            <p>${esc(komentar.isi)}</p>
          </div>
          ${
            balasan.length
              ? `<div class="admin-replies">
                  ${balasan
                    .map(
                      (item) => `
                        <div class="admin-reply">
                          <div class="comment-head">
                            <strong>${esc(item.nama || "Admin SUARAKU")}</strong>
                            <time>${formatTanggal(item.tanggal)}</time>
                          </div>
                          <p>${esc(item.isi)}</p>
                        </div>`
                    )
                    .join("")}
                </div>`
              : ""
          }
          <form class="admin-reply-form" data-balasan-form data-laporan="${laporan.id}" data-komentar="${indeks}">
            <label class="sr-only" for="balasan-${laporan.id}-${indeks}">Balas komentar ${esc(komentar.nama || "Mahasiswa")}</label>
            <textarea class="form-control" id="balasan-${laporan.id}-${indeks}" name="balasan" rows="2" minlength="3" maxlength="500" required placeholder="Tulis balasan admin..."></textarea>
            <button class="btn btn-primary btn-sm" type="submit">
              <i class="fa-solid fa-reply" aria-hidden="true"></i> Kirim Balasan
            </button>
          </form>
        </article>`;
    })
    .join("");
}

function simpanBalasanKomentar(form) {
  const input = form.elements.balasan;
  const isi = input.value.trim();
  if (isi.length < 3 || isi.length > 500) {
    input.classList.add("is-invalid");
    input.focus();
    tampilkanToast("Balasan harus berisi 3 sampai 500 karakter.", "error", "Balasan Belum Valid");
    return;
  }

  const hasil = tambahBalasanAdmin(form.dataset.laporan, form.dataset.komentar, isi);
  if (!hasil) {
    tampilkanToast("Balasan gagal disimpan. Coba lagi.", "error");
    return;
  }

  renderKomentarAdmin();
  tampilkanToast("Balasan admin berhasil dikirim.", "sukses", "Balasan Terkirim");
}

/* ---------- Simpan perubahan status ---------- */
function simpanPerubahanStatus(tombol) {
  const id = tombol.dataset.simpan;
  const baris = tombol.closest("tr");
  const statusBaru = baris.querySelector("[data-status]").value;
  const catatan = baris.querySelector("[data-catatan]").value.trim();

  const laporan = cariLaporan(id);
  if (!laporan) {
    tampilkanToast("Laporan tidak ditemukan.", "error");
    return;
  }

  if (statusBaru === laporan.status) {
    tampilkanToast(
      "Status belum berubah. Pilih status baru terlebih dahulu.",
      "info",
      "Tidak Ada Perubahan"
    );
    return;
  }

  const yakin = window.confirm(
    `Simpan perubahan status laporan "${laporan.judul}" menjadi "${statusBaru}"?`
  );
  if (!yakin) return;

  const hasil = ubahStatus(id, statusBaru, catatan);
  if (!hasil) {
    tampilkanToast("Gagal menyimpan perubahan status.", "error");
    return;
  }

  renderTabelAdmin();
  tampilkanToast(
    `Status "${laporan.judul}" diubah menjadi "${statusBaru}".`,
    "sukses",
    "Status Diperbarui"
  );
}
