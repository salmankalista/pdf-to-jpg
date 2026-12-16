const STORAGE_KEY = 'pdf2jpg_lang';

const INDONESIA_TIMEZONES = new Set([
  'Asia/Jakarta',
  'Asia/Pontianak',
  'Asia/Makassar',
  'Asia/Jayapura',
  'Asia/Ujung_Pandang',
]);

/**
 * Detect initial language:
 * 1. Explicit URL query (?lang=id or ?lang=en)
 * 2. Saved manual preference in localStorage
 * 3. Indonesian browser language OR Indonesian timezone -> 'id', otherwise 'en'
 */
export function detectInitialLanguage() {
  try {
    const params = new URLSearchParams(window.location.search);
    const qLang = params.get('lang')?.toLowerCase();
    if (qLang === 'id' || qLang === 'en') {
      return qLang;
    }

    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'id' || saved === 'en') {
      return saved;
    }

    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && INDONESIA_TIMEZONES.has(tz)) {
      return 'id';
    }

    const langs = Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages
      : [navigator.language || ''];

    if (langs.some((l) => String(l).toLowerCase().startsWith('id'))) {
      return 'id';
    }
  } catch {
    // Fallback safely to English outside Indonesia
  }

  return 'en';
}

export function saveLanguagePreference(lang) {
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Ignore storage restriction errors
  }
}

