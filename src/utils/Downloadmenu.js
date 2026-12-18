/**
 * Tombol "Unduh" dengan menu pilihan:
 *   - Format  : PDF atau PNG
 *   - Halaman : Semua | Halaman ini | Kustom (ketik rentang, mis. 1-2, 4)
 *
 * Menu dipasang lewat JavaScript menggantikan dua tombol lama
 * (#btn-export-pdf dan #btn-export-image), jadi index.html tidak perlu diubah.
 */
import { getSheets, exportPagesToPdf, exportPagesToPng } from './exportPages.js';

const DOWNLOAD_ICON = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>';
const CHEVRON_ICON = '<svg class="download-chevron" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

/**
 * Ubah teks rentang jadi daftar nomor halaman.
 *   "1-2, 4"  → [1, 2, 4]      (tanda hubung biasa, – dan — juga diterima)
 * Mengembalikan { numbers, error }. Nomor dihitung mulai dari 1.
 */
export function parsePageRange(text, total) {
  const cleaned = String(text || '').replace(/[–—−]/g, '-').trim();
  if (!cleaned) return { numbers: [], error: '' };

  const numbers = new Set();
  for (const part of cleaned.split(/[,;\s]+/).filter(Boolean)) {
    const match = part.match(/^(\d+)(?:-(\d+))?$/);
    if (!match) return { numbers: [], error: `"${part}" bukan nomor halaman. Contoh: 1-2, 4` };

    const from = Number(match[1]);
    const to = match[2] === undefined ? from : Number(match[2]);
    if (from < 1 || to < 1 || from > total || to > total) {
      return { numbers: [], error: `Halaman hanya 1 sampai ${total}.` };
    }
    if (from > to) return { numbers: [], error: `Rentang "${part}" terbalik. Tulis dari kecil ke besar.` };
    for (let n = from; n <= to; n++) numbers.add(n);
  }
  return { numbers: Array.from(numbers).sort((a, b) => a - b), error: '' };
}

// [1, 2, 4] → "1–2, 4"
function describeNumbers(numbers) {
  const parts = [];
  let start = null;
  let prev = null;
  for (const n of numbers) {
    if (start === null) { start = prev = n; continue; }
    if (n === prev + 1) { prev = n; continue; }
    parts.push(start === prev ? `${start}` : `${start}–${prev}`);
    start = prev = n;
  }
  if (start !== null) parts.push(start === prev ? `${start}` : `${start}–${prev}`);
  return parts.join(', ');
}

// Bersihkan teks nama file: buang karakter terlarang di Windows, rapikan spasi,
// dan hapus ekstensi .pdf/.png bila user mengetiknya sendiri.
function cleanFilename(text) {
  return String(text || '')
    .replace(/\.(pdf|png)$/i, '')
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/ ?_ ?/g, '_')
    .replace(/^[\s.]+|[\s.]+$/g, '')
    .slice(0, 150);
}

