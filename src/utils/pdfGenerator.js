/**
 * PDF and PNG Export Utilities (Multi-Page Support)
 */
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

export async function exportToPdf(containerId = 'a4-document-preview', filename = 'Lampiran-Reimbursement-HAKA-AUTO.pdf') {
  const sheets = document.querySelectorAll('.a4-sheet');
  if (!sheets || sheets.length === 0) {
    throw new Error('Tidak ada lembar dokumen A4 yang ditemukan untuk diekspor.');
  }

  let pdf = null; // dibuat saat lembar pertama selesai difoto, karena ukurannya bisa berbeda-beda

  for (let i = 0; i < sheets.length; i++) {
    const sheet = sheets[i];
    const origTransform = sheet.style.transform;
    sheet.style.transform = 'none';

    try {
      const canvas = await html2canvas(sheet, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.98);

      // Lembar form: tinggi halaman mengikuti perbandingan gambar.
      // Lembar bukti: tetap A4 (210 x 297 mm).
      const isForm = sheet.dataset.pageType === 'form';
      const pageW = 210;
      const pageH = isForm ? (canvas.height / canvas.width) * pageW : 297;
      const orientation = pageW > pageH ? 'landscape' : 'portrait';

      if (!pdf) {
        pdf = new jsPDF({ orientation, unit: 'mm', format: [pageW, pageH] });
      } else {
        pdf.addPage([pageW, pageH], orientation);
      }

      pdf.addImage(imgData, 'JPEG', 0, 0, pageW, pageH);
    } finally {
      sheet.style.transform = origTransform;
    }
  }

  pdf.save(filename);
  return true;
}

export async function exportToImage(pageIdx = 0, filename = 'Lampiran-Reimbursement-HAKA-AUTO.png') {
  const sheets = document.querySelectorAll('.a4-sheet');
  if (!sheets || sheets.length === 0) {
    throw new Error('Tidak ada lembar dokumen A4 yang ditemukan.');
  }

  const targetSheet = sheets[pageIdx] || sheets[0];
  if (!targetSheet) {
    throw new Error(`Halaman ${pageIdx + 1} tidak ditemukan.`);
  }

  const origTransform = targetSheet.style.transform;
  targetSheet.style.transform = 'none';

  try {
    const canvas = await html2canvas(targetSheet, {
      scale: 2, // Sharp 2x capture
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff'
    });

    const link = document.createElement('a');
    link.download = filename;
    link.href = canvas.toDataURL('image/png');
    link.click();
    return true;
  } finally {
    targetSheet.style.transform = origTransform;
  }
}
