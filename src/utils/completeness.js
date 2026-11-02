import { getPageHeader } from './pageHeader.js';

export function getPageRequirements(state, pageIndex) {
  const page = state.pages?.[pageIndex];
  const header = getPageHeader(state, page);
  const requirements = [
    { label: 'Nama pemohon', complete: Boolean(header.requesterName?.trim()) },
    { label: 'Departemen/divisi', complete: Boolean(header.department?.trim()) },
    { label: 'Nama kegiatan', complete: Boolean(header.eventName?.trim()) },
    { label: 'Tanggal kegiatan', complete: Boolean(header.eventDate?.trim()) }
  ];

  if (pageIndex === 0) {
    requirements.push({
      label: 'Form reimbursement pada halaman 1',
      complete: Boolean(state.reimbursementForm?.enabled && state.reimbursementForm.images?.length)
    });
  }

  return requirements;
}

export function getMissingRequirements(state) {
  const missing = [];

  (state.pages || []).forEach((page, pageIndex) => {
    getPageRequirements(state, pageIndex)
      .filter(requirement => !requirement.complete)
      .forEach(requirement => {
        missing.push(pageIndex === 0 && requirement.label === 'Form reimbursement pada halaman 1'
          ? requirement.label
          : `Halaman ${pageIndex + 1} — ${requirement.label}`);
      });
  });

  return missing;
}
