import './style.css';
import {
  buildPageFilename,
  downloadPagesAsZip,
  formatBytes,
  sanitizePrefix,
  triggerBlobDownload,
} from './zipExporter.js';

let pdfEnginePromise;
function getPdfEngine() {
  if (!pdfEnginePromise) {
    pdfEnginePromise = import('./pdfEngine.js');
  }
  return pdfEnginePromise;
}

const state = {
  fileName: '',
  fileSize: 0,
  buffer: null,
  pdfDoc: null,
  totalPages: 0,
  dpi: 150,
  quality: 92,
  renderedDpi: 150,
  renderedQuality: 92,
  prefix: 'dokumen',
  pages: [], // Array<{ pageNumber, blob, url, width, height, size, effectiveDpi, clamped }>
  selectedPages: new Set(),
  isRendering: false,
  renderRunId: 0,
  lightboxIndex: -1,
};

const els = {
  fileInput: document.getElementById('file-input'),
  btnChangePdf: document.getElementById('btn-change-pdf'),
  alertBanner: document.getElementById('alert-banner'),
  alertText: document.getElementById('alert-text'),
  btnCloseAlert: document.getElementById('btn-close-alert'),
  dropzoneSection: document.getElementById('dropzone-section'),
  dropzone: document.getElementById('dropzone'),
  btnPickFile: document.getElementById('btn-pick-file'),
  workspace: document.getElementById('workspace'),
  docName: document.getElementById('doc-name'),
  docStats: document.getElementById('doc-stats'),
  btnNewFileTop: document.getElementById('btn-new-file-top'),
  btnDownloadZip: document.getElementById('btn-download-zip'),
  btnDownloadZipLabel: document.getElementById('btn-download-zip-label'),
  dpiButtons: Array.from(document.querySelectorAll('.seg-btn[data-dpi]')),
  qualityRange: document.getElementById('quality-range'),
  qualityValue: document.getElementById('quality-value'),
  prefixInput: document.getElementById('prefix-input'),
  filenamePreview: document.getElementById('filename-preview'),
  rangeInput: document.getElementById('range-input'),
  btnApplyRange: document.getElementById('btn-apply-range'),
  btnSelectAll: document.getElementById('btn-select-all'),
  btnSelectNone: document.getElementById('btn-select-none'),
  selectionCount: document.getElementById('selection-count'),
  rerenderBar: document.getElementById('rerender-bar'),
  btnRerender: document.getElementById('btn-rerender'),
  progressCard: document.getElementById('progress-card'),
  progressLabel: document.getElementById('progress-label'),
  progressPercent: document.getElementById('progress-percent'),
  progressFill: document.getElementById('progress-fill'),
  btnCancelRender: document.getElementById('btn-cancel-render'),
  pagesGrid: document.getElementById('pages-grid'),
  finishCard: document.getElementById('finish-card'),
  btnResetWorkspace: document.getElementById('btn-reset-workspace'),
  btnNewFileBottom: document.getElementById('btn-new-file-bottom'),
  globalDragOverlay: document.getElementById('global-drag-overlay'),
  passwordModal: document.getElementById('password-modal'),
  passwordModalDesc: document.getElementById('password-modal-desc'),
  passwordForm: document.getElementById('password-form'),
  passwordInput: document.getElementById('password-input'),
  btnTogglePw: document.getElementById('btn-toggle-pw'),
  passwordError: document.getElementById('password-error'),
  btnCancelPw: document.getElementById('btn-cancel-pw'),
  lightboxModal: document.getElementById('lightbox-modal'),
  lightboxTitle: document.getElementById('lightbox-title'),
  lightboxMeta: document.getElementById('lightbox-meta'),
  btnLightboxDownload: document.getElementById('btn-lightbox-download'),
  btnLightboxClose: document.getElementById('btn-lightbox-close'),
  btnLightboxPrev: document.getElementById('btn-lightbox-prev'),
  btnLightboxNext: document.getElementById('btn-lightbox-next'),
  lightboxImg: document.getElementById('lightbox-img'),
};

