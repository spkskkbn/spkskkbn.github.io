import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
const { PGlite } = await import(process.env.PGLITE ? pathToFileURL(process.env.PGLITE).href : '@electric-sql/pglite');
const db = new PGlite();
await db.exec('create role anon; create role authenticated; create role service_role;');
for (const f of fs.readdirSync('supabase/migrations').sort()) await db.exec(fs.readFileSync('supabase/migrations/' + f, 'utf8'));
await db.exec('set role anon');
const satu = async (q, p) => Object.values((await db.query(q, p)).rows[0])[0];
const data = () => satu('select data_awal()');
const imp = (r, s = true) => satu('select import_murid($1::jsonb,$2)', [JSON.stringify(r), s]);
const R = (i, nama, x = {}) => ({ id_murid: 'M' + i, nama, jantina: i % 2 ? 'L' : 'P', tahun: 'TAHUN SATU', kelas: 'IXORA', ...x });
const unit = async (kategori, nama) => (await data()).unit.find(u => u.kategori === kategori && u.nama === nama).id;

test('pratonton tidak mengubah data', async () => {
  assert.deepEqual(await imp([R(1, 'ALI')], false), { jumlah: 1, baharu: 1, kemas_kini: 0, tidak_aktif: 0 });
  assert.equal((await data()).murid.length, 0);
});
test('import semula: tiada pendua, aktiviti kekal, murid hilang jadi tidak aktif', async () => {
  await satu('select simpan_murid($1::jsonb)', [JSON.stringify({ nama: 'manual  satu', tahun: 'tahun satu', kelas: 'ixora' })]);
  const a = await imp([R(1, 'ALI'), R(2, 'SITI'), R(3, 'MANUAL SATU')]);
  assert.equal(a.baharu, 2); assert.equal((await data()).murid.length, 3);
  const ali = (await data()).murid.find(m => m.nama === 'ALI'); const kelab = await unit('kelab', 'KELAB SPBT');
  await satu('select simpan_murid($1::jsonb)', [JSON.stringify({ id: ali.id, kelab_id: kelab })]);
  const b = await imp([R(1, 'ALI BIN ABU', { tahun: 'TAHUN DUA' }), R(3, 'MANUAL SATU')]);
  assert.deepEqual(b, { jumlah: 2, baharu: 0, kemas_kini: 1, tidak_aktif: 1 });
  const m = (await data()).murid; const s = m.find(x => x.id === ali.id);
  assert.equal(m.length, 3); assert.equal(s.kelab_id, kelab); assert.equal(s.tahun, 'TAHUN DUA'); assert.equal(m.find(x => x.nama === 'SITI').aktif, false);
  await imp([R(1, 'ALI BIN ABU'), R(2, 'SITI'), R(3, 'MANUAL SATU')]); assert.ok((await data()).murid.every(x => x.aktif));
});
test('ID MURID tidak dihantar ke pelayar', async () => assert.ok(!JSON.stringify(await data()).includes('id_murid')));
test('baris rosak atau berulang ditolak tanpa mengubah data', async () => {
  const sblm = JSON.stringify(await data());
  await assert.rejects(imp([R(1, 'A'), R(1, 'B')])); await assert.rejects(imp([])); await assert.rejects(imp([R(9, '')]));
  assert.equal(JSON.stringify(await data()), sblm);
});
test('anon tiada akses terus', async () => {
  await assert.rejects(db.query('select * from spk.murid')); await assert.rejects(db.query('delete from spk.laporan'));
  await assert.rejects(db.query("select tanda_pdf('kehadiran', gen_random_uuid(), 'x','x',null)"));
});
test('kategori unit mesti sepadan', async () => {
  const m = (await data()).murid[0];
  await assert.rejects(satu('select simpan_murid($1::jsonb)', [JSON.stringify({ id: m.id, kelab_id: await unit('sukan', 'KELAB BADMINTON') })]), /tidak sepadan/);
});
test('staf pukal tanpa pendua', async () => {
  assert.deepEqual(await satu('select tambah_staf_pukal($1)', [['Ali', 'ALI ', 'Siti', '']]), { baharu: 2, sedia_ada: 0 });
  assert.deepEqual(await satu('select tambah_staf_pukal($1)', [['ali', 'Abu']]), { baharu: 1, sedia_ada: 1 });
});
test('kehadiran: satu sesi seminggu, kiraan L/P, sejarah kekal selepas tukar unit', async () => {
  const k = await unit('kelab', 'KELAB SPBT'), k2 = await unit('kelab', 'KELAB SENI BUDAYA');
  await assert.rejects(satu("select simpan_kehadiran($1,2,'2026-05-13','{}')", [await unit('kelab', 'KELAB PENCEGAHAN JENAYAH')]), /belum mempunyai ahli/);
  const ms = (await data()).murid;
  for (const m of ms) await satu('select simpan_murid($1::jsonb)', [JSON.stringify({ id: m.id, kelab_id: k })]);
  const s1 = await satu("select simpan_kehadiran($1,1,'2026-05-13',$2)", [k, [ms[0].id]]);
  const s2 = await satu("select simpan_kehadiran($1,1,'2026-05-14',$2)", [k, ms.map(m => m.id)]);
  assert.equal(s1, s2); let s = (await data()).sesi; assert.equal(s.length, 1); assert.equal(s[0].hadir, 3); assert.equal(s[0].hadir_l + s[0].hadir_p, 3);
  await satu('select simpan_murid($1::jsonb)', [JSON.stringify({ id: ms[0].id, kelab_id: k2 })]);
  await satu("select simpan_kehadiran($1,1,'2026-05-14',$2)", [k, ms.map(m => m.id)]);
  assert.equal((await data()).sesi[0].ahli, 3); assert.equal((await satu('select butiran_sesi($1)', [s1])).length, 3);
});
test('laporan berulang tidak mencipta pendua; status PDF', async () => {
  const id = '11111111-1111-4111-8111-111111111111', q = "select simpan_laporan($1,'kelab','Kelab SPBT','2026-05-06',9,$2::jsonb)", d = JSON.stringify({ aktiviti: '<b>x</b>', disediakan: "O'Neil" });
  await satu(q, [id, d]); await satu(q, [id, d]); let l = (await data()).laporan; assert.equal(l.length, 1); assert.equal(l[0].pdf_status, 'menunggu'); assert.equal(l[0].tahun, 2026);
  await db.exec('reset role; set role service_role');
  assert.equal((await satu("select data_pdf('laporan',$1)", [id])).aktiviti, '<b>x</b>');
  await db.query("select tanda_pdf('laporan',$1,null,null,'Drive gagal')", [id]); await db.exec('reset role; set role anon');
  assert.equal((await data()).laporan[0].pdf_status, 'gagal');
});
