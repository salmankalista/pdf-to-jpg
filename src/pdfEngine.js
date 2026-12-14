import { GlobalWorkerOptions, PasswordResponses, getDocument } from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const MAX_CANVAS_SIDE = 8192;
const MAX_CANVAS_PIXELS = 32_000_000;
const docLoadingTasks = new WeakMap();

function getPdfAssetUrl(folder) {
  return new URL(`pdfjs/${folder}/`, window.location.href).href;
}

/**
 * Load a PDF document from an ArrayBuffer without mutating the caller's buffer.
 * @param {ArrayBuffer} buffer
 * @param {string} [password]
 */
export async function openPdfDocument(buffer, password) {
  const data = new Uint8Array(buffer.slice(0));
  const loadingTask = getDocument({
    data,
    password: password || undefined,
    cMapUrl: getPdfAssetUrl('cmaps'),
    cMapPacked: true,
    standardFontDataUrl: getPdfAssetUrl('standard_fonts'),
    wasmUrl: getPdfAssetUrl('wasm'),
    iccUrl: getPdfAssetUrl('iccs'),
  });

  try {
    const pdfDoc = await loadingTask.promise;
    docLoadingTasks.set(pdfDoc, loadingTask);
    return pdfDoc;
  } catch (error) {
    if (error && error.name === 'PasswordException') {
      const err = new Error(
        error.code === PasswordResponses.INCORRECT_PASSWORD
          ? 'Kata sandi PDF salah. Silakan coba lagi.'
          : 'File PDF ini dilindungi kata sandi.'
      );
      err.code =
        error.code === PasswordResponses.INCORRECT_PASSWORD
          ? 'INCORRECT_PASSWORD'
          : 'NEED_PASSWORD';
      throw err;
    }
    throw error;
  }
}

/**
 * Release PDF.js resources associated with an opened PDFDocumentProxy.
 * @param {import('pdfjs-dist').PDFDocumentProxy | null} pdfDoc
 */
export async function closePdfDocument(pdfDoc) {
  if (!pdfDoc) return;
  try {
    await pdfDoc.cleanup?.();
  } catch {
    // Ignore cleanup errors on already-closed documents
  }
  const task = docLoadingTasks.get(pdfDoc);
  if (task && typeof task.destroy === 'function') {
    try {
      await task.destroy();
    } catch {
      // Ignore destroy errors
    }
  } else if (typeof pdfDoc.destroy === 'function') {
    try {
      await pdfDoc.destroy();
    } catch {
      // Ignore destroy errors
    }
  }
}

/**
 * Render a single PDF page onto a white-backed canvas and encode as JPEG Blob.
 * @param {import('pdfjs-dist').PDFDocumentProxy} pdfDoc
 * @param {number} pageNumber 1-based page index
 * @param {{ dpi: number, quality: number }} options
 */
export async function renderPageToJpeg(pdfDoc, pageNumber, { dpi, quality }) {
  const page = await pdfDoc.getPage(pageNumber);

  try {
    const baseViewport = page.getViewport({ scale: 1 });
    let scale = dpi / 72;
    let clamped = false;

    const targetW = baseViewport.width * scale;
    const targetH = baseViewport.height * scale;

    if (targetW > MAX_CANVAS_SIDE || targetH > MAX_CANVAS_SIDE) {
      const sideFactor = Math.min(MAX_CANVAS_SIDE / targetW, MAX_CANVAS_SIDE / targetH);
      scale *= sideFactor;
      clamped = true;
    }

    const scaledPixels = baseViewport.width * scale * (baseViewport.height * scale);
    if (scaledPixels > MAX_CANVAS_PIXELS) {
      const areaFactor = Math.sqrt(MAX_CANVAS_PIXELS / scaledPixels);
      scale *= areaFactor;
      clamped = true;
    }

    const viewport = page.getViewport({ scale });
    const width = Math.max(1, Math.floor(viewport.width));
    const height = Math.max(1, Math.floor(viewport.height));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('Browser tidak dapat membuat konteks canvas 2D.');
    }

    // JPEG has no alpha channel; paint crisp white page background first.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    await page.render({
      canvas,
      viewport,
      intent: 'print',
      background: '#ffffff',
    }).promise;

    const jpegQuality = Math.min(1, Math.max(0.1, quality / 100));
    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) {
            resolve(result);
          } else {
            reject(new Error(`Gagal mengonversi halaman ${pageNumber} ke JPG.`));
          }
        },
        'image/jpeg',
        jpegQuality
      );
    });

    const effectiveDpi = Math.round(scale * 72);
    canvas.width = 0;
    canvas.height = 0;

    return {
      pageNumber,
      blob,
      width,
      height,
      size: blob.size,
      effectiveDpi,
      clamped,
    };
  } finally {
    page.cleanup();
  }
}

/**
 * Parse a human-friendly page range like "1-3, 5, 8-10" into a Set of 1-based page numbers.
 * @param {string} rawInput
 * @param {number} totalPages
 * @returns {{ pages: Set<number>, isValid: boolean, errorCode?: string, errorParams?: object }}
 */
export function parsePageRange(rawInput, totalPages) {
  const trimmed = rawInput.trim();
  if (!trimmed || /^(semua|all)$/i.test(trimmed)) {
    const all = new Set();
    for (let i = 1; i <= totalPages; i += 1) {
      all.add(i);
    }
    return { pages: all, isValid: true };
  }

  const pages = new Set();
  const tokens = trimmed.split(',').map((t) => t.trim()).filter(Boolean);

  if (tokens.length === 0) {
    return { pages, isValid: false, errorCode: 'EMPTY' };
  }

  for (const token of tokens) {
    if (/^\d+$/.test(token)) {
      const num = Number(token);
      if (num < 1 || num > totalPages) {
        return {
          pages,
          isValid: false,
          errorCode: 'OUT_OF_BOUNDS',
          errorParams: { num, totalPages },
        };
      }
      pages.add(num);
      continue;
    }

    const rangeMatch = token.match(/^(\d+)\s*-\s*(\d+)$/);
    if (!rangeMatch) {
      return {
        pages,
        isValid: false,
        errorCode: 'INVALID_TOKEN',
        errorParams: { token },
      };
    }

    let start = Number(rangeMatch[1]);
    let end = Number(rangeMatch[2]);
    if (start < 1 || end < 1 || start > totalPages || end > totalPages) {
      return {
        pages,
        isValid: false,
        errorCode: 'RANGE_OUT_OF_BOUNDS',
        errorParams: { token, totalPages },
      };
    }

    if (start > end) {
      [start, end] = [end, start];
    }

    for (let p = start; p <= end; p += 1) {
      pages.add(p);
    }
  }

  return { pages, isValid: true };
}
