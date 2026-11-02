/**
 * Main Application Controller (Multi-page & Rich-Text Edition)
 * HAKA AUTO Reimbursement Attachment Studio
 */

import { getPageHeader } from './utils/pageHeader.js';
import { loadSavedState, saveState, resetState } from './utils/storage.js';
import { renderDocument } from './components/documentRenderer.js';
import { initSectionEditor } from './components/sectionEditor.js';
import { exportToPdf, exportToImage } from './utils/pdfGenerator.js';
import { fileToImages } from './utils/fileToImages.js';
import { getMissingRequirements } from './utils/completeness.js';
import { readApplicantDetailsFromPdf } from './utils/reimbursementFormReader.js';
import { showToast } from './utils/toast.js';
import { initTheme } from './utils/theme.js';

let appState = loadSavedState();
let sectionEditorController = null;
let currentZoom = 0.92;

function initApp() {
  initTheme(); // pasang tombol tema & terapkan tema tersimpan
  bindHeaderActions();
  bindZoomControls();

  // Initialize Section Editor
  sectionEditorController = initSectionEditor(appState, (shouldRerenderDoc = true) => {
    if (shouldRerenderDoc) {
      renderDocument(appState);
      applyZoom(currentZoom);
    }
    sectionEditorController?.refreshCompletionPanel();
    updateExportImageLabel();
    saveState(appState);
  });

  // Initial Document Render
  renderDocument(appState);
  updateExportImageLabel();
  updateFormButtonLabel();
  setupViewportScrollSync();

  // Auto fit zoom on small screens or apply default zoom
  if (window.innerWidth < 1440) {
    autoFitZoom();
  } else {
    applyZoom(0.92);
  }
}

function updateExportImageLabel() {
  const labelEl = document.getElementById('label-export-image');
  const btnExportImage = document.getElementById('btn-export-image');
  const activeIdx = sectionEditorController ? sectionEditorController.getActivePageIdx() : 0;
  const pageNum = activeIdx + 1;
  if (labelEl) {
    labelEl.textContent = `Unduh PNG (Hal ${pageNum})`;
  }
  if (btnExportImage) {
    btnExportImage.title = `Unduh Halaman ${pageNum} sebagai Gambar PNG`;
  }
}
function formOffset() {
  return appState.reimbursementForm?.enabled ? (appState.reimbursementForm.images?.length || 0) : 0;
}

function updateFormButtonLabel() {
  const label = document.getElementById('label-toggle-form');
  if (label) {
    label.textContent = formOffset() > 0 ? 'Hapus Form' : 'Upload Form';
  }
}
function setupViewportScrollSync() {
  const canvas = document.getElementById('viewport-canvas');
  if (!canvas) return;

  let scrollTimeout;
  canvas.addEventListener('scroll', () => {
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(() => {
      const sheets = document.querySelectorAll('.a4-sheet-wrapper');
      if (!sheets || sheets.length <= 1) return;

      const canvasRect = canvas.getBoundingClientRect();
      const canvasMidY = canvasRect.top + canvasRect.height / 3;

      sheets.forEach((sheetWrapper) => {
        const pageSheet = sheetWrapper.querySelector('.a4-sheet[data-page-idx]');
        if (!pageSheet) return;

        const pageIdx = Number(pageSheet.dataset.pageIdx);
        if (!Number.isInteger(pageIdx)) return;

        const rect = sheetWrapper.getBoundingClientRect();
        if (rect.top <= canvasMidY && rect.bottom >= canvasMidY) {
          if (sectionEditorController && sectionEditorController.getActivePageIdx() !== pageIdx) {
            sectionEditorController.setActivePageIdx(pageIdx);
            updateExportImageLabel();
          }
        }
      });
    }, 150);
  }, { passive: true });
}

