'use strict';
const App = { state: null, route: 'dashboard', views: {}, actions: {}, forms: {}, ui: { filter: {}, period: 'month' }, corrupt: false };
const $ = (q, el = document) => el.querySelector(q);
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));

function money(n, force) {
  const s = App.state.settings;
  if (s.hide && !force) return '••••••';
  if (s.currency === 'IDR') return (n < 0 ? '-' : '') + 'Rp' + Math.abs(Math.round(n)).toLocaleString('id-ID');
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: s.currency, maximumFractionDigits: 0 }).format(n);
}
const digits = v => Number(String(v).replace(/\D/g, '') || 0);
const group = n => n ? Number(n).toLocaleString('id-ID') : '';
const dateText = d => new Date(d + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

const paths = {
  dashboard:'M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z', dompet:'M3 7h18v13H3zM3 7l13-4v4M16 13h5',
  pemasukan:'M12 4v14M6 12l6 6 6-6M4 21h16', pengeluaran:'M12 20V6M6 12l6-6 6 6M4 3h16',
  tabungan:'M12 3a9 9 0 100 18 9 9 0 000-18zM12 8a4 4 0 100 8 4 4 0 000-8z', analisis:'M4 20V10M10 20V4M16 20v-7M22 20H2',
  advisor:'M9 18h6M10 22h4M12 2a7 7 0 00-4 13h8a7 7 0 00-4-13z', investasi:'M3 17l6-6 4 4 8-9M15 6h6v6',
  kalkulator:'M5 3h14v18H5zM8 7h8M8 12h1M12 12h1M16 12v5M8 16h1M12 16h1', riwayat:'M12 7v5l4 2M12 3a9 9 0 11-9 9M3 4v6h6',
  pengaturan:'M4 6h16M4 12h16M4 18h16M9 4v4M15 10v4M8 16v4', menu:'M4 6h16M4 12h16M4 18h16',
  eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z', eyeoff:'M3 3l18 18M2 12s4-7 10-7c2 0 4 1 5 2M22 12s-4 7-10 7c-2 0-4-1-5-2',
  theme:'M20 15A9 9 0 019 4a9 9 0 1011 11z', edit:'M4 20h4L20 8l-4-4L4 16zM14 6l4 4', trash:'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14'
};
const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[n]}"/></svg>`;
const LOGO = '<svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#18c964"/><path d="M10 25V7h13v4h-9v4h7v4h-7v6z" fill="#07110b"/></svg>';

function toast(msg, bad) {
  const t = $('#toast'); t.textContent = msg; t.className = 'show' + (bad ? ' bad' : '');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.className = '', 3000);
}
function persist(s) {
  try { localStorage.setItem(F.KEY, JSON.stringify(s)); return true; }
  catch (e) { toast('Gagal menyimpan. Penyimpanan penuh atau diblokir.', true); return false; }
}
function ask(message, okText = 'Lanjut') {
  return new Promise(res => {
    const d = document.createElement('dialog'); d.className = 'confirm';
    d.innerHTML = `<h3>Konfirmasi</h3><p>${esc(message)}</p><div class="row end"><button class="btn ghost" value="0">Batal</button><button class="btn" value="1">${esc(okText)}</button></div>`;
    let ok = false;
    d.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { ok = b.value === '1'; d.close(); } });
    d.addEventListener('close', () => { d.remove(); res(ok); });
    document.body.append(d); d.showModal();
  });
}
/* Satu pintu untuk semua perubahan data. */
async function commit(fn, msg) {
  if (App.busy) return false;
  App.busy = true;
  try {
    const next = fn(App.state), neg = F.newNegatives(App.state, next);
    if (neg.length && !await ask('Saldo jadi minus: ' + neg.map(n => `${n.name} ${money(n.value, true)}`).join(', ') + '. Tetap simpan?', 'Tetap simpan')) return false;
    if (!persist(next)) return false;
    App.state = next; App.render(); if (msg) toast(msg); return true;
  } catch (e) { toast(e.message, true); return false; }
  finally { App.busy = false; }
}
function modal(title, form, body, submit = 'Simpan') {
  const d = $('#dlg');
  d.innerHTML = `<form data-form="${form}" novalidate><div class="row between"><h3>${esc(title)}</h3><button type="button" class="btn ghost sm" data-act="close" aria-label="Tutup">✕</button></div>${body}<button class="btn wide">${submit}</button></form>`;
  if (!d.open) d.showModal();
}
const closeModal = () => $('#dlg').open && $('#dlg').close();
const opts = (list, sel) => list.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}"${v === sel ? ' selected' : ''}>${esc(l)}</option>`; }).join('');
const walletOpts = sel => opts(App.state.wallets.map(w => [w.id, w.name]), sel);
const field = (label, html) => `<label class="field"><span>${label}</span>${html}</label>`;
const moneyInput = (name, val = 0, extra = '') => `<input name="${name}" inputmode="numeric" autocomplete="off" data-money value="${group(val)}" placeholder="0" ${extra}>`;
const card = (title, body, cls = '') => `<section class="card ${cls}">${title ? `<h2>${title}</h2>` : ''}${body}</section>`;
const stat = (label, value, cls = '') => `<div class="card stat ${cls}"><span>${label}</span><strong>${value}</strong></div>`;
const bar = (p, cls = '') => `<div class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, p))}%"></i></div>`;
const none = t => `<p class="muted empty">${t}</p>`;

