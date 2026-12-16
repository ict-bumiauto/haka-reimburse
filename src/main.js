/**
 * Main Application Controller (Multi-page & Rich-Text Edition)
 * HAKA AUTO Reimbursement Attachment Studio
 */

import { getPageHeader } from './utils/pageHeader.js';
import { loadSavedState, saveState, resetState } from './utils/storage.js';
import { renderDocument } from './components/documentRenderer.js';
import { initSectionEditor } from './components/sectionEditor.js';
import { initDownloadMenu } from './utils/Downloadmenu.js';
import { fileToImages } from './utils/fileToImages.js';
import { getMissingRequirements } from './utils/completeness.js';
import { readApplicantDetailsFromPdf } from './utils/reimbursementFormReader.js';
import { showToast } from './utils/toast.js';
import { initTheme } from './utils/theme.js';
import { initTemplateButton } from './utils/templateButton.js';

let appState = loadSavedState();
let sectionEditorController = null;
let currentZoom = 0.92;

function initApp() {
  initTheme(); // pasang tombol tema & terapkan tema tersimpan
  initTemplateButton(); // tombol Template Form di sebelah kiri Reset Form

  // Judul di navbar: hanya "Reimbursement System" (logo sudah memuat nama HAKA AUTO)
  const brandTitle = document.querySelector('.brand-title');
  if (brandTitle) brandTitle.textContent = 'Reimbursement System';

  // Satu tombol "Unduh" (PDF / PNG + pilih halaman) menggantikan dua tombol lama
  initDownloadMenu({
    validate: () => getMissingRequirements(appState),
    getFilename: (ext) => getDocumentFilename(ext),
    getDefaultName: () => getDefaultBaseName(),
    // "Halaman ini" = halaman lampiran yang sedang dibuka di editor (+ halaman form di depannya)
    getActiveSheetIndex: () => (sectionEditorController ? sectionEditorController.getActivePageIdx() : 0) + formOffset()
  });
  bindHeaderActions();
  bindZoomControls();

  // Initialize Section Editor
  sectionEditorController = initSectionEditor(appState, (shouldRerenderDoc = true) => {
    if (shouldRerenderDoc) {
      renderDocument(appState);
      applyZoom(currentZoom);
    }
    sectionEditorController?.refreshCompletionPanel();
    saveState(appState);
  });

  // Initial Document Render
  renderDocument(appState);
  updateFormButtonLabel();
  setupViewportScrollSync();

  // Auto fit zoom on small screens or apply default zoom
  if (window.innerWidth < 1440) {
    autoFitZoom();
  } else {
    applyZoom(0.92);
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
          }
        }
      });
    }, 150);
  }, { passive: true });
}

function bindHeaderActions() {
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
          if (label) label.textContent = 'Membaca data form...';
          const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
          // PDF bertulisan asli: baca teksnya langsung. Gambar/foto: isi manual.
          const applicantDetails = isPdf
            ? await readApplicantDetailsFromPdf(file)
            : { requesterName: '', department: '', eventName: '' };
          const foundLabels = [];
          if (applicantDetails.requesterName) foundLabels.push('Nama');
          if (applicantDetails.department) foundLabels.push('Dept/Divisi');
          if (applicantDetails.eventName) foundLabels.push('Kegiatan');

          if (foundLabels.length) {
            sectionEditorController?.setApplicantDetails(applicantDetails);
            const joined = foundLabels.length > 1
              ? `${foundLabels.slice(0, -1).join(', ')} dan ${foundLabels.at(-1)}`
              : foundLabels[0];
            showToast(`Data ${joined} berhasil dibaca. Silakan periksa dan edit bila perlu.`, 'success');
          } else {
            showToast('Form berhasil diunggah, tetapi Nama, Dept/Divisi, dan Kegiatan tidak terbaca. Silakan isi manual.', 'warning');
          }
        } catch (ocrError) {
          console.error('Gagal membaca Nama dan Dept/Divisi dari form:', ocrError);
          showToast('Form berhasil diunggah, tetapi data Nama, Dept/Divisi, dan Kegiatan gagal dibaca. Silakan isi manual.', 'warning');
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

// Nama file otomatis: Reimbursement-Nama_Nama Kegiatan_Tanggal (bagian yang kosong dilewati).
// Contoh: Reimbursement-Hilmi Al Biruni_Reimbursement Hotel Pak Rachmayadi Kamba_16-12-2026
function getDefaultBaseName() {
  const h = getPageHeader(appState, appState.pages?.[0]);
  const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(h.eventDate || '');
  const parts = [
    h.requesterName,
    h.eventName,
    date ? `${date[3]}-${date[2]}-${date[1]}` : ''
  ].map(part => String(part || '').trim()).filter(Boolean);
  return parts.length ? `Reimbursement-${parts.join('_')}` : 'Reimbursement';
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