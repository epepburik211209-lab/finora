'use strict';
const V = App.views, A = App.actions, Fm = App.forms;

V.dashboard = () => {
  const s = App.state, m = F.inRange(s.tx, ...F.monthRange()), i = F.sum(m, 'in'), o = F.sum(m, 'out'), p = F.usage(i, o);
  const status = !m.length ? 'Belum ada transaksi bulan ini.' : o > i ? `Defisit ${money(o - i)} bulan ini.` : p > 80 ? `Mepet. Sisa ${money(i - o)}.` : `Aman. Surplus ${money(i - o)}.`;
  const top = F.byCategory(m)[0];
  return `<div class="hero card"><span>Total saldo</span><strong>${money(F.total(s))}</strong><div class="row"><a class="btn" href="#pemasukan">+ Pemasukan</a><a class="btn ghost" href="#pengeluaran">- Pengeluaran</a></div></div>
  <div class="grid three">${stat('Pemasukan bulan ini', money(i), 'in')}${stat('Pengeluaran bulan ini', money(o), 'out')}${stat('Total ditabung', money(F.saved(s)))}</div>
  <div class="grid two">${card('Arus kas 6 bulan', barChart(months()))}
  ${card('Kondisi keuangan', `<p>${status}</p><div class="row between"><span class="muted">Pemakaian pemasukan</span><b>${p === null ? 'Tanpa pemasukan' : p + '%'}</b></div>${bar(p === null ? 100 : p, p === null || p > 80 ? 'bad' : '')}<p class="muted">${top ? `Pengeluaran terbesar: ${esc(top[0])} ${money(top[1])}` : ''}</p><a class="link" href="#advisor">Lihat saran</a>`)}</div>
  ${card('Transaksi terbaru', txList(sorted(s.tx).slice(0, 6)) + '<a class="link" href="#riwayat">Semua riwayat</a>')}`;
};

V.dompet = () => {
  const s = App.state, b = F.balances(s);
  return `<div class="row between"><p class="muted">Total ${money(F.total(s))}</p><button class="btn" data-act="wallet">+ Dompet</button></div>
  <div class="grid three">${s.wallets.map(w => `<article class="card wallet"><small>${esc(w.type)}</small><h3>${esc(w.name)}</h3><strong class="${b[w.id] < 0 ? 'out' : ''}">${money(b[w.id])}</strong><small>Saldo awal ${money(w.initial)}</small><div class="row"><button class="btn ghost sm" data-act="wallet" data-id="${w.id}">Ubah</button><button class="btn ghost sm" data-act="delWallet" data-id="${w.id}">Hapus</button></div></article>`).join('') || none('Tambah dompet dulu.')}</div>`;
};
const TYPES = ['Uang tunai','DANA','GoPay','OVO','ShopeePay','Rekening bank','Dompet lainnya'];
A.wallet = id => {
  const w = App.state.wallets.find(x => x.id === id) || { id: F.uid(), name: '', type: 'Uang tunai', initial: 0 };
  modal(id ? 'Ubah dompet' : 'Dompet baru', 'wallet', `<input type="hidden" name="id" value="${w.id}">${field('Jenis', `<select name="type">${opts(TYPES, w.type)}</select>`)}${field('Nama', `<input name="name" maxlength="40" value="${esc(w.name)}" placeholder="Nama dompet">`)}${field('Saldo awal', moneyInput('initial', w.initial))}`);
};
Fm.wallet = async d => { if (await commit(s => F.ops.saveWallet(s, { ...d, name: d.name || d.type, initial: digits(d.initial) }), 'Dompet disimpan')) closeModal(); };
A.delWallet = id => {
  const w = App.state.wallets.find(x => x.id === id), others = App.state.wallets.filter(x => x.id !== id);
  modal('Hapus ' + w.name, 'delWallet', `<input type="hidden" name="id" value="${id}">${field('Riwayat dan saldo dompet ini', `<select name="to">${opts(others.map(x => [x.id, 'Pindahkan ke ' + x.name]).concat([['', 'Hapus beserta transaksinya']]))}</select>`)}`, 'Hapus dompet');
};
Fm.delWallet = async d => { if (await ask('Hapus dompet ini?', 'Hapus') && await commit(s => F.ops.delWallet(s, d.id, d.to), 'Dompet dihapus')) closeModal(); };

