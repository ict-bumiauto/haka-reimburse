/**
 * Indonesian Date Formatter and Utilities
 */

export const BULAN_INDONESIA = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

export const HARI_INDONESIA = [
  'Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'
];

/**
 * Format a YYYY-MM-DD date string for display as DD/MM/YYYY.
 */
export function formatDateInputValue(dateInput) {
  if (!dateInput) return '';

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateInput);
  if (!match) return dateInput;

  return `${match[3]}/${match[2]}/${match[1]}`;
}

/**
 * Convert a valid DD/MM/YYYY date string to YYYY-MM-DD.
 */
export function parseDateInputValue(dateInput) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dateInput);
  if (!match) return '';

  const [, day, month, year] = match;
  const parsedDate = new Date(Number(year), Number(month) - 1, Number(day));
  if (
    parsedDate.getFullYear() !== Number(year) ||
    parsedDate.getMonth() !== Number(month) - 1 ||
    parsedDate.getDate() !== Number(day)
  ) {
    return '';
  }

  return `${year}-${month}-${day}`;
}

/**
 * Format date object or YYYY-MM-DD string to Indonesian format: "18 Agustus 2026"
 */
export function formatIndonesianDate(dateInput) {
  if (!dateInput) return '';
  
  let d;
  if (typeof dateInput === 'string') {
    // Check if format is YYYY-MM-DD
    const parts = dateInput.split('-');
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      d = new Date(year, month, day);
    } else {
      d = new Date(dateInput);
    }
  } else {
    d = new Date(dateInput);
  }

  if (isNaN(d.getTime())) return '';

  const day = d.getDate();
  const monthName = BULAN_INDONESIA[d.getMonth()];
  const year = d.getFullYear();

  return `${day} ${monthName} ${year}`;
}

/**
 * Returns today's date formatted as YYYY-MM-DD for HTML date inputs
 */
export function getTodayDateInputValue() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}
