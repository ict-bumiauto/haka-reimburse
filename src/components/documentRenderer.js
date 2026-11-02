/**
 * Document Renderer Component (Multi-page & Rich-Text Edition)
 * - Removes "Lampiran Reimbursement" tag from header
 * - Customizable category and department/branch subtitle
 * - Compact, snug section notes with custom font family & font size
 * - Exact same header across all pages, with incrementing page numbers: "1 dari N", "2 dari N", etc.
 */

import { formatIndonesianDate } from '../utils/dateFormatter.js';
import { getPageHeader } from '../utils/pageHeader.js';

export function renderDocument(state) {
  const container = document.getElementById('a4-document-preview');
  if (!container) return;

  const maxHeight = state.photoMaxHeight ? `${state.photoMaxHeight}px` : '280px';
  const photoFit = state.photoFit || 'contain';
  const pages = state.pages || [];
  const totalPages = pages.length || 1;

    const formImages = state.reimbursementForm?.enabled ? (state.reimbursementForm.images || []) : [];
  const formHtml = formImages.map((src, i) => `
    <div class="a4-sheet-wrapper">
      <div class="page-screen-indicator">
        <span>Form Reimbursement (${i + 1} dari ${formImages.length})</span>
      </div>
      <div class="a4-sheet iso-sheet" id="printable-a4-sheet-form-${i + 1}" data-page-type="form"
           style="padding: 0; min-height: 0; gap: 0;">
        <img src="${src}" alt="Form Reimbursement ${i + 1}"
             style="width: 100%; height: auto; display: block;" />
      </div>
    </div>
  `).join('');

  const pagesHtml = pages.map((page, pageIdx) => {
    const pageNumText = `${pageIdx + 1} dari ${totalPages}`;
    const gridClass = page.layoutGrid || 'layout-3cols';
    const h = getPageHeader(state, page);

    const sectionsHtml = (page.sections || []).map((sec, secIdx) => {
      const photosCount = (sec.photos || []).length;
      const photoGridClass = photosCount > 1 ? 'multi-photos' : 'single-photo';

      const photosHtml = (sec.photos || []).map((photo, pIdx) => {
        const rot = photo.rotation || 0;
        const rotStyle = rot ? `transform: rotate(${rot}deg);` : '';
        const captionHtml = photo.caption ? `
          <div class="frame-caption">
            <span class="caption-tag">FOTO ${secIdx + 1}.${pIdx + 1}</span>
            <span>${escapeHtml(photo.caption)}</span>
          </div>
        ` : '';

        return `
          <div class="evidence-frame-item">
            <div class="frame-photo-wrap" style="max-height: ${maxHeight};">
              <img 
                src="${photo.url}" 
                alt="Bukti ${secIdx + 1}.${pIdx + 1}" 
                class="iso-evidence-img ${photoFit}" 
                style="${rotStyle}" 
                loading="lazy"
              />
            </div>
            ${captionHtml}
          </div>
        `;
      }).join('');

      const fontStyle = `font-family: ${sec.fontFamily || 'Arial, Helvetica, sans-serif'}; font-size: ${sec.fontSize || '7.5pt'};`;

      const notesContent = sec.notesHtml || '';
      const notesHtml = notesContent.trim().length > 0 ? `
        <div class="section-notes-box compact-fit" style="${fontStyle}">
          ${notesContent}
        </div>
      ` : '';

      return `
        <article class="evidence-card" id="evidence-sec-${sec.id || secIdx}">
          <div class="evidence-header">
            <div class="evidence-badge ${sec.badgeType || 'default'}">
              BUKTI ${secIdx + 1}
            </div>
            <h2 class="evidence-title">${escapeHtml(sec.title || '')}</h2>
          </div>

          <div class="evidence-body">
            ${notesHtml}

            <div class="evidence-photos-container ${photoGridClass}">
              ${photosHtml.length > 0 ? photosHtml : '<div class="empty-photo-placeholder">Belum ada foto bukti</div>'}
            </div>
          </div>
        </article>
      `;
    }).join('');

    return `
      <!-- A4 SHEET FOR PAGE ${pageIdx + 1} -->
      <div class="a4-sheet-wrapper">
        <div class="page-screen-indicator">
          <span>Lembar A4: Halaman ${pageIdx + 1} dari ${totalPages}</span>
        </div>

        <div class="a4-sheet iso-sheet" id="printable-a4-sheet-page-${pageIdx + 1}" data-page-idx="${pageIdx}">
          
          <!-- CORPORATE HEADER (SAME ON EVERY PAGE, ONLY PAGE NUM INCREMENTS) -->
          <header class="iso-doc-header">
            <div class="header-cell logo-cell">
              <img src="/assets/haka-auto-logo.png" alt="HAKA AUTO" class="iso-haka-logo" />
            </div>

            <div class="header-cell title-cell">
              <h1 class="iso-title">${escapeHtml(h.docTitle || 'LAMPIRAN')}</h1>
              <div class="iso-category">${escapeHtml(h.category || 'HEAD OFFICE')}</div>
              <div class="iso-subtitle">${escapeHtml(h.docSubtitle || '(NAMA CABANG/DEPARTEMEN) - PT BUMI HIJAU MOTOR')}</div>
            </div>

            <div class="header-cell control-cell">
              <table class="control-table">
                <tr>
                  <td class="ctrl-label">Pemohon</td>
                  <td class="ctrl-colon">:</td>
                  <td class="ctrl-val font-semibold">${escapeHtml(h.requesterName || '-')}</td>
                </tr>
                <tr>
                  <td class="ctrl-label">Kegiatan</td>
                  <td class="ctrl-colon">:</td>
                  <td class="ctrl-val">${escapeHtml(h.eventName || '-')}</td>
                </tr>
                <tr>
                  <td class="ctrl-label">Tanggal</td>
                  <td class="ctrl-colon">:</td>
                  <td class="ctrl-val">${escapeHtml(formatIndonesianDate(h.eventDate) || '-')}</td>
                </tr>
                <tr>
                  <td class="ctrl-label">Halaman</td>
                  <td class="ctrl-colon">:</td>
                  <td class="ctrl-val font-semibold text-teal-dark">${pageNumText}</td>
                </tr>
              </table>
            </div>
          </header>

          <!-- EVIDENCE GRID FOR THIS PAGE -->
          <main class="evidence-3-grid ${gridClass}">
            ${sectionsHtml}
          </main>

          <!-- CLEAN CORPORATE FOOTER -->
          <footer class="clean-footer">
            <span>Halaman ${pageNumText}</span>
          </footer>

        </div>
      </div>
    `;
  }).join('');

  container.innerHTML = `
    <div class="multi-page-container">
      ${formHtml}
      ${pagesHtml}
    </div>
  `;
}

function escapeHtml(text) {
  if (!text) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
