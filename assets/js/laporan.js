/* ============================================================
   SUARAKU — laporan.js
   Logika halaman daftar laporan:
   - Mengisi dropdown filter dari data.js
   - Filter kategori/lokasi/status + pencarian real-time
   - Sorting terbaru / vote / prioritas
   - Render kartu dengan template literal
   - Vote langsung dari kartu (toggle)
   ============================================================ */

// State filter halaman
const stateLaporan = {
  q: "",
  kategori: "",
  lokasi: "",
  status: "",
  sort: "terbaru",
};

document.addEventListener("DOMContentLoaded", inisialisasiHalamanLaporan);

function inisialisasiHalamanLaporan() {
  const grid = document.getElementById("laporanGrid");
  if (!grid) return; // bukan halaman laporan

  isiDropdownFilter();
  bacaFilterDariURL();
  pasangEventFilter();
  renderDaftarLaporan();
}

/* ---------- Mengisi dropdown filter ---------- */
function isiDropdownFilter() {
  const selectKategori = document.getElementById("filterKategori");
  const selectLokasi = document.getElementById("filterLokasi");

  selectKategori.insertAdjacentHTML(
    "beforeend",
    KATEGORI_LIST.map((kategori) => `<option value="${esc(kategori)}">${esc(kategori)}</option>`).join("")
  );

  selectLokasi.insertAdjacentHTML(
    "beforeend",
    LOKASI_LIST.map((lokasi) => `<option value="${esc(lokasi)}">${esc(lokasi)}</option>`).join("")
  );
}

/* ---------- Membaca filter dari query string ---------- */
function bacaFilterDariURL() {
  const params = new URLSearchParams(window.location.search);

  stateLaporan.q = params.get("q") || "";
  stateLaporan.kategori = params.get("kategori") || "";
  stateLaporan.lokasi = params.get("lokasi") || "";
  stateLaporan.status = params.get("status") || "";
  stateLaporan.sort = ["terbaru", "vote", "prioritas"].includes(params.get("sort"))
    ? params.get("sort")
    : "terbaru";

  // Samakan nilai input dengan state
  document.getElementById("searchInput").value = stateLaporan.q;
  document.getElementById("filterKategori").value = stateLaporan.kategori;
  document.getElementById("filterLokasi").value = stateLaporan.lokasi;
  document.getElementById("filterStatus").value = stateLaporan.status;
  document.getElementById("sortSelect").value = stateLaporan.sort;
}

/* ---------- Event listener filter ---------- */
function pasangEventFilter() {
  const form = document.getElementById("filterForm");
  const inputCari = document.getElementById("searchInput");
  const selectKategori = document.getElementById("filterKategori");
  const selectLokasi = document.getElementById("filterLokasi");
  const selectStatus = document.getElementById("filterStatus");
  const selectSort = document.getElementById("sortSelect");

  // Cegah form reload saat menekan Enter
  form.addEventListener("submit", (event) => event.preventDefault());

  // Pencarian real-time saat mengetik
  inputCari.addEventListener("input", () => {
    stateLaporan.q = inputCari.value;
    renderDaftarLaporan();
  });

  selectKategori.addEventListener("change", () => {
    stateLaporan.kategori = selectKategori.value;
    renderDaftarLaporan();
  });

  selectLokasi.addEventListener("change", () => {
    stateLaporan.lokasi = selectLokasi.value;
    renderDaftarLaporan();
  });

  selectStatus.addEventListener("change", () => {
    stateLaporan.status = selectStatus.value;
    renderDaftarLaporan();
  });

  selectSort.addEventListener("change", () => {
    stateLaporan.sort = selectSort.value;
    renderDaftarLaporan();
  });

  // Tombol reset di results bar
  document.getElementById("resetFilter").addEventListener("click", resetFilterLaporan);

  // Tombol reset di empty state
  document.querySelectorAll("[data-reset-filter]").forEach((tombol) => {
    tombol.addEventListener("click", resetFilterLaporan);
  });

  // Event delegation untuk vote di kartu
  document.getElementById("laporanGrid").addEventListener("click", tanganiVoteKartu);
}

/* ---------- Filter & sorting ---------- */
function ambilLaporanTerfilter() {
  let daftar = getSemuaLaporan();

  // Pencarian kata kunci di beberapa field sekaligus
  const kataKunci = stateLaporan.q.trim().toLowerCase();
  if (kataKunci) {
    daftar = daftar.filter((laporan) => {
      const gabungan = [
        laporan.judul,
        laporan.deskripsi,
        laporan.kategori,
        laporan.lokasi,
        laporan.detailLokasi,
        laporan.pelapor,
      ]
        .join(" ")
        .toLowerCase();
      return gabungan.includes(kataKunci);
    });
  }

  if (stateLaporan.kategori) {
    daftar = daftar.filter((laporan) => laporan.kategori === stateLaporan.kategori);
  }

  if (stateLaporan.lokasi) {
    daftar = daftar.filter((laporan) => laporan.lokasi === stateLaporan.lokasi);
  }

  if (stateLaporan.status) {
    daftar = daftar.filter((laporan) => laporan.status === stateLaporan.status);
  }

  // Sorting memakai salinan array agar data asli tidak berubah
  const hasil = [...daftar];
  if (stateLaporan.sort === "vote") {
    hasil.sort((a, b) => b.vote - a.vote || infoPrioritas(b).skor - infoPrioritas(a).skor);
  } else if (stateLaporan.sort === "prioritas") {
    hasil.sort((a, b) => infoPrioritas(b).skor - infoPrioritas(a).skor || b.vote - a.vote);
  } else {
    // Terbaru: tanggal terbaru lebih dulu, lalu id terbesar
    hasil.sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal) || b.id - a.id);
  }

  return hasil;
}

