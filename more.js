'use strict';
const CALC = {
  target: { title: 'Target tabungan', in: [['t','Target',3000000],['h','Sudah punya',500000],['r','Tabung per bulan',250000]], run: v => v.t ? `Kurang ${money(Math.max(0, v.t - v.h), true)}. Waktu: ${F.eta(v.t, v.h, v.r).text}` : 'Isi target' },
  bagi: { title: 'Pembagian uang', in: [['u','Jumlah uang',1000000],['a','Kebutuhan %',50,1],['b','Keinginan %',30,1]], run: v => { if (v.a + v.b > 100) return 'Total persen lewat 100'; const a = Math.round(v.u * v.a / 100), b = Math.min(v.u - a, Math.round(v.u * v.b / 100)); return `Kebutuhan ${money(a, true)}, keinginan ${money(b, true)}, tabungan ${money(v.u - a - b, true)} (${100 - v.a - v.b}%)`; } },
  persen: { title: 'Persentase pengeluaran', in: [['i','Pemasukan',2000000],['o','Pengeluaran',900000]], run: v => v.i ? `${(v.o / v.i * 100).toFixed(1)}% terpakai, sisa ${money(v.i - v.o, true)}` : 'Isi pemasukan' },
  bulanan: { title: 'Estimasi tabungan bulanan', in: [['t','Target',6000000],['n','Jumlah bulan',12,1]], run: v => v.n ? `Perlu ${money(Math.ceil(v.t / v.n), true)} per bulan` : 'Isi jumlah bulan' },
  bunga: { title: 'Bunga tabungan sederhana', in: [['p','Pokok',1000000],['r','Bunga % per tahun',3,2],['n','Lama (bulan)',12,1]], run: v => { const b = Math.round(v.p * v.r / 100 * v.n / 12); return `Bunga ${money(b, true)}, total ${money(v.p + b, true)} (sebelum pajak dan biaya)`; } }
};
const num = (v, kind) => kind === 2 ? Math.max(0, parseFloat(String(v).replace(',', '.')) || 0) : kind === 1 ? digits(v) : digits(v);
function calc(form) {
  const c = CALC[form.dataset.calc], v = {};
  c.in.forEach(([k, , , kind]) => v[k] = num(form.elements[k].value, kind));
  form.querySelector('output').textContent = c.run(v);
}
V.kalkulator = () => `<div class="grid two">${Object.entries(CALC).map(([id, c]) => card(c.title, `<form data-calc="${id}">${c.in.map(([k, l, d, kind]) => field(l, kind ? `<input name="${k}" inputmode="decimal" value="${d}">` : moneyInput(k, d))).join('')}<output></output></form>`)).join('')}</div>`;

