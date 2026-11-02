/**
 * Section Editor Component
 * - Separates Document Customization Settings and Page Content Editor with independent scrolling/tabs
 * - When creating a new page, automatically generates 3 sections (Bukti Struk, Bukti Kegiatan, Bukti Barang/Others)
 * - Sections can be deleted, but guarded by a minimum of 1 section
 * - Allows adding new sections to any page
 * - Full rich-text formatting (Font, Size, Bold, Italic, Underline, Strikethrough, Bullet List)
 * - Header (pemohon, kegiatan, tanggal, dll) disimpan PER HALAMAN
 */
import { getPageHeader, ensurePageHeader, buildSubtitle, isSubtitleAuto } from '../utils/pageHeader.js';
import { formatDateInputValue, parseDateInputValue } from '../utils/dateFormatter.js';
import { getPageRequirements } from '../utils/completeness.js';
import { showToast } from '../utils/toast.js';

export function initSectionEditor(state, onStateChange) {
  const container = document.getElementById('sections-container');
  if (!container) return;

  let activeTab = 'content'; // 'content' | 'settings'
  let activePageIdx = 0;

  function getRequirementStatusText(requirement) {
    if (requirement.label.startsWith('Bukti')) {
      return requirement.complete
        ? `${requirement.label} foto sudah ditambahkan`
        : `${requirement.label} belum ada foto`;
    }
    if (requirement.label.startsWith('Form')) {
      return requirement.complete
        ? `${requirement.label} sudah diunggah`
        : `${requirement.label} belum diunggah`;
    }
    if (requirement.complete) return `${requirement.label} terisi`;
    return `${requirement.label} belum diisi`;
  }

  function renderCompletionItems(requirements) {
    return requirements.map(requirement => `
      <li class="${requirement.complete ? 'is-complete' : 'is-incomplete'}">
        <span>${escapeAttr(getRequirementStatusText(requirement))}</span>
      </li>
    `).join('');
  }

  function renderEditor() {
    const pages = state.pages || [];
    const totalPages = pages.length;

    if (activePageIdx >= totalPages) {
      activePageIdx = Math.max(0, totalPages - 1);
    }

    const currentPage = pages[activePageIdx] || pages[0];
    const sections = currentPage ? (currentPage.sections || []) : [];
    const hdr = getPageHeader(state, currentPage);
    const pageRequirements = getPageRequirements(state, activePageIdx);
    const completedRequirements = pageRequirements.filter(requirement => requirement.complete).length;
    const completionHtml = `
      <section class="completion-panel" aria-label="Kelengkapan halaman ${activePageIdx + 1}">
        <div class="completion-panel-header">
          <strong>Kelengkapan Halaman ${activePageIdx + 1}</strong>
          <span>${completedRequirements} dari ${pageRequirements.length} terpenuhi</span>
        </div>
        <ul class="completion-list">
          ${renderCompletionItems(pageRequirements)}
        </ul>
      </section>
    `;

    // Page selector pills
    const pagePillsHtml = pages.map((p, pIdx) => `
      <button 
        type="button" 
        class="page-pill-btn ${pIdx === activePageIdx ? 'active' : ''}" 
        data-action="switch-page" 
        data-page-idx="${pIdx}"
      >
        Halaman ${pIdx + 1}
      </button>
    `).join('');

    // Sections HTML for the active page
    const sectionsHtml = sections.map((sec, secIdx) => {
      const photosCount = (sec.photos || []).length;
      const canDeleteSection = sections.length > 1;

      const photoThumbnailsHtml = (sec.photos || []).map((photo, pIdx) => `
        <div class="evidence-thumb-card" data-page-idx="${activePageIdx}" data-sec-idx="${secIdx}" data-photo-idx="${pIdx}">
          <div class="thumb-media-box">
            <img 
              src="${photo.url}" 
              alt="Foto ${pIdx + 1}" 
              style="transform: rotate(${photo.rotation || 0}deg);" 
            />
            <div class="thumb-overlay-btns">
              <button type="button" class="btn-icon btn-rotate-photo" title="Putar 90°" data-action="rotate" data-page-idx="${activePageIdx}" data-sec-idx="${secIdx}" data-photo-idx="${pIdx}">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
              </button>
              <button type="button" class="btn-icon btn-del-photo" title="Hapus Foto" data-action="delete-photo" data-page-idx="${activePageIdx}" data-sec-idx="${secIdx}" data-photo-idx="${pIdx}">
                &times;
              </button>
            </div>
          </div>
          <div class="thumb-caption-field">
            <input 
              type="text" 
              class="form-input input-photo-caption" 
              placeholder="Caption foto (opsional)..."
              value="${escapeAttr(photo.caption || '')}"
              data-page-idx="${activePageIdx}"
              data-sec-idx="${secIdx}"
              data-photo-idx="${pIdx}"
            />
          </div>
        </div>
      `).join('');

      return `
        <div class="iso-accordion-card section-editor-card" data-page-idx="${activePageIdx}" data-sec-idx="${secIdx}">
          <div class="card-accordion-header">
            <div class="header-title-flex">
              <button type="button" class="iso-badge-tag badge-color-button ${sec.badgeType || 'default'}" title="Ganti warna badge" data-action="cycle-badge-color" data-page-idx="${activePageIdx}" data-sec-idx="${secIdx}">BUKTI ${secIdx + 1}</button>
              <input 
                type="text" 
                class="form-input-inline input-section-title" 
                value="${escapeAttr(sec.title || '')}" 
                placeholder="Judul Section..."
                data-page-idx="${activePageIdx}"
                data-sec-idx="${secIdx}"
              />
            </div>
            
            <div class="section-top-actions">
              <span class="photo-count-pill">${photosCount} Foto</span>
              <button 
                type="button" 
                class="btn-icon btn-del-section" 
                title="${canDeleteSection ? 'Hapus Section Ini' : 'Minimal harus ada 1 section pada halaman ini'}" 
                data-action="delete-section" 
                data-page-idx="${activePageIdx}" 
                data-sec-idx="${secIdx}"
                ${canDeleteSection ? '' : 'disabled'}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
              </button>
            </div>
          </div>

          <div class="card-accordion-body">
            <!-- Rich Text Toolbar & Editor for Notes -->
            <div class="form-group">
              <div class="form-label-row">
                <label class="form-label">Keterangan / Rincian Bebas</label>
                <span style="font-size:10px; color:var(--text-dim);">Dapat diformat</span>
              </div>

              <!-- Rich Text Formatting Bar -->
              <div class="rte-toolbar" data-page-idx="${activePageIdx}" data-sec-idx="${secIdx}">
                <!-- Font Family -->
                <select class="rte-select-font" title="Gaya Huruf / Font Family" data-page-idx="${activePageIdx}" data-sec-idx="${secIdx}">
                  <option value="Arial, sans-serif" ${sec.fontFamily?.includes('Arial') ? 'selected' : ''}>Arial</option>
                  <option value="'Inter', sans-serif" ${sec.fontFamily?.includes('Inter') ? 'selected' : ''}>Inter</option>
                  <option value="'Times New Roman', serif" ${sec.fontFamily?.includes('Times') ? 'selected' : ''}>Times New Roman</option>
                  <option value="'Courier New', monospace" ${sec.fontFamily?.includes('Courier') ? 'selected' : ''}>Courier New</option>
                  <option value="'Trebuchet MS', sans-serif" ${sec.fontFamily?.includes('Trebuchet') ? 'selected' : ''}>Trebuchet MS</option>
                </select>

                <!-- Font Size -->
                <select class="rte-select-size" title="Ukuran Huruf / Font Size" data-page-idx="${activePageIdx}" data-sec-idx="${secIdx}">
                  <option value="6.5pt" ${sec.fontSize === '6.5pt' ? 'selected' : ''}>6.5pt</option>
                  <option value="7pt" ${sec.fontSize === '7pt' ? 'selected' : ''}>7pt</option>
                  <option value="7.5pt" ${sec.fontSize === '7.5pt' || !sec.fontSize ? 'selected' : ''}>7.5pt (Pas)</option>
                  <option value="8pt" ${sec.fontSize === '8pt' ? 'selected' : ''}>8pt</option>
                  <option value="8.5pt" ${sec.fontSize === '8.5pt' ? 'selected' : ''}>8.5pt</option>
                  <option value="9pt" ${sec.fontSize === '9pt' ? 'selected' : ''}>9pt</option>
                  <option value="10pt" ${sec.fontSize === '10pt' ? 'selected' : ''}>10pt</option>
                </select>

                <!-- Formatting Buttons -->
                <div class="rte-btn-group">
                  <button type="button" class="rte-btn" data-command="bold" title="Tebal (Bold)" data-page-idx="${activePageIdx}" data-sec-idx="${secIdx}">
                    <strong>B</strong>
                  </button>
                  <button type="button" class="rte-btn" data-command="italic" title="Miring (Italic)" data-page-idx="${activePageIdx}" data-sec-idx="${secIdx}">
                    <em>I</em>
                  </button>
                  <button type="button" class="rte-btn" data-command="underline" title="Garis Bawah (Underline)" data-page-idx="${activePageIdx}" data-sec-idx="${secIdx}">
                    <u>U</u>
                  </button>
                  <button type="button" class="rte-btn" data-command="strikeThrough" title="Coret (Strikethrough)" data-page-idx="${activePageIdx}" data-sec-idx="${secIdx}">
                    <s>S</s>
                  </button>
                  <button type="button" class="rte-btn" data-command="insertUnorderedList" title="Daftar Poin (Bullet List)" data-page-idx="${activePageIdx}" data-sec-idx="${secIdx}">
                    &bull; List
                  </button>
                </div>
              </div>

              <!-- Contenteditable rich text editor box -->
              <div 
                class="rte-editor-box" 
                contenteditable="true" 
                data-page-idx="${activePageIdx}" 
                data-sec-idx="${secIdx}"
                placeholder="Tulis keterangan bebas di sini..."
              >${sec.notesHtml || ''}</div>
            </div>

            <!-- Photos Area -->
            <div class="form-group">
              <label class="form-label">Foto Bukti (${photosCount} foto)</label>
              
              <!-- Drop Zone -->
              <div class="drop-zone" data-page-idx="${activePageIdx}" data-sec-idx="${secIdx}">
                <svg class="drop-zone-icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>
                </svg>
                <p class="drop-zone-text">Tambah Foto ke <strong>${escapeAttr(sec.title || 'Section')}</strong></p>
                <span class="drop-zone-subtext">Pilih banyak foto sekaligus, drag &amp; drop, atau Ctrl+V</span>
                <input 
                  type="file" 
                  class="file-input-hidden" 
                  accept="image/*" 
                  multiple 
                  data-page-idx="${activePageIdx}" 
                  data-sec-idx="${secIdx}"
                />
              </div>

              <!-- Thumbnails Grid -->
              ${photosCount > 0 ? `
                <div class="evidence-thumbs-grid">
                  ${photoThumbnailsHtml}
                </div>
              ` : ''}
            </div>
          </div>
        </div>
      `;
    }).join('');

    // Tab 1 Content: Page and Section Editor
    const tabContentHtml = `
      <div class="sidebar-scroll-panel">
        <!-- Page Navigation Pills -->
        <div class="page-pills-container">
          <div class="pills-scroll-row">
            ${pagePillsHtml}
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-add-page-top" title="Tambah Halaman Baru (Otomatis 3 Section)">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
             Halaman Baru
          </button>
        </div>

        <!-- Active Page Sub-header / Actions -->
        <div class="active-page-bar">
          <div class="page-meta-label">
            <strong>Halaman ${activePageIdx + 1}</strong>
            <span>(${sections.length} Section)</span>
          </div>

          <div class="active-page-actions">
            <button type="button" class="btn btn-secondary btn-sm" id="btn-add-section-to-page" title="Tambah Section Baru pada Halaman Ini">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
               Tambah Section
            </button>
            ${totalPages > 1 ? `
              <button type="button" class="btn btn-danger btn-sm" id="btn-delete-active-page" title="Hapus Halaman Ini">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                Hapus Halaman
              </button>
            ` : ''}
          </div>
        </div>

        ${completionHtml}

        <!-- Sections List for Active Page -->
        <div class="page-sections-list">
          ${sectionsHtml}
        </div>
      </div>
    `;

    // Tab 2 Content: Document Customization (Kustomisasi Header, per halaman)
    const tabSettingsHtml = `
      <div class="sidebar-scroll-panel header-settings-panel">
        <!-- Pilih halaman yang headernya mau diubah -->
        <div class="page-pills-container settings-page-selector">
          <span class="settings-page-selector-label">Halaman yang diedit</span>
          <div class="pills-scroll-row">
            ${pagePillsHtml}
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-add-page-top" title="Tambah Halaman Baru (Otomatis 3 Section)">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
             Tambah halaman
          </button>
        </div>

        <!-- KOP DOKUMEN & IDENTITAS -->
        <div class="iso-accordion-card">
          <div class="card-accordion-header">
            <div class="header-title-flex">
              <span class="iso-badge-tag default">KOP DOKUMEN</span>
              <strong>Header Halaman ${activePageIdx + 1}</strong>
            </div>
          </div>
          <div class="card-accordion-body">
            <div class="controls-grid-2">
              <div class="form-group">
                <label class="form-label" for="input-requester">Nama Pemohon</label>
                <input type="text" id="input-requester" class="form-input font-medium" value="${escapeAttr(hdr.requesterName)}" placeholder="Contoh: Hilmi Al Biruni" maxlength="30" />
              </div>
              <div class="form-group">
                <label class="form-label" for="input-dept">Departemen / Divisi</label>
                <input type="text" id="input-dept" class="form-input" value="${escapeAttr(hdr.department)}" placeholder="Process &amp; Digitalization" />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="input-event-name">Nama Kegiatan / Agenda</label>
              <input type="text" id="input-event-name" class="form-input font-medium" value="${escapeAttr(hdr.eventName)}" placeholder="Contoh: Persiapan H-1 Training Cabang di DPI" maxlength="30" />
            </div>

            <!-- Customizable Subtitle (Branch / Unit) -->
            <div class="form-group">
              <label class="form-label" for="input-category">Kategori</label>
              <select id="input-category" class="form-select">
                <option value="HEAD OFFICE" ${hdr.category === 'HEAD OFFICE' ? 'selected' : ''}>HEAD OFFICE</option>
                <option value="OPERATIONAL" ${hdr.category === 'OPERATIONAL' ? 'selected' : ''}>OPERATIONAL</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label" for="input-doc-subtitle">Nama Departemen/Cabang</label>
              <input type="text" id="input-doc-subtitle" class="form-input font-medium text-teal" value="${escapeAttr(hdr.docSubtitle)}" placeholder="(NAMA CABANG/DEPARTEMEN) - PT BUMI HIJAU MOTOR" aria-describedby="input-doc-subtitle-help" />
            </div>

            <div class="controls-grid-2">
              <div class="form-group">
                <label class="form-label" for="input-event-date-main">Tanggal Kegiatan</label>
                <div class="event-date-input-wrap">
                  <input type="text" id="input-event-date-main" class="form-input" value="${escapeAttr(formatDateInputValue(hdr.eventDate))}" placeholder="DD/MM/YYYY" inputmode="numeric" maxlength="10" />
                  <span class="event-date-calendar-icon" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/></svg>
                  </span>
                  <input type="date" id="input-event-date-picker" class="event-date-native-picker" value="${escapeAttr(hdr.eventDate)}" aria-label="Pilih tanggal kegiatan" />
                </div>
              </div>
              <div class="form-group">
                <label class="form-label" for="input-doc-title">Judul Formulir</label>
                <input type="text" id="input-doc-title" class="form-input" value="${escapeAttr(hdr.docTitle)}" />
              </div>
            </div>
          </div>
        </div>

        <!-- TATA LETAK HALAMAN & FOTO -->
        <div class="iso-accordion-card">
          <div class="card-accordion-header">
            <div class="header-title-flex">
              <span class="iso-badge-tag default">TATA LETAK</span>
              <strong>Susunan Halaman &amp; Tampilan Foto</strong>
            </div>
          </div>
          <div class="card-accordion-body">
            <div class="controls-grid-2">
              <div class="form-group">
                <label class="form-label" for="select-layout-grid-inner">Susunan Section</label>
                <select id="select-layout-grid-inner" class="form-select">
                  <option value="layout-3cols" ${(currentPage?.layoutGrid === 'layout-3cols') ? 'selected' : ''}>3 Kolom Berdampingan</option>
                  <option value="layout-2plus1" ${(currentPage?.layoutGrid === 'layout-2plus1') ? 'selected' : ''}>2 Kolom + 1 Baris Bawah</option>
                  <option value="layout-1col" ${(currentPage?.layoutGrid === 'layout-1col') ? 'selected' : ''}>1 Kolom Vertikal</option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label" for="select-photo-fit-inner">Penyesuaian Foto</label>
                <select id="select-photo-fit-inner" class="form-select">
                  <option value="contain" ${state.photoFit === 'contain' ? 'selected' : ''}>Contain (Proporsional Penuh)</option>
                  <option value="cover" ${state.photoFit === 'cover' ? 'selected' : ''}>Cover (Penuh Area)</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <div class="form-label-row">
                <label class="form-label" for="range-photo-height-inner">Tinggi Maks Foto</label>
                <span class="btn-chip" id="text-photo-height-inner">${state.photoMaxHeight || 280}px</span>
              </div>
              <input type="range" id="range-photo-height-inner" class="form-input" min="180" max="420" step="10" value="${state.photoMaxHeight || 280}" />
            </div>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = `
      <!-- TOP TAB NAVIGATION: KONTEN VS KUSTOMISASI DOKUMEN -->
      <nav class="sidebar-nav-tabs">
        <button type="button" class="sidebar-tab-btn ${activeTab === 'content' ? 'active' : ''}" data-tab="content">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          Editor Konten
        </button>
        <button type="button" class="sidebar-tab-btn ${activeTab === 'settings' ? 'active' : ''}" data-tab="settings">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
          Kustomisasi Dokumen
        </button>
      </nav>

      <!-- ACTIVE TAB BODY -->
      <div class="sidebar-tab-content">
        ${activeTab === 'content' ? tabContentHtml : tabSettingsHtml}
      </div>
    `;

    bindEvents();
  }

  function bindEvents() {
    // Tab Switching
    container.querySelectorAll('.sidebar-tab-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        activeTab = e.currentTarget.dataset.tab;
        renderEditor();
      });
    });

    // Page Switching Pills
    container.querySelectorAll('[data-action="switch-page"]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        activePageIdx = parseInt(e.currentTarget.dataset.pageIdx, 10);
        renderEditor();
        // Scroll canvas to the selected page
        const sheetEl = document.getElementById(`printable-a4-sheet-page-${activePageIdx + 1}`);
        if (sheetEl) {
          sheetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        onStateChange(false);
      });
    });

    // Add New Page (AUTOMATICALLY POPULATES 3 SECTIONS)
    const btnAddPage = document.getElementById('btn-add-page-top');
    if (btnAddPage) {
      btnAddPage.addEventListener('click', () => {
        addNewPageWith3Sections();
      });
    }

    // Delete Active Page
    const btnDelPage = document.getElementById('btn-delete-active-page');
    if (btnDelPage) {
      btnDelPage.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (state.pages.length <= 1) {
          showToast('Minimal harus ada 1 halaman pada dokumen.', 'warning');
          return;
        }
        state.pages.splice(activePageIdx, 1);
        activePageIdx = Math.max(0, activePageIdx - 1);
        renderEditor();
        onStateChange(true);
        showToast('Halaman berhasil dihapus', 'info');
      });
    }

    // Add Section to Active Page
    const btnAddSec = document.getElementById('btn-add-section-to-page');
    if (btnAddSec) {
      btnAddSec.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const curPage = state.pages[activePageIdx];
        if (curPage) {
          const nextSecNum = curPage.sections.length + 1;
          curPage.sections.push({
            id: 'sec-custom-' + Date.now(),
            badge: `BUKTI ${nextSecNum}`,
            badgeLabel: 'LAMPIRAN',
            badgeType: 'goods',
            title: `Bukti Tambahan ${nextSecNum}`,
            fontFamily: 'Arial, sans-serif',
            fontSize: '7.5pt',
            notesHtml: '',
            photos: []
          });
          renderEditor();
          onStateChange(true);
          showToast(`Bukti Tambahan ${nextSecNum} ditambahkan`, 'success');
        }
      });
    }

    container.querySelectorAll('[data-action="cycle-badge-color"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pageIdx = parseInt(btn.dataset.pageIdx, 10);
        const secIdx = parseInt(btn.dataset.secIdx, 10);
        const section = state.pages[pageIdx]?.sections[secIdx];
        if (!section) return;

        const badgeTypes = ['receipt', 'activity', 'goods', 'default', 'red', 'orange', 'lime', 'green', 'cyan', 'indigo', 'pink', 'slate'];
        const currentIndex = badgeTypes.indexOf(section.badgeType || 'default');
        section.badgeType = badgeTypes[(currentIndex + 1) % badgeTypes.length];
        btn.className = `iso-badge-tag badge-color-button ${section.badgeType}`;
        onStateChange(true);
      });
    });

    // Delete Section (MINIMAL 1 SECTION GUARD)
    container.querySelectorAll('[data-action="delete-section"]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const pageIdx = parseInt(btn.dataset.pageIdx, 10);
        const secIdx = parseInt(btn.dataset.secIdx, 10);
        const curPage = state.pages[pageIdx];

        if (!curPage) return;

        if (curPage.sections.length <= 1) {
          showToast('Minimal harus ada 1 section pada halaman ini.', 'warning');
          return;
        }

        const secTitle = curPage.sections[secIdx]?.title || 'Section';
        curPage.sections.splice(secIdx, 1);
        renderEditor();
        onStateChange(true);
        showToast(`${secTitle} berhasil dihapus`, 'info');
      });
    });

    // Header Inputs (Settings Tab): tersimpan per halaman
    bindHeaderInput('input-requester', 'requesterName');
    bindDepartmentInput();
    bindHeaderInput('input-event-name', 'eventName');
    bindHeaderInput('input-doc-subtitle', 'docSubtitle');
    bindHeaderInput('input-doc-title', 'docTitle');
    const categoryEl = document.getElementById('input-category');
    if (categoryEl) {
      categoryEl.addEventListener('change', (e) => {
        const page = state.pages[activePageIdx];
        if (!page) return;
        ensurePageHeader(state, page).category = e.target.value;
        onStateChange(true);
      });
    }
    const dateEl = document.getElementById('input-event-date-main');
    const datePickerEl = document.getElementById('input-event-date-picker');
    if (dateEl) {
      dateEl.addEventListener('click', () => {
        if (datePickerEl) datePickerEl.showPicker();
      });
      dateEl.addEventListener('input', () => {
        const eventDate = parseDateInputValue(dateEl.value);
        dateEl.setCustomValidity(
          dateEl.value && !eventDate ? 'Masukkan tanggal valid dengan format DD/MM/YYYY.' : ''
        );
        if (datePickerEl && eventDate) datePickerEl.value = eventDate;
        if (dateEl.value && !eventDate) return;

        const page = state.pages[activePageIdx];
        if (!page) return;
        ensurePageHeader(state, page).eventDate = eventDate;
        if (!eventDate && datePickerEl) datePickerEl.value = '';
        onStateChange(true);
      });
      dateEl.addEventListener('blur', () => {
        if (!dateEl.validity.valid) dateEl.reportValidity();
      });
    }
    if (datePickerEl) {
      datePickerEl.addEventListener('change', () => {
        const eventDate = datePickerEl.value;
        if (dateEl) {
          dateEl.value = formatDateInputValue(eventDate);
          dateEl.setCustomValidity('');
        }

        const page = state.pages[activePageIdx];
        if (!page) return;
        ensurePageHeader(state, page).eventDate = eventDate;
        onStateChange(true);
      });
    }

    // Layout Grid Selector (Settings Tab)
    const gridSel = document.getElementById('select-layout-grid-inner');
    if (gridSel) {
      gridSel.addEventListener('change', (e) => {
        const curPage = state.pages[activePageIdx];
        if (curPage) curPage.layoutGrid = e.target.value;
        onStateChange(true);
      });
    }

    // Photo Fit Selector (Settings Tab)
    const fitSel = document.getElementById('select-photo-fit-inner');
    if (fitSel) {
      fitSel.addEventListener('change', (e) => {
        state.photoFit = e.target.value;
        onStateChange(true);
      });
    }

    // Photo Height Range (Settings Tab)
    const heightRng = document.getElementById('range-photo-height-inner');
    const heightTxt = document.getElementById('text-photo-height-inner');
    if (heightRng) {
      heightRng.addEventListener('input', (e) => {
        const val = parseInt(e.target.value, 10);
        state.photoMaxHeight = val;
        if (heightTxt) heightTxt.textContent = `${val}px`;
        onStateChange(true);
      });
    }

    // Section Titles
    container.querySelectorAll('.input-section-title').forEach(input => {
      input.addEventListener('input', (e) => {
        const pageIdx = parseInt(e.target.dataset.pageIdx, 10);
        const secIdx = parseInt(e.target.dataset.secIdx, 10);
        if (state.pages[pageIdx]?.sections[secIdx]) {
          state.pages[pageIdx].sections[secIdx].title = e.target.value;
          onStateChange(true);
        }
      });
    });

    // Font Family change
    container.querySelectorAll('.rte-select-font').forEach(sel => {
      sel.addEventListener('change', (e) => {
        const pageIdx = parseInt(e.target.dataset.pageIdx, 10);
        const secIdx = parseInt(e.target.dataset.secIdx, 10);
        if (state.pages[pageIdx]?.sections[secIdx]) {
          state.pages[pageIdx].sections[secIdx].fontFamily = e.target.value;
          onStateChange(true);
        }
      });
    });

    // Font Size change
    container.querySelectorAll('.rte-select-size').forEach(sel => {
      sel.addEventListener('change', (e) => {
        const pageIdx = parseInt(e.target.dataset.pageIdx, 10);
        const secIdx = parseInt(e.target.dataset.secIdx, 10);
        if (state.pages[pageIdx]?.sections[secIdx]) {
          state.pages[pageIdx].sections[secIdx].fontSize = e.target.value;
          onStateChange(true);
        }
      });
    });

    // Rich Text Formatting Buttons
    container.querySelectorAll('.rte-btn[data-command]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const cmd = e.currentTarget.dataset.command;
        const pageIdx = parseInt(e.currentTarget.dataset.pageIdx, 10);
        const secIdx = parseInt(e.currentTarget.dataset.secIdx, 10);
        const editor = container.querySelector(`.rte-editor-box[data-page-idx="${pageIdx}"][data-sec-idx="${secIdx}"]`);
        
        if (editor) {
          editor.focus();
          document.execCommand(cmd, false, null);
          state.pages[pageIdx].sections[secIdx].notesHtml = editor.innerHTML;
          onStateChange(true);
        }
      });
    });

    // Quick Rp Button
    container.querySelectorAll('[data-action="insert-rp-quick"]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const pageIdx = parseInt(e.currentTarget.dataset.pageIdx, 10);
        const secIdx = parseInt(e.currentTarget.dataset.secIdx, 10);
        const editor = container.querySelector(`.rte-editor-box[data-page-idx="${pageIdx}"][data-sec-idx="${secIdx}"]`);
        
        if (editor) {
          editor.focus();
          document.execCommand('insertHTML', false, '<strong>Rp </strong>');
          state.pages[pageIdx].sections[secIdx].notesHtml = editor.innerHTML;
          onStateChange(true);
        }
      });
    });

    // Rich Text Editor input
    container.querySelectorAll('.rte-editor-box').forEach(editor => {
      editor.addEventListener('input', (e) => {
        const pageIdx = parseInt(e.target.dataset.pageIdx, 10);
        const secIdx = parseInt(e.target.dataset.secIdx, 10);
        if (state.pages[pageIdx]?.sections[secIdx]) {
          state.pages[pageIdx].sections[secIdx].notesHtml = e.target.innerHTML;
          onStateChange(true);
        }
      });
    });

    // Photo Caption change
    container.querySelectorAll('.input-photo-caption').forEach(input => {
      input.addEventListener('input', (e) => {
        const pageIdx = parseInt(e.target.dataset.pageIdx, 10);
        const secIdx = parseInt(e.target.dataset.secIdx, 10);
        const photoIdx = parseInt(e.target.dataset.photoIdx, 10);
        if (state.pages[pageIdx]?.sections[secIdx]?.photos[photoIdx]) {
          state.pages[pageIdx].sections[secIdx].photos[photoIdx].caption = e.target.value;
          onStateChange(true);
        }
      });
    });

    // Rotate Photo 90deg
    container.querySelectorAll('[data-action="rotate"]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const pageIdx = parseInt(e.currentTarget.dataset.pageIdx, 10);
        const secIdx = parseInt(e.currentTarget.dataset.secIdx, 10);
        const photoIdx = parseInt(e.currentTarget.dataset.photoIdx, 10);
        const p = state.pages[pageIdx]?.sections[secIdx]?.photos[photoIdx];
        if (p) {
          p.rotation = ((p.rotation || 0) + 90) % 360;
          renderEditor();
          onStateChange(true);
        }
      });
    });

    // Delete Photo
    container.querySelectorAll('[data-action="delete-photo"]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const pageIdx = parseInt(e.currentTarget.dataset.pageIdx, 10);
        const secIdx = parseInt(e.currentTarget.dataset.secIdx, 10);
        const photoIdx = parseInt(e.currentTarget.dataset.photoIdx, 10);
        if (state.pages[pageIdx]?.sections[secIdx]?.photos) {
          state.pages[pageIdx].sections[secIdx].photos.splice(photoIdx, 1);
          renderEditor();
          onStateChange(true);
        }
      });
    });

    // Dropzone & File Input Handling
    container.querySelectorAll('.drop-zone').forEach(zone => {
      const fileInput = zone.querySelector('.file-input-hidden');
      const pageIdx = parseInt(zone.dataset.pageIdx, 10);
      const secIdx = parseInt(zone.dataset.secIdx, 10);

      zone.addEventListener('click', (e) => {
        if (e.target !== fileInput) fileInput.click();
      });

      fileInput.addEventListener('change', (e) => {
        handleFiles(e.target.files, pageIdx, secIdx);
        fileInput.value = '';
      });

      zone.addEventListener('dragover', (e) => {
        e.preventDefault();
        zone.classList.add('dragover');
      });

      zone.addEventListener('dragleave', () => {
        zone.classList.remove('dragover');
      });

      zone.addEventListener('drop', (e) => {
        e.preventDefault();
        zone.classList.remove('dragover');
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          handleFiles(e.dataTransfer.files, pageIdx, secIdx);
        }
      });
    });
  }

  function refreshCompletionPanel() {
    if (activeTab !== 'content') return;
    const pageRequirements = getPageRequirements(state, activePageIdx);
    const panel = container.querySelector('.completion-panel');
    if (!panel) return;

    const completedRequirements = pageRequirements.filter(requirement => requirement.complete).length;
    panel.querySelector('.completion-panel-header span').textContent =
      `${completedRequirements} dari ${pageRequirements.length} terpenuhi`;
    panel.querySelector('.completion-list').innerHTML = renderCompletionItems(pageRequirements);
  }

  function addNewPageWith3Sections() {
    const nextNum = state.pages.length + 1;
    const defaultLayout = state.pages[0]?.layoutGrid || 'layout-3cols';
    const prevHeader = getPageHeader(state, state.pages[state.pages.length - 1]);

    state.pages.push({
      id: 'page-' + Date.now(),
      title: `Halaman ${nextNum}`,
      layoutGrid: defaultLayout,
      // Salin header halaman terakhir, tapi kegiatan & tanggal dikosongkan
      header: { ...prevHeader, eventName: '', eventDate: '' },
      sections: [
        {
          id: `sec-p${nextNum}-1`,
          badge: 'BUKTI 1',
          badgeLabel: 'STRUK / NOTA',
          badgeType: 'receipt',
          title: 'Bukti Struk / Pembayaran',
          fontFamily: 'Arial, sans-serif',
          fontSize: '7.5pt',
          notesHtml: '',
          photos: []
        },
        {
          id: `sec-p${nextNum}-2`,
          badge: 'BUKTI 2',
          badgeLabel: 'KEGIATAN',
          badgeType: 'activity',
          title: 'Bukti Kegiatan & Peserta',
          fontFamily: 'Arial, sans-serif',
          fontSize: '7.5pt',
          notesHtml: '',
          photos: []
        },
        {
          id: `sec-p${nextNum}-3`,
          badge: 'BUKTI 3',
          badgeLabel: 'BARANG / OTHERS',
          badgeType: 'goods',
          title: 'Bukti Barang / Konsumsi / Lainnya',
          fontFamily: 'Arial, sans-serif',
          fontSize: '7.5pt',
          notesHtml: '',
          photos: []
        }
      ]
    });

    activePageIdx = state.pages.length - 1;
    renderEditor();
    onStateChange(true);

    // Scroll canvas to the newly created page
    setTimeout(() => {
      const sheetEl = document.getElementById(`printable-a4-sheet-page-${activePageIdx + 1}`);
      if (sheetEl) {
        sheetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  }

  function handleFiles(files, pageIdx, secIdx) {
    if (!files || files.length === 0) return;

    Array.from(files).forEach(file => {
      if (!file.type.startsWith('image/')) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        const photoObj = {
          id: 'p-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
          url: event.target.result,
          caption: '',
          rotation: 0
        };

        const sec = state.pages[pageIdx]?.sections[secIdx];
        if (sec) {
          if (!sec.photos) sec.photos = [];
          sec.photos.push(photoObj);
          renderEditor();
          onStateChange(true);
        }
      };
      reader.readAsDataURL(file);
    });
  }

  // Menulis isian header ke halaman yang sedang aktif (bukan ke data global)
  function bindHeaderInput(id, key) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', (e) => {
      const page = state.pages[activePageIdx];
      if (!page) return;
      ensurePageHeader(state, page)[key] = e.target.value;
      onStateChange(true);
    });
  }

  // Departemen/Divisi: kalau Sub-Judul masih otomatis, ia ikut menyesuaikan (huruf kapital)
  function bindDepartmentInput() {
    const el = document.getElementById('input-dept');
    if (!el) return;
    el.addEventListener('input', (e) => {
      const page = state.pages[activePageIdx];
      if (!page) return;
      const header = ensurePageHeader(state, page);
      const subtitleIsAuto = isSubtitleAuto(header); // dicek SEBELUM department berubah
      header.department = e.target.value;
      if (subtitleIsAuto) {
        header.docSubtitle = buildSubtitle(header.department);
        const subtitleEl = document.getElementById('input-doc-subtitle');
        if (subtitleEl) subtitleEl.value = header.docSubtitle;
      }
      onStateChange(true);
    });
  }

  let pasteTarget = null; // section terakhir yang diklik: { pageIdx, secIdx }

  function rememberSection(e) {
    const card = e.target.closest('.section-editor-card');
    if (card) {
      pasteTarget = {
        pageIdx: parseInt(card.dataset.pageIdx, 10),
        secIdx: parseInt(card.dataset.secIdx, 10)
      };
    }
  }
  container.addEventListener('click', rememberSection);
  container.addEventListener('focusin', rememberSection);

  document.addEventListener('paste', (e) => {
    if (activeTab !== 'content') return;

    // Ambil hanya file bertipe gambar dari clipboard
    const imageFiles = Array.from(e.clipboardData?.items || [])
      .filter(item => item.kind === 'file' && item.type.startsWith('image/'))
      .map(item => item.getAsFile())
      .filter(Boolean);

    if (imageFiles.length === 0) return; // teks biasa: biarkan seperti normal
    e.preventDefault(); // cegah gambar ikut masuk ke kotak keterangan

    // Tentukan section tujuan; kalau tidak valid, pakai section pertama halaman aktif
    let target = pasteTarget;
    if (!target || target.pageIdx !== activePageIdx || !state.pages[target.pageIdx]?.sections[target.secIdx]) {
      target = { pageIdx: activePageIdx, secIdx: 0 };
    }

    handleFiles(imageFiles, target.pageIdx, target.secIdx);
    const secTitle = state.pages[target.pageIdx]?.sections[target.secIdx]?.title || 'section';
    showToast(`${imageFiles.length} foto ditempel ke ${secTitle}`, 'success');
  });
  // Initial render
  renderEditor();

  return {
    renderEditor,
    refreshCompletionPanel,
    addNewPageWith3Sections,
    setApplicantDetails: ({ requesterName, department }) => {
      state.pages.forEach(page => {
        const header = ensurePageHeader(state, page);
        const subtitleIsAuto = isSubtitleAuto(header); // cek sebelum department berubah
        if (requesterName) header.requesterName = requesterName;
        if (department) {
          header.department = department;
          if (subtitleIsAuto) header.docSubtitle = buildSubtitle(department);
        }
      });
      renderEditor();
      onStateChange(true);
    },
    getActivePageIdx: () => activePageIdx,
    setActivePageIdx: (idx) => {
      activePageIdx = idx;
      renderEditor();
    }
  };
}

function escapeAttr(text) {
  if (!text) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}