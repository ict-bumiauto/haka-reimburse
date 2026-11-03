/**
 * Ekspor halaman terpilih ke PDF atau PNG.
 *
 * "Halaman" di sini = lembar kertas (.a4-sheet) yang tampak di preview, berurutan:
 * halaman form reimbursement dulu (kalau ada), lalu halaman lampiran.
 * Setiap lembar "difoto" memakai html2canvas, lalu disusun jadi PDF memakai jsPDF.
 */
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
const PNG_DELAY_MS = 350; // jeda antar unduhan supaya browser tidak memblokir

export function getSheets() {
  return Array.from(document.querySelectorAll('.a4-sheet'));
}

// Foto satu lembar. Zoom preview (transform) dimatikan sementara supaya hasilnya ukuran asli.
async function captureSheet(sheet) {
  const originalTransform = sheet.style.transform;
  sheet.style.transform = 'none';
  try {
    return await html2canvas(sheet, {
      scale: 2, // 2x supaya tajam
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff'
    });
  } finally {
    sheet.style.transform = originalTransform;
  }
}

// Ukuran halaman PDF dalam mm.
// - Lampiran: selalu A4 portrait.
// - Form reimbursement: mengikuti bentuk file aslinya (portrait atau landscape),
//   sisi terpanjang = 297 mm.
function pageSizeMm(sheet, canvas) {
  if (sheet.dataset.pageType !== 'form') return [A4_WIDTH_MM, A4_HEIGHT_MM];
  const ratio = canvas.width / canvas.height;
  return ratio >= 1
    ? [A4_HEIGHT_MM, A4_HEIGHT_MM / ratio]
    : [A4_HEIGHT_MM * ratio, A4_HEIGHT_MM];
}

function validIndexes(indexes, sheets) {
  const result = indexes.filter(i => Number.isInteger(i) && sheets[i]);
  if (result.length === 0) throw new Error('Tidak ada halaman yang dipilih.');
  return result;
}

/** Gabungkan halaman terpilih menjadi satu file PDF. */
export async function exportPagesToPdf(indexes, filename, onProgress) {
  const sheets = getSheets();
  const chosen = validIndexes(indexes, sheets);

  let pdf = null;
  for (let n = 0; n < chosen.length; n++) {
    const sheet = sheets[chosen[n]];
    const canvas = await captureSheet(sheet);
    const [width, height] = pageSizeMm(sheet, canvas);
    const orientation = width > height ? 'landscape' : 'portrait';

    if (!pdf) {
      pdf = new jsPDF({ orientation, unit: 'mm', format: [width, height] });
    } else {
      pdf.addPage([width, height], orientation);
    }
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.98), 'JPEG', 0, 0, width, height);
    onProgress?.(n + 1, chosen.length);
  }

  pdf.save(filename);
}

/** Unduh tiap halaman terpilih sebagai satu file PNG. */
export async function exportPagesToPng(indexes, filenameFor, onProgress) {
  const sheets = getSheets();
  const chosen = validIndexes(indexes, sheets);

  for (let n = 0; n < chosen.length; n++) {
    const sheetIndex = chosen[n];
    const canvas = await captureSheet(sheets[sheetIndex]);

    const link = document.createElement('a');
    link.download = filenameFor(sheetIndex + 1); // nomor halaman = urutan di dokumen
    link.href = canvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    link.remove();

    onProgress?.(n + 1, chosen.length);
    if (n < chosen.length - 1) await new Promise(resolve => setTimeout(resolve, PNG_DELAY_MS));
  }
}