const QUICK = [5000, 10000, 20000, 50000, 100000];
function txFields(t) {
  return `<input type="hidden" name="id" value="${t.id}"><input type="hidden" name="type" value="${t.type}">
  ${field('Nominal', moneyInput('amount', t.amount, 'class="big"'))}
  <div class="chips">${QUICK.map(q => `<button type="button" class="chip" data-act="quick" data-id="${q}">${money(q, true)}</button>`).join('')}</div>
  <div class="grid two tight">${field('Kategori', `<select name="category">${opts(App.state.categories[t.type], t.category)}</select>`)}${field(t.type === 'in' ? 'Dompet tujuan' : 'Dompet sumber', `<select name="walletId">${walletOpts(t.walletId)}</select>`)}${field('Tanggal', `<input type="date" name="date" value="${t.date}">`)}${field('Keterangan', `<input name="note" maxlength="200" value="${esc(t.note)}" placeholder="Opsional">`)}</div>`;
}
const blank = type => ({ id: F.uid(), type, amount: 0, category: App.state.categories[type][0], walletId: (App.state.wallets[0] || {}).id, date: F.today(), note: '' });
function txPage(type) {
  if (!App.state.wallets.length) return card('', '<p>Buat dompet dulu.</p><a class="btn" href="#dompet">Ke Dompet</a>');
  const list = sorted(App.state.tx.filter(t => t.type === type));
  const m = F.sum(F.inRange(list, ...F.monthRange()), type);
  return `<div class="grid two">${card(type === 'in' ? 'Catat pemasukan' : 'Catat pengeluaran', `<form data-form="tx" novalidate>${txFields(blank(type))}<button class="btn wide">Simpan</button></form>`)}${card(`Bulan ini: ${money(m)}`, txList(list.slice(0, 10), true))}</div>`;
}
V.pemasukan = () => txPage('in');
V.pengeluaran = () => txPage('out');
A.quick = (v, el) => { el.closest('form').querySelector('[name=amount]').value = group(+v); };
/* ID dibuat saat form tampil, jadi submit dobel tidak menghasilkan catatan ganda. */
Fm.tx = async d => { if (await commit(s => F.ops.saveTx(s, { ...d, amount: digits(d.amount) }), 'Transaksi disimpan')) closeModal(); };
A.editTx = id => { const t = App.state.tx.find(x => x.id === id); modal('Edit transaksi', 'tx', txFields(t)); };
A.delTx = async id => { if (await ask('Hapus transaksi ini? Saldo dihitung ulang.', 'Hapus')) commit(s => F.ops.delTx(s, id), 'Transaksi dihapus'); };

V.tabungan = () => {
  const s = App.state, w = Object.fromEntries(s.wallets.map(x => [x.id, x.name]));
  const hist = [...s.moves].sort((a, b) => b.created - a.created).slice(0, 15);
  return `<div class="row between"><p class="muted">Total tabungan ${money(F.saved(s))}</p><button class="btn" data-act="goal">+ Target</button></div>
  <div class="grid two">${s.goals.map(g => { const h = F.saved(s, g.id), p = Math.floor(h / g.target * 100); return `<article class="card"><div class="row between"><h3>${esc(g.name)}</h3><b class="in">${p}%</b></div><strong class="num">${money(h)}</strong><small>dari ${money(g.target)}</small>${bar(p)}<p class="muted">Rutin ${money(g.routine)}/bulan. Estimasi: ${F.eta(g.target, h, g.routine).text}</p><div class="row"><button class="btn sm" data-act="add" data-id="${g.id}">Tambah</button><button class="btn ghost sm" data-act="take" data-id="${g.id}">Kurangi</button><button class="btn ghost sm" data-act="goal" data-id="${g.id}">Ubah</button><button class="btn ghost sm" data-act="delGoal" data-id="${g.id}">Hapus</button></div></article>`; }).join('') || none('Belum ada target.')}</div>
  ${card('Mutasi tabungan', hist.length ? `<ul class="list">${hist.map(m => `<li><div class="grow"><b>${esc((s.goals.find(g => g.id === m.goalId) || {}).name || '-')}</b><small>${dateText(m.date)} · ${esc(w[m.walletId] || 'Tanpa dompet')}</small></div><strong class="amt ${m.amount > 0 ? 'in' : 'out'}">${m.amount > 0 ? '+' : ''}${money(m.amount)}</strong><button class="btn ghost sm" data-act="delMove" data-id="${m.id}" aria-label="Batalkan">${icon('trash')}</button></li>`).join('')}</ul>` : none('Kosong.'))}`;
};
A.goal = id => {
  const g = App.state.goals.find(x => x.id === id) || { id: F.uid(), name: '', target: 0, routine: 0 };
  modal(id ? 'Ubah target' : 'Target baru', 'goal', `<input type="hidden" name="id" value="${g.id}">${field('Nama target', `<input name="name" list="ideas" value="${esc(g.name)}" maxlength="60"><datalist id="ideas">${opts(['Membeli HP','Membeli motor','Dana darurat','Kebutuhan sekolah','Tabungan pribadi'])}</datalist>`)}${field('Nominal target', moneyInput('target', g.target))}${field('Tabungan rutin per bulan', moneyInput('routine', g.routine))}`);
};
Fm.goal = async d => { if (await commit(s => F.ops.saveGoal(s, { ...d, target: digits(d.target), routine: digits(d.routine) }), 'Target disimpan')) closeModal(); };
function moveForm(goalId, dir) {
  modal(dir === 'ambil' ? 'Kurangi tabungan' : 'Tambah tabungan', 'move', `<input type="hidden" name="id" value="${F.uid()}"><input type="hidden" name="goalId" value="${goalId}"><input type="hidden" name="dir" value="${dir}">${field('Nominal', moneyInput('amount'))}${field(dir === 'ambil' ? 'Kembalikan ke dompet' : 'Ambil dari dompet', `<select name="walletId">${walletOpts()}<option value="">Tanpa dompet (uang di luar catatan)</option></select>`)}`);
}
A.add = id => moveForm(id, 'tambah');
A.take = id => moveForm(id, 'ambil');
Fm.move = async d => { if (await commit(s => F.ops.move(s, { ...d, amount: digits(d.amount) }), 'Tabungan diperbarui')) closeModal(); };
A.delGoal = async id => { if (await ask('Hapus target ini? Dana dari dompet dikembalikan ke dompetnya.', 'Hapus')) commit(s => F.ops.delGoal(s, id), 'Target dihapus'); };
A.delMove = async id => { if (await ask('Batalkan mutasi ini?', 'Batalkan')) commit(s => F.ops.delMove(s, id), 'Mutasi dibatalkan'); };

V.analisis = () => {
  const s = App.state, k = App.ui.period, r = F.periodRange(k), l = F.inRange(s.tx, ...r), i = F.sum(l, 'in'), o = F.sum(l, 'out');
  const cats = F.byCategory(l), ms = months(), cur = ms[5].out, prev = ms[4].out;
  let data;
  if (k === 'week') data = ['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map((label, n) => { const d = new Date(r[0] + 'T00:00:00'); d.setDate(d.getDate() + n); const x = F.inRange(l, F.iso(d), F.iso(d)); return { label, in: F.sum(x, 'in'), out: F.sum(x, 'out') }; });
  else if (k === 'month') data = [[1,7],[8,14],[15,21],[22,31]].map(([a,b]) => { const x = l.filter(t => +t.date.slice(8) >= a && +t.date.slice(8) <= b); return { label: `${a}-${b}`, in: F.sum(x, 'in'), out: F.sum(x, 'out') }; });
  else data = Array.from({ length: 12 }, (_, n) => { const x = l.filter(t => +t.date.slice(5,7) === n + 1); return { label: new Date(2000, n).toLocaleDateString('id-ID', { month: 'short' }), in: F.sum(x, 'in'), out: F.sum(x, 'out') }; });
  const p = F.usage(i, o);
  const habit = !l.length ? 'Belum ada data di periode ini.' : !i ? 'Ada pengeluaran tanpa pemasukan di periode ini.' : p > 100 ? 'Boros: pengeluaran lewat pemasukan.' : p > 80 ? 'Rawan: lebih dari 80% pemasukan habis.' : 'Sehat: sisa minimal 20% dari pemasukan.';
  const tips = cats.slice(0, 3).map(([c, v]) => `<li><div class="grow">Pangkas ${esc(c)} 15%</div><strong class="in">${money(Math.round(v * .15))}</strong></li>`).join('');
  return `<div class="chips">${[['week','Mingguan'],['month','Bulanan'],['year','Tahunan']].map(([v, t]) => `<button class="chip ${k === v ? 'on' : ''}" data-act="period" data-id="${v}">${t}</button>`).join('')}</div>
  <p class="muted">${dateText(r[0])} sampai ${dateText(r[1])}</p>
  <div class="grid three">${stat('Pemasukan', money(i), 'in')}${stat('Pengeluaran', money(o), 'out')}${stat('Selisih (tersimpan)', money(i - o))}</div>
  ${card('Grafik periode', barChart(data))}
  <div class="grid two">${card('Pengeluaran per kategori', cats.map(([c, v]) => `<div class="cat"><div class="row between"><span>${esc(c)}</span><b>${money(v)} · ${Math.round(v / o * 100)}%</b></div>${bar(v / o * 100)}</div>`).join('') || none('Kosong.'))}
  ${card('Evaluasi', `<p>${habit}</p><p>Kategori terbesar: <b>${cats[0] ? esc(cats[0][0]) : '-'}</b></p><p>Total di tabungan: <b>${money(F.saved(s))}</b></p><p>Selisih semua waktu: <b>${money(F.sum(s.tx, 'in') - F.sum(s.tx, 'out'))}</b></p>${tips ? `<h3>Potensi hemat</h3><ul class="list">${tips}</ul>` : ''}`)}</div>
  ${card('Perbandingan antarbulan', `<p>${prev ? `Bulan ini ${cur >= prev ? 'naik' : 'turun'} ${Math.abs(Math.round((cur - prev) / prev * 100))}% dari bulan lalu.` : 'Bulan lalu belum ada pengeluaran.'}</p><ul class="list">${[...ms].reverse().map(m => `<li><div class="grow">${m.label}</div><strong>${money(m.out)}</strong></li>`).join('')}</ul>`)}`;
};
A.period = v => { App.ui.period = v; App.render(); };

V.advisor = () => `<p class="muted">Dihitung otomatis dari catatanmu dengan aturan sederhana.</p><div class="grid two">${F.advice(App.state, n => money(n)).map(a => `<article class="card tip ${a.level}"><h3>${esc(a.title)}</h3><p>${esc(a.body)}</p></article>`).join('')}</div>`;

function filtered() {
  const f = App.ui.filter, q = (f.q || '').toLowerCase(), w = Object.fromEntries(App.state.wallets.map(x => [x.id, x.name]));
  return sorted(App.state.tx.filter(t => (!f.from || t.date >= f.from) && (!f.to || t.date <= f.to) && (!f.type || t.type === f.type) && (!f.cat || t.category === f.cat) && (!f.wallet || t.walletId === f.wallet) && (!q || `${t.note} ${t.category} ${w[t.walletId]} ${t.amount}`.toLowerCase().includes(q))));
}
function results() {
  const l = filtered(), lim = App.ui.limit || 50;
  return `<p class="muted">${l.length} transaksi · masuk ${money(F.sum(l, 'in'))} · keluar ${money(F.sum(l, 'out'))}</p>${txList(l.slice(0, lim), true)}${l.length > lim ? '<button class="btn ghost wide" data-act="more">Tampilkan lagi</button>' : ''}`;
}
V.riwayat = () => {
  const f = App.ui.filter, c = App.state.categories, all = t => [['', t]];
  return card('', `<div class="filters" data-filters>${field('Cari', `<input name="q" type="search" value="${esc(f.q || '')}" placeholder="Catatan, kategori, nominal">`)}${field('Dari', `<input type="date" name="from" value="${f.from || ''}">`)}${field('Sampai', `<input type="date" name="to" value="${f.to || ''}">`)}${field('Jenis', `<select name="type">${opts(all('Semua').concat([['in','Pemasukan'],['out','Pengeluaran']]), f.type || '')}</select>`)}${field('Kategori', `<select name="cat">${opts(all('Semua').concat([...new Set(c.in.concat(c.out))].map(x => [x, x])), f.cat || '')}</select>`)}${field('Dompet', `<select name="wallet">${opts(all('Semua').concat(App.state.wallets.map(w => [w.id, w.name])), f.wallet || '')}</select>`)}</div><div class="row"><button class="btn ghost" data-act="reset">Reset filter</button><button class="btn" data-act="csv">Export CSV</button></div>`) + card('', `<div id="results">${results()}</div>`);
};
A.more = () => { App.ui.limit = (App.ui.limit || 50) + 50; App.render(); };
A.reset = () => { App.ui.filter = {}; App.render(); };
function download(name, data, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
A.csv = () => { download(`finora-${F.today()}.csv`, F.toCSV(App.state, filtered()), 'text/csv;charset=utf-8'); toast('CSV diunduh'); };
