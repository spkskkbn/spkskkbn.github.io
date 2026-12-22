import { rpc, janaPdf } from './api.js';
import { bacaXlsx, petakanMurid, ialahPrasekolah } from './xlsx.js';
import { FOLDER_LAPORAN } from './tetapan.js';
import * as templat from './templat.js';

const $ = (s, a = document) => a.querySelector(s), $$ = (s, a = document) => [...a.querySelectorAll(s)];
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const KAT = { kelab: 'Kelab & Persatuan', sukan: 'Sukan & Permainan', uniform: 'Unit Beruniform', rumah: 'Rumah Sukan' };
const JENIS = { ...KAT, pemantauan: 'Pemantauan' }, AKTIF = ['kelab', 'sukan', 'uniform'], MINGGU = Array.from({ length: 14 }, (_, i) => i + 1);
const SUSUN_TAHUN = ['PRASEKOLAH', 'TAHUN SATU', 'TAHUN DUA', 'TAHUN TIGA', 'TAHUN EMPAT', 'TAHUN LIMA', 'TAHUN ENAM'];
const D = { unit: [], murid: [], staf: [], sesi: [], laporan: [] }; let dimuat = false;
const kandungan = $('#kandungan'), dialog = $('#dialog');
const hariIni = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const tarikh = t => t ? t.slice(0, 10).split('-').reverse().join('/') : '-';
const unit = id => D.unit.find(u => u.id === id), namaUnit = id => unit(id)?.nama ?? '';
const unitKat = (k, semua) => D.unit.filter(u => u.kategori === k && (semua || u.aktif));
const opt = (v, t, pilih) => `<option value="${esc(v)}"${String(v) === String(pilih ?? '') ? ' selected' : ''}>${esc(t)}</option>`;
const susun = (a, b) => (SUSUN_TAHUN.indexOf(a) - SUSUN_TAHUN.indexOf(b)) || a.localeCompare(b, 'ms');
const url = u => /^https:\/\/(drive|docs)\.google\.com\//.test(u ?? '') ? u : '';

const pautanFolder = (k = '') => FOLDER_LAPORAN ? `<a class="butang lembut ${k}" href="${FOLDER_LAPORAN}" target="_blank" rel="noopener">Folder Laporan</a>` : '';

function mesej(t, ralat) { const d = document.createElement('div'); d.textContent = t; if (ralat) d.className = 'ralat'; $('#mesej').append(d); while ($('#mesej').children.length > 2) $('#mesej').firstChild.remove(); setTimeout(() => d.remove(), ralat ? 8000 : 5000); }
async function muat() { Object.assign(D, await rpc('data_awal')); dimuat = true; }
/** Jalankan tindakan sambil mengunci butang supaya tidak dihantar dua kali. */
async function buat(btn, teks, f) {
  const asal = btn?.innerHTML; if (btn) { if (btn.disabled) return; btn.disabled = true; if (teks) btn.textContent = teks; }
  try { return await f(); } catch (e) { mesej(e.message, true); } finally { if (btn) { btn.disabled = false; btn.innerHTML = asal; } }
}
async function pdf(jenis, id) {
  try { await janaPdf(jenis, id); mesej('PDF telah disimpan ke Google Drive.'); return true; } catch (e) { mesej(e.message, true); return false; } finally { await muat().catch(() => {}); }
}
const statusPdf = (r, jenis) => r.pdf_status === 'berjaya' && url(r.pdf_url) ? `<a class="lencana ok" href="${esc(r.pdf_url)}" target="_blank" rel="noopener">Buka PDF</a>`
  : `<span class="lencana ${r.pdf_status === 'gagal' ? 'gagal' : ''}">${r.pdf_status === 'gagal' ? 'PDF gagal' : 'PDF menunggu'}</span> <button class="butang lembut kecil" data-pdf="${jenis}" data-id="${r.id}">Cuba semula</button>`;

function sahkan(tajuk, isi, label = 'Ya, teruskan', bahaya) {
  return new Promise(ok => {
    dialog.innerHTML = `<form method="dialog"><h3>${esc(tajuk)}</h3><div>${isi}</div><div class="baris"><button class="butang lembut" value="">Batal</button><button class="butang${bahaya ? ' bahaya' : ''}" value="ya">${esc(label)}</button></div></form>`;
    dialog.returnValue = ''; dialog.onclose = () => ok(dialog.returnValue === 'ya'); dialog.showModal();
  });
}
/** Borang dalam dialog; `simpan` dipanggil dengan nilai medan dan dialog hanya ditutup jika berjaya. */
function borang(tajuk, isi, simpan, label = 'Simpan') {
  dialog.onclose = null;
  dialog.innerHTML = `<form><h3>${esc(tajuk)}</h3>${isi}<div class="baris"><button type="button" class="butang lembut" data-batal>Batal</button><button class="butang">${esc(label)}</button></div></form>`;
  $('[data-batal]', dialog).onclick = () => dialog.close();
  $('form', dialog).onsubmit = e => { e.preventDefault(); const v = Object.fromEntries(new FormData(e.target));
    buat($('.butang:not([data-batal])', dialog), 'Menyimpan…', async () => { await simpan(v); await muat(); dialog.close(); lukis(); }); };
  dialog.showModal();
}