function showAlert(message) {
  els.alertText.textContent = message;
  els.alertBanner.classList.remove('hidden');
}

function hideAlert() {
  els.alertBanner.classList.add('hidden');
  els.alertText.textContent = '';
}

function revokeAllPageUrls() {
  for (const page of state.pages) {
    if (page.url) {
      URL.revokeObjectURL(page.url);
    }
  }
  state.pages = [];
}

function updateFilenamePreview() {
  const total = Math.max(1, state.totalPages);
  els.filenamePreview.textContent = buildPageFilename(state.prefix, 1, total);
}

function updateSummaryStats() {
  const totalOutputSize = state.pages.reduce((sum, item) => sum + item.size, 0);
  const doneCount = state.pages.length;
  const parts = [`${state.totalPages} halaman`, `PDF ${formatBytes(state.fileSize)}`];
  if (doneCount > 0) {
    parts.push(`${doneCount} JPG siap (${formatBytes(totalOutputSize)})`);
  }
  els.docStats.textContent = parts.join(' • ');

  const selectedReadyCount = state.pages.filter((p) => state.selectedPages.has(p.pageNumber)).length;
  els.selectionCount.textContent = `${state.selectedPages.size} / ${state.totalPages} terpilih`;

  els.btnDownloadZip.disabled = state.isRendering || selectedReadyCount === 0;
  els.btnDownloadZipLabel.textContent =
    selectedReadyCount > 0 ? `Download ZIP (${selectedReadyCount} JPG)` : 'Download ZIP';
}

function updateFinishCard() {
  const ready = !state.isRendering && state.pages.length > 0;
  els.finishCard.classList.toggle('hidden', !ready);
}

async function resetToDropzone() {
  hideAlert();
  closeLightbox();
  state.renderRunId += 1;
  state.isRendering = false;
  revokeAllPageUrls();
  els.pagesGrid.innerHTML = '';

  if (state.pdfDoc) {
    const { closePdfDocument } = await getPdfEngine();
    await closePdfDocument(state.pdfDoc);
  }

  state.fileName = '';
  state.fileSize = 0;
  state.buffer = null;
  state.pdfDoc = null;
  state.totalPages = 0;
  state.prefix = 'dokumen';
  state.selectedPages.clear();

  els.rangeInput.value = '';
  els.progressCard.classList.add('hidden');
  els.rerenderBar.classList.add('hidden');
  els.finishCard.classList.add('hidden');
  els.workspace.classList.add('hidden');
  els.btnChangePdf.classList.add('hidden');
  els.dropzoneSection.classList.remove('hidden');
}

function updateRerenderBanner() {
  const dirty =
    state.pdfDoc &&
    !state.isRendering &&
    (state.dpi !== state.renderedDpi || state.quality !== state.renderedQuality);
  els.rerenderBar.classList.toggle('hidden', !dirty);
}

function syncCardSelectionUI() {
  const cards = els.pagesGrid.querySelectorAll('.page-card');
  for (const card of cards) {
    const pageNum = Number(card.dataset.page);
    const selected = state.selectedPages.has(pageNum);
    card.classList.toggle('is-selected', selected);
    const checkbox = card.querySelector('.page-checkbox');
    if (checkbox) {
      checkbox.checked = selected;
    }
  }
  updateSummaryStats();
}

