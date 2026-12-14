/**
 * Sanitize a user-provided filename or PDF base name for safe cross-OS downloads.
 * @param {string} rawName
 */
export function sanitizePrefix(rawName) {
  const withoutExt = rawName.replace(/\.pdf$/i, '').trim();
  const cleaned = withoutExt
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || 'dokumen';
}

/**
 * Build zero-padded JPG filename for a page.
 * @param {string} prefix
 * @param {number} pageNumber
 * @param {number} totalPages
 * @param {string} [pageWord]
 */
export function buildPageFilename(prefix, pageNumber, totalPages, pageWord = 'halaman') {
  const safePrefix = sanitizePrefix(prefix);
  const padLen = Math.max(2, String(totalPages).length);
  const padded = String(pageNumber).padStart(padLen, '0');
  return `${safePrefix}_${pageWord}-${padded}.jpg`;
}

/**
 * Format byte count into human-readable Indonesian/SI string.
 * @param {number} bytes
 */
export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const val = bytes / 1024 ** idx;
  return `${idx === 0 ? val : val.toFixed(val >= 100 ? 0 : 1)} ${units[idx]}`;
}

/**
 * Trigger a browser download for a Blob without leaking object URLs.
 * @param {Blob} blob
 * @param {string} filename
 */
export function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Bundle selected page blobs into a single ZIP file and download it.
 * @param {Array<{ pageNumber: number, blob: Blob }>} pages
 * @param {string} prefix
 * @param {number} totalPages
 * @param {(percent: number) => void} [onProgress]
 * @param {string} [pageWord]
 */
export async function downloadPagesAsZip(pages, prefix, totalPages, onProgress, pageWord = 'halaman') {
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  const safePrefix = sanitizePrefix(prefix);

  for (const item of pages) {
    const filename = buildPageFilename(safePrefix, item.pageNumber, totalPages, pageWord);
    // JPEG is already compressed; STORE is much faster and avoids pointless CPU work.
    zip.file(filename, item.blob, { compression: 'STORE' });
  }

  const zipBlob = await zip.generateAsync(
    { type: 'blob', compression: 'STORE' },
    (metadata) => {
      if (onProgress) {
        onProgress(Math.round(metadata.percent));
      }
    }
  );

  triggerBlobDownload(zipBlob, `${safePrefix}_jpg.zip`);
}
