/**
 * Pengatur tema terang / gelap.
 *
 * Alurnya:
 * 1. Cari pilihan terakhir pengguna di localStorage (kunci 'haka_theme').
 * 2. Kalau belum pernah memilih, ikuti pengaturan Windows/browser (terang atau gelap).
 * 3. Tulis hasilnya ke <html data-theme="light|dark">. CSS membaca atribut itu.
 * 4. Pasang tombol matahari/bulan di navbar; klik = ganti tema dan simpan pilihan.
 */

const STORAGE_KEY = 'haka_theme';

const SUN_ICON = `<svg class="icon-sun" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>`;
const MOON_ICON = `<svg class="icon-moon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;

function readSavedTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'light' || saved === 'dark' ? saved : null;
  } catch {
    return null; // localStorage bisa diblokir (mode privat, dll.)
  }
}

function systemTheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function getTheme() {
  return document.documentElement.dataset.theme || readSavedTheme() || systemTheme();
}

export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;

  const button = document.getElementById('btn-theme-toggle');
  if (button) {
    const next = theme === 'dark' ? 'terang' : 'gelap';
    button.title = `Ganti ke mode ${next}`;
    button.setAttribute('aria-label', `Ganti ke mode ${next}`);
    button.setAttribute('aria-pressed', String(theme === 'dark'));
  }
}

function saveTheme(theme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    /* tidak masalah: tema tetap berganti, hanya tidak diingat */
  }
}

function mountToggleButton() {
  const actions = document.querySelector('.nav-actions');
  if (!actions || document.getElementById('btn-theme-toggle')) return;

  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'btn-theme-toggle';
  button.className = 'theme-toggle';
  button.innerHTML = SUN_ICON + MOON_ICON;
  button.addEventListener('click', () => {
    const next = getTheme() === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    saveTheme(next);
  });

  const divider = document.createElement('span');
  divider.className = 'nav-divider';
  divider.setAttribute('aria-hidden', 'true');

  actions.prepend(button, divider);
}

export function initTheme() {
  applyTheme(readSavedTheme() || systemTheme());
  mountToggleButton();
  applyTheme(getTheme()); // perbarui teks tombol setelah terpasang

  // Kalau pengguna belum pernah memilih, ikuti perubahan tema sistem
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (!readSavedTheme()) applyTheme(e.matches ? 'dark' : 'light');
  });
}