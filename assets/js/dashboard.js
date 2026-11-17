/* ============================================================
   SUARAKU — dashboard.js
   Statistik & grafik (Chart.js):
   - Kartu ringkasan status laporan
   - Doughnut kategori
   - Bar horizontal lokasi
   - Line tren 14 hari terakhir
   - Tabel Top 10 berdasarkan vote
   Grafik dibuat ulang saat data berubah atau tema diganti.
   ============================================================ */

let grafikKategori = null;
let grafikLokasi = null;
let grafikTren = null;

// Palet warna grafik (indigo, oranye, hijau, biru, ungu, kuning, merah, teal)
const PALET_GRAFIK = [
  "#6366f1",
  "#f97316",
  "#10b981",
  "#0ea5e9",
  "#8b5cf6",
  "#f59e0b",
  "#ef4444",
  "#14b8a6",
  "#64748b",
];

document.addEventListener("DOMContentLoaded", inisialisasiDashboard);

function inisialisasiDashboard() {
  if (!document.getElementById("chartKategori")) return; // bukan halaman dashboard

  renderDashboard();

  // Update otomatis ketika data berubah (event dari data.js)
  window.addEventListener("suaraku:dataBerubah", renderDashboard);

  // Update ketika tema gelap/terang diganti
  window.addEventListener("temaBerubah", renderDashboard);

  // Update jika data diubah dari tab browser lain
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY) renderDashboard();
  });
}

/* ---------- Render seluruh dashboard ---------- */
function renderDashboard() {
  const data = getSemuaLaporan();

  renderRingkasan(data);
  renderTabelTop10(data);

  if (typeof Chart === "undefined") {
    tampilkanPesanGrafik();
    return;
  }

  renderGrafikKategori(data);
  renderGrafikLokasi(data);
  renderGrafikTren(data);
}

/* ---------- Kartu ringkasan ---------- */
function renderRingkasan(data) {
  const belumDitangani = data.filter(
    (laporan) => laporan.status === "Dikirim" || laporan.status === "Diverifikasi"
  ).length;
  const diproses = data.filter((laporan) => laporan.status === "Sedang Diproses").length;
  const selesai = data.filter((laporan) => laporan.status === "Selesai").length;

  document.getElementById("sumTotal").textContent = data.length;
  document.getElementById("sumBelum").textContent = belumDitangani;
  document.getElementById("sumProses").textContent = diproses;
  document.getElementById("sumSelesai").textContent = selesai;
}

/* ---------- Tabel Top 10 ---------- */
function renderTabelTop10(data) {
  const tbody = document.getElementById("topTableBody");

  const top10 = [...data].sort((a, b) => b.vote - a.vote).slice(0, 10);

  if (top10.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted">Belum ada laporan.</td></tr>`;
    return;
  }

  tbody.innerHTML = top10
    .map((laporan, indeks) => {
      const info = infoPrioritas(laporan);
      return `
        <tr>
          <td><span class="rank">${indeks + 1}</span></td>
          <td class="cell-title">
            <a href="detail.html?id=${laporan.id}">${esc(laporan.judul)}</a>
            <span class="cell-sub">${esc(laporan.lokasi)} &middot; ${formatTanggal(laporan.tanggal)}</span>
          </td>
          <td>${esc(laporan.kategori)}</td>
          <td class="vote-cell"><i class="fa-solid fa-thumbs-up" aria-hidden="true"></i>${laporan.vote}</td>
          <td><strong>${info.skor}</strong></td>
          <td>${badgePrioritas(laporan, "no-dot")}</td>
          <td>${badgeStatus(laporan.status)}</td>
        </tr>`;
    })
    .join("");
}

/* ---------- Warna mengikuti tema ---------- */
function warnaTeksGrafik() {
  const nilai = getComputedStyle(document.documentElement).getPropertyValue("--muted").trim();
  return nilai || "#6b7280";
}

function warnaGarisGrafik() {
  const nilai = getComputedStyle(document.documentElement).getPropertyValue("--border").trim();
  return nilai || "#e4e7f0";
}

function tooltipGrafik() {
  return {
    backgroundColor: "#1e1b4b",
    titleColor: "#ffffff",
    bodyColor: "#e8eaf6",
    padding: 10,
    cornerRadius: 8,
    displayColors: false,
  };
}

/* ---------- Grafik doughnut kategori ---------- */
function renderGrafikKategori(data) {
  const kanvas = document.getElementById("chartKategori");
  if (!kanvas) return;

  if (grafikKategori) grafikKategori.destroy();

  const hitung = KATEGORI_LIST.map((kategori) => ({
    label: kategori,
    jumlah: data.filter((laporan) => laporan.kategori === kategori).length,
  })).filter((item) => item.jumlah > 0);

  grafikKategori = new Chart(kanvas.getContext("2d"), {
    type: "doughnut",
    data: {
      labels: hitung.map((item) => item.label),
      datasets: [
        {
          data: hitung.map((item) => item.jumlah),
          backgroundColor: hitung.map((_, indeks) => PALET_GRAFIK[indeks % PALET_GRAFIK.length]),
          borderWidth: 0,
          hoverOffset: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "62%",
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            color: warnaTeksGrafik(),
            usePointStyle: true,
            pointStyle: "circle",
            boxWidth: 8,
            padding: 13,
            font: { family: "Inter", size: 11 },
          },
        },
        tooltip: {
          ...tooltipGrafik(),
          callbacks: {
            label: (konteks) => ` ${konteks.label}: ${konteks.parsed} laporan`,
          },
        },
      },
    },
  });
}

