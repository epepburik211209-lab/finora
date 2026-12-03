'use strict';
const MENU = [['dashboard','Dashboard'],['dompet','Dompet'],['pemasukan','Pemasukan'],['pengeluaran','Pengeluaran'],['tabungan','Tabungan'],['analisis','Analisis'],['advisor','Financial Advisor'],['investasi','Investasi & Trading'],['kalkulator','Kalkulator'],['riwayat','Riwayat'],['pengaturan','Pengaturan']];
const link = ([id, label]) => `<a href="#${id}" ${App.route === id ? 'class="on" aria-current="page"' : ''}>${icon(id)}<span>${label}</span></a>`;

App.render = () => {
  const s = App.state, title = MENU.find(m => m[0] === App.route)[1];
  document.documentElement.dataset.theme = s.settings.theme;
  document.title = `${title} - FINORA, Catatan Keuangan Pribadi`;
  $('#side').innerHTML = `<div class="brand">${LOGO}<div><b>FINORA</b><small>Manage Your Money, Own Your Future.</small></div></div><nav aria-label="Navigasi utama">${MENU.map(link).join('')}</nav>`;
  $('#bottom').innerHTML = [MENU[0], MENU[2], MENU[3], MENU[4]].map(link).join('') + `<button data-act="menu">${icon('menu')}<span>Menu</span></button>`;
  $('#top').innerHTML = `<div class="grow"><small>Halo, ${esc(s.profile.name)}</small><h1>${title}</h1></div><button class="btn ghost" data-act="hide" aria-label="${s.settings.hide ? 'Tampilkan nominal' : 'Sembunyikan nominal'}">${icon(s.settings.hide ? 'eyeoff' : 'eye')}</button><button class="btn ghost" data-act="theme" aria-label="Ganti tema">${icon('theme')}</button>`;
  const banner = App.corrupt ? '<div class="banner">Data tersimpan rusak. Restore backup di Pengaturan.</div>' : s.demo ? '<div class="banner"><span>Ini data contoh.</span><button class="btn sm" data-act="fresh">Pakai data sendiri</button></div>' : '';
  $('#view').innerHTML = banner + App.views[App.route]();
  document.querySelectorAll('[data-calc]').forEach(calc);
};
function go() {
  const r = location.hash.slice(1);
  App.route = MENU.some(m => m[0] === r) ? r : 'dashboard';
  App.ui.limit = 50; closeModal(); App.render(); scrollTo(0, 0);
}
const quiet = fn => { const n = fn(App.state); if (persist(n)) { App.state = n; App.render(); } };
A.hide = () => quiet(s => ({ ...s, settings: { ...s.settings, hide: !s.settings.hide } }));
A.theme = () => quiet(s => ({ ...s, settings: { ...s.settings, theme: s.settings.theme === 'dark' ? 'light' : 'dark' } }));
A.close = closeModal;
A.menu = () => { const d = $('#dlg'); d.innerHTML = `<div class="row between"><h3>Menu</h3><button class="btn ghost sm" data-act="close" aria-label="Tutup">✕</button></div><nav class="menugrid">${MENU.map(link).join('')}</nav>`; d.showModal(); };

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (b) { e.preventDefault(); App.actions[b.dataset.act](b.dataset.id, b); return; }
  if (e.target.closest('.menugrid a')) closeModal();
});
document.addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, h = App.forms[f.dataset.form];
  if (!h || f.dataset.busy) return;
  f.dataset.busy = '1';
  try { await h(Object.fromEntries(new FormData(f))); } finally { delete f.dataset.busy; }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.matches('[data-money]')) t.value = group(Math.min(digits(t.value), 1e13));
  const c = t.closest('[data-calc]'); if (c) calc(c);
  if (t.closest('[data-filters]')) { App.ui.filter[t.name] = t.value; App.ui.limit = 50; $('#results').innerHTML = results(); }
});
document.addEventListener('change', e => { if (e.target.matches('[data-restore]') && e.target.files[0]) restore(e.target.files[0]); });
window.addEventListener('hashchange', go);
window.addEventListener('storage', e => { if (e.key === F.KEY && e.newValue) { try { App.state = F.parseBackup(e.newValue); closeModal(); App.render(); } catch (x) {} } });

(function boot() {
  let raw = null;
  try { raw = localStorage.getItem(F.KEY); } catch (e) {}
  if (raw) {
    try { App.state = F.parseBackup(raw); }
    catch (e) { App.corrupt = true; App.state = F.empty(); try { localStorage.setItem(F.KEY + ':rusak', raw); } catch (x) {} }
  } else { App.state = F.sample(); persist(App.state); }
  go();
})();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