function barChart(data) {
  const max = Math.max(1, ...data.flatMap(d => [d.in, d.out])), W = 600, H = 190, g = W / data.length;
  const h = v => v / max * (H - 10);
  return `<svg class="chart" viewBox="0 0 ${W} ${H + 24}" role="img" aria-label="Grafik pemasukan dan pengeluaran">${[.25,.5,.75,1].map(k => `<line x1="0" x2="${W}" y1="${H - h(max*k)}" y2="${H - h(max*k)}"/>`).join('')}${data.map((d, i) => {
    const w = Math.min(26, g / 3), x = i * g + g / 2;
    return `<rect class="in" x="${x - w - 2}" y="${H - h(d.in)}" width="${w}" height="${h(d.in)}" rx="4"><title>${d.label} masuk ${money(d.in)}</title></rect><rect class="out" x="${x + 2}" y="${H - h(d.out)}" width="${w}" height="${h(d.out)}" rx="4"><title>${d.label} keluar ${money(d.out)}</title></rect><text x="${x}" y="${H + 18}">${d.label}</text>`;
  }).join('')}</svg><div class="legend"><span class="in">Pemasukan</span><span class="out">Pengeluaran</span></div>`;
}
function months(n = 6) {
  const now = new Date();
  return Array.from({ length: n }, (_, k) => {
    const i = n - 1 - k, r = F.monthRange(i), l = F.inRange(App.state.tx, ...r);
    return { label: new Date(now.getFullYear(), now.getMonth() - i, 1).toLocaleDateString('id-ID', { month: 'short' }), in: F.sum(l, 'in'), out: F.sum(l, 'out') };
  });
}
function txList(list, actions) {
  if (!list.length) return none('Belum ada transaksi.');
  const w = Object.fromEntries(App.state.wallets.map(x => [x.id, x.name]));
  return `<ul class="list">${list.map(t => `<li><span class="dot ${t.type}">${icon(t.type === 'in' ? 'pemasukan' : 'pengeluaran')}</span><div class="grow"><b>${esc(t.category)}</b><small>${dateText(t.date)} · ${esc(w[t.walletId] || '-')}${t.note ? ' · ' + esc(t.note) : ''}</small></div><strong class="amt ${t.type}">${t.type === 'in' ? '+' : '-'}${money(t.amount)}</strong>${actions ? `<span class="acts"><button class="btn ghost sm" data-act="editTx" data-id="${t.id}" aria-label="Edit">${icon('edit')}</button><button class="btn ghost sm" data-act="delTx" data-id="${t.id}" aria-label="Hapus">${icon('trash')}</button></span>` : ''}</li>`).join('')}</ul>`;
}
const sorted = l => [...l].sort((a, b) => b.date.localeCompare(a.date) || b.created - a.created);