function createPageCard(pageItem) {
  const card = document.createElement('article');
  card.className = `page-card${state.selectedPages.has(pageItem.pageNumber) ? ' is-selected' : ''}`;
  card.dataset.page = String(pageItem.pageNumber);

  const thumbWrap = document.createElement('div');
  thumbWrap.className = 'page-thumb-wrap';
  thumbWrap.title = 'Klik untuk perbesar preview';

  const checkLabel = document.createElement('label');
  checkLabel.className = 'page-check-label';
  checkLabel.title = `Pilih halaman ${pageItem.pageNumber}`;
  checkLabel.addEventListener('click', (e) => e.stopPropagation());

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.className = 'page-checkbox';
  checkbox.checked = state.selectedPages.has(pageItem.pageNumber);
  checkbox.setAttribute('aria-label', `Pilih halaman ${pageItem.pageNumber}`);
  checkbox.addEventListener('change', () => {
    if (checkbox.checked) {
      state.selectedPages.add(pageItem.pageNumber);
    } else {
      state.selectedPages.delete(pageItem.pageNumber);
    }
    card.classList.toggle('is-selected', checkbox.checked);
    updateSummaryStats();
  });
  checkLabel.appendChild(checkbox);

  const zoomBtn = document.createElement('button');
  zoomBtn.type = 'button';
  zoomBtn.className = 'page-zoom-btn';
  zoomBtn.setAttribute('aria-label', `Perbesar halaman ${pageItem.pageNumber}`);
  zoomBtn.innerHTML =
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>';
  zoomBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openLightbox(pageItem.pageNumber);
  });

  const img = document.createElement('img');
  img.className = 'page-thumb';
  img.src = pageItem.url;
  img.alt = `Halaman ${pageItem.pageNumber}`;
  img.loading = 'lazy';

  thumbWrap.addEventListener('click', () => openLightbox(pageItem.pageNumber));
  thumbWrap.append(checkLabel, zoomBtn, img);

  const body = document.createElement('div');
  body.className = 'page-body';

  const metaRow = document.createElement('div');
  metaRow.className = 'page-meta-row';

  const padLen = Math.max(2, String(state.totalPages).length);
  const title = document.createElement('span');
  title.className = 'page-title';
  title.textContent = `Halaman ${String(pageItem.pageNumber).padStart(padLen, '0')}`;

  const size = document.createElement('span');
  size.className = 'page-size mono';
  size.textContent = formatBytes(pageItem.size);

  metaRow.append(title, size);

  const dims = document.createElement('p');
  dims.className = 'page-dims mono';
  dims.textContent = `${pageItem.width} × ${pageItem.height} px • ${pageItem.effectiveDpi} DPI${pageItem.clamped ? ' (auto-fit)' : ''}`;

  const dlBtn = document.createElement('button');
  dlBtn.type = 'button';
  dlBtn.className = 'btn btn-secondary btn-sm page-download-btn';
  dlBtn.textContent = 'Download JPG';
  dlBtn.addEventListener('click', () => {
    const filename = buildPageFilename(state.prefix, pageItem.pageNumber, state.totalPages);
    triggerBlobDownload(pageItem.blob, filename);
  });

  body.append(metaRow, dims, dlBtn);
  card.append(thumbWrap, body);
  return card;
}

function promptPdfPassword(initialError = '') {
  return new Promise((resolve) => {
    els.passwordInput.value = '';
    els.passwordInput.type = 'password';
    els.btnTogglePw.textContent = 'Lihat';
    els.passwordError.textContent = initialError;
    els.passwordError.classList.toggle('hidden', !initialError);
    els.passwordModal.classList.remove('hidden');
    setTimeout(() => els.passwordInput.focus(), 20);

    const cleanup = () => {
      els.passwordModal.classList.add('hidden');
      els.passwordForm.removeEventListener('submit', onSubmit);
      els.btnCancelPw.removeEventListener('click', onCancel);
    };

    const onSubmit = (e) => {
      e.preventDefault();
      const val = els.passwordInput.value;
      cleanup();
      resolve(val);
    };

    const onCancel = () => {
      cleanup();
      resolve(null);
    };

    els.passwordForm.addEventListener('submit', onSubmit);
    els.btnCancelPw.addEventListener('click', onCancel);
  });
}

