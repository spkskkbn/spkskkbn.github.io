import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import zlib from 'node:zlib';
import { bacaXlsx, petakanMurid, ialahPrasekolah } from '../js/xlsx.js';
function zip(fail) { // zip minimum untuk data rekaan
  const L = [], C = []; let pos = 0;
  for (const [n, s] of Object.entries(fail)) { const d = zlib.deflateRawSync(s), nb = Buffer.from(n), h = Buffer.alloc(30), c = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(8, 8); h.writeUInt32LE(d.length, 18); h.writeUInt16LE(nb.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(d.length, 20); c.writeUInt32LE(s.length, 24); c.writeUInt16LE(nb.length, 28); c.writeUInt32LE(pos, 42);
    L.push(h, nb, d); C.push(c, nb); pos += 30 + nb.length + d.length; }
  const cd = Buffer.concat(C), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(Object.keys(fail).length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(pos, 16);
  return Buffer.concat([...L, cd, e]);
}
const T = ['BIL.', 'ID MURID', 'NAMA', 'NO. PENGENALAN', 'TAHUN / TINGKATAN', 'NAMA KELAS', 'JANTINA'];
test('membaca xlsx: rentetan kongsi, nombor dan entiti', async () => {
  const b = await bacaXlsx(zip({ 'xl/workbook.xml': '<workbook><sheets><sheet name="A" sheetId="1" r:id="r1"/></sheets></workbook>', 'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Id="r1" Target="worksheets/sheet1.xml"/></Relationships>',
    'xl/sharedStrings.xml': '<sst><si><t>A &amp; B</t></si><si><r><t>C</t></r><r><t xml:space="preserve"> D</t></r></si></sst>', 'xl/worksheets/sheet1.xml': '<sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1"/><c r="C1" t="s"><v>1</v></c><c r="D1"><v>1.23456789012E+11</v></c></row></sheetData>' }));
  assert.deepEqual(b, [['A & B', '', 'C D', '123456789012']]);
});
test('pengepala dikesan; No. KP tidak dibaca; baris rosak dilaporkan', () => {
  const { murid, ralat } = petakanMurid([['SENARAI'], T, ['1', '11', ' ali  bin', '990101121234', 'TAHUN SATU', 'IXORA', 'LELAKI'], ['2', '11', 'B', 'x', 'TAHUN SATU', 'IXORA', 'LELAKI'], ['3', '13', 'C', 'x', '', 'IXORA', 'PEREMPUAN'], ['4', '14', 'D', 'x', 'PRASEKOLAH', 'IXORA', 'PEREMPUAN'], []]);
  assert.deepEqual(murid[0], { id_murid: '11', nama: 'ALI BIN', tahun: 'TAHUN SATU', kelas: 'IXORA', jantina: 'L' });
  assert.equal(murid.length, 2); assert.equal(ralat.length, 2); assert.ok(ialahPrasekolah(murid[1])); assert.ok(!JSON.stringify(murid).includes('990101121234'));
});
test('fail salah ditolak dengan mesej jelas', async () => {
  assert.throws(() => petakanMurid([['NAMA', 'KELAS']]), /ID MURID.*JANTINA.*TAHUN/); await assert.rejects(bacaXlsx(Buffer.from('bukan excel sama sekali, hanya teks')), /bukan fail Excel/);
});
const F = process.env.FAIL_MURID;
test('fail sekolah sebenar (kiraan sahaja)', { skip: !F }, async () => {
  const { murid, ralat } = petakanMurid(await bacaXlsx(fs.readFileSync(F)));
  assert.equal(murid.length, 384); assert.equal(ralat.length, 0); assert.equal(murid.filter(ialahPrasekolah).length, 50);
});
