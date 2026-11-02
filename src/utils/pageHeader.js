export const COMPANY_NAME = 'PT BUMI HIJAU MOTOR';
export const DEFAULT_SUBTITLE = `(NAMA CABANG/DEPARTEMEN) - ${COMPANY_NAME}`;

// Sub-judul otomatis dari Departemen/Divisi, selalu huruf kapital
export function buildSubtitle(department) {
  const dept = (department || '').trim().toUpperCase();
  return dept ? `${dept} - ${COMPANY_NAME}` : DEFAULT_SUBTITLE;
}

// True kalau sub-judul masih "otomatis": kosong, bawaan, atau sama dengan hasil buildSubtitle
export function isSubtitleAuto(header) {
  const current = (header.docSubtitle || '').trim().toUpperCase();
  return !current || current === DEFAULT_SUBTITLE || current === buildSubtitle(header.department);
}

export function getPageHeader(state, page) {
  return {
    requesterName: state.requesterName || '',
    department: state.department || '',
    eventName: state.eventName || '',
    eventDate: state.eventDate || '',
    docTitle: state.docTitle || 'LAMPIRAN',
    category: state.category || 'HEAD OFFICE',
    docSubtitle: state.docSubtitle || DEFAULT_SUBTITLE,
    ...(page?.header || {})
  };
}

export function ensurePageHeader(state, page) {
  if (!page.header) page.header = getPageHeader(state, page);
  return page.header;
}