// Jendela "Simpan sebagai": nama sudah terisi sesuai format, user boleh mengeditnya
// sebelum file diunduh. Mengembalikan nama (tanpa ekstensi) atau null kalau dibatalkan.
function askFilename({ defaultName, ext, pageCount }) {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'rename-overlay';
    overlay.innerHTML = `
      <div class="rename-dialog" role="dialog" aria-modal="true" aria-labelledby="rename-title">
        <h2 class="rename-title" id="rename-title">Simpan sebagai</h2>
        <p class="rename-sub">Ubah nama file jika perlu, lalu tekan Unduh.</p>
        <div class="download-filename">
          <input type="text" class="form-input" id="rename-input" autocomplete="off" spellcheck="false" maxlength="150" aria-label="Nama file" />
          <span class="download-ext">.${ext}</span>
        </div>
        <p class="download-hint" id="rename-hint">${pageCount > 1 && ext === 'png' ? 'Tiap halaman diberi tambahan _Hal_1, _Hal_2, dst. di belakang nama.' : 'Format otomatis: Reimbursement-Nama_Nama Kegiatan_Tanggal.'}</p>
        <div class="rename-actions">
          <button type="button" class="btn btn-outline" id="rename-cancel">Batal</button>
          <button type="button" class="btn btn-primary" id="rename-ok">Unduh</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);

    const input = overlay.querySelector('#rename-input');
    input.value = cleanFilename(defaultName);
    input.focus();
    input.select();

    const finish = (value) => {
      document.removeEventListener('keydown', onKey, true);
      overlay.remove();
      resolve(value);
    };
    const confirm = () => {
      const name = cleanFilename(input.value);
      if (!name) { input.classList.add('is-invalid'); input.focus(); return; }
      finish(name);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); finish(null); }
      else if (e.key === 'Enter') { e.preventDefault(); confirm(); }
    };
    document.addEventListener('keydown', onKey, true);
    input.addEventListener('input', () => input.classList.remove('is-invalid'));
    overlay.querySelector('#rename-ok').addEventListener('click', confirm);
    overlay.querySelector('#rename-cancel').addEventListener('click', () => finish(null));
    overlay.addEventListener('pointerdown', (e) => { if (e.target === overlay) finish(null); });
  });
}

export function initDownloadMenu({ validate, getFilename, getDefaultName, getActiveSheetIndex }) {
  const actions = document.querySelector('.nav-actions');
  if (!actions || document.getElementById('btn-download')) return;

  const root = document.createElement('div');
  root.className = 'download-menu';
  root.innerHTML = `
    <button type="button" class="btn btn-primary" id="btn-download"
            aria-haspopup="dialog" aria-expanded="false" aria-controls="download-panel"
            title="Unduh dokumen sebagai PDF atau PNG">
      ${DOWNLOAD_ICON}
      <span>Unduh</span>
      ${CHEVRON_ICON}
    </button>

    <div class="download-panel" id="download-panel" role="dialog" aria-label="Pengaturan unduhan" hidden>
      <fieldset class="download-section">
        <legend>Format</legend>
        <div class="download-segmented download-segmented-2">
          <label><input type="radio" name="download-format" value="pdf" checked /><span>PDF</span></label>
          <label><input type="radio" name="download-format" value="png" /><span>PNG</span></label>
        </div>
      </fieldset>

      <fieldset class="download-section">
        <legend>Pilih halaman</legend>
        <div class="download-segmented download-segmented-3">
          <label><input type="radio" name="download-scope" value="all" checked /><span>Semua</span></label>
          <label><input type="radio" name="download-scope" value="current" /><span id="download-current-label">Halaman ini</span></label>
          <label><input type="radio" name="download-scope" value="custom" /><span>Kustom</span></label>
        </div>

        <div class="download-custom" id="download-custom" hidden>
          <input type="text" id="download-range" class="form-input" placeholder="Contoh: 1-2, 4"
                 inputmode="numeric" autocomplete="off" aria-label="Nomor halaman yang diunduh" aria-describedby="download-hint" />
          <button type="button" class="btn btn-outline" id="download-select-all">Pilih semua</button>
        </div>

        <p class="download-hint" id="download-hint" aria-live="polite"></p>
      </fieldset>

      <button type="button" class="btn btn-primary btn-full" id="btn-download-run">Unduh PDF</button>
    </div>
  `;

  // Gantikan dua tombol lama
  const oldPdf = document.getElementById('btn-export-pdf');
  const oldPng = document.getElementById('btn-export-image');
  oldPng?.remove();
  if (oldPdf) oldPdf.replaceWith(root);
  else actions.append(root);

  const trigger = root.querySelector('#btn-download');
  const panel = root.querySelector('#download-panel');
  const customRow = root.querySelector('#download-custom');
  const rangeInput = root.querySelector('#download-range');
  const selectAllButton = root.querySelector('#download-select-all');
  const currentLabel = root.querySelector('#download-current-label');
  const hint = root.querySelector('#download-hint');
  const runButton = root.querySelector('#btn-download-run');
  let busy = false;

  const format = () => root.querySelector('input[name="download-format"]:checked').value;
  const scope = () => root.querySelector('input[name="download-scope"]:checked').value;

  // Hasil pilihan saat ini: nomor halaman (mulai 1) + pesan kesalahan bila ada
  function currentSelection() {
    const total = getSheets().length;
    if (total === 0) return { numbers: [], error: 'Belum ada halaman untuk diunduh.' };

    if (scope() === 'all') {
      return { numbers: Array.from({ length: total }, (_, i) => i + 1), error: '' };
    }
    if (scope() === 'current') {
      const active = Math.min(Math.max(getActiveSheetIndex?.() ?? 0, 0), total - 1);
      return { numbers: [active + 1], error: '' };
    }
    return parsePageRange(rangeInput.value, total);
  }

  function refresh() {
    const total = getSheets().length;
    const { numbers, error } = currentSelection();
    const active = Math.min(Math.max(getActiveSheetIndex?.() ?? 0, 0), Math.max(total - 1, 0));
    currentLabel.textContent = `Halaman ini (${active + 1})`;
    customRow.hidden = scope() !== 'custom';

    const isPdf = format() === 'pdf';
    const count = numbers.length;

    rangeInput.classList.toggle('is-invalid', Boolean(error));
    hint.classList.toggle('is-error', Boolean(error));

    if (error) hint.textContent = error;
    else if (count === 0) hint.textContent = `Ketik nomor halaman (1 sampai ${total}). Contoh: 1-2, 4`;
    else if (isPdf) hint.textContent = `Hal. ${describeNumbers(numbers)}: digabung menjadi satu file PDF.`;
    else hint.textContent = count > 1
      ? `Hal. ${describeNumbers(numbers)}: tiap halaman diunduh sebagai satu PNG (${count} file). Browser mungkin meminta izin mengunduh beberapa file.`
      : `Hal. ${describeNumbers(numbers)}: diunduh sebagai gambar PNG.`;

    runButton.textContent = busy ? 'Menyiapkan…' : `Unduh ${isPdf ? 'PDF' : 'PNG'}${count ? ` (${count} halaman)` : ''}`;
    runButton.disabled = busy || count === 0 || Boolean(error);
  }

  function openPanel() {
    panel.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    refresh();
  }

  function closePanel({ returnFocus = false } = {}) {
    panel.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    if (returnFocus) trigger.focus();
  }

  trigger.addEventListener('click', () => (panel.hidden ? openPanel() : closePanel()));

  document.addEventListener('pointerdown', (e) => {
    if (!panel.hidden && !root.contains(e.target)) closePanel();
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden) closePanel({ returnFocus: true });
  });

  root.querySelectorAll('input[name="download-format"]').forEach(radio => radio.addEventListener('change', refresh));

  root.querySelectorAll('input[name="download-scope"]').forEach(radio => {
    radio.addEventListener('change', () => {
      refresh();
      if (scope() === 'custom') rangeInput.focus();
    });
  });

  rangeInput.addEventListener('input', refresh);

  selectAllButton.addEventListener('click', () => {
    const total = getSheets().length;
    rangeInput.value = total > 1 ? `1–${total}` : '1';
    refresh();
    rangeInput.focus();
  });

  runButton.addEventListener('click', async () => {
    const { numbers, error } = currentSelection();
    if (busy || error || numbers.length === 0) return;

    // Aturan yang sama seperti sebelumnya: belum lengkap = tidak bisa unduh
    const missing = validate();
    if (missing.length) {
      alert(`Belum bisa mengunduh. Lengkapi bagian berikut terlebih dahulu:\n\n${missing.map(item => `• ${item}`).join('\n')}`);
      return;
    }

    // Tanya nama file dulu (terisi otomatis, bisa diedit); Batal = tidak jadi unduh
    const chosen = await askFilename({
      defaultName: getDefaultName ? getDefaultName() : '',
      ext: format(),
      pageCount: numbers.length
    });
    if (!chosen) return;

    const indexes = numbers.map(n => n - 1);
    busy = true;
    refresh();

    try {
      if (format() === 'pdf') {
        await exportPagesToPdf(indexes, `${chosen}.pdf`, (done, total) => {
          runButton.textContent = `Menyusun halaman ${done} dari ${total}…`;
        });
      } else {
        const baseName = `${chosen}.png`;
        await exportPagesToPng(
          indexes,
          (pageNumber) => baseName.replace(/\.png$/i, `_Hal_${pageNumber}.png`),
          (done, total) => { runButton.textContent = `Menyimpan ${done} dari ${total}…`; }
        );
      }
      closePanel();
    } catch (err) {
      alert('Gagal membuat file: ' + err.message);
    } finally {
      busy = false;
      refresh();
    }
  });
}