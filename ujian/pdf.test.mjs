import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
const c = vm.createContext({}); vm.runInContext(fs.readFileSync('apps-script/Kod.js', 'utf8'), c);
const L = { jenis: 'laporan', kategori: 'kelab', nama: 'Persatuan Sains & Matematik', minggu: 12, tarikh: '2026-06-09', masa: '07:20', lelaki: 18, perempuan: 13, guru_lelaki: 2, guru_perempuan: 1, objektif: '1. a\n2. <script>', disediakan: 'X' };
test('nama fail sama dengan fail sedia ada di Drive', () => {
  assert.equal(c.namaFail(L), '2026_Minggu 12_Persatuan_Sains_&_Matematik_2026-6-9.pdf');
  assert.equal(c.namaFail({ jenis: 'kehadiran', nama: 'KELAB BOLA JARING', minggu: 11, tarikh: '2026-05-12' }), 'KELAB BOLA JARING_Minggu 11_12/05/2026.pdf');
});
test('laporan aktiviti', () => { const h = c.binaHtml(L); for (const s of ['09/06/2026', '07:20 Pagi', '>31<', '1. a<br>2. &lt;script&gt;', 'Disahkan oleh']) assert.ok(h.includes(s), s); });
test('pemantauan mencetak semua medan', () => {
  const h = c.binaHtml({ ...L, kategori: 'pemantauan', tajuk: 'TJ', ulasan: 'UL', guru_penasihat: ['G1', 'G2'], penilaian: { persediaan_murid: 'N1', penumpuan_murid: 'N2', penglibatan_murid: 'N3', aktiviti_kumpulan: 'N4', persediaan_guru: 'N5', pengetahuan_guru: 'N6', keberkesanan: 'N7' } });
  for (const s of ['TJ', 'UL', 'G1<br>G2', 'N1', 'N2', 'N3', 'N4', 'N5', 'N6', 'N7']) assert.ok(h.includes(s), s);
});
test('kehadiran: lajur NO KP kekal kosong', () => { const h = c.binaHtml({ jenis: 'kehadiran', kategori: 'sukan', nama: 'K', minggu: 1, tarikh: '2026-05-12', murid: [{ nama: 'A', tahun: 'T', kelas: 'I', hadir: false }] }); assert.ok(h.includes('<th>NO KP</th>') && h.includes('<td>A</td><td></td><td>T</td>') && h.includes('TIDAK HADIR')); });