function bindHeaderActions() {
  const btnExportPdf = document.getElementById('btn-export-pdf');
  const btnExportImage = document.getElementById('btn-export-image');
  const btnResetSample = document.getElementById('btn-reset-sample');
  const gridSelect = document.getElementById('select-layout-grid');
  const fitSelect = document.getElementById('select-photo-fit');
  const heightRange = document.getElementById('range-photo-height');
  const heightText = document.getElementById('text-photo-height');
  const btnToggleForm = document.getElementById('btn-toggle-form');
  const inputFormImage = document.getElementById('input-form-image');

  if (btnToggleForm && inputFormImage) {
    btnToggleForm.addEventListener('click', () => {
      if (formOffset() > 0) {
        appState.reimbursementForm = { enabled: false, images: [] };
        renderDocument(appState);
        applyZoom(currentZoom);
        updateFormButtonLabel();
        sectionEditorController?.refreshCompletionPanel();
        saveState(appState);
      } else {
        inputFormImage.click();
      }
    });

    inputFormImage.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      inputFormImage.value = ''; // supaya file yang sama bisa dipilih lagi
      if (!file) return;

      btnToggleForm.disabled = true;
      const label = document.getElementById('label-toggle-form');
      if (label) label.textContent = 'Memproses Form...';
      try {
        const images = await fileToImages(file);
        appState.reimbursementForm = { enabled: true, images };
        renderDocument(appState);
        applyZoom(currentZoom);
        updateFormButtonLabel();
        sectionEditorController?.refreshCompletionPanel();
        saveState(appState);

        try {
          if (label) label.textContent = 'Membaca Nama & Dept...';
          const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
          // PDF bertulisan asli: baca teksnya langsung. Gambar/foto: isi manual.
          const applicantDetails = isPdf
            ? await readApplicantDetailsFromPdf(file)
            : { requesterName: '', department: '' };
          const foundName = Boolean(applicantDetails.requesterName);
          const foundDepartment = Boolean(applicantDetails.department);

          if (foundName || foundDepartment) {
            sectionEditorController?.setApplicantDetails(applicantDetails);
            showToast(
              `Data ${foundName && foundDepartment ? 'Nama dan Dept/Divisi' : foundName ? 'Nama' : 'Dept/Divisi'} berhasil dibaca. Silakan periksa dan edit bila perlu.`,
              'success'
            );
          } else {
            showToast('Form berhasil diunggah, tetapi Nama dan Dept/Divisi tidak terbaca. Silakan isi manual.', 'warning');
          }
        } catch (ocrError) {
          console.error('Gagal membaca Nama dan Dept/Divisi dari form:', ocrError);
          showToast('Form berhasil diunggah, tetapi data Nama dan Dept/Divisi gagal dibaca. Silakan isi manual.', 'warning');
        }
      } catch (err) {
        alert('Gagal memuat form: ' + err.message);
      } finally {
        btnToggleForm.disabled = false;
        updateFormButtonLabel();
      }
    });
  }

  if (gridSelect) {
    const firstPageGrid = appState.pages?.[0]?.layoutGrid || 'layout-3cols';
    gridSelect.value = firstPageGrid;
    gridSelect.addEventListener('change', (e) => {
      const newGrid = e.target.value;
      if (appState.pages) {
        appState.pages.forEach(p => { p.layoutGrid = newGrid; });
      }
      renderDocument(appState);
      applyZoom(currentZoom);
      saveState(appState);
    });
  }

  if (fitSelect) {
    fitSelect.value = appState.photoFit || 'contain';
    fitSelect.addEventListener('change', (e) => {
      appState.photoFit = e.target.value;
      renderDocument(appState);
      applyZoom(currentZoom);
      saveState(appState);
    });
  }

  if (heightRange) {
    heightRange.value = appState.photoMaxHeight || 280;
    if (heightText) heightText.textContent = `${appState.photoMaxHeight || 280}px`;

    heightRange.addEventListener('input', (e) => {
      const val = parseInt(e.target.value, 10);
      appState.photoMaxHeight = val;
      if (heightText) heightText.textContent = `${val}px`;
      renderDocument(appState);
      applyZoom(currentZoom);
      saveState(appState);
    });
  }

  if (btnExportPdf) {
    btnExportPdf.addEventListener('click', async () => {
      const missingRequirements = getMissingRequirements(appState);
      if (missingRequirements.length) {
        alert(`Belum bisa mengunduh PDF. Lengkapi bagian berikut terlebih dahulu:\n\n${missingRequirements.map(item => `• ${item}`).join('\n')}`);
        return;
      }

      const origText = btnExportPdf.innerHTML;
      btnExportPdf.innerHTML = `<span style="font-size:11px;">Menyusun PDF...</span>`;
      btnExportPdf.disabled = true;

      try {
        const filename = getDocumentFilename('pdf');
        await exportToPdf('a4-document-preview', filename);
      } catch (err) {
        alert('Gagal membuat PDF: ' + err.message);
      } finally {
        btnExportPdf.innerHTML = origText;
        btnExportPdf.disabled = false;
      }
    });
  }

  if (btnExportImage) {
    btnExportImage.addEventListener('click', async () => {
      const missingRequirements = getMissingRequirements(appState);
      if (missingRequirements.length) {
        alert(`Belum bisa mengunduh PNG. Lengkapi bagian berikut terlebih dahulu:\n\n${missingRequirements.map(item => `• ${item}`).join('\n')}`);
        return;
      }

      const activeIdx = sectionEditorController ? sectionEditorController.getActivePageIdx() : 0;
      const pageNum = activeIdx + 1;
      const origText = btnExportImage.innerHTML;
      btnExportImage.innerHTML = `<span style="font-size:11px;">Menyimpan Hal ${pageNum}...</span>`;
      btnExportImage.disabled = true;

      try {
        const filename = getDocumentFilename('png', pageNum);
        await exportToImage(activeIdx, filename);
      } catch (err) {
        alert('Gagal mengekspor gambar: ' + err.message);
      } finally {
        btnExportImage.innerHTML = origText;
        btnExportImage.disabled = false;
        updateExportImageLabel();
      }
    });
  }

  if (btnResetSample) {
    btnResetSample.addEventListener('click', () => {
      if (confirm('Kosongkan semua isian formulir dan mulai dari awal?')) {
        const fresh = resetState();
        Object.keys(appState).forEach(k => delete appState[k]); 
        Object.assign(appState, fresh);                        
        const gridSelect = document.getElementById('select-layout-grid');
        if (gridSelect) gridSelect.value = appState.pages?.[0]?.layoutGrid || 'layout-3cols';
        sectionEditorController?.setActivePageIdx(0);
        renderDocument(appState);
        applyZoom(currentZoom);
        updateExportImageLabel();
        updateFormButtonLabel();
        const canvas = document.getElementById('viewport-canvas');
        if (canvas) canvas.scrollTop = 0;
      }
    });
  }
}