const EDU = [
  ['Saham', 'Bukti kepemilikan di perusahaan. Sumber hasil: dividen dan kenaikan harga. Harga bisa turun tajam. 1 lot di BEI = 100 lembar.'],
  ['Reksa dana', 'Dana kolektif yang dikelola manajer investasi. Jenis: pasar uang, pendapatan tetap, campuran, saham. Nilai (NAB) bisa naik turun, ada biaya, dan tidak dijamin LPS.'],
  ['Emas', 'Bisa fisik atau digital. Tidak ada bunga atau dividen. Perhatikan selisih harga beli dan jual, biaya simpan, dan izin penjual.'],
  ['Obligasi', 'Surat utang. Kamu meminjamkan uang ke pemerintah atau perusahaan dan menerima kupon. Risiko: gagal bayar (korporasi), harga turun, susah dijual. SBN ritel diterbitkan pemerintah RI.'],
  ['Dasar trading', 'Jual beli jangka pendek. Pelajari order beli dan jual, spread, likuiditas, batas rugi (stop loss), dan biaya transaksi. Banyak trader pemula rugi.'],
  ['Risiko investasi', 'Risiko pasar, likuiditas, gagal bayar, inflasi, dan penipuan. Pakai uang dingin, siapkan dana darurat dulu, sebar aset.'],
  ['Hindari penipuan', 'Curigai janji untung pasti atau tinggi, ajakan rekrut anggota, transfer ke rekening pribadi, desakan waktu, dan aplikasi dari link chat. Jangan kasih OTP atau password.']
];
const PLATFORMS = [
  ['Bibit','PT Bibit Tumbuh Bersama','Reksa dana, SBN ritel','Agen penjual reksa dana (OJK)','https://bibit.id'],
  ['Bareksa','PT Bareksa Portal Investasi','Reksa dana, SBN ritel','Agen penjual reksa dana (OJK)','https://www.bareksa.com'],
  ['Stockbit','PT Stockbit Sekuritas Digital','Saham','Perusahaan efek (OJK), anggota BEI','https://stockbit.com'],
  ['Ajaib','PT Ajaib Sekuritas Asia','Saham, reksa dana','Perusahaan efek (OJK), anggota BEI','https://ajaib.co.id'],
  ['IPOT','PT Indo Premier Sekuritas','Saham, reksa dana','Perusahaan efek (OJK), anggota BEI','https://www.indopremier.com'],
  ['Pegadaian','PT Pegadaian','Tabungan emas','Diawasi OJK','https://pegadaian.co.id']
];
V.investasi = () => `<p class="muted">Edukasi saja. Tidak ada transaksi, sinyal, atau janji untung.</p>
<div class="grid two">${EDU.map(([t, b]) => `<details class="card"><summary>${t}</summary><p>${b}</p></details>`).join('')}</div>
${card('Perbandingan platform', `<div class="scroll"><table><thead><tr><th>Platform</th><th>Badan hukum</th><th>Produk</th><th>Kategori izin</th></tr></thead><tbody>${PLATFORMS.map(p => `<tr><td><a href="${p[4]}" target="_blank" rel="noopener noreferrer">${p[0]}</a></td><td>${p[1]}</td><td>${p[2]}</td><td>${p[3]}</td></tr>`).join('')}</tbody></table></div><p class="muted">Urutan bukan peringkat. Disusun Desember 2026. Status izin bisa berubah, cek ulang sebelum daftar. Biaya lihat di situs resmi masing-masing.</p>`)}
${card('Cek legalitas dan lapor', `<ul class="list"><li><div class="grow">Kontak OJK</div><b>157</b></li><li><div class="grow">WhatsApp OJK</div><b>081 157 157 157</b></li><li><div class="grow">Lapor entitas ilegal</div><a href="https://sipasti.ojk.go.id" target="_blank" rel="noopener">sipasti.ojk.go.id</a></li><li><div class="grow">Lapor korban penipuan transfer</div><a href="https://iasc.ojk.go.id" target="_blank" rel="noopener">iasc.ojk.go.id</a></li><li><div class="grow">Situs OJK</div><a href="https://ojk.go.id" target="_blank" rel="noopener">ojk.go.id</a></li></ul>`)}`;