/* ---------- Render daftar kartu ---------- */
function renderDaftarLaporan() {
  const grid = document.getElementById("laporanGrid");
  const emptyState = document.getElementById("emptyState");
  const semua = getSemuaLaporan();
  const hasil = ambilLaporanTerfilter();

  grid.innerHTML = hasil.map((laporan) => templateKartuLaporan(laporan)).join("");

  // Tampilkan empty state bila tidak ada hasil
  const kosong = hasil.length === 0;
  emptyState.classList.toggle("hidden", !kosong);
  grid.classList.toggle("hidden", kosong);

  document.getElementById("jumlahHasil").textContent = hasil.length;
  document.getElementById("totalLaporan").textContent = semua.length;

  perbaruiURLFilter();
}

/* ---------- Template kartu laporan ---------- */
function templateKartuLaporan(laporan) {
  const prioritas = infoPrioritas(laporan);
  const voted = sudahVote(laporan);
  const ikon = IKON_KATEGORI[laporan.kategori] || "fa-tag";
  const detailLokasi = laporan.detailLokasi ? ` &middot; ${esc(laporan.detailLokasi)}` : "";

  return `
    <article class="laporan-card">
      <div class="card-media">
        <img src="${fotoUtama(laporan)}" alt="Foto bukti laporan: ${esc(laporan.judul)}" loading="lazy" />
        <span class="card-badge">${badgeStatus(laporan.status)}</span>
        <span class="card-prioritas">${badgePrioritas(laporan, "no-dot")}</span>
      </div>

      <div class="card-body">
        <span class="card-kategori">
          <i class="fa-solid ${ikon}" aria-hidden="true"></i> ${esc(laporan.kategori)}
        </span>

        <h2 class="card-title">
          <a href="detail.html?id=${laporan.id}">${esc(laporan.judul)}</a>
        </h2>

        <div class="card-meta">
          <span><i class="fa-solid fa-location-dot" aria-hidden="true"></i> ${esc(laporan.lokasi)}${detailLokasi}</span>
          <span><i class="fa-regular fa-user" aria-hidden="true"></i> ${esc(laporan.pelapor)}</span>
        </div>

        <div class="card-footer">
          <span class="card-date">
            <i class="fa-regular fa-calendar" aria-hidden="true"></i> ${formatTanggal(laporan.tanggal)}
          </span>
          <button
            class="btn-vote ${voted ? "aktif" : ""}"
            type="button"
            data-vote="${laporan.id}"
            aria-pressed="${voted}"
            aria-label="${voted ? "Batalkan vote untuk" : "Vote"} laporan ${esc(laporan.judul)}"
          >
            <i class="fa-solid fa-thumbs-up" aria-hidden="true"></i>
            <span data-vote-count>${laporan.vote}</span>
          </button>
        </div>
      </div>
    </article>`;
}

/* ---------- Vote langsung dari kartu ---------- */
function tanganiVoteKartu(event) {
  const tombol = event.target.closest("[data-vote]");
  if (!tombol) return;

  event.preventDefault();

  const id = tombol.dataset.vote;
  const hasil = toggleVote(id);
  if (!hasil) {
    tampilkanToast("Laporan tidak ditemukan.", "error");
    return;
  }

  // Update tampilan tombol tanpa reload
  tombol.classList.toggle("aktif", hasil.voted);
  tombol.setAttribute("aria-pressed", String(hasil.voted));
  tombol.querySelector("[data-vote-count]").textContent = hasil.vote;

  // Update badge prioritas pada kartu yang sama
  const kartu = tombol.closest(".laporan-card");
  const laporanTerbaru = cariLaporan(id);
  if (kartu && laporanTerbaru) {
    kartu.querySelector(".card-prioritas").innerHTML = badgePrioritas(laporanTerbaru, "no-dot");
  }

  tampilkanToast(
    hasil.voted
      ? "Vote berhasil ditambahkan. Terima kasih sudah mendukung laporan ini!"
      : "Vote berhasil dibatalkan.",
    hasil.voted ? "sukses" : "info",
    hasil.voted ? "Vote Tercatat" : "Vote Dibatalkan"
  );
}

/* ---------- Reset filter ---------- */
function resetFilterLaporan() {
  stateLaporan.q = "";
  stateLaporan.kategori = "";
  stateLaporan.lokasi = "";
  stateLaporan.status = "";
  stateLaporan.sort = "terbaru";

  document.getElementById("searchInput").value = "";
  document.getElementById("filterKategori").value = "";
  document.getElementById("filterLokasi").value = "";
  document.getElementById("filterStatus").value = "";
  document.getElementById("sortSelect").value = "terbaru";

  renderDaftarLaporan();
  tampilkanToast("Semua filter telah direset.", "info", "Filter Direset");
}

/* ---------- Sinkronisasi filter ke URL ---------- */
function perbaruiURLFilter() {
  const params = new URLSearchParams();

  if (stateLaporan.q) params.set("q", stateLaporan.q);
  if (stateLaporan.kategori) params.set("kategori", stateLaporan.kategori);
  if (stateLaporan.lokasi) params.set("lokasi", stateLaporan.lokasi);
  if (stateLaporan.status) params.set("status", stateLaporan.status);
  if (stateLaporan.sort !== "terbaru") params.set("sort", stateLaporan.sort);

  const query = params.toString();
  const urlBaru = window.location.pathname + (query ? `?${query}` : "");

  // replaceState bisa diblokir pada protokol file:// di sebagian browser
  try {
    window.history.replaceState(null, "", urlBaru);
  } catch (error) {
    // Abaikan: filter tetap berfungsi meskipun URL tidak berubah
  }
}