/* ---------- Grafik bar horizontal lokasi ---------- */
function renderGrafikLokasi(data) {
  const kanvas = document.getElementById("chartLokasi");
  if (!kanvas) return;

  if (grafikLokasi) grafikLokasi.destroy();

  const hitung = LOKASI_LIST.map((lokasi) => ({
    label: lokasi,
    jumlah: data.filter((laporan) => laporan.lokasi === lokasi).length,
  }))
    .filter((item) => item.jumlah > 0)
    .sort((a, b) => b.jumlah - a.jumlah);

  grafikLokasi = new Chart(kanvas.getContext("2d"), {
    type: "bar",
    data: {
      labels: hitung.map((item) => item.label),
      datasets: [
        {
          label: "Jumlah laporan",
          data: hitung.map((item) => item.jumlah),
          backgroundColor: hitung.map((_, indeks) => PALET_GRAFIK[indeks % PALET_GRAFIK.length]),
          borderRadius: 7,
          maxBarThickness: 24,
        },
      ],
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          ...tooltipGrafik(),
          callbacks: {
            label: (konteks) => ` ${konteks.parsed.x} laporan`,
          },
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          ticks: { precision: 0, color: warnaTeksGrafik(), font: { family: "Inter", size: 11 } },
          grid: { color: warnaGarisGrafik() },
        },
        y: {
          ticks: { color: warnaTeksGrafik(), font: { family: "Inter", size: 11 } },
          grid: { display: false },
        },
      },
    },
  });
}

/* ---------- Grafik garis tren 14 hari ---------- */
function renderGrafikTren(data) {
  const kanvas = document.getElementById("chartTren");
  if (!kanvas) return;

  if (grafikTren) grafikTren.destroy();

  // Tanggal akhir = tanggal laporan terbaru agar grafik selalu menampilkan data
  const tanggalTerakhir = data.reduce(
    (maks, laporan) => (laporan.tanggal > maks ? laporan.tanggal : maks),
    data.length > 0 ? data[0].tanggal : hariIni()
  );
  const tanggalMulai = tambahHari(tanggalTerakhir, -13);

  const labelTanggal = [];
  const jumlahHarian = [];

  for (let i = 0; i < 14; i++) {
    const tanggal = tambahHari(tanggalMulai, i);
    labelTanggal.push(formatHariSingkat(tanggal));
    jumlahHarian.push(data.filter((laporan) => laporan.tanggal === tanggal).length);
  }

  document.getElementById("periodeTren").textContent =
    `${formatTanggal(tanggalMulai)} – ${formatTanggal(tanggalTerakhir)}`;

  const konteks = kanvas.getContext("2d");
  const gradien = konteks.createLinearGradient(0, 0, 0, 320);
  gradien.addColorStop(0, "rgba(99, 102, 241, 0.35)");
  gradien.addColorStop(1, "rgba(99, 102, 241, 0.02)");

  grafikTren = new Chart(konteks, {
    type: "line",
    data: {
      labels: labelTanggal,
      datasets: [
        {
          label: "Jumlah laporan",
          data: jumlahHarian,
          borderColor: "#6366f1",
          backgroundColor: gradien,
          fill: true,
          tension: 0.35,
          borderWidth: 2.5,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBackgroundColor: "#f97316",
          pointBorderColor: "#ffffff",
          pointBorderWidth: 2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          ...tooltipGrafik(),
          callbacks: {
            label: (konteks) => ` ${konteks.parsed.y} laporan`,
          },
        },
      },
      scales: {
        x: {
          ticks: {
            color: warnaTeksGrafik(),
            maxRotation: 0,
            autoSkip: true,
            font: { family: "Inter", size: 10 },
          },
          grid: { display: false },
        },
        y: {
          beginAtZero: true,
          ticks: { precision: 0, color: warnaTeksGrafik(), font: { family: "Inter", size: 11 } },
          grid: { color: warnaGarisGrafik() },
        },
      },
    },
  });
}

// Label pendek untuk sumbu X, contoh: "8 Nov"
function formatHariSingkat(tanggal) {
  const d = new Date(tanggal + "T00:00:00");
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short" }).format(d);
}

/* ---------- Fallback jika Chart.js gagal dimuat ---------- */
function tampilkanPesanGrafik() {
  document.querySelectorAll(".chart-wrap").forEach((wadah) => {
    wadah.innerHTML = `
      <div class="chart-fallback">
        <span><i class="fa-solid fa-chart-line" aria-hidden="true"></i><br />
        Grafik membutuhkan koneksi internet untuk memuat Chart.js dari CDN.</span>
      </div>`;
  });
}