async function renderAllPages() {
  if (!state.pdfDoc) return;

  const runId = ++state.renderRunId;
  state.isRendering = true;
  state.renderedDpi = state.dpi;
  state.renderedQuality = state.quality;
  updateRerenderBanner();

  revokeAllPageUrls();
  els.pagesGrid.innerHTML = '';
  els.finishCard.classList.add('hidden');
  els.progressCard.classList.remove('hidden');
  els.btnCancelRender.classList.remove('hidden');
  els.progressFill.style.width = '0%';
  els.progressPercent.textContent = '0%';
  els.progressLabel.textContent = `Menyiapkan ekstraksi ${state.totalPages} halaman...`;
  updateSummaryStats();

  try {
    const { renderPageToJpeg } = await getPdfEngine();
    for (let pageNum = 1; pageNum <= state.totalPages; pageNum += 1) {
      if (runId !== state.renderRunId) {
        return;
      }

      const pct = Math.round(((pageNum - 1) / state.totalPages) * 100);
      els.progressLabel.textContent = `Mengekstrak halaman ${pageNum} dari ${state.totalPages}...`;
      els.progressPercent.textContent = `${pct}%`;
      els.progressFill.style.width = `${pct}%`;

      const rendered = await renderPageToJpeg(state.pdfDoc, pageNum, {
        dpi: state.dpi,
        quality: state.quality,
      });

      if (runId !== state.renderRunId) {
        return;
      }

      const url = URL.createObjectURL(rendered.blob);
      const pageItem = { ...rendered, url };
      state.pages.push(pageItem);
      els.pagesGrid.appendChild(createPageCard(pageItem));
      updateSummaryStats();

      // Yield briefly to keep UI responsive during heavy multi-page PDFs.
      await new Promise((r) => requestAnimationFrame(r));
    }

    els.progressFill.style.width = '100%';
    els.progressPercent.textContent = '100%';
    els.btnCancelRender.classList.add('hidden');
    els.progressLabel.textContent = `Selesai! ${state.totalPages} halaman berhasil diekstrak.`;
    setTimeout(() => {
      if (runId === state.renderRunId && !state.isRendering) {
        els.progressCard.classList.add('hidden');
      }
    }, 900);
  } catch (error) {
    console.error(error);
    showAlert(error?.message || 'Terjadi kesalahan saat mengekstrak halaman PDF.');
    els.progressCard.classList.add('hidden');
  } finally {
    if (runId === state.renderRunId) {
      state.isRendering = false;
      updateSummaryStats();
      updateRerenderBanner();
      updateFinishCard();
    }
  }
}

async function handlePdfFile(file) {
  if (!file) return;
  hideAlert();

  const isPdf =
    file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  if (!isPdf) {
    showAlert(`File "${file.name}" bukan file PDF. Silakan pilih file dengan ekstensi .pdf.`);
    return;
  }

  if (file.size === 0) {
    showAlert(`File "${file.name}" kosong (0 byte).`);
    return;
  }

  // Cancel any in-flight extraction
  state.renderRunId += 1;
  state.isRendering = false;

  try {
    const { closePdfDocument, openPdfDocument } = await getPdfEngine();
    const buffer = await file.arrayBuffer();
    let pdfDoc = null;
    let password = '';
    let passwordPromptError = '';

    while (!pdfDoc) {
      try {
        pdfDoc = await openPdfDocument(buffer, password);
      } catch (err) {
        if (err?.code === 'NEED_PASSWORD' || err?.code === 'INCORRECT_PASSWORD') {
          passwordPromptError =
            err.code === 'INCORRECT_PASSWORD' ? 'Kata sandi salah. Silakan coba lagi.' : '';
          const entered = await promptPdfPassword(passwordPromptError);
          if (entered === null) {
            return;
          }
          password = entered;
        } else {
          throw err;
        }
      }
    }

    if (state.pdfDoc) {
      await closePdfDocument(state.pdfDoc);
    }

    state.buffer = buffer;
    state.pdfDoc = pdfDoc;
    state.fileName = file.name;
    state.fileSize = file.size;
    state.totalPages = pdfDoc.numPages;
    state.prefix = sanitizePrefix(file.name);
    state.selectedPages = new Set(
      Array.from({ length: pdfDoc.numPages }, (_, idx) => idx + 1)
    );

    els.docName.textContent = state.fileName;
    els.prefixInput.value = state.prefix;
    els.rangeInput.value = '';
    updateFilenamePreview();

    els.dropzoneSection.classList.add('hidden');
    els.workspace.classList.remove('hidden');
    els.btnChangePdf.classList.remove('hidden');

    await renderAllPages();
  } catch (error) {
    console.error(error);
    showAlert(
      `Gagal membuka "${file.name}". Pastikan file PDF valid dan tidak rusak.`
    );
  }
}

