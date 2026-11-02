/**
 * LocalStorage management for HAKA AUTO Reimbursement Attachment Studio (v4 Multi-page)
 */
import { SAMPLE_DATA } from '../data/initialData.js';

const STORAGE_KEY = 'haka_auto_reimbursement_lampiran_v5';
const OLD_DEFAULT_SUBTITLE = 'HEAD OFFICE - PT BUMI HIJAU MOTOR';
const DEFAULT_SUBTITLE = '(NAMA CABANG/DEPARTEMEN) - PT BUMI HIJAU MOTOR';
const OLD_STORAGE_KEYS = [
  'haka_auto_reimbursement_lampiran_v4',
  'haka_auto_reimbursement_lampiran_v3',
  'haka_auto_reimbursement_lampiran_v2',
  'haka_auto_reimbursement_lampiran_v1'
];

export function loadSavedState() {
  try {
    // Clear old versions with mock template data
    OLD_STORAGE_KEYS.forEach(k => {
      try { localStorage.removeItem(k); } catch (e) {}
    });

    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return JSON.parse(JSON.stringify(SAMPLE_DATA));
    const parsed = JSON.parse(raw);
    
    // If old mock data was somehow saved, reset to empty
    if (parsed.requesterName === "Hilmi Al Biruni" && parsed.eventName?.includes("DPI")) {
      localStorage.removeItem(STORAGE_KEY);
      return JSON.parse(JSON.stringify(SAMPLE_DATA));
    }
    
    // Ensure pages array exists
    if (!Array.isArray(parsed.pages) || parsed.pages.length === 0) {
      // If parsed has old sections array, migrate into page 1
      if (Array.isArray(parsed.sections) && parsed.sections.length > 0) {
        parsed.pages = [
          {
            id: 'page-1',
            title: 'Halaman 1',
            layoutGrid: parsed.layoutGrid || 'layout-3cols',
            sections: parsed.sections.map(s => ({
              ...s,
              notesHtml: s.notesHtml || (s.notes ? `<div>${escapeHtml(s.notes).replace(/\n/g, '<br>')}</div>` : '')
            }))
          }
        ];
      } else {
        return JSON.parse(JSON.stringify(SAMPLE_DATA));
      }
    }

    const state = {
      ...SAMPLE_DATA,
      ...parsed
    };
    if (state.docSubtitle === OLD_DEFAULT_SUBTITLE) {
      state.docSubtitle = DEFAULT_SUBTITLE;
    }
    state.pages = state.pages.map(page => {
      if (!page.header) return page;
      const header = { ...page.header };
      if (header.docSubtitle === OLD_DEFAULT_SUBTITLE) {
        header.docSubtitle = DEFAULT_SUBTITLE;
      }
      if (!header.category) header.category = 'HEAD OFFICE';
      return { ...page, header };
    });

    return state;
  } catch (err) {
    console.warn('Failed to load from localStorage:', err);
    return JSON.parse(JSON.stringify(SAMPLE_DATA));
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Failed to save to localStorage:', err);
  }
}

export function resetState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (err) {}
  return JSON.parse(JSON.stringify(SAMPLE_DATA));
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