// ---------- Penapis murid ----------
const tapis = {};
const MEDAN = ['tahun', 'kelas', 'kelab_id', 'sukan_id', 'uniform_id', 'rumah_id'];
const LABEL = { tahun: 'Semua Tahun', kelas: 'Semua Kelas', kelab_id: 'Semua Kelab & Persatuan', sukan_id: 'Semua Sukan & Permainan', uniform_id: 'Semua Unit Beruniform', rumah_id: 'Semua Rumah Sukan' };
function htmlPenapis(k, medan = MEDAN) {
  const t = tapis[k] ??= {};
  return `<div class="kad"><label class="medan"><span>Cari nama</span><input type="search" data-tapis="cari" value="${esc(t.cari)}" placeholder="Taip nama"></label><div class="grid dua" style="margin-top:12px">${medan.map(m => {
    const p = m.endsWith('_id') ? [['-', '(Belum ditetapkan)'], ...unitKat(m.slice(0, -3)).map(u => [u.id, u.nama])] : [...new Set(D.murid.filter(x => x.aktif).map(x => x[m]))].sort(susun).map(x => [x, x]);
    return `<select data-tapis="${m}" aria-label="${LABEL[m]}">${opt('', LABEL[m], t[m])}${p.map(([v, l]) => opt(v, l, t[m])).join('')}</select>`; }).join('')}</div></div>`;
}
const tapisan = (k, senarai) => { const t = tapis[k] ?? {}; return senarai.filter(x => (!t.cari || x.nama.toLowerCase().includes(t.cari.toLowerCase().trim())) && MEDAN.every(m => !t[m] || (t[m] === '-' ? !x[m] : x[m] === t[m]))); };
function pasangPenapis(k, lukisJadual) { $$('[data-tapis]').forEach(el => el.addEventListener('input', () => { tapis[k][el.dataset.tapis] = el.value; lukisJadual(); })); lukisJadual(); }
const jadual = (kepala, baris, kosong) => baris.length ? `<table><thead><tr>${kepala.map(k => `<th>${k}</th>`).join('')}</tr></thead><tbody>${baris.join('')}</tbody></table>` : `<p class="kosong">${kosong}</p>`;
const tajuk = (t, p, kanan = '') => `<div class="tajuk"><div><h2>${t}</h2><p>${p}</p></div>${kanan}</div>`;
const strip = v => v ? esc(v) : '<span class="malap">-</span>';

// ---------- Dashboard ----------
let tahunPapar = new Date().getFullYear(), mingguPapar = '';
function dashboard() {
  const tahunAda = [...new Set([new Date().getFullYear(), ...D.sesi.map(s => s.tahun), ...D.laporan.map(l => l.tahun)])].sort((a, b) => b - a);
  const L = D.laporan.filter(l => l.tahun === tahunPapar), S = D.sesi.filter(s => s.tahun === tahunPapar), units = AKTIF.flatMap(k => unitKat(k));
  const kira = (a, f) => a.reduce((n, x) => n + f(x), 0), ahli = kira(S, s => s.ahli), kunci = (k, n, m) => k + '|' + n.toUpperCase() + '|' + m;
  const adaL = new Set(L.map(l => kunci(l.jenis, l.nama, l.minggu))), adaK = new Set(S.map(s => s.unit_id + '|' + s.minggu));
  const st = (u, m) => (adaL.has(kunci(u.kategori, u.nama_laporan, m)) ? 'L' : '') + (adaK.has(u.id + '|' + m) ? 'K' : '');
  const mAda = MINGGU.filter(m => units.some(u => st(u, m))); const mp = +mingguPapar || mAda.at(-1) || 1, belum = units.filter(u => !st(u, mp).includes('L'));
  const teksSt = { LK: 'Laporan dan kehadiran', L: 'Laporan sahaja', K: 'Kehadiran sahaja', '': 'Belum ada rekod' };
  const bar = units.map(u => { const s = S.filter(x => x.unit_id === u.id), a = kira(s, x => x.ahli); return { u, n: s.length, p: a ? Math.round(100 * kira(s, x => x.hadir) / a) : null }; }).filter(x => x.p !== null).sort((a, b) => b.p - a.p);
  const belumPdf = [...L, ...S].filter(x => x.pdf_status !== 'berjaya').length;
  kandungan.innerHTML = tajuk('Dashboard Pelaporan Kokurikulum', 'Ringkasan laporan dan kehadiran mengikut tahun', `<label class="sebaris"><span>Tahun</span><select id="dTahun">${tahunAda.map(t => opt(t, t, tahunPapar)).join('')}</select></label>`) +
  `<div class="kpi kaca"><div class="kad">Laporan aktiviti<b>${L.filter(l => l.jenis !== 'pemantauan').length}</b></div><div class="kad">Pemantauan<b>${L.filter(l => l.jenis === 'pemantauan').length}</b></div><div class="kad">Purata kehadiran<b>${ahli ? Math.round(100 * kira(S, s => s.hadir) / ahli) + '%' : '-'}</b><span class="malap">${S.length} sesi direkod</span></div><div class="kad">PDF belum disimpan<b>${belumPdf}</b></div></div>
  <div class="kad"><h3>Status pelaporan mengikut minggu perjumpaan</h3><div style="overflow-x:auto"><table class="matriks"><thead><tr><th>Unit</th>${MINGGU.map(m => `<th>${m}</th>`).join('')}</tr></thead><tbody>${units.map(u => `<tr><td>${esc(u.nama)}</td>${MINGGU.map(m => { const s = st(u, m), t = `${u.nama}, Minggu ${m}: ${teksSt[s]}`; return `<td><span class="sel ${s}" title="${esc(t)}" aria-label="${esc(t)}">${s || '·'}</span></td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
  <div class="petunjuk">${['LK', 'L', 'K', ''].map(s => `<span><span class="sel ${s}">${s || '·'}</span>${teksSt[s]}</span>`).join('')}</div></div>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))"><div class="kad"><h3>Belum menghantar laporan</h3><label class="medan"><span>Minggu</span><select id="dMinggu">${MINGGU.map(m => opt(m, 'Minggu ' + m, mp)).join('')}</select></label>${belum.length ? `<p style="margin:12px 0 6px"><b>${belum.length}</b> daripada ${units.length} unit</p><ul style="margin:0;padding-left:20px">${belum.map(u => `<li>${esc(u.nama)}</li>`).join('')}</ul>` : '<p class="kosong">Semua unit telah menghantar laporan.</p>'}</div>
  <div class="kad"><h3>Purata kehadiran mengikut unit</h3>${bar.length ? bar.map(b => `<div class="bar" title="${esc(b.u.nama)}: ${b.p}% dalam ${b.n} sesi"><span>${esc(b.u.nama)}</span><i><span style="width:${b.p}%"></span></i><b>${b.p}%</b></div>`).join('') : '<p class="kosong">Belum ada sesi kehadiran.</p>'}</div></div>
  <div class="kad"><div class="tajuk" style="align-items:center;margin-bottom:8px"><h3>Laporan terkini</h3>${pautanFolder('kecil')}</div><div class="jadual">${jadual(['Tarikh', 'Bidang', 'Nama', 'Minggu', 'Aktiviti', 'Disediakan', 'PDF'], L.slice(0, 50).map(l => `<tr><td>${tarikh(l.tarikh)}</td><td>${esc(JENIS[l.jenis])}</td><td class="kuat">${esc(l.nama)}</td><td>${l.minggu ?? '-'}</td><td>${strip(l.aktiviti)}</td><td>${strip(l.disediakan)}</td><td>${statusPdf(l, 'laporan')}</td></tr>`), 'Belum ada laporan bagi tahun ini.')}</div></div>`;
  $('#dTahun').onchange = e => { tahunPapar = +e.target.value; mingguPapar = ''; dashboard(); }; $('#dMinggu').onchange = e => { mingguPapar = e.target.value; dashboard(); };
}

// ---------- Senarai ----------
function murid() {
  kandungan.innerHTML = tajuk('Senarai Murid', 'Murid aktif dan aktiviti kokurikulum') + htmlPenapis('murid') + '<p id="bil" class="malap" style="margin-bottom:8px"></p><div class="kad jadual" id="jadual"></div>';
  pasangPenapis('murid', () => { const r = tapisan('murid', D.murid.filter(m => m.aktif)); $('#bil').textContent = `${r.length} murid`;
    $('#jadual').innerHTML = jadual(['Bil', 'Nama', 'Jantina', 'Tahun', 'Kelas', 'Kelab', 'Sukan', 'Uniform', 'Rumah'], r.map((m, i) => `<tr><td>${i + 1}</td><td class="kuat">${esc(m.nama)}</td><td>${strip(m.jantina)}</td><td>${esc(m.tahun)}</td><td>${esc(m.kelas)}</td>${['kelab_id', 'sukan_id', 'uniform_id', 'rumah_id'].map(f => `<td>${strip(namaUnit(m[f]))}</td>`).join('')}</tr>`), 'Tiada murid dijumpai.'); });
}
function staf() {
  kandungan.innerHTML = tajuk('Senarai Staf', 'Staf dan aktiviti kokurikulum') + htmlPenapis('staf', ['kelab_id', 'sukan_id', 'uniform_id', 'rumah_id']) + '<div class="kad jadual" id="jadual"></div>';
  pasangPenapis('staf', () => { $('#jadual').innerHTML = jadual(['Bil', 'Nama', 'Kelab', 'Sukan', 'Uniform', 'Rumah'], tapisan('staf', D.staf.filter(s => s.aktif)).map((s, i) => `<tr><td>${i + 1}</td><td class="kuat">${esc(s.nama)}</td>${['kelab_id', 'sukan_id', 'uniform_id', 'rumah_id'].map(f => `<td>${strip(namaUnit(s[f]))}</td>`).join('')}</tr>`), 'Tiada staf dijumpai.'); });
}

// ---------- Kehadiran ----------
const K = { unit: '', minggu: '', tarikh: hariIni(), hadir: new Set(), senarai: [], token: 0 };
function kehadiran() {
  kandungan.innerHTML = tajuk('Kehadiran', 'Tandakan kehadiran murid mengikut perjumpaan') +
  `<div class="info grid"><label class="medan"><span>Kelab / Sukan / Unit</span><select id="kUnit">${opt('', 'Pilih unit')}${AKTIF.map(k => `<optgroup label="${esc(KAT[k])}">${unitKat(k).map(u => opt(u.id, u.nama, K.unit)).join('')}</optgroup>`).join('')}</select></label><label class="medan"><span>Minggu perjumpaan</span><select id="kMinggu">${opt('', 'Pilih minggu')}${MINGGU.map(m => opt(m, 'Minggu ' + m, K.minggu)).join('')}</select></label><label class="medan"><span>Tarikh</span><input type="date" id="kTarikh" value="${K.tarikh}"></label></div>
  <p class="nota">Pilih minggu mengikut minggu perjumpaan kokurikulum, bukan minggu sesi persekolahan.</p><div id="kSenarai"></div><div class="kad"><h3>Rekod kehadiran</h3><div class="jadual" id="kRekod"></div></div>`;
  $('#kUnit').onchange = e => { K.unit = e.target.value; muatSesi(); }; $('#kMinggu').onchange = e => { K.minggu = e.target.value; muatSesi(); };
  $('#kTarikh').onchange = e => { const tukar = e.target.value.slice(0, 4) !== K.tarikh.slice(0, 4); K.tarikh = e.target.value; if (tukar) muatSesi(); };
  rekodKehadiran(); muatSesi();
}
function rekodKehadiran() { $('#kRekod').innerHTML = jadual(['Tarikh', 'Minggu', 'Unit', 'Hadir', 'PDF'], D.sesi.slice(0, 100).map(s => `<tr><td>${tarikh(s.tarikh)}</td><td>${s.minggu}</td><td class="kuat">${esc(namaUnit(s.unit_id))}</td><td>${s.hadir} / ${s.ahli}</td><td>${statusPdf(s, 'kehadiran')}</td></tr>`), 'Belum ada rekod kehadiran.'); }
const cariSesi = (u, t, m) => D.sesi.find(s => s.unit_id === u && s.tahun === +String(t).slice(0, 4) && s.minggu === +m);
async function muatSesi() {
  const kotak = $('#kSenarai'), token = ++K.token; if (!K.unit || !K.minggu || !K.tarikh) { kotak.innerHTML = '<p class="kad kosong">Pilih unit, minggu dan tarikh untuk memaparkan ahli.</p>'; return; }
  const f = unit(K.unit).kategori + '_id'; K.senarai = D.murid.filter(m => m.aktif && m[f] === K.unit); K.hadir = new Set();
  const lama = cariSesi(K.unit, K.tarikh, K.minggu);
  if (lama) { kotak.innerHTML = '<p class="kad kosong">Memuatkan rekod…</p>';
    try { const b = await rpc('butiran_sesi', { p_id: lama.id }); if (token !== K.token || !kotak.isConnected) return;
      b.filter(x => x.hadir).forEach(x => K.hadir.add(x.murid_id)); const ada = new Set(K.senarai.map(m => m.id)); K.senarai = [...K.senarai, ...b.filter(x => !ada.has(x.murid_id)).map(x => ({ ...x, id: x.murid_id }))].sort((a, z) => a.nama.localeCompare(z.nama, 'ms'));
      K.tarikh = lama.tarikh; $('#kTarikh').value = lama.tarikh;
    } catch (e) { if (token === K.token) kotak.innerHTML = `<p class="kad kosong">${esc(e.message)}</p>`; return; } }
  if (!K.senarai.length) { kotak.innerHTML = '<p class="kad kosong">Unit ini belum mempunyai ahli. Tetapkan aktiviti murid di ruangan Admin.</p>'; return; }
  kotak.innerHTML = `${lama ? '<p class="nota">Rekod minggu ini sudah wujud. Simpan semula untuk mengemas kininya.</p>' : ''}<div class="kad"><div class="baris" style="justify-content:space-between;margin-bottom:10px"><b id="kKira"></b><button class="butang lembut kecil" id="kSemua">Tanda semua</button></div><div class="jadual">${jadual(['Bil', 'Nama', 'Tahun', 'Kelas', 'Hadir'], K.senarai.map((m, i) => `<tr><td>${i + 1}</td><td class="kuat"><label for="h${i}" style="font-size:13px">${esc(m.nama)}</label></td><td>${esc(m.tahun)}</td><td>${esc(m.kelas)}</td><td><input type="checkbox" id="h${i}" data-hadir="${m.id}"${K.hadir.has(m.id) ? ' checked' : ''}></td></tr>`), '')}</div><div class="baris" style="justify-content:center;margin-top:16px"><button class="butang" id="kSimpan">Simpan Kehadiran</button></div></div>`;
  const kira = () => { $('#kKira').textContent = `Hadir: ${K.hadir.size} / ${K.senarai.length}`; }; kira();
  $$('[data-hadir]').forEach(c => c.onchange = () => { K.hadir[c.checked ? 'add' : 'delete'](c.dataset.hadir); kira(); });
  $('#kSemua').onclick = () => { const s = K.hadir.size < K.senarai.length; $$('[data-hadir]').forEach(c => { c.checked = s; K.hadir[s ? 'add' : 'delete'](c.dataset.hadir); }); kira(); };
  $('#kSimpan').onclick = e => buat(e.currentTarget, 'Menyimpan dan menjana PDF…', async () => {
    const id = await rpc('simpan_kehadiran', { p_unit: K.unit, p_minggu: +K.minggu, p_tarikh: K.tarikh, p_hadir: [...K.hadir] }); mesej('Kehadiran telah disimpan.'); await pdf('kehadiran', id); if (kotak.isConnected) { rekodKehadiran(); muatSesi(); } });
}

// ---------- Laporan ----------
let bidang = 'kelab';
const medan = (l, n, x = '') => `<label class="medan"><span>${l}</span><input name="${n}" ${x}></label>`;
const LP = (l, a) => `<fieldset class="medan-besar"><legend>${l}</legend><div class="grid" style="grid-template-columns:repeat(3,1fr)">${medan('Lelaki', a + 'lelaki', 'type="number" min="0" max="999" required')}${medan('Perempuan', a + 'perempuan', 'type="number" min="0" max="999" required')}<label class="medan"><span>Jumlah</span><input readonly tabindex="-1" data-jumlah="${a}"></label></div></fieldset>`;
const senaraiStaf = () => `<datalist id="dlStaf">${D.staf.filter(s => s.aktif).map(s => opt(s.nama, s.nama)).join('')}</datalist>`;
function jumlah(f) { $$('[data-jumlah]', f).forEach(j => { const a = j.dataset.jumlah, l = f.elements[a + 'lelaki'].value, p = f.elements[a + 'perempuan'].value; j.value = l === '' && p === '' ? '' : (+l || 0) + (+p || 0); }); }
function pasangHantar(f, bina) {
  let id = crypto.randomUUID(); f.addEventListener('input', () => { id = crypto.randomUUID(); jumlah(f); }); jumlah(f);
  f.onsubmit = e => { e.preventDefault(); buat($('[type=submit]', f), 'Menyimpan dan menjana PDF…', async () => {
    const hantar = id; await rpc('simpan_laporan', { p_id: hantar, ...bina(Object.fromEntries(new FormData(f))) });
    mesej('Laporan telah disimpan.'); f.reset(); id = crypto.randomUUID(); jumlah(f); await pdf('laporan', hantar); }); };
}
function laporan() {
  const jana = (l, n, baris, perlu) => `<div class="medan-besar"><div class="labelbaris"><label for="f_${n}">${l}</label><button type="button" class="butang lembut kecil" data-jana="${n}">✨ Jana cadangan</button></div><textarea id="f_${n}" name="${n}" rows="${baris}" maxlength="6000" ${perlu ? 'required' : ''}></textarea></div>`;
  kandungan.innerHTML = tajuk('Laporan Perjumpaan', 'Laporan disimpan sebagai PDF dalam Google Drive', pautanFolder()) +
  `<div class="subtab">${AKTIF.map(k => `<button data-bidang="${k}" aria-pressed="${k === bidang}">${esc(KAT[k])}</button>`).join('')}</div>
  <form class="kad" id="borangLaporan"><h3>Laporan Aktiviti ${esc(KAT[bidang])}</h3><div class="grid"><label class="medan"><span>Nama ${bidang === 'uniform' ? 'unit' : bidang === 'sukan' ? 'sukan / permainan' : 'kelab / persatuan'}</span><select name="unit" required>${opt('', 'Pilih')}${unitKat(bidang).map(u => opt(u.id, u.nama_laporan)).join('')}</select></label><label class="medan"><span>Minggu perjumpaan</span><select name="minggu" required>${opt('', 'Pilih minggu')}${MINGGU.map(m => opt(m, 'Minggu ' + m)).join('')}</select></label>${medan('Tarikh', 'tarikh', `type="date" required value="${hariIni()}"`)}${medan('Masa', 'masa', 'type="time" required')}${medan('Tempat', 'tempat', 'required maxlength="200"')}</div>
  <p class="malap" style="margin-top:8px;font-size:13px">Minggu mengikut minggu perjumpaan, bukan minggu sesi persekolahan. <span id="autoLP"></span></p>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))">${LP('Kehadiran murid', '')}${LP('Kehadiran guru', 'guru_')}</div>
  <div class="medan-besar">${medan('Aktiviti', 'aktiviti', 'required maxlength="500"')}</div>${jana('Objektif', 'objektif', 5, 1)}${jana('Pelaksanaan', 'pelaksanaan', 6, 1)}${jana('Refleksi', 'refleksi', 4)}
  <div class="medan-besar">${medan('Disediakan oleh', 'disediakan', 'required maxlength="200" list="dlStaf"')}</div>${senaraiStaf()}<div class="baris" style="margin-top:18px"><button type="submit" class="butang">Hantar Laporan</button></div></form>`;
  const f = $('#borangLaporan'), el = f.elements;
  $$('[data-bidang]').forEach(b => b.onclick = async () => { if ((el.aktiviti.value || el.objektif.value) && !await sahkan('Tukar bidang?', '<p>Maklumat yang belum dihantar akan hilang.</p>', 'Tukar', true)) return; bidang = b.dataset.bidang; laporan(); });
  $$('[data-jana]').forEach(b => b.onclick = async () => { const n = b.dataset.jana; if (!el.aktiviti.value.trim()) { mesej('Sila isi medan Aktiviti terlebih dahulu.', true); el.aktiviti.focus(); return; }
    if (el[n].value.trim() && !await sahkan('Ganti teks sedia ada?', '<p>Teks dalam medan ini akan digantikan.</p>', 'Ganti')) return; el[n].value = templat[n](el.aktiviti.value); f.dispatchEvent(new Event('input')); });
  const auto = () => { const s = cariSesi(el.unit.value, el.tarikh.value, el.minggu.value); $('#autoLP').textContent = s ? 'Bilangan murid diisi daripada rekod kehadiran.' : ''; if (s) { el.lelaki.value = s.hadir_l; el.perempuan.value = s.hadir_p; jumlah(f); } };
  ['unit', 'minggu', 'tarikh'].forEach(n => el[n].addEventListener('change', auto));
  pasangHantar(f, v => { const { unit: u, minggu, tarikh: t, ...data } = v; return { p_jenis: bidang, p_nama: unit(u).nama_laporan, p_tarikh: t, p_minggu: +minggu, p_data: data }; });
}

// ---------- Pemantauan ----------
function pemantauan() {
  const N = [['Penilaian aktiviti', [['persediaan_murid', 'Persediaan murid'], ['penumpuan_murid', 'Penumpuan murid'], ['penglibatan_murid', 'Penglibatan murid'], ['aktiviti_kumpulan', 'Aktiviti kumpulan']]], ['Penilaian guru', [['persediaan_guru', 'Persediaan guru'], ['pengetahuan_guru', 'Pengetahuan guru mengenai tajuk'], ['keberkesanan', 'Keberkesanan aktiviti']]]];
  const guru = () => `<div class="baris" style="flex-wrap:nowrap;margin-bottom:8px"><input name="guru" required maxlength="200" list="dlStaf" aria-label="Nama guru penasihat" placeholder="Nama guru penasihat"><button type="button" class="butang bahaya kecil" data-buang aria-label="Buang guru">✕</button></div>`;
  kandungan.innerHTML = tajuk('Borang Pemantauan Kokurikulum', 'Penilaian disimpan sebagai PDF dalam folder Borang Pemantauan') +
  `<form class="kad" id="borangP"><div class="grid">${medan('Nama kelab / sukan / unit', 'nama', 'required maxlength="200" list="dlUnit"')}${medan('Tarikh pemantauan', 'tarikh', `type="date" required value="${hariIni()}"`)}${medan('Masa', 'masa', 'type="time" required')}</div><datalist id="dlUnit">${AKTIF.flatMap(k => unitKat(k)).map(u => opt(u.nama_laporan, u.nama_laporan)).join('')}</datalist>${senaraiStaf()}
  <fieldset class="medan-besar"><legend>Guru penasihat</legend><div id="guru">${guru()}</div><button type="button" class="butang lembut kecil" id="tambahGuru">Tambah guru penasihat</button></fieldset>${LP('Bilangan ahli hadir', '')}<div class="medan-besar">${medan('Tajuk aktiviti', 'tajuk', 'required maxlength="500"')}</div>
  ${N.map(([t, s]) => `<h3 style="margin-top:20px">${t}</h3><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr))">${s.map(([n, l]) => `<fieldset><legend>${l}</legend><div class="pilihan">${['Baik', 'Sederhana', 'Lemah'].map(x => `<label><input type="radio" name="${n}" value="${x}" required>${x}</label>`).join('')}</div></fieldset>`).join('')}</div>`).join('')}
  <label class="medan medan-besar"><span>Ulasan / cadangan</span><textarea name="ulasan" rows="4" maxlength="6000"></textarea></label><div class="medan-besar">${medan('Disediakan oleh', 'disediakan', 'required maxlength="200" list="dlStaf"')}</div><div class="baris" style="margin-top:18px"><button type="submit" class="butang">Hantar Laporan</button></div></form>`;
  const f = $('#borangP'), g = $('#guru'), butang = () => $$('[data-buang]', g).forEach(b => { b.hidden = g.children.length === 1; }); butang();
  $('#tambahGuru').onclick = () => { g.insertAdjacentHTML('beforeend', guru()); butang(); g.lastElementChild.firstElementChild.focus(); };
  g.onclick = e => { const b = e.target.closest('[data-buang]'); if (b) { b.parentElement.remove(); butang(); } };
  pasangHantar(f, v => ({ p_jenis: 'pemantauan', p_nama: v.nama, p_tarikh: v.tarikh, p_minggu: null, p_data: { masa: v.masa, lelaki: v.lelaki, perempuan: v.perempuan, tajuk: v.tajuk, ulasan: v.ulasan, disediakan: v.disediakan, guru_penasihat: $$('[name=guru]', f).map(i => i.value.trim()).filter(Boolean), penilaian: Object.fromEntries(N.flatMap(([, s]) => s.map(([n]) => [n, v[n]]))) } }));
}

// ---------- Admin ----------
let ruang = 'murid', tidakAktif = false;
function admin() {
  kandungan.innerHTML = tajuk('Admin', 'Tetapan murid, staf dan jenis kokurikulum') + `<div class="subtab">${[['murid', 'Murid'], ['import', 'Import Excel'], ['staf', 'Staf'], ['unit', 'Jenis Kokurikulum']].map(([k, l]) => `<button data-ruang="${k}" aria-pressed="${k === ruang}">${l}</button>`).join('')}</div><div id="ruang"></div>`;
  $$('[data-ruang]').forEach(b => b.onclick = () => { ruang = b.dataset.ruang; tidakAktif = false; admin(); });
  ({ murid: adminMurid, import: adminImport, staf: adminStaf, unit: adminUnit })[ruang]($('#ruang'));
}
const pilihUnit = (r, k) => { const v = r[k + '_id'], s = unitKat(k); if (v && !s.some(u => u.id === v)) s.push(unit(v)); return `<td><select data-tetap="${k}_id" data-id="${r.id}" aria-label="${esc(KAT[k])} bagi ${esc(r.nama)}">${opt('', '- Pilih -', v)}${s.map(u => opt(u.id, u.nama, v)).join('')}</select></td>`; };
const togolAktif = () => `<label class="baris" style="font-weight:400"><input type="checkbox" id="tAktif"${tidakAktif ? ' checked' : ''}>Papar rekod tidak aktif</label>`;
/** Pengendali bersama untuk jadual murid dan staf. */
function pasangJadual(kotak, fn, senarai, jenis, lukisJadual, sunting) {
  kotak.addEventListener('change', e => { const s = e.target.closest('[data-tetap]'); if (!s) return; const r = senarai().find(x => x.id === s.dataset.id), lama = r[s.dataset.tetap];
    s.disabled = true; rpc(fn, { p: { id: r.id, [s.dataset.tetap]: s.value } }).then(() => { r[s.dataset.tetap] = s.value || null; }, x => { s.value = lama ?? ''; mesej(x.message, true); }).finally(() => { s.disabled = false; }); });
  kotak.addEventListener('click', async e => { const b = e.target.closest('[data-buat]'); if (!b) return; const r = senarai().find(x => x.id === b.dataset.id), k = b.dataset.buat; if (k === 'sunting') return sunting(r);
    if (k === 'padam' && !await sahkan(`Padam ${jenis}?`, `<p><b>${esc(r.nama)}</b> akan dikeluarkan daripada senarai. Rekod kehadiran lama kekal dan boleh dipulihkan.</p>`, 'Ya, padam', true)) return;
    buat(b, '…', async () => { await rpc(fn, { p: { id: r.id, aktif: k === 'pulih' } }); r.aktif = k === 'pulih'; mesej(r.aktif ? 'Rekod dipulihkan.' : 'Rekod dipadam daripada senarai.'); lukisJadual(); }); });
  $('#tAktif').onchange = e => { tidakAktif = e.target.checked; lukisJadual(); };
}
const tindakan = r => `<td style="white-space:nowrap"><button class="butang lembut kecil" data-buat="sunting" data-id="${r.id}">Sunting</button> <button class="butang ${r.aktif ? 'bahaya' : 'lembut'} kecil" data-buat="${r.aktif ? 'padam' : 'pulih'}" data-id="${r.id}">${r.aktif ? 'Padam' : 'Pulih'}</button></td>`;
function adminMurid(k) {
  k.innerHTML = `<div class="kad baris" style="justify-content:space-between"><button class="butang" id="tambah">Tambah murid</button>${togolAktif()}</div>${htmlPenapis('admin')}<div class="kad jadual" id="jadual"></div>`;
  const isi = (r = {}) => `${medan('Nama', 'nama', `required maxlength="200" value="${esc(r.nama)}"`)}<label class="medan"><span>Jantina</span><select name="jantina" required>${opt('', 'Pilih', r.jantina)}${opt('L', 'Lelaki', r.jantina)}${opt('P', 'Perempuan', r.jantina)}</select></label><label class="medan"><span>Tahun</span><select name="tahun" required>${[...new Set([...SUSUN_TAHUN, ...(r.tahun ? [r.tahun] : [])])].map(t => opt(t, t, r.tahun ?? 'TAHUN SATU')).join('')}</select></label>${medan('Kelas', 'kelas', `required maxlength="60" value="${esc(r.kelas)}" placeholder="Contoh: IXORA"`)}`;
  const lj = () => { $('#jadual').innerHTML = jadual(['Bil', 'Nama', 'Tahun', 'Kelas', 'Kelab', 'Sukan', 'Uniform', 'Rumah', 'Tindakan'], tapisan('admin', D.murid.filter(m => m.aktif !== tidakAktif)).map((m, i) => `<tr><td>${i + 1}</td><td class="kuat">${esc(m.nama)}</td><td>${esc(m.tahun)}</td><td>${esc(m.kelas)}</td>${Object.keys(KAT).map(x => pilihUnit(m, x)).join('')}${tindakan(m)}</tr>`), 'Tiada murid. Muat naik senarai melalui Import Excel.'); };
  $('#tambah').onclick = () => borang('Tambah murid', isi(), async v => { await rpc('simpan_murid', { p: v }); mesej('Murid ditambah.'); });
  pasangPenapis('admin', lj); pasangJadual($('#jadual'), 'simpan_murid', () => D.murid, 'murid', lj, r => borang('Sunting murid', isi(r), async v => { await rpc('simpan_murid', { p: { ...v, id: r.id } }); mesej('Rekod dikemas kini.'); }));
}
function adminStaf(k) {
  k.innerHTML = `<div class="kad baris" style="justify-content:space-between"><div class="baris"><button class="butang" id="tambah">Tambah staf</button><button class="butang lembut" id="pukal">Tambah secara pukal</button></div>${togolAktif()}</div><div class="kad jadual" id="jadual"></div>`;
  const isi = (r = {}) => medan('Nama', 'nama', `required maxlength="200" value="${esc(r.nama)}"`);
  const lj = () => { $('#jadual').innerHTML = jadual(['Bil', 'Nama', 'Kelab', 'Sukan', 'Uniform', 'Rumah', 'Tindakan'], D.staf.filter(s => s.aktif !== tidakAktif).map((s, i) => `<tr><td>${i + 1}</td><td class="kuat">${esc(s.nama)}</td>${Object.keys(KAT).map(x => pilihUnit(s, x)).join('')}${tindakan(s)}</tr>`), 'Tiada staf dalam senarai.'); };
  $('#tambah').onclick = () => borang('Tambah staf', isi(), async v => { await rpc('simpan_staf', { p: v }); mesej('Staf ditambah.'); });
  $('#pukal').onclick = () => borang('Tambah staf secara pukal', '<label class="medan"><span>Satu nama setiap baris</span><textarea name="nama" rows="10" required></textarea></label>', async v => { const h = await rpc('tambah_staf_pukal', { p: v.nama.split('\n') }); mesej(`${h.baharu} staf ditambah. ${h.sedia_ada} sudah wujud.`); }, 'Tambah');
  lj(); pasangJadual($('#jadual'), 'simpan_staf', () => D.staf, 'staf', lj, r => borang('Sunting staf', isi(r), async v => { await rpc('simpan_staf', { p: { ...v, id: r.id } }); mesej('Rekod dikemas kini.'); }));
}
function adminUnit(k) {
  k.innerHTML = Object.entries(KAT).map(([kat, l]) => `<div class="kad"><div class="labelbaris"><h3>${esc(l)}</h3><button class="butang kecil" data-tambah="${kat}">Tambah</button></div><div class="jadual">${jadual(['Nama', 'Nama dalam laporan', 'Status', 'Tindakan'], unitKat(kat, true).map(u => `<tr><td class="kuat">${esc(u.nama)}</td><td>${esc(u.nama_laporan)}</td><td><span class="lencana ${u.aktif ? 'ok' : ''}">${u.aktif ? 'Aktif' : 'Tidak aktif'}</span></td><td><button class="butang lembut kecil" data-sunting="${u.id}">Sunting</button></td></tr>`), 'Tiada rekod.')}</div></div>`).join('');
  const isi = (u = {}) => `${medan('Nama', 'nama', `required maxlength="120" value="${esc(u.nama)}"`)}${medan('Nama dalam laporan', 'nama_laporan', `maxlength="160" value="${esc(u.nama_laporan)}"`)}`;
  k.onclick = e => { const t = e.target.closest('[data-tambah]')?.dataset.tambah, u = unit(e.target.closest('[data-sunting]')?.dataset.sunting);
    if (t) borang('Tambah ' + KAT[t], isi(), async v => { await rpc('simpan_unit', { p: { ...v, kategori: t } }); mesej('Ditambah.'); });
    if (u) borang('Sunting ' + KAT[u.kategori], isi(u) + `<label class="medan"><span>Status</span><select name="aktif">${opt('true', 'Aktif', u.aktif)}${opt('false', 'Tidak aktif', u.aktif)}</select></label>`, async v => { await rpc('simpan_unit', { p: { ...v, id: u.id } }); mesej('Dikemas kini.'); }); };
}
function adminImport(k) {
  k.innerHTML = `<div class="kad"><h3>Muat naik senarai murid</h3><p class="nota">Gunakan fail Excel “Senarai Keseluruhan Murid” (XBA1110). Hanya ID murid, nama, jantina, tahun dan kelas dibaca. No. KP, maklumat waris dan bank tidak dimuat naik.</p><label class="baris" style="font-weight:400;margin-bottom:14px"><input type="checkbox" id="pra">Masukkan murid prasekolah</label><label class="medan"><span>Fail Excel (.xlsx)</span><input type="file" id="fail" accept=".xlsx"></label><div id="hasil" style="margin-top:16px"></div></div>`;
  let baca = null; const h = $('#hasil');
  const semak = async () => { if (!baca) return; const m = baca.murid.filter(x => $('#pra').checked || !ialahPrasekolah(x)); h.innerHTML = '<p>Menyemak…</p>';
    try {
      if (baca.ralat.length) { h.innerHTML = `<p class="kuat">Fail mempunyai ${baca.ralat.length} baris bermasalah. Betulkan dan pilih fail semula.</p><ul>${baca.ralat.slice(0, 20).map(r => `<li>${esc(r)}</li>`).join('')}</ul>`; return; }
      const r = await rpc('import_murid', { p: m, p_sahkan: false }), aktif = D.murid.filter(x => x.aktif).length, besar = aktif && r.tidak_aktif > aktif * .25;
      h.innerHTML = `<div class="kpi">${[['Murid dalam fail', r.jumlah], ['Rekod baharu', r.baharu], ['Akan dikemas kini', r.kemas_kini], ['Akan jadi tidak aktif', r.tidak_aktif]].map(([l, n]) => `<div class="kad">${l}<b>${n}</b></div>`).join('')}</div>${besar ? '<p class="nota" style="background:#fef3c7;color:#92400e;border-color:#f59e0b">Ramai murid sedia ada tiada dalam fail ini. Pastikan fail mengandungi semua kelas.</p>' : ''}<button class="butang" id="sah">Sahkan muat naik</button>`;
      $('#sah').onclick = async e => { const b = e.currentTarget; if (besar && !await sahkan('Teruskan muat naik?', `<p>${r.tidak_aktif} murid akan ditanda tidak aktif.</p>`, 'Teruskan', true)) return;
        buat(b, 'Memuat naik…', async () => { const x = await rpc('import_murid', { p: m, p_sahkan: true }); await muat(); baca = null; mesej(`Selesai: ${x.baharu} baharu, ${x.kemas_kini} dikemas kini, ${x.tidak_aktif} tidak aktif.`); ruang = 'murid'; admin(); }); };
    } catch (e) { h.innerHTML = `<p class="kuat">${esc(e.message)}</p>`; } };
  $('#fail').onchange = async e => { const f = e.target.files[0]; baca = null; h.innerHTML = ''; if (!f) return; try { baca = petakanMurid(await bacaXlsx(await f.arrayBuffer())); if (!baca.murid.length && !baca.ralat.length) throw new Error('Tiada data murid dalam fail ini.'); await semak(); } catch (x) { h.innerHTML = `<p class="kuat">${esc(x.message)}</p>`; } };
  $('#pra').onchange = semak;
}

// ---------- Navigasi ----------
const ik = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const HALAMAN = {
  dashboard: ['Dashboard', dashboard, ik('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>')], murid: ['Murid', murid, ik('<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 3 9 3 12 0v-5"/>')],
  staf: ['Staf', staf, ik('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>')], kehadiran: ['Kehadiran', kehadiran, ik('<rect x="4" y="4" width="16" height="17" rx="2"/><path d="M8 2v4M16 2v4M8 13l3 3 5-6"/>')],
  laporan: ['Laporan', laporan, ik('<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 13h7M9 17h7"/>')], pemantauan: ['Pantau', pemantauan, ik('<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5M8 11l2 2 4-4"/>')],
  admin: ['Admin', admin, ik('<path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h8M16 18h4"/><circle cx="16" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="14" cy="18" r="2"/>')]
};
const semasa = () => HALAMAN[location.hash.slice(1)] ? location.hash.slice(1) : 'dashboard';
function lukis() { const h = semasa(); $('#nav').innerHTML = Object.entries(HALAMAN).map(([k, [l, , i]]) => `<a href="#${k}"${k === h ? ' aria-current="page"' : ''}>${i}${l}</a>`).join(''); if (dimuat) HALAMAN[h][1](); }
addEventListener('hashchange', () => { lukis(); scrollTo(0, 0); kandungan.focus({ preventScroll: true }); });
document.addEventListener('click', e => { const b = e.target.closest('[data-pdf]'); if (b) buat(b, 'Menyimpan…', async () => { await pdf(b.dataset.pdf, b.dataset.id); if (semasa() === 'dashboard') dashboard(); else if ($('#kRekod')) rekodKehadiran(); }); });
async function mula() { try { await muat(); lukis(); } catch (e) { kandungan.innerHTML = `<div class="kosong"><p>${esc(e.message)}</p><p style="margin-top:14px"><button class="butang" id="ulang">Cuba lagi</button></p></div>`; $('#ulang').onclick = mula; } }
// Peranti lain mungkin telah mengubah data; muat semula paparan bacaan apabila kembali ke aplikasi.
document.addEventListener('visibilitychange', () => { if (!document.hidden && dimuat && !dialog.open && ['dashboard', 'murid', 'staf'].includes(semasa()) && !/INPUT|SELECT/.test(document.activeElement?.tagName)) muat().then(lukis, () => {}); });
let pasang; addEventListener('beforeinstallprompt', e => { e.preventDefault(); pasang = e; $('#pasang').hidden = false; }); $('#pasang').onclick = () => { pasang?.prompt(); $('#pasang').hidden = true; };
$('#tahunIni').textContent = new Date().getFullYear(); lukis(); mula();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