V.pengaturan = () => {
  const s = App.state, st = s.settings;
  return `<div class="grid two">
  ${card('Profil dan tampilan', `<form data-form="profile">${field('Nama profil', `<input name="name" maxlength="40" value="${esc(s.profile.name)}">`)}${field('Mata uang (ganti simbol, tanpa konversi kurs)', `<select name="currency">${opts(['IDR','USD','EUR','SGD','MYR'], st.currency)}</select>`)}${field('Tema', `<select name="theme">${opts([['dark','Gelap'],['light','Terang']], st.theme)}</select>`)}<label class="check"><input type="checkbox" name="hide" ${st.hide ? 'checked' : ''}> Sembunyikan nominal</label><button class="btn wide">Simpan</button></form>`)}
  ${card('Saldo awal', s.wallets.length ? `<form data-form="initial">${s.wallets.map(w => field(esc(w.name), moneyInput(w.id, w.initial))).join('')}<button class="btn wide">Simpan saldo awal</button></form><a class="link" href="#dompet">Atur dompet virtual</a>` : '<a class="btn" href="#dompet">Buat dompet</a>')}
  ${['in','out'].map(t => card('Kategori ' + (t === 'in' ? 'pemasukan' : 'pengeluaran'), `<ul class="list">${s.categories[t].map((c, i) => `<li><div class="grow">${esc(c)}</div>${c === F.fallbackCat(t) ? '<small>cadangan</small>' : `<button class="btn ghost sm" data-act="editCat" data-id="${t}:${i}" aria-label="Ubah">${icon('edit')}</button><button class="btn ghost sm" data-act="delCat" data-id="${t}:${i}" aria-label="Hapus">${icon('trash')}</button>`}</li>`).join('')}</ul><form data-form="cat" class="row"><input type="hidden" name="type" value="${t}"><input class="grow" name="name" maxlength="40" placeholder="Kategori baru"><button class="btn">Tambah</button></form>`)).join('')}
  ${card('Backup dan restore', `<p class="muted">Data cuma ada di browser ini. Backup rutin.</p><div class="row"><button class="btn" data-act="backup">Unduh backup</button><label class="btn ghost">Restore<input type="file" accept=".json,application/json" data-restore hidden></label></div>`)}
  ${card('Kelola data', `<div class="row"><button class="btn ghost" data-act="fresh">Mulai dari kosong</button><button class="btn ghost" data-act="demo">Muat data contoh</button></div>`)}
  </div>`;
};
Fm.profile = d => commit(s => ({ ...s, profile: { name: d.name.trim() || 'Pengguna' }, settings: { currency: d.currency, theme: d.theme, hide: !!d.hide } }), 'Pengaturan disimpan');
Fm.initial = d => commit(s => s.wallets.reduce((n, w) => F.ops.saveWallet(n, { ...w, initial: digits(d[w.id]) }), s), 'Saldo awal disimpan');
Fm.cat = d => commit(s => F.ops.addCat(s, d.type, d.name), 'Kategori ditambah');
const catAt = id => { const [t, i] = id.split(':'); return [t, App.state.categories[t][+i]]; };
A.editCat = id => { const [t, c] = catAt(id); modal('Ubah kategori', 'renameCat', `<input type="hidden" name="type" value="${t}"><input type="hidden" name="old" value="${esc(c)}">${field('Nama', `<input name="name" maxlength="40" value="${esc(c)}">`)}`); };
Fm.renameCat = async d => { if (await commit(s => F.ops.renameCat(s, d.type, d.old, d.name), 'Kategori diubah')) closeModal(); };
A.delCat = async id => { const [t, c] = catAt(id); if (await ask(`Hapus kategori ${c}? Transaksinya pindah ke ${F.fallbackCat(t)}.`, 'Hapus')) commit(s => F.ops.delCat(s, t, c), 'Kategori dihapus'); };
A.backup = () => { download(`finora-backup-${F.today()}.json`, JSON.stringify(App.state, null, 2), 'application/json'); toast('Backup diunduh'); };
async function restore(file) {
  try {
    if (file.size > 5e6) throw new Error('File terlalu besar');
    const s = F.parseBackup(await file.text());
    if (!await ask(`Timpa data sekarang dengan backup (${s.tx.length} transaksi, ${s.wallets.length} dompet)?`, 'Timpa')) return;
    if (persist(s)) { App.state = s; App.corrupt = false; App.render(); toast('Data dipulihkan'); }
  } catch (e) { toast(e.message, true); }
}
function replace(s, msg) { if (persist(s)) { App.state = s; App.ui.filter = {}; App.render(); toast(msg); } }
A.fresh = async () => {
  if (!await ask('Semua data sekarang dihapus. Sudah backup?', 'Hapus semua')) return;
  const s = F.empty(); s.settings = { ...App.state.settings }; s.profile = { ...App.state.profile };
  replace(s, 'Data dikosongkan'); history.replaceState(null, '', '#dompet'); go(); A.setup();
};
A.demo = async () => { if (await ask('Data sekarang diganti data contoh. Lanjut?', 'Ganti')) replace(F.sample(), 'Data contoh dimuat'); };
A.setup = () => modal('Masukkan saldo awal', 'setup', TYPES.map((t, i) => field(t, moneyInput('s' + i, 0))).join('') + '<p class="muted">Dompet yang diisi 0 dilewati, kecuali Uang tunai.</p>', 'Mulai');
Fm.setup = async d => { if (await commit(s => TYPES.reduce((n, t, i) => (i === 0 || digits(d['s' + i])) ? F.ops.saveWallet(n, { name: n.wallets.some(w => w.name === t) ? t + ' 2' : t, type: t, initial: digits(d['s' + i]) }) : n, s), 'Siap dipakai')) { closeModal(); location.hash = 'dashboard'; } };