function openLightbox(pageNumber) {
  const index = state.pages.findIndex((p) => p.pageNumber === pageNumber);
  if (index === -1) return;
  state.lightboxIndex = index;
  renderLightbox();
  els.lightboxModal.classList.remove('hidden');
}

function closeLightbox() {
  els.lightboxModal.classList.add('hidden');
  state.lightboxIndex = -1;
}

function renderLightbox() {
  const item = state.pages[state.lightboxIndex];
  if (!item) return;

  const padLen = Math.max(2, String(state.totalPages).length);
  els.lightboxTitle.textContent = `Halaman ${String(item.pageNumber).padStart(padLen, '0')} dari ${state.totalPages}`;
  els.lightboxMeta.textContent = `${item.width} × ${item.height} px • ${formatBytes(item.size)} • ${item.effectiveDpi} DPI`;
  els.lightboxImg.src = item.url;
  els.btnLightboxPrev.disabled = state.lightboxIndex <= 0;
  els.btnLightboxNext.disabled = state.lightboxIndex >= state.pages.length - 1;
}

// Event Listeners
els.btnPickFile.addEventListener('click', (e) => {
  e.stopPropagation();
  els.fileInput.click();
});

els.btnChangePdf.addEventListener('click', () => {
  els.fileInput.click();
});

els.btnNewFileTop.addEventListener('click', () => {
  els.fileInput.click();
});

els.btnNewFileBottom.addEventListener('click', () => {
  els.fileInput.click();
});

els.btnResetWorkspace.addEventListener('click', () => {
  resetToDropzone();
});

els.dropzone.addEventListener('click', () => {
  els.fileInput.click();
});

els.dropzone.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    els.fileInput.click();
  }
});

els.fileInput.addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (file) handlePdfFile(file);
});

els.btnCloseAlert.addEventListener('click', hideAlert);

// Dropzone drag events
['dragenter', 'dragover'].forEach((evtName) => {
  els.dropzone.addEventListener(evtName, (e) => {
    e.preventDefault();
    els.dropzone.classList.add('is-dragover');
  });
});

['dragleave', 'drop'].forEach((evtName) => {
  els.dropzone.addEventListener(evtName, (e) => {
    e.preventDefault();
    els.dropzone.classList.remove('is-dragover');
  });
});

els.dropzone.addEventListener('drop', (e) => {
  const file = e.dataTransfer?.files?.[0];
  if (file) handlePdfFile(file);
});

// Global drag-and-drop when workspace is already active
let dragDepth = 0;
window.addEventListener('dragenter', (e) => {
  if (!e.dataTransfer?.types?.includes('Files')) return;
  dragDepth += 1;
  if (!els.workspace.classList.contains('hidden')) {
    els.globalDragOverlay.classList.remove('hidden');
  }
});

window.addEventListener('dragover', (e) => {
  if (e.dataTransfer?.types?.includes('Files')) {
    e.preventDefault();
  }
});

window.addEventListener('dragleave', () => {
  dragDepth = Math.max(0, dragDepth - 1);
  if (dragDepth === 0) {
    els.globalDragOverlay.classList.add('hidden');
  }
});

window.addEventListener('drop', (e) => {
  dragDepth = 0;
  els.globalDragOverlay.classList.add('hidden');
  if (!els.workspace.classList.contains('hidden')) {
    e.preventDefault();
    const file = e.dataTransfer?.files?.[0];
    if (file) handlePdfFile(file);
  }
});

