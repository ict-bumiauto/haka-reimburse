/**
 * Membaca Nama, Dept./Divisi, dan Kegiatan dari PDF form reimbursement.
 * Bukan OCR: teks + posisinya diambil langsung dari PDF, lalu dicari label
 * "Nama" / "Dept./Divisi" / "Kegiatan" dan tulisan di sebelah kanannya.
 */
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

const NAME_LABELS = ['nama'];
const DEPARTMENT_LABELS = ['deptdivisi', 'departemendivisi'];
const EVENT_LABELS = ['kegiatan'];
// Label kolom kanan: pembaca berhenti kalau bertemu salah satunya
const RIGHT_COLUMN_LABELS = ['tglkegiatan', 'tglinvoicediterima', 'tglinvoice', 'norekening'];

const LINE_TOLERANCE = 3;      // selisih tinggi (pt) yang masih dianggap satu baris
const MAX_WORD_GAP = 15;       // jarak antar kata dalam satu isian; antar kolom jauh lebih lebar
// Label yang dicari ada di kolom paling kiri (±10% dari tepi halaman). Batas dibuat sempit
// supaya kata "Kegiatan" pada label "Tgl Kegiatan" (kolom kanan) tidak tertukar.
const LEFT_BLOCK_RATIO = 0.3;

// "Dept./Divisi" -> "deptdivisi" (huruf kecil, tanpa spasi dan tanda baca)
function normalize(text) {
  return String(text || '').toLowerCase().replace(/[^a-z]/g, '');
}

export async function readApplicantDetailsFromPdf(file) {
  const data = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data }).promise;
  const page = await pdf.getPage(1);
  const pageWidth = page.getViewport({ scale: 1 }).width;
  const content = await page.getTextContent();

  const items = content.items
    .filter(item => item.str && item.str.trim())
    .map(item => ({
      text: item.str,
      x: item.transform[4],   // posisi kiri
      y: item.transform[5],   // posisi tinggi (makin besar = makin atas)
      width: item.width
    }));

  const result = {
    requesterName: readValueNextToLabel(items, pageWidth, NAME_LABELS),
    department: readValueNextToLabel(items, pageWidth, DEPARTMENT_LABELS),
    eventName: readValueNextToLabel(items, pageWidth, EVENT_LABELS)
  };

  if (!result.requesterName && !result.department && !result.eventName) {
    console.warn('Nama/Dept/Kegiatan tidak ditemukan. Teks yang terbaca dari PDF:', items.map(i => i.text));
  }
  return result;
}

function readValueNextToLabel(items, pageWidth, labelNames) {
  const labels = items
    .filter(item => labelNames.includes(normalize(item.text)) && item.x < pageWidth * LEFT_BLOCK_RATIO)
    .sort((a, b) => b.y - a.y); // dari yang paling atas

  for (const label of labels) {
    const value = collectValue(items, label);
    if (value) return value;
  }
  return '';
}

function collectValue(items, label) {
  const labelEnd = label.x + label.width;

  // Semua potongan teks di baris yang sama, di kanan label, urut dari kiri
  const sameLine = items
    .filter(item => item !== label && Math.abs(item.y - label.y) <= LINE_TOLERANCE && item.x >= labelEnd - 1)
    .sort((a, b) => a.x - b.x);

  const words = [];
  let previousEnd = labelEnd;
  for (const item of sameLine) {
    const gap = item.x - previousEnd;
    if (words.length > 0 && gap > MAX_WORD_GAP) break;             // sudah masuk kolom lain
    if (RIGHT_COLUMN_LABELS.includes(normalize(item.text))) break; // label kolom kanan
    words.push(item.text);
    previousEnd = item.x + item.width;
  }

  return words.join(' ')
    .replace(/^\s*:\s*/, '')  // buang titik dua di depan
    .replace(/\s+/g, ' ')
    .trim();
}