function getDocumentFilename(ext, pageNum = null) {
  const page = appState.pages?.[pageNum ? pageNum - 1 : 0];
  const h = getPageHeader(appState, page);
  const req = (h.requesterName || 'Pemohon').replace(/[^a-zA-Z0-9_-]/g, '_');
  const today = new Date().toISOString().slice(0, 10);
  const date = (h.eventDate || today).replace(/[^a-zA-Z0-9_-]/g, '_');
  const pageSuffix = pageNum ? `_Hal_${pageNum}` : '';
  return `Lampiran_Reimburse_HAKA_AUTO_${req}_${date}${pageSuffix}.${ext}`;
}

function bindZoomControls() {
  const btnIn = document.getElementById('btn-zoom-in');
  const btnOut = document.getElementById('btn-zoom-out');
  const btnFit = document.getElementById('btn-zoom-fit');

  if (btnIn) {
    btnIn.addEventListener('click', () => {
      applyZoom(Math.min(currentZoom + 0.08, 1.4));
    });
  }

  if (btnOut) {
    btnOut.addEventListener('click', () => {
      applyZoom(Math.max(currentZoom - 0.08, 0.45));
    });
  }

  if (btnFit) {
    btnFit.addEventListener('click', () => {
      autoFitZoom();
    });
  }
}

function applyZoom(zoom) {
  currentZoom = zoom;
  const sheets = document.querySelectorAll('.a4-sheet');
  const zoomText = document.getElementById('text-zoom-level');
  if (zoomText) {
    zoomText.textContent = `${Math.round(zoom * 100)}%`;
  }
  sheets.forEach(sheet => {
    sheet.style.transform = `scale(${zoom})`;
  });
}

function autoFitZoom() {
  const canvas = document.getElementById('viewport-canvas');
  const firstSheet = document.querySelector('.a4-sheet');
  if (!canvas || !firstSheet) return;

  const availableWidth = canvas.clientWidth - 50;
  const sheetWidth = 794; // A4 standard width in px
  const scale = Math.min(Math.max(availableWidth / sheetWidth, 0.3), 1.05);
  applyZoom(scale);
}

window.addEventListener('resize', () => {
  if (window.innerWidth <= 700) autoFitZoom();
});

// Start application
document.addEventListener('DOMContentLoaded', initApp);