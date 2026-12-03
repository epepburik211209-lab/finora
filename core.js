/* Logika data dan perhitungan. Tanpa DOM supaya bisa dites di Node. */
(function (root) {
'use strict';
const KEY = 'finora:v1';
const MAX = 1e13;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
const clone = o => JSON.parse(JSON.stringify(o));
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => iso(new Date());
const CATS = {
  in: ['Uang saku','Gaji','Freelance','Bonus','Hadiah','Penjualan','Pemasukan lainnya'],
  out: ['Makanan dan minuman','Transportasi','Belanja','Hiburan','Pendidikan','Kebutuhan pribadi','Tagihan','Kesehatan','Lainnya']
};
const fallbackCat = t => t === 'in' ? 'Pemasukan lainnya' : 'Lainnya';

function empty() {
  return { version: 1, demo: false, profile: { name: 'Pengguna' },
    settings: { currency: 'IDR', theme: 'dark', hide: false },
    categories: clone(CATS), wallets: [], tx: [], goals: [], moves: [] };
}

function sample(now = new Date()) {
  const s = empty(); s.demo = true;
  s.wallets = [
    { id: 'w1', name: 'Uang Tunai', type: 'Uang tunai', initial: 300000 },
    { id: 'w2', name: 'DANA', type: 'DANA', initial: 250000 },
    { id: 'w3', name: 'Rekening Bank', type: 'Rekening bank', initial: 1500000 }];
  const add = (mo, day, type, amount, category, walletId, note) => {
    const d = new Date(now.getFullYear(), now.getMonth() - mo, 1);
    const last = mo === 0 ? now.getDate() : 28;
    d.setDate(Math.min(day, last));
    s.tx.push({ id: uid(), type, amount, category, walletId, note, date: iso(d), created: Date.now() + s.tx.length });
  };
  for (let m = 5; m >= 0; m--) {
    add(m, 1, 'in', 2500000, 'Uang saku', 'w3', 'Uang saku bulanan');
    add(m, 2, 'in', 300000 + m * 50000, 'Freelance', 'w2', 'Desain poster');
    add(m, 2, 'out', 650000 + (m % 3) * 60000, 'Makanan dan minuman', 'w3', 'Makan');
    add(m, 3, 'out', 200000 + (m % 2) * 40000, 'Transportasi', 'w3', 'Ongkos');
    add(m, 8, 'out', 150000 + m * 15000, 'Hiburan', 'w2', 'Nonton');
    add(m, 12, 'out', 250000, 'Pendidikan', 'w3', 'Buku dan kursus');
    add(m, 18, 'out', 100000, 'Tagihan', 'w3', 'Paket internet');
  }
  s.goals = [
    { id: 'g1', name: 'Membeli HP', target: 3000000, routine: 300000 },
    { id: 'g2', name: 'Dana darurat', target: 5000000, routine: 250000 }];
  s.moves = [
    { id: uid(), goalId: 'g1', walletId: 'w3', amount: 900000, date: iso(now), created: Date.now() },
    { id: uid(), goalId: 'g2', walletId: 'w3', amount: 600000, date: iso(now), created: Date.now() + 1 }];
  return s;
}

/* Saldo selalu dihitung ulang dari saldo awal + riwayat, tidak pernah disimpan. */
function balances(s) {
  const b = {};
  s.wallets.forEach(w => b[w.id] = w.initial);
  s.tx.forEach(t => { if (t.walletId in b) b[t.walletId] += t.type === 'in' ? t.amount : -t.amount; });
  s.moves.forEach(m => { if (m.walletId && m.walletId in b) b[m.walletId] -= m.amount; });
  return b;
}
const total = s => Object.values(balances(s)).reduce((a, c) => a + c, 0);
const saved = (s, g) => s.moves.reduce((a, m) => a + (!g || m.goalId === g ? m.amount : 0), 0);
const sum = (list, type) => list.reduce((a, t) => a + (t.type === type ? t.amount : 0), 0);
const inRange = (list, a, b) => list.filter(t => t.date >= a && t.date <= b);
function monthRange(offset = 0, now = new Date()) {
  return [iso(new Date(now.getFullYear(), now.getMonth() - offset, 1)), iso(new Date(now.getFullYear(), now.getMonth() - offset + 1, 0))];
}
function periodRange(kind, now = new Date()) {
  if (kind === 'week') {
    const a = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
    return [iso(a), iso(new Date(a.getFullYear(), a.getMonth(), a.getDate() + 6))];
  }
  if (kind === 'year') return [`${now.getFullYear()}-01-01`, `${now.getFullYear()}-12-31`];
  return monthRange(0, now);
}
function byCategory(list, type = 'out') {
  const m = {};
  list.filter(t => t.type === type).forEach(t => m[t.category] = (m[t.category] || 0) + t.amount);
  return Object.entries(m).sort((a, b) => b[1] - a[1]);
}
const usage = (inc, out) => inc > 0 ? Math.round(out / inc * 100) : (out > 0 ? null : 0);
function eta(target, have, routine, per = 'bulan', now = new Date()) {
  const left = Math.max(0, target - have);
  if (!left) return { n: 0, text: 'Target tercapai' };
  if (!(routine > 0)) return { n: null, text: 'Isi nominal rutin dulu' };
  const n = Math.ceil(left / routine);
  if (n > 1200) return { n, text: `${n} ${per}` };
  const d = per === 'bulan' ? new Date(now.getFullYear(), now.getMonth() + n, 1) : new Date(now.getTime() + n * (per === 'minggu' ? 7 : 1) * 864e5);
  return { n, text: `${n} ${per} (sekitar ${d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })})` };
}

function amountOf(v, allowZero) {
  const n = Number(v);
  if (!Number.isSafeInteger(n) || n < 0 || n > MAX || (!allowZero && n === 0)) throw new Error('Nominal tidak valid');
  return n;
}
function validDate(d) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const x = new Date(d + 'T00:00:00');
  return !isNaN(x) && iso(x) === d;
}
function text(v, label, max = 60) {
  const t = String(v == null ? '' : v).trim().slice(0, max);
  if (!t) throw new Error(label + ' wajib diisi');
  return t;
}

/* Semua operasi mengembalikan state baru; state lama tidak diubah. */
const ops = {
  saveTx(s, d) {
    if (!['in','out'].includes(d.type)) throw new Error('Jenis transaksi salah');
    if (!s.wallets.some(w => w.id === d.walletId)) throw new Error('Pilih dompet');
    if (!validDate(d.date)) throw new Error('Tanggal tidak valid');
    const t = { id: d.id || uid(), type: d.type, amount: amountOf(d.amount), category: text(d.category, 'Kategori'),
      walletId: d.walletId, date: d.date, note: String(d.note || '').trim().slice(0, 200), created: d.created || Date.now() };
    const n = clone(s), i = n.tx.findIndex(x => x.id === t.id);
    if (i >= 0) { t.created = n.tx[i].created; n.tx[i] = t; } else n.tx.push(t);
    return n;
  },
  delTx(s, id) { const n = clone(s); n.tx = n.tx.filter(t => t.id !== id); return n; },
  saveWallet(s, d) {
    const n = clone(s), name = text(d.name, 'Nama dompet', 40);
    if (n.wallets.some(w => w.id !== d.id && w.name.toLowerCase() === name.toLowerCase())) throw new Error('Nama dompet sudah dipakai');
    const w = { id: d.id || uid(), name, type: d.type || 'Dompet lainnya', initial: amountOf(d.initial || 0, true) };
    const i = n.wallets.findIndex(x => x.id === w.id);
    if (i >= 0) n.wallets[i] = w; else n.wallets.push(w);
    return n;
  },
  delWallet(s, id, moveTo) {
    const n = clone(s), w = n.wallets.find(x => x.id === id);
    if (!w) return n;
    if (moveTo) {
      const t = n.wallets.find(x => x.id === moveTo && x.id !== id);
      if (!t) throw new Error('Dompet tujuan tidak ada');
      t.initial += w.initial;
      n.tx.concat(n.moves).forEach(x => { if (x.walletId === id) x.walletId = moveTo; });
    } else {
      n.tx = n.tx.filter(x => x.walletId !== id);
      n.moves.forEach(x => { if (x.walletId === id) x.walletId = ''; });
    }
    n.wallets = n.wallets.filter(x => x.id !== id);
    return n;
  },
  saveGoal(s, d) {
    const n = clone(s);
    const g = { id: d.id || uid(), name: text(d.name, 'Nama target'), target: amountOf(d.target), routine: amountOf(d.routine || 0, true) };
    const i = n.goals.findIndex(x => x.id === g.id);
    if (i >= 0) n.goals[i] = g; else n.goals.push(g);
    return n;
  },
  /* Hapus target: dana yang berasal dari dompet otomatis kembali karena mutasinya dihapus. */
  delGoal(s, id) { const n = clone(s); n.goals = n.goals.filter(g => g.id !== id); n.moves = n.moves.filter(m => m.goalId !== id); return n; },
  move(s, d) {
    if (!s.goals.some(g => g.id === d.goalId)) throw new Error('Target tidak ada');
    if (d.walletId && !s.wallets.some(w => w.id === d.walletId)) throw new Error('Dompet tidak ada');
    const a = amountOf(d.amount) * (d.dir === 'ambil' ? -1 : 1);
    if (d.id && s.moves.some(m => m.id === d.id)) return clone(s);
    if (saved(s, d.goalId) + a < 0) throw new Error('Tabungan tidak cukup');
    const n = clone(s);
    n.moves.push({ id: d.id || uid(), goalId: d.goalId, walletId: d.walletId || '', amount: a, date: today(), created: Date.now() });
    return n;
  },
  delMove(s, id) {
    const n = clone(s), m = n.moves.find(x => x.id === id);
    if (!m) return n;
    n.moves = n.moves.filter(x => x.id !== id);
    if (saved(n, m.goalId) < 0) throw new Error('Tidak bisa dihapus, tabungan jadi minus');
    return n;
  },
  addCat(s, type, name) {
    const n = clone(s), c = text(name, 'Nama kategori', 40);
    if (n.categories[type].some(x => x.toLowerCase() === c.toLowerCase())) throw new Error('Kategori sudah ada');
    n.categories[type].push(c); return n;
  },
  renameCat(s, type, old, name) {
    if (old === fallbackCat(type)) throw new Error('Kategori cadangan tidak bisa diubah');
    const c = text(name, 'Nama kategori', 40);
    if (c === old) return clone(s);
    if (s.categories[type].some(x => x !== old && x.toLowerCase() === c.toLowerCase())) throw new Error('Kategori sudah ada');
    const n = clone(s);
    n.categories[type] = n.categories[type].map(x => x === old ? c : x);
    n.tx.forEach(t => { if (t.type === type && t.category === old) t.category = c; });
    return n;
  },
  delCat(s, type, name) {
    if (name === fallbackCat(type)) throw new Error('Kategori cadangan tidak bisa dihapus');
    const n = clone(s);
    n.categories[type] = n.categories[type].filter(x => x !== name);
    n.tx.forEach(t => { if (t.type === type && t.category === name) t.category = fallbackCat(type); });
    return n;
  }
};
/* Dompet yang jadi minus (atau makin minus) akibat perubahan. */
function newNegatives(a, b) {
  const x = balances(a), y = balances(b);
  return b.wallets.filter(w => y[w.id] < 0 && y[w.id] < (w.id in x ? x[w.id] : 0)).map(w => ({ name: w.name, value: y[w.id] }));
}

/* Validasi file backup: hanya data yang lolos aturan yang diterima. */
function parseBackup(raw) {
  let d; try { d = JSON.parse(raw); } catch (e) { throw new Error('File bukan JSON valid'); }
  if (!d || d.version !== 1 || !['wallets','tx','goals','moves'].every(k => Array.isArray(d[k]))) throw new Error('Format backup FINORA tidak dikenali');
  let s = empty();
  const id = v => { if (typeof v !== 'string' || !/^[\w-]{1,40}$/.test(v)) throw new Error('ID rusak di file backup'); return v; };
  const once = () => { const seen = new Set(); return v => { id(v); if (seen.has(v)) throw new Error('Ada data ganda di file backup'); seen.add(v); return v; }; };
  s.demo = !!d.demo;
  s.profile.name = String(d.profile && d.profile.name || 'Pengguna').slice(0, 40);
  const st = d.settings || {};
  s.settings = { currency: ['IDR','USD','EUR','SGD','MYR'].includes(st.currency) ? st.currency : 'IDR', theme: st.theme === 'light' ? 'light' : 'dark', hide: !!st.hide };
  for (const t of ['in','out']) {
    const list = d.categories && Array.isArray(d.categories[t]) ? d.categories[t].map(c => String(c).trim().slice(0, 40)).filter(Boolean) : CATS[t];
    s.categories[t] = [...new Set(list.concat(fallbackCat(t)))];
  }
  let u = once();
  d.wallets.forEach(w => { u(w.id); s = ops.saveWallet(s, w); });
  u = once();
  d.goals.forEach(g => { u(g.id); s = ops.saveGoal(s, g); });
  u = once();
  s.tx = d.tx.map(t => { u(t.id); return ops.saveTx(Object.assign({}, s, { tx: [] }), t).tx[0]; });
  u = once();
  s.moves = d.moves.map(m => {
    u(m.id);
    const a = Number(m.amount); amountOf(Math.abs(a));
    if (!s.goals.some(g => g.id === m.goalId) || (m.walletId && !s.wallets.some(w => w.id === m.walletId)) || !validDate(m.date)) throw new Error('Mutasi tabungan rusak');
    return { id: m.id, goalId: m.goalId, walletId: m.walletId || '', amount: a, date: m.date, created: Number(m.created) || 0 };
  });
  if (s.goals.some(g => saved(s, g.id) < 0)) throw new Error('Tabungan minus di file backup');
  return s;
}

function toCSV(s, list) {
  const q = v => { let t = String(v); if (/^[=+\-@\t\r]/.test(t) && typeof v !== 'number') t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
  const w = Object.fromEntries(s.wallets.map(x => [x.id, x.name]));
  return '﻿' + [['Tanggal','Jenis','Kategori','Dompet','Nominal','Keterangan']].concat(list.map(t =>
    [t.date, t.type === 'in' ? 'Pemasukan' : 'Pengeluaran', t.category, w[t.walletId] || '', t.amount, t.note])).map(r => r.map(q).join(',')).join('\r\n');
}

/* Saran berbasis data aktual. Tidak memberi saran yang datanya tidak ada. */
function advice(s, fmt, now = new Date()) {
  const [a, b] = monthRange(0, now), m = inRange(s.tx, a, b);
  const inc = sum(m, 'in'), out = sum(m, 'out'), bal = total(s), sv = saved(s);
  const past = [1,2,3].map(i => sum(inRange(s.tx, ...monthRange(i, now)), 'out')).filter(x => x > 0);
  const avgOut = past.length ? Math.round(past.reduce((x, y) => x + y, 0) / past.length) : out;
  const r = [], add = (level, title, body) => r.push({ level, title, body });
  if (!s.tx.length) { add('info', 'Belum ada data', 'Catat minimal satu pemasukan dan pengeluaran biar saran bisa dihitung.'); return r; }
  if (bal < 0) add('bad', 'Saldo minus', `Total saldo ${fmt(bal)}. Cek saldo awal dan transaksi, tahan belanja non-pokok.`);
  if (!inc) add('warn', 'Belum ada pemasukan bulan ini', out ? `Sudah keluar ${fmt(out)}. Batasi ke kebutuhan pokok sampai ada pemasukan.` : 'Catat pemasukan bulan ini supaya pembagian uang bisa dihitung.');
  else if (out > inc) add('bad', 'Besar pasak dari tiang', `Pengeluaran lebih ${fmt(out - inc)} dari pemasukan. Stop dulu belanja non-pokok.`);
  else {
    const rest = inc - out, p = usage(inc, out);
    add(p > 80 ? 'warn' : 'good', `Terpakai ${p}% dari pemasukan`, `Sisa ${fmt(rest)}.` + (p > 80 ? ' Ruang tabung tipis.' : ` Pindahkan sebagian ke tabungan.`));
    add('info', 'Pembagian uang 50/30/20', `Dari ${fmt(inc)}: kebutuhan ${fmt(Math.round(inc*.5))}, keinginan ${fmt(Math.round(inc*.3))}, tabungan ${fmt(inc - Math.round(inc*.5) - Math.round(inc*.3))}.`);
    const days = new Date(now.getFullYear(), now.getMonth()+1, 0).getDate() - now.getDate() + 1;
    const spend = Math.max(0, Math.min(rest, bal));
    add('info', 'Jatah harian', `Maksimal ${fmt(Math.floor(spend / days))} per hari untuk ${days} hari tersisa.`);
  }
  if (avgOut > 0) {
    const need = avgOut * 3, have = Math.max(0, bal) + sv;
    add(have >= need ? 'good' : 'warn', 'Dana darurat', have >= need ? `Saldo + tabungan ${fmt(have)} sudah menutup 3 bulan pengeluaran (${fmt(need)}).` : `Target 3 bulan pengeluaran ${fmt(need)}, kurang ${fmt(need - have)}.` + (inc > out ? ` Dengan sisa bulan ini, butuh ${Math.ceil((need - have)/(inc - out))} bulan.` : ' Belum ada sisa untuk dicicil bulan ini.'));
  }
  const cats = byCategory(m);
  if (cats.length) {
    const [c, v] = cats[0], p = Math.round(v / out * 100);
    add(p >= 40 ? 'warn' : 'info', `Boros terbesar: ${c}`, `${fmt(v)} (${p}% pengeluaran). Pangkas 10% bisa hemat ${fmt(Math.round(v*.1))}.`);
    const fun = cats.filter(x => ['Hiburan','Belanja'].includes(x[0])).reduce((x, y) => x + y[1], 0);
    if (inc && fun > inc * .3) add('warn', 'Belanja dan hiburan ketinggian', `${fmt(fun)}, lewat batas 30% (${fmt(Math.round(inc*.3))}).`);
  }
  const prev = sum(inRange(s.tx, ...monthRange(1, now)), 'out');
  if (prev && out > prev) add('warn', 'Pengeluaran naik', `Naik ${fmt(out - prev)} dibanding total bulan lalu.`);
  s.goals.forEach(g => {
    const h = saved(s, g.id); if (h >= g.target) return add('good', `${g.name} tercapai`, `Terkumpul ${fmt(h)}.`);
    const free = Math.max(0, inc - out);
    let msg = `Kurang ${fmt(g.target - h)}. Estimasi: ${eta(g.target, h, g.routine, 'bulan', now).text}.`;
    if (g.routine > free) msg += ` Rutin ${fmt(g.routine)} lebih besar dari sisa bulan ini (${fmt(free)}).`;
    add('info', `Target ${g.name}`, msg);
  });
  return r;
}

const api = { KEY, CATS, uid, iso, today, empty, sample, balances, total, saved, sum, inRange, monthRange, periodRange, byCategory, usage, eta, ops, newNegatives, parseBackup, toCSV, advice, validDate, fallbackCat };
if (typeof module !== 'undefined') module.exports = api; else root.F = api;
})(this);
