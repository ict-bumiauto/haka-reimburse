// Menambahkan tombol "Template Form" di sebelah kiri tombol "Reset Form".
// Saat diklik, browser mengunduh file Excel template dari folder public/templates.

const TEMPLATE_URL = '/templates/TEMPLATE_Form_Reimbursement.xls';
const TEMPLATE_FILENAME = 'TEMPLATE_Form_Reimbursement.xls';

export function initTemplateButton() {
  if (document.getElementById('btn-template-form')) return;

  const resetBtn = document.getElementById('btn-reset-sample');
  if (!resetBtn || !resetBtn.parentElement) return;

  const link = document.createElement('a');
  link.id = 'btn-template-form';
  link.className = 'btn btn-outline';
  link.href = TEMPLATE_URL;
  link.setAttribute('download', TEMPLATE_FILENAME);
  link.style.textDecoration = 'none';
  link.title = 'Unduh template form reimbursement (Excel)';
  link.innerHTML = `
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M8 13l4 4m0-4l-4 4"/></svg>
    Template Form`;

  resetBtn.parentElement.insertBefore(link, resetBtn);
}