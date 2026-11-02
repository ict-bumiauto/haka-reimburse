import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

const MAX_PDF_PAGES = 10;

export async function fileToImages(file) {
  const name = file.name.toLowerCase();

  if (file.type.startsWith('image/')) {
    return [await readAsDataUrl(file)];
  }
  if (file.type === 'application/pdf' || name.endsWith('.pdf')) {
    return pdfToImages(file);
  }
  throw new Error('Format file belum didukung. Gunakan gambar (JPG/PNG) atau PDF.');
}

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Gagal membaca file.'));
    reader.readAsDataURL(file);
  });
}

async function pdfToImages(file) {
  const data = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data }).promise;
  const totalPages = Math.min(pdf.numPages, MAX_PDF_PAGES);
  const images = [];

  for (let n = 1; n <= totalPages; n++) {
    const page = await pdf.getPage(n);
    const viewport = page.getViewport({ scale: 1.5 });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
    images.push(canvas.toDataURL('image/jpeg', 0.85));
  }
  return images;
}