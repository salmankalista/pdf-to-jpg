# PDF → JPG Extractor

Aplikasi web sederhana, cepat, dan **100% berjalan lokal di browser** untuk mengekstrak setiap halaman file PDF menjadi file gambar `.jpg` terpisah.

Tidak memerlukan backend, database, atau server storage—semua proses konversi dilakukan langsung di perangkat pengguna sehingga privasi file tetap terjaga dan siap di-deploy ke hosting statis mana pun.

## Fitur Utama

- **Ekstrak Per Halaman ke JPG**: Setiap halaman PDF otomatis dirender menjadi satu file `.jpg` terpisah dengan latar belakang putih bersih.
- **100% Client-Side (Tanpa Upload Server)**: Menggunakan PDF.js dan JSZip langsung di browser. File tidak pernah dikirim ke server eksternal.
- **Drag & Drop + File Picker**: Tarik file PDF ke halaman atau pilih melalui dialog file.
- **Atur Resolusi (DPI) & Kualitas JPG**:
  - Pilihan DPI: `72` (Ringan), `150` (Standar), `200` (Tajam), dan `300` (Cetak HD).
  - Slider kualitas JPG: `50%` – `100%`.
  - Pengaman dimensi otomatis (*auto-fit*) untuk halaman berukuran sangat besar agar memori browser tetap aman.
- **Pilih Halaman & Preview Lightbox**:
  - Pilih/batalkan halaman satuan, atau filter cepat dengan rentang halaman (contoh: `1-3, 5`).
  - Klik gambar untuk memperbesar preview (*lightbox*) dengan navigasi keyboard (`←`, `→`, `Esc`).
- **Download Satuan atau Sekaligus (ZIP)**:
  - Unduh tiap halaman sebagai `<awalan>_halaman-01.jpg`, atau unduh seluruh halaman terpilih dalam satu arsip `<awalan>_jpg.zip`.
- **Dukungan PDF Terproteksi Kata Sandi**: Meminta password secara aman di browser jika PDF dikunci.
- **Dwibahasa Otomatis (ID / EN)**: Otomatis menampilkan Bahasa Indonesia untuk pengunjung dari Indonesia (berdasarkan zona waktu & bahasa browser) dan Bahasa Inggris untuk pengunjung luar negeri, lengkap dengan tombol ganti bahasa `ID | EN`.
- **Siap Hosting Statis**: Aset PDF.js (`worker`, `cmaps`, `standard_fonts`, `wasm`, `iccs`) ikut dibundel ke folder `dist/` dengan path relatif (`base: './'`).

## Prasyarat

- [Node.js](https://nodejs.org/) (disarankan versi 22+)

## Menjalankan Secara Lokal

1. **Install dependensi**
   ```bash
   npm install
   ```
   *(Di Windows PowerShell, gunakan `npm.cmd install` jika eksekusi skrip `.ps1` dibatasi.)*

2. **Jalankan server development**
   ```bash
   npm run dev
   ```
   Buka URL lokal yang tampil di terminal (umumnya `http://localhost:5173`).

## Build & Deploy ke Hosting

1. **Build versi produksi**
   ```bash
   npm run build
   ```
   Hasil build siap pakai akan dihasilkan di folder `dist/`.

2. **Preview hasil build secara lokal (opsional)**
   ```bash
   npm run preview
   ```

3. **Upload / Deploy**
   Karena seluruh aplikasi bersifat statis (HTML, CSS, JS), Anda dapat langsung meng-upload isi folder `dist/` ke:
   - **Cloudflare Pages / Netlify / Vercel** (Build command: `npm run build`, Output directory: `dist`)
   - **GitHub Pages**
   - **Shared Hosting / cPanel** (upload seluruh isi `dist/` ke `public_html` atau subfolder apa pun)

## Struktur Proyek

```text
pdf-to-jpg/
├── index.html          # Struktur antarmuka utama
├── package.json        # Dependensi dan skrip npm
├── vite.config.js      # Konfigurasi Vite + bundling aset PDF.js self-hosted
├── README.md
└── src/
    ├── i18n.js         # Deteksi otomatis ID/EN & kamus dwibahasa lengkap
    ├── main.js         # Manajemen state UI, event handler, progress, & modal
    ├── pdfEngine.js    # Pembaca PDF (PDF.js), render canvas ke JPG, & parser rentang halaman
    ├── zipExporter.js  # Penamaan file aman, download satuan, & pengemasan ZIP (JSZip)
    └── style.css       # Styling responsif aplikasi
```

## Teknologi yang Digunakan

- [Vite](https://vite.dev/) — Bundler & dev server cepat
- [PDF.js (`pdfjs-dist`)](https://mozilla.github.io/pdf.js/) — Rendering PDF ke Canvas di browser
- [JSZip](https://stuk.github.io/jszip/) — Pengemasan banyak file JPG menjadi satu file `.zip`

## Lisensi & Kredit

- **Lisensi**: [MIT License](LICENSE)
- **Design by**: [Salman Kalista](https://github.com/salmankalista)
