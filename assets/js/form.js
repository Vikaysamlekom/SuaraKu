/* ============================================================
   SUARAKU — form.js
   Logika halaman buat laporan:
   - Mengisi dropdown kategori & lokasi
   - Penghitung karakter judul/deskripsi
   - Validasi form manual (tanpa alert bawaan)
   - Upload & preview foto dengan FileReader (maks. 2, 1 MB)
   - Simpan ke localStorage lalu redirect ke daftar laporan
   ============================================================ */

// Menyimpan foto dalam bentuk data URL (Base64)
let fotoData = [];

document.addEventListener("DOMContentLoaded", inisialisasiFormLaporan);

function inisialisasiFormLaporan() {
  const form = document.getElementById("laporanForm");
  if (!form) return; // bukan halaman form

  isiPilihanForm();
  pasangEventForm();
  perbaruiCounter();
}

/* ---------- Dropdown kategori & lokasi ---------- */
function isiPilihanForm() {
  const kategori = document.getElementById("kategori");
  const lokasi = document.getElementById("lokasi");

  kategori.insertAdjacentHTML(
    "beforeend",
    KATEGORI_LIST.map((item) => `<option value="${esc(item)}">${esc(item)}</option>`).join("")
  );

  lokasi.insertAdjacentHTML(
    "beforeend",
    LOKASI_LIST.map((item) => `<option value="${esc(item)}">${esc(item)}</option>`).join("")
  );
}

/* ---------- Event listener form ---------- */
function pasangEventForm() {
  const form = document.getElementById("laporanForm");
  const judul = document.getElementById("judul");
  const deskripsi = document.getElementById("deskripsi");
  const kategori = document.getElementById("kategori");
  const lokasi = document.getElementById("lokasi");
  const anonim = document.getElementById("anonim");
  const nama = document.getElementById("namaPelapor");
  const grupNama = document.getElementById("grupNama");
  const inputFoto = document.getElementById("fotoInput");
  const uploadZone = document.getElementById("uploadZone");
  const previewGrid = document.getElementById("previewGrid");

  /* Penghitung karakter + hapus error saat mengetik */
  judul.addEventListener("input", () => {
    perbaruiCounter();
    hapusError("grupJudul", "judul");
  });

  deskripsi.addEventListener("input", () => {
    perbaruiCounter();
    hapusError("grupDeskripsi", "deskripsi");
  });

  kategori.addEventListener("change", () => hapusError("grupKategori", "kategori"));
  lokasi.addEventListener("change", () => hapusError("grupLokasi", "lokasi"));

  form.querySelectorAll('input[name="urgensi"]').forEach((radio) => {
    radio.addEventListener("change", () => hapusError("grupUrgensi", null));
  });

  /* Checkbox anonim menyembunyikan input nama */
  anonim.addEventListener("change", () => {
    const aktif = anonim.checked;
    grupNama.classList.toggle("hidden", aktif);
    nama.disabled = aktif;
    if (aktif) nama.value = "";
  });

  /* Upload foto: klik + drag & drop */
  uploadZone.addEventListener("click", () => inputFoto.click());

  inputFoto.addEventListener("change", () => {
    if (inputFoto.files.length > 0) tanganiFileFoto(inputFoto.files);
    inputFoto.value = ""; // reset agar file yang sama bisa dipilih lagi
  });

  ["dragenter", "dragover"].forEach((namaEvent) => {
    uploadZone.addEventListener(namaEvent, (event) => {
      event.preventDefault();
      uploadZone.classList.add("dragover");
    });
  });

  ["dragleave", "drop"].forEach((namaEvent) => {
    uploadZone.addEventListener(namaEvent, (event) => {
      event.preventDefault();
      uploadZone.classList.remove("dragover");
    });
  });

  uploadZone.addEventListener("drop", (event) => {
    if (event.dataTransfer.files.length > 0) tanganiFileFoto(event.dataTransfer.files);
  });

  /* Hapus foto dari preview */
  previewGrid.addEventListener("click", (event) => {
    const tombol = event.target.closest("[data-hapus-foto]");
    if (!tombol) return;

    fotoData.splice(Number(tombol.dataset.hapusFoto), 1);
    renderPreviewFoto();
    if (fotoData.length < 2) hapusError("grupFoto", "uploadZone");
  });

  /* Submit form */
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    kirimLaporan(form);
  });

  /* Reset form */
  form.addEventListener("reset", () => {
    // Tunggu browser mereset nilai input, baru bersihkan state JS
    setTimeout(() => {
      fotoData = [];
      renderPreviewFoto();
      form.querySelectorAll(".form-group").forEach((grup) => grup.classList.remove("has-error"));
      form.querySelectorAll(".is-invalid").forEach((el) => el.classList.remove("is-invalid"));
      grupNama.classList.remove("hidden");
      nama.disabled = false;
      perbaruiCounter();
      tampilkanToast("Form berhasil dibersihkan.", "info", "Form Direset");
    }, 0);
  });
}

