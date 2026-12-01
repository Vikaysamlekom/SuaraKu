# SUARAKU — Suara Mahasiswa, Kampus Lebih Baik

**SUARAKU** adalah website pengaduan fasilitas kampus berbasis **frontend-only**. Mahasiswa dapat melaporkan masalah di lingkungan kampus, memberi dukungan (vote), memantau status tindak lanjut, dan melihat prioritas laporan. Admin dapat memperbarui status laporan melalui panel khusus.

Seluruh data disimpan di **localStorage** browser, sehingga aplikasi dapat langsung dijalankan tanpa server, database, atau proses instalasi.

![Halaman Beranda SUARAKU](assets/img/screenshots/01-index-desktop.png)

---

## Daftar Isi

- [Fitur Utama](#fitur-utama)
- [Halaman Aplikasi](#halaman-aplikasi)
- [Teknologi](#teknologi)
- [Struktur Folder](#struktur-folder)
- [Cara Menjalankan](#cara-menjalankan)
- [Akun Admin Demo](#akun-admin-demo)
- [Aturan Status & Skor Prioritas](#aturan-status--skor-prioritas)
- [Data Demo & localStorage](#data-demo--localstorage)
- [Screenshot](#screenshot)
- [Asumsi Pengerjaan](#asumsi-pengerjaan)
- [Batasan](#batasan)
- [Rencana Pengembangan](#rencana-pengembangan)

---

## Fitur Utama

- **Pelaporan terstruktur** — form dengan validasi inline, kategori, lokasi, tingkat urgensi, dan deskripsi minimal 20 karakter.
- **Upload bukti foto** — maksimal **2 foto**, masing-masing **≤ 1 MB**, diproses dengan `FileReader` menjadi Base64 dan ditampilkan sebagai preview.
- **Pencarian & filter real-time** — cari judul/lokasi/kata kunci, filter kategori, lokasi, dan status, serta urutkan berdasarkan terbaru, vote, atau prioritas.
- **Voting toggle** — satu pengguna hanya bisa memberi satu vote per laporan dan dapat membatalkannya. Vote memengaruhi skor prioritas.
- **Skor prioritas otomatis** — kombinasi jumlah vote dan tingkat urgensi dengan label **Rendah / Sedang / Tinggi / Kritis**.
- **Detail laporan** — galeri foto dengan lightbox, timeline status, dan kolom komentar.
- **Panel admin** — login demo, pencarian, filter tanggal/status, dan pembaruan status beserta catatan tindak lanjut.
- **Dashboard visual** — grafik Chart.js: distribusi kategori, distribusi lokasi, tren laporan 14 hari, kartu ringkasan, dan tabel 10 laporan prioritas tertinggi.
- **Dark mode** — tema terang/gelap dengan preferensi tersimpan di localStorage.
- **Responsif** — layout desktop, tablet, dan mobile dengan navbar hamburger serta grid adaptif.
- **Reset data demo** — mengembalikan 15 laporan contoh kapan saja melalui tombol di footer.
- **Notifikasi toast** — umpan balik aksi (vote, komentar, simpan laporan, login, ubah status).

---

## Halaman Aplikasi

| Halaman | File | Isi |
| --- | --- | --- |
| Beranda | `index.html` | Hero, statistik count-up, 5 laporan prioritas teratas, alur pengaduan, kategori, CTA |
| Daftar Laporan | `laporan.html` | Pencarian, filter, sorting, grid kartu laporan, empty state |
| Detail Laporan | `detail.html?id=...` | Informasi lengkap, galeri + lightbox, vote, timeline status, komentar |
| Buat Laporan | `buat-laporan.html` | Form validasi, upload/preview foto, simpan ke localStorage |
| Dashboard | `dashboard.html` | Ringkasan angka dan 3 grafik Chart.js + tabel top 10 prioritas |
| Admin | `admin.html` | Panel terpisah dari navigasi publik; login demo, tabel pengelolaan, ubah status & catatan tindak lanjut |

---

## Teknologi

- **HTML5** semantik
- **CSS3** murni — CSS Variables, Flexbox, CSS Grid, media query, animasi
- **JavaScript ES6+** murni — modular per halaman, tanpa framework
- **Chart.js** (CDN) untuk visualisasi dashboard
- **Google Fonts** (Plus Jakarta Sans) untuk tipografi
- **Font Awesome 6** (CDN) untuk ikon
- **localStorage & sessionStorage** sebagai penyimpanan data demo

### Mengapa tidak memakai Bootstrap?

Brief memperbolehkan Bootstrap, tetapi saya memilih **CSS3 murni** agar:

1. Desain sepenuhnya original dan tidak terlihat seperti template Bootstrap.
2. Dapat mendemonstrasikan penguasaan CSS Variables, Grid, Flexbox, dan responsive design.
3. Ukuran halaman lebih ringan dan tidak bergantung pada banyak kelas utility.
4. Tema gelap lebih mudah dikontrol melalui variabel CSS.

---

## Struktur Folder

```text
suaraku/
├── index.html
├── laporan.html
├── detail.html
├── buat-laporan.html
├── dashboard.html
├── admin.html
├── README.md
└── assets/
    ├── css/
    │   └── style.css          # Seluruh styling, tema, dan responsive rules
    ├── js/
    │   ├── data.js            # Seed data, konstanta, localStorage, vote, status, auth
    │   ├── main.js            # Navbar, tema, toast, modal, rendering beranda
    │   ├── laporan.js         # Pencarian, filter, sorting, vote kartu
    │   ├── detail.js          # Render detail, galeri, lightbox, komentar
    │   ├── form.js            # Validasi form, FileReader, simpan laporan
    │   ├── dashboard.js       # Chart.js dan tabel prioritas
    │   └── admin.js           # Login, tabel admin, pembaruan status
    └── img/
        ├── logo.svg
        ├── placeholder.svg
        └── screenshots/       # Dokumentasi tampilan aplikasi
```

---

## Cara Menjalankan

### Opsi 1 — Langsung buka file

1. Ekstrak/clone folder `suaraku`.
2. Buka `index.html` di browser modern (Chrome, Edge, atau Firefox).
3. Data demo otomatis dimuat saat pertama kali dibuka.

> Gunakan browser yang sama saat berpindah halaman agar data localStorage tetap terbaca.

### Opsi 2 — Local server (disarankan)

```bash
cd suaraku
python -m http.server 8000
```

Lalu buka `http://localhost:8000`.

Tidak ada proses build, npm install, atau konfigurasi backend.

---

## Akun Admin Demo

| Field | Nilai |
| --- | --- |
| Halaman | `admin.html` (dibuka langsung; tidak ditampilkan di navigasi publik) |
| Password | `admin123` |

Password disimpan sebagai konstanta demo di `assets/js/data.js`. Sesi login hanya berlaku selama tab browser terbuka (`sessionStorage`) dan bukan autentikasi produksi.

---

## Aturan Status & Skor Prioritas

### Alur status

```text
Dikirim → Diverifikasi → Sedang Diproses → Selesai
                                      ↘ Ditolak
```

Status dapat diubah oleh admin melalui panel admin. Setiap perubahan dicatat pada **timeline** laporan.

### Skor prioritas

```text
Skor = (jumlah vote × 2) + bobot urgensi
```

| Urgensi | Bobot |
| --- | --- |
| Rendah | 1 |
| Sedang | 3 |
| Tinggi | 5 |

| Rentang skor | Label |
| --- | --- |
| ≤ 15 | Rendah |
| 16–35 | Sedang |
| 36–55 | Tinggi |
| > 55 | Kritis |

Contoh: laporan dengan 15 vote dan urgensi Tinggi memiliki skor `(15 × 2) + 5 = 35` (Sedang).

---

## Data Demo & localStorage

Saat pertama kali dibuka, aplikasi memuat **15 laporan contoh** dengan tanggal, kategori, lokasi, status, vote, komentar, dan foto demo (SVG data-URI).

| Key | Fungsi |
| --- | --- |
| `suaraku_laporan` | Seluruh data laporan, komentar, vote, dan riwayat status |
| `suaraku_user` | ID pengguna acak untuk melacak vote |
| `suaraku_theme` | Preferensi tema terang/gelap |
| `suaraku_admin` | Status sesi login admin (`sessionStorage`) |
| `suaraku_flash` | Pesan toast setelah redirect (`sessionStorage`) |

Tombol **Reset Data Demo** di footer menghapus data laporan dan memuat ulang seed. Untuk reset manual, buka DevTools Console:

```js
localStorage.removeItem("suaraku_laporan");
location.reload();
```

---

## Screenshot

### Beranda — tema terang

![Beranda](assets/img/screenshots/01-index-desktop.png)

### Beranda — tema gelap

![Beranda dark mode](assets/img/screenshots/02-index-dark.png)

### Daftar laporan

![Daftar laporan](assets/img/screenshots/03-laporan-desktop.png)

### Detail laporan

![Detail laporan](assets/img/screenshots/04-detail-desktop.png)

### Form buat laporan

![Form buat laporan](assets/img/screenshots/05-form-desktop.png)

### Dashboard

![Dashboard](assets/img/screenshots/06-dashboard-desktop.png)

### Panel admin

![Panel admin](assets/img/screenshots/08-admin-panel.png)

### Tampilan mobile

<p align="center">
  <img src="assets/img/screenshots/09-index-mobile.png" alt="Beranda mobile" width="320" />
</p>

---

## Asumsi Pengerjaan

1. **Tanpa backend** — seluruh data disimpan di localStorage sesuai batasan brief.
2. **Autentikasi demo** — admin memakai satu password statis; tidak ada registrasi pengguna.
3. **Satu vote per pengguna** — identitas pengguna disimulasikan dengan ID acak di localStorage, bukan login.
4. **Foto disimpan sebagai Base64** — ukuran dibatasi 2 foto × 1 MB agar localStorage tidak cepat penuh.
5. **Tanggal tren dashboard** — grafik 14 hari dihitung mundur dari tanggal laporan terbaru agar data demo selalu tampil.
6. **Data seed** — kategori, lokasi, dan contoh laporan dibuat realistis untuk lingkungan kampus.
7. **Format tanggal Indonesia** — ditampilkan dengan locale `id-ID`.
8. **Bootstrap tidak dipakai** — alasan dijelaskan pada bagian [Teknologi](#teknologi).

---

## Batasan

- Kapasitas localStorage umumnya ±5 MB per origin, sehingga jumlah foto Base64 terbatas.
- Data hanya tersimpan di browser dan perangkat yang sama; tidak tersinkron antar pengguna.
- Password admin terlihat di source code dan bukan mekanisme keamanan nyata.
- Komentar belum memiliki moderasi, edit, atau hapus.
- Belum ada notifikasi email/WhatsApp dan integrasi peta kampus.

---

## Rencana Pengembangan

1. **Backend & database** — REST API dengan Node.js/Express + PostgreSQL/MySQL, atau Supabase/Firebase.
2. **Autentikasi nyata** — login mahasiswa dengan email kampus, role admin/verifikator, dan reset password.
3. **Penyimpanan file** — unggah foto ke object storage (S3/Cloudinary) alih-alih Base64.
4. **Moderasi** — filter kata kasar, laporan spam, dan antrean verifikasi.
5. **Notifikasi** — email/WhatsApp/push saat status laporan berubah.
6. **Peta lokasi** — Leaflet/Google Maps untuk menandai titik kerusakan.
7. **SLA & eskalasi** — tenggat penanganan per kategori dan eskalasi otomatis.
8. **Statistik lanjutan** — waktu rata-rata penyelesaian, kepuasan pelapor, dan perbandingan antar fakultas.
9. **PWA** — instalasi di homescreen, cache offline, dan sinkronisasi saat online.
10. **Pengujian** — unit test fungsi data, integration test alur laporan, dan audit aksesibilitas.

---

## Lisensi & Catatan

Project ini dibuat untuk keperluan pembelajaran/demonstrasi frontend. Data, nama gedung, dan laporan bersifat fiktif. Silakan gunakan dan modifikasi sesuai kebutuhan.