export const TRANSLATIONS = {
  id: {
    metaTitle: 'PDF to JPG Online Gratis — Ubah & Ekstrak PDF ke Gambar JPG Per Halaman',
    metaDescription:
      'Convert PDF to JPG gratis tanpa upload server. Ekstrak setiap halaman PDF menjadi file gambar JPG terpisah beresolusi tinggi (72–300 DPI) langsung di browser, download satuan atau ZIP.',
    brandAria: 'PDF to JPG Beranda',
    brandSubtitle: 'Ekstrak setiap halaman PDF jadi file JPG terpisah',
    privacyPill: '100% Lokal di Browser',
    privacyTitle: 'Semua file diproses di browser Anda, tidak diunggah ke server mana pun.',
    supportBtn: 'Belikan Kopi / Teh',
    supportSaweriaSub: 'QRIS, GoPay, OVO, Dana',
    supportKofiSub: 'Kartu / PayPal (Global)',
    changePdf: 'Ganti PDF',
    closeAlertAria: 'Tutup pesan',
    dropzoneAria: 'Pilih atau letakkan file PDF di sini',
    heroTitle: 'Ubah PDF ke JPG — Ekstrak Per Halaman',
    heroDescHtml:
      '<strong>Convert PDF to JPG</strong> gratis langsung di browser. Tarik &amp; letakkan file PDF di sini untuk mengekstrak setiap halaman menjadi satu file gambar <strong>.jpg</strong> satuan atau paket ZIP.',
    pickFileBtn: 'Pilih File PDF',
    chips: [
      'Tanpa Upload ke Server',
      'Resolusi 72–300 DPI',
      'Preview & Pilih Halaman',
      'Export Satuan atau ZIP',
    ],
    newFileBtn: 'Buka File Baru',
    downloadZip: 'Download ZIP',
    downloadZipCount: (n) => `Download ZIP (${n} JPG)`,
    creatingZip: (pct) => `Membuat ZIP (${pct}%)...`,
    dpiLabel: 'Resolusi (DPI)',
    dpiGroupAria: 'Pilih resolusi DPI',
    dpiTitles: {
      72: 'Ringan (72 DPI)',
      150: 'Standar Seimbang (150 DPI)',
      200: 'Tajam (200 DPI)',
      300: 'Cetak HD (300 DPI)',
    },
    qualityLabel: 'Kualitas JPG',
    prefixLabel: 'Awalan Nama File',
    prefixPlaceholder: 'dokumen',
    defaultPrefix: 'dokumen',
    pageFileToken: 'halaman',
    rangeLabel: 'Pilih Halaman',
    rangePlaceholder: 'Semua (misal: 1-3, 5)',
    applyBtn: 'Terapkan',
    selectAll: 'Pilih Semua',
    selectNone: 'Batal Pilih',
    selectedCount: (sel, total) => `${sel} / ${total} terpilih`,
    rerenderNotice: 'Pengaturan DPI atau kualitas JPG diubah.',
    rerenderBtn: 'Proses Ulang JPG',
    cancelBtn: 'Batalkan',
    preparingExtract: (total) => `Menyiapkan ekstraksi ${total} halaman...`,
    extractingPage: (cur, total) => `Mengekstrak halaman ${cur} dari ${total}...`,
    extractDone: (total) => `Selesai! ${total} halaman berhasil diekstrak.`,
    docStats: (totalPages, pdfSizeText, doneCount, jpgSizeText) => {
      const parts = [`${totalPages} halaman`, `PDF ${pdfSizeText}`];
      if (doneCount > 0) {
        parts.push(`${doneCount} JPG siap (${jpgSizeText})`);
      }
      return parts.join(' • ');
    },
    zoomHint: 'Klik untuk perbesar preview',
    selectPageTitle: (num) => `Pilih halaman ${num}`,
    zoomBtnAria: (num) => `Perbesar halaman ${num}`,
    pageTitle: (padded) => `Halaman ${padded}`,
    pageDownloadBtn: 'Download JPG',
    finishTitle: 'Selesai dengan file ini?',
    finishDesc:
      'Anda bisa langsung membuka file PDF berikutnya atau kembali ke halaman awal untuk drag & drop.',
    resetBtn: 'Kembali ke Awal',
    footerNote:
      'Semua proses konversi berjalan lokal di browser menggunakan PDF.js & JSZip — tanpa server penyimpanan.',
    dragOverlay: 'Lepaskan file PDF untuk membuka dokumen baru',
    pwTitle: 'PDF Dilindungi Kata Sandi',
    pwDesc: 'Masukkan kata sandi untuk membuka dan mengekstrak halaman PDF ini.',
    pwPlaceholder: 'Masukkan kata sandi PDF...',
    pwShow: 'Lihat',
    pwHide: 'Sembunyi',
    pwCancel: 'Batal',
    pwSubmit: 'Buka PDF',
    pwWrong: 'Kata sandi salah. Silakan coba lagi.',
    lightboxTitle: (padded, total) => `Halaman ${padded} dari ${total}`,
    lightboxDownload: 'Download JPG',
    lightboxCloseAria: 'Tutup preview',
    lightboxPrevAria: 'Halaman sebelumnya',
    lightboxNextAria: 'Halaman berikutnya',
    lightboxImgAlt: 'Preview halaman PDF',
    errNotPdf: (name) =>
      `File "${name}" bukan file PDF. Silakan pilih file dengan ekstensi .pdf.`,
    errEmptyFile: (name) => `File "${name}" kosong (0 byte).`,
    errOpenFailed: (name) =>
      `Gagal membuka "${name}". Pastikan file PDF valid dan tidak rusak.`,
    errExtractFailed: 'Terjadi kesalahan saat mengekstrak halaman PDF.',
    errZipFailed: 'Gagal membuat file ZIP. Silakan coba unduh halaman satu per satu.',
    errRangeEmpty: 'Rentang halaman kosong.',
    errRangeOutOfBounds: (num, total) => `Halaman ${num} di luar batas (1–${total}).`,
    errRangeBoundsToken: (token, total) =>
      `Rentang "${token}" di luar batas (1–${total}).`,
    errRangeInvalidToken: (token) =>
      `Format tidak dikenali: "${token}". Contoh: 1-3, 5`,
    seoHowTitle: 'Cara Mengubah PDF ke JPG Online',
    seoSteps: [
      {
        num: '01',
        title: 'Pilih atau Tarik File PDF',
        html: 'Klik <strong>Pilih File PDF</strong> atau seret dokumen Anda ke kotak unggah. Mendukung PDF satu halaman maupun banyak halaman.',
      },
      {
        num: '02',
        title: 'Atur Resolusi DPI &amp; Kualitas',
        html: 'Pilih ketajaman gambar <strong>72–300 DPI</strong>, kualitas kompresi JPG, dan tentukan halaman mana saja yang ingin diambil.',
      },
      {
        num: '03',
        title: 'Download JPG Satuan atau ZIP',
        html: 'Unduh hasil ekstraksi per halaman sebagai file <code>.jpg</code> terpisah atau gabungkan seluruh halaman terpilih ke dalam satu file <code>.zip</code>.',
      },
    ],
    seoBenefitsTitle: 'Keunggulan Konverter PDF to JPG Ini',
    seoBenefits: [
      {
        title: '100% Lokal &amp; Menjaga Privasi',
        html: 'Berbeda dari konverter PDF ke gambar biasa, file Anda tidak diunggah ke server. Cocok untuk dokumen sensitif seperti KTP, kontrak, slip gaji, dan tugas kuliah.',
      },
      {
        title: 'Kualitas Tinggi Hingga 300 DPI',
        html: 'Hasil convert PDF ke JPG tetap tajam dan mudah dibaca, lengkap dengan latar belakang putih bersih agar teks dan grafik tidak buram.',
      },
      {
        title: 'Ekstrak Halaman Tertentu Saja',
        html: 'Butuh halaman 1–3 saja? Gunakan filter rentang halaman atau centang langsung di preview sebelum mengunduh.',
      },
      {
        title: 'Gratis Tanpa Batas &amp; Watermark',
        html: 'Tidak ada batasan jumlah file harian, tanpa pendaftaran akun, dan bebas watermark di HP Android, iPhone, maupun laptop.',
      },
    ],
    seoFaqTitle: 'Pertanyaan Umum (FAQ) PDF to JPG',
    seoFaqs: [
      {
        q: 'Bagaimana cara mengubah PDF ke JPG per halaman?',
        aHtml:
          'Pilih atau tarik file PDF ke area upload, tunggu beberapa detik hingga setiap halaman diekstrak menjadi gambar JPG, lalu unduh halaman satu per satu atau klik <strong>Download ZIP</strong> untuk mengunduh semua halaman sekaligus.',
      },
      {
        q: 'Apakah file PDF saya aman dan tidak disimpan di server?',
        aHtml:
          'Ya. Seluruh proses konversi PDF to JPG berjalan 100% di memori browser perangkat Anda. File PDF tidak pernah diunggah ke server mana pun dan langsung bersih saat tab ditutup.',
      },
      {
        q: 'Berapa resolusi DPI terbaik untuk convert PDF to JPG?',
        aHtml:
          'Gunakan <strong>72 DPI</strong> untuk ukuran file ringan, <strong>150 DPI</strong> untuk tampilan layar dan dokumen sehari-hari, serta <strong>200 hingga 300 DPI</strong> untuk teks sangat tajam atau kebutuhan cetak.',
      },
      {
        q: 'Bisakah mengekstrak hanya halaman tertentu dari PDF?',
        aHtml:
          'Bisa. Anda dapat mencentang halaman secara manual atau mengetik rentang halaman seperti <code>1-3, 5</code> pada kolom Pilih Halaman sebelum mengunduh ZIP.',
      },
      {
        q: 'Apakah mendukung PDF yang dikunci kata sandi?',
        aHtml:
          'Ya. Jika file PDF dilindungi password, aplikasi akan meminta kata sandi di browser sebelum mengekstrak halamannya menjadi file JPG.',
      },
    ],
  },
  en: {
    metaTitle: 'Free PDF to JPG Converter — Extract PDF Pages to JPG Images Online',
    metaDescription:
      'Convert PDF to JPG for free with zero server uploads. Extract each PDF page into separate high-resolution JPG images (72–300 DPI) right in your browser, download individually or as ZIP.',
    brandAria: 'PDF to JPG Home',
    brandSubtitle: 'Extract every PDF page into a separate JPG image',
    privacyPill: '100% Local in Browser',
    privacyTitle: 'All files are processed locally in your browser and never uploaded to any server.',
    supportBtn: 'Buy Me a Coffee / Tea',
    supportSaweriaSub: 'Indonesia QRIS & e-wallet',
    supportKofiSub: 'Card / PayPal (Global)',
    changePdf: 'Change PDF',
    closeAlertAria: 'Close message',
    dropzoneAria: 'Choose or drop a PDF file here',
    heroTitle: 'Convert PDF to JPG — Extract Every Page',
    heroDescHtml:
      'Free <strong>PDF to JPG</strong> converter right in your browser. Drag &amp; drop a PDF file here to extract each page into an individual <strong>.jpg</strong> image or a single ZIP archive.',
    pickFileBtn: 'Choose PDF File',
    chips: [
      'No Server Uploads',
      '72–300 DPI Resolution',
      'Preview & Page Selection',
      'Single JPG or ZIP Export',
    ],
    newFileBtn: 'Open New File',
    downloadZip: 'Download ZIP',
    downloadZipCount: (n) => `Download ZIP (${n} JPG)`,
    creatingZip: (pct) => `Creating ZIP (${pct}%)...`,
    dpiLabel: 'Resolution (DPI)',
    dpiGroupAria: 'Select DPI resolution',
    dpiTitles: {
      72: 'Lightweight (72 DPI)',
      150: 'Balanced Standard (150 DPI)',
      200: 'Crisp (200 DPI)',
      300: 'Print HD (300 DPI)',
    },
    qualityLabel: 'JPG Quality',
    prefixLabel: 'Filename Prefix',
    prefixPlaceholder: 'document',
    defaultPrefix: 'document',
    pageFileToken: 'page',
    rangeLabel: 'Select Pages',
    rangePlaceholder: 'All (e.g. 1-3, 5)',
    applyBtn: 'Apply',
    selectAll: 'Select All',
    selectNone: 'Clear',
    selectedCount: (sel, total) => `${sel} / ${total} selected`,
    rerenderNotice: 'DPI or JPG quality settings have changed.',
    rerenderBtn: 'Re-render JPG',
    cancelBtn: 'Cancel',
    preparingExtract: (total) => `Preparing extraction for ${total} pages...`,
    extractingPage: (cur, total) => `Extracting page ${cur} of ${total}...`,
    extractDone: (total) => `Done! ${total} pages extracted successfully.`,
    docStats: (totalPages, pdfSizeText, doneCount, jpgSizeText) => {
      const pageWord = totalPages === 1 ? 'page' : 'pages';
      const parts = [`${totalPages} ${pageWord}`, `PDF ${pdfSizeText}`];
      if (doneCount > 0) {
        parts.push(`${doneCount} JPG ready (${jpgSizeText})`);
      }
      return parts.join(' • ');
    },
    zoomHint: 'Click to enlarge preview',
    selectPageTitle: (num) => `Select page ${num}`,
    zoomBtnAria: (num) => `Zoom page ${num}`,
    pageTitle: (padded) => `Page ${padded}`,
    pageDownloadBtn: 'Download JPG',
    finishTitle: 'Done with this file?',
    finishDesc:
      'You can open the next PDF file right away or return to the start screen to drag & drop.',
    resetBtn: 'Back to Start',
    footerNote:
      'All conversion runs locally in your browser using PDF.js & JSZip — no server storage required.',
    dragOverlay: 'Drop PDF file to open a new document',
    pwTitle: 'Password-Protected PDF',
    pwDesc: 'Enter the password to unlock and extract pages from this PDF.',
    pwPlaceholder: 'Enter PDF password...',
    pwShow: 'Show',
    pwHide: 'Hide',
    pwCancel: 'Cancel',
    pwSubmit: 'Unlock PDF',
    pwWrong: 'Incorrect password. Please try again.',
    lightboxTitle: (padded, total) => `Page ${padded} of ${total}`,
    lightboxDownload: 'Download JPG',
    lightboxCloseAria: 'Close preview',
    lightboxPrevAria: 'Previous page',
    lightboxNextAria: 'Next page',
    lightboxImgAlt: 'PDF page preview',
    errNotPdf: (name) =>
      `"${name}" is not a PDF file. Please choose a file with the .pdf extension.`,
    errEmptyFile: (name) => `File "${name}" is empty (0 bytes).`,
    errOpenFailed: (name) =>
      `Failed to open "${name}". Please make sure the PDF file is valid and not corrupted.`,
    errExtractFailed: 'An error occurred while extracting PDF pages.',
    errZipFailed: 'Failed to create ZIP archive. Please try downloading pages individually.',
    errRangeEmpty: 'Page range is empty.',
    errRangeOutOfBounds: (num, total) => `Page ${num} is out of bounds (1–${total}).`,
    errRangeBoundsToken: (token, total) =>
      `Range "${token}" is out of bounds (1–${total}).`,
    errRangeInvalidToken: (token) =>
      `Unrecognized format: "${token}". Example: 1-3, 5`,
    seoHowTitle: 'How to Convert PDF to JPG Online',
    seoSteps: [
      {
        num: '01',
        title: 'Choose or Drop a PDF File',
        html: 'Click <strong>Choose PDF File</strong> or drag your document into the upload box. Supports both single-page and multi-page PDFs.',
      },
      {
        num: '02',
        title: 'Set DPI Resolution &amp; Quality',
        html: 'Pick image sharpness from <strong>72–300 DPI</strong>, adjust JPG compression quality, and select which pages you want to keep.',
      },
      {
        num: '03',
        title: 'Download Individual JPGs or ZIP',
        html: 'Download each extracted page as a separate <code>.jpg</code> image or bundle all selected pages into a single <code>.zip</code> file.',
      },
    ],
    seoBenefitsTitle: 'Why Use This PDF to JPG Converter?',
    seoBenefits: [
      {
        title: '100% Local &amp; Privacy-First',
        html: 'Unlike typical online converters, your files are never uploaded to any server. Ideal for sensitive files like IDs, contracts, payslips, and reports.',
      },
      {
        title: 'Crisp Quality Up to 300 DPI',
        html: 'Converted JPG pages stay sharp and readable with a clean white background so text and graphics never lose clarity.',
      },
      {
        title: 'Extract Specific Pages Only',
        html: 'Only need pages 1–3? Filter by page range or check individual thumbnails before downloading.',
      },
      {
        title: 'Free, Unlimited &amp; No Watermark',
        html: 'No daily file limits, no account sign-up, and zero watermarks on Android, iPhone, or desktop browsers.',
      },
    ],
    seoFaqTitle: 'Frequently Asked Questions (PDF to JPG)',
    seoFaqs: [
      {
        q: 'How do I convert a PDF to separate JPG files per page?',
        aHtml:
          'Select or drag your PDF into the upload box, wait a few seconds while each page renders to JPG, then download pages individually or click <strong>Download ZIP</strong> to save all pages at once.',
      },
      {
        q: 'Are my PDF files private and not stored on a server?',
        aHtml:
          'Yes. The entire PDF to JPG conversion runs 100% in your browser memory. Your PDF is never uploaded anywhere and is cleared as soon as you close the tab.',
      },
      {
        q: 'Which DPI resolution should I pick for PDF to JPG?',
        aHtml:
          'Use <strong>72 DPI</strong> for smaller file sizes, <strong>150 DPI</strong> for everyday screen reading, and <strong>200 to 300 DPI</strong> for ultra-crisp text or printing.',
      },
      {
        q: 'Can I extract only specific pages from a PDF?',
        aHtml:
          'Yes. You can toggle checkboxes on individual cards or type a range such as <code>1-3, 5</code> in the Select Pages input before downloading.',
      },
      {
        q: 'Does it support password-protected PDFs?',
        aHtml:
          'Yes. If a PDF is encrypted, the app prompts for the password locally in your browser before extracting its pages to JPG.',
      },
    ],
  },
};