/* ---------- Penghitung karakter ---------- */
function perbaruiCounter() {
  const judul = document.getElementById("judul");
  const deskripsi = document.getElementById("deskripsi");
  const counterJudul = document.getElementById("judulCounter");
  const counterDeskripsi = document.getElementById("deskripsiCounter");

  if (judul && counterJudul) {
    counterJudul.textContent = `${judul.value.length}/100`;
    counterJudul.classList.toggle("warn", judul.value.length >= 95);
  }

  if (deskripsi && counterDeskripsi) {
    const panjang = deskripsi.value.trim().length;
    counterDeskripsi.textContent = `${panjang} karakter (min. 20)`;
    counterDeskripsi.classList.toggle("warn", panjang > 0 && panjang < 20);
  }
}

/* ---------- Upload foto (FileReader) ---------- */
function bacaFileSebagaiDataURL(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

async function tanganiFileFoto(fileList) {
  hapusError("grupFoto", "uploadZone");

  const fileBaru = Array.from(fileList);
  const sisaSlot = 2 - fotoData.length;

  if (sisaSlot <= 0) {
    tampilkanError("grupFoto", "uploadZone", "Maksimal 2 foto bukti. Hapus salah satu foto terlebih dahulu.");
    tampilkanToast("Maksimal 2 foto bukti.", "error", "Foto Ditolak");
    return;
  }

  // Jika memilih lebih dari slot tersisa, hanya ambil sesuai kuota
  const fileDiproses = fileBaru.slice(0, sisaSlot);
  const pesanError = [];

  if (fileBaru.length > sisaSlot) {
    pesanError.push(`Hanya ${sisaSlot} foto lagi yang bisa ditambahkan.`);
  }

  for (const file of fileDiproses) {
    if (!file.type.startsWith("image/")) {
      pesanError.push(`${file.name} bukan file gambar.`);
      continue;
    }

    if (file.size > 1024 * 1024) {
      pesanError.push(`${file.name} lebih dari 1 MB.`);
      continue;
    }

    const dataUrl = await bacaFileSebagaiDataURL(file);
    if (dataUrl) {
      fotoData.push(dataUrl);
    } else {
      pesanError.push(`Gagal membaca ${file.name}.`);
    }
  }

  renderPreviewFoto();

  if (pesanError.length > 0) {
    tampilkanError("grupFoto", "uploadZone", pesanError.join(" "));
    tampilkanToast(pesanError[0], "error", "Sebagian Foto Ditolak");
  }
}

function renderPreviewFoto() {
  const previewGrid = document.getElementById("previewGrid");
  if (!previewGrid) return;

  previewGrid.innerHTML = fotoData
    .map(
      (src, indeks) => `
      <div class="preview-item">
        <img src="${src}" alt="Pratinjau foto bukti ${indeks + 1}" />
        <button class="preview-remove" type="button" data-hapus-foto="${indeks}" aria-label="Hapus foto bukti ${indeks + 1}">
          <i class="fa-solid fa-xmark" aria-hidden="true"></i>
        </button>
      </div>`
    )
    .join("");
}

/* ---------- Validasi & error inline ---------- */
function tampilkanError(grupId, kontrolId, pesan) {
  const grup = document.getElementById(grupId);
  if (!grup) return;

  grup.classList.add("has-error");

  const kontrol = kontrolId ? document.getElementById(kontrolId) : null;
  if (kontrol) kontrol.classList.add("is-invalid");

  const teksError = grup.querySelector(".error-text span");
  if (teksError) teksError.textContent = pesan;
}

function hapusError(grupId, kontrolId) {
  const grup = document.getElementById(grupId);
  if (grup) grup.classList.remove("has-error");

  const kontrol = kontrolId ? document.getElementById(kontrolId) : null;
  if (kontrol) kontrol.classList.remove("is-invalid");
}

function validasiForm() {
  const form = document.getElementById("laporanForm");
  const judul = document.getElementById("judul").value.trim();
  const deskripsi = document.getElementById("deskripsi").value.trim();
  const kategori = document.getElementById("kategori").value;
  const lokasi = document.getElementById("lokasi").value;
  const urgensi = form.querySelector('input[name="urgensi"]:checked');

  let valid = true;

  // Bersihkan error lama sebelum memeriksa ulang semua field
  form.querySelectorAll(".form-group").forEach((grup) => grup.classList.remove("has-error"));
  form.querySelectorAll(".is-invalid").forEach((el) => el.classList.remove("is-invalid"));

  if (!judul) {
    tampilkanError("grupJudul", "judul", "Judul laporan wajib diisi.");
    valid = false;
  } else if (judul.length > 100) {
    tampilkanError("grupJudul", "judul", "Judul maksimal 100 karakter.");
    valid = false;
  }

  if (!deskripsi) {
    tampilkanError("grupDeskripsi", "deskripsi", "Deskripsi masalah wajib diisi.");
    valid = false;
  } else if (deskripsi.length < 20) {
    tampilkanError(
      "grupDeskripsi",
      "deskripsi",
      `Deskripsi minimal 20 karakter. Saat ini ${deskripsi.length} karakter.`
    );
    valid = false;
  }

  if (!kategori) {
    tampilkanError("grupKategori", "kategori", "Pilih kategori masalah.");
    valid = false;
  }

  if (!lokasi) {
    tampilkanError("grupLokasi", "lokasi", "Pilih lokasi masalah.");
    valid = false;
  }

  if (!urgensi) {
    tampilkanError("grupUrgensi", null, "Pilih tingkat urgensi.");
    valid = false;
  }

  return valid;
}

/* ---------- Kirim laporan ---------- */
function kirimLaporan(form) {
  const valid = validasiForm();

  if (!valid) {
    const kontrolPertama =
      form.querySelector(".is-invalid") || form.querySelector('input[name="urgensi"]');
    if (kontrolPertama) {
      kontrolPertama.focus();
      kontrolPertama.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    tampilkanToast("Periksa kembali field yang ditandai merah.", "error", "Form Belum Lengkap");
    return;
  }

  const tombol = document.getElementById("btnSubmit");
  const teksAsli = tombol.innerHTML;
  tombol.disabled = true;
  tombol.innerHTML = '<i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i> Mengirim...';

  const anonim = document.getElementById("anonim").checked;
  const nama = document.getElementById("namaPelapor").value.trim();
  const urgensi = form.querySelector('input[name="urgensi"]:checked').value;

  const dataLaporan = {
    judul: document.getElementById("judul").value.trim(),
    deskripsi: document.getElementById("deskripsi").value.trim(),
    kategori: document.getElementById("kategori").value,
    lokasi: document.getElementById("lokasi").value,
    detailLokasi: document.getElementById("detailLokasi").value.trim(),
    urgensi,
    anonim,
    pelapor: anonim ? "Anonim" : nama || "Mahasiswa",
    foto: [...fotoData],
  };

  const laporanBaru = tambahLaporan(dataLaporan);

  if (!laporanBaru) {
    tombol.disabled = false;
    tombol.innerHTML = teksAsli;
    tampilkanToast("Laporan gagal disimpan. Coba lagi.", "error");
    return;
  }

  // Pesan untuk ditampilkan setelah pindah halaman
  setFlashMessage(
    `Laporan "${laporanBaru.judul}" berhasil dikirim dan menunggu verifikasi.`,
    "sukses"
  );

  tampilkanToast("Laporan berhasil dikirim! Mengarahkan ke daftar laporan...", "sukses", "Laporan Terkirim");

  setTimeout(() => {
    window.location.href = "laporan.html";
  }, 1100);
}