// Controls
for (const btn of els.dpiButtons) {
  btn.addEventListener('click', () => {
    const dpi = Number(btn.dataset.dpi);
    if (!dpi || dpi === state.dpi) return;
    state.dpi = dpi;
    els.dpiButtons.forEach((b) => b.classList.toggle('active', b === btn));
    updateRerenderBanner();
  });
}

els.qualityRange.addEventListener('input', () => {
  state.quality = Number(els.qualityRange.value);
  els.qualityValue.textContent = `${state.quality}%`;
  updateRerenderBanner();
});

els.prefixInput.addEventListener('input', () => {
  state.prefix = els.prefixInput.value;
  updateFilenamePreview();
});

els.btnRerender.addEventListener('click', () => {
  renderAllPages();
});

els.btnCancelRender.addEventListener('click', () => {
  if (!state.isRendering) return;
  state.renderRunId += 1;
  state.isRendering = false;
  els.progressCard.classList.add('hidden');
  updateSummaryStats();
  updateRerenderBanner();
});

els.btnApplyRange.addEventListener('click', async () => {
  if (!state.totalPages) return;
  hideAlert();
  const { parsePageRange } = await getPdfEngine();
  const parsed = parsePageRange(els.rangeInput.value, state.totalPages);
  if (!parsed.isValid) {
    showAlert(parsed.errorMessage);
    return;
  }
  state.selectedPages = parsed.pages;
  syncCardSelectionUI();
});

els.rangeInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    els.btnApplyRange.click();
  }
});

els.btnSelectAll.addEventListener('click', () => {
  state.selectedPages = new Set(
    Array.from({ length: state.totalPages }, (_, i) => i + 1)
  );
  els.rangeInput.value = '';
  syncCardSelectionUI();
});

els.btnSelectNone.addEventListener('click', () => {
  state.selectedPages.clear();
  syncCardSelectionUI();
});

els.btnDownloadZip.addEventListener('click', async () => {
  const chosen = state.pages.filter((p) => state.selectedPages.has(p.pageNumber));
  if (chosen.length === 0) return;

  els.btnDownloadZip.disabled = true;
  try {
    await downloadPagesAsZip(chosen, state.prefix, state.totalPages, (pct) => {
      els.btnDownloadZipLabel.textContent = `Membuat ZIP (${pct}%)...`;
    });
  } catch (error) {
    console.error(error);
    showAlert('Gagal membuat file ZIP. Silakan coba unduh halaman satu per satu.');
  } finally {
    updateSummaryStats();
  }
});

// Password toggle
els.btnTogglePw.addEventListener('click', () => {
  const isPw = els.passwordInput.type === 'password';
  els.passwordInput.type = isPw ? 'text' : 'password';
  els.btnTogglePw.textContent = isPw ? 'Sembunyi' : 'Lihat';
});

// Lightbox events
els.btnLightboxClose.addEventListener('click', closeLightbox);
els.lightboxModal.addEventListener('click', (e) => {
  if (e.target === els.lightboxModal) closeLightbox();
});
els.btnLightboxPrev.addEventListener('click', () => {
  if (state.lightboxIndex > 0) {
    state.lightboxIndex -= 1;
    renderLightbox();
  }
});
els.btnLightboxNext.addEventListener('click', () => {
  if (state.lightboxIndex < state.pages.length - 1) {
    state.lightboxIndex += 1;
    renderLightbox();
  }
});
els.btnLightboxDownload.addEventListener('click', () => {
  const item = state.pages[state.lightboxIndex];
  if (!item) return;
  const filename = buildPageFilename(state.prefix, item.pageNumber, state.totalPages);
  triggerBlobDownload(item.blob, filename);
});

window.addEventListener('keydown', (e) => {
  if (els.lightboxModal.classList.contains('hidden')) return;
  if (e.key === 'Escape') closeLightbox();
  if (e.key === 'ArrowLeft' && state.lightboxIndex > 0) {
    state.lightboxIndex -= 1;
    renderLightbox();
  }
  if (e.key === 'ArrowRight' && state.lightboxIndex < state.pages.length - 1) {
    state.lightboxIndex += 1;
    renderLightbox();
  }
});
