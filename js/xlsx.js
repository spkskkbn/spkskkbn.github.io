// Pembaca .xlsx ringkas tanpa pustaka luar. Fail diproses dalam peranti pengguna sahaja.
const teks = b => new TextDecoder().decode(b);
const nyah = s => s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(lt|gt|quot|apos|amp));/gi, (_, h, d, n) =>
  h ? String.fromCodePoint(parseInt(h, 16)) : d ? String.fromCodePoint(+d) : { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' }[n.toLowerCase()]);
const isiT = x => [...x.replace(/<rPh[\s\S]*?<\/rPh>/g, '').matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(m => nyah(m[1])).join('');

async function bukaZip(buf) {
  const u = new Uint8Array(buf), v = new DataView(u.buffer, u.byteOffset, u.byteLength);
  let e = u.length - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('Fail ini bukan fail Excel .xlsx yang sah');
  const fail = new Map(); let p = v.getUint32(e + 16, true);
  for (let i = v.getUint16(e + 10, true); i > 0; i--) {
    const n = v.getUint16(p + 28, true), nama = teks(u.subarray(p + 46, p + 46 + n));
    fail.set(nama, { kaedah: v.getUint16(p + 10, true), saiz: v.getUint32(p + 20, true), asal: v.getUint32(p + 24, true), mula: v.getUint32(p + 42, true) });
    p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return async nama => {
    const f = fail.get(nama); if (!f) return null;
    if (f.asal > 80e6) throw new Error('Fail Excel terlalu besar');
    const m = f.mula + 30 + v.getUint16(f.mula + 26, true) + v.getUint16(f.mula + 28, true), d = u.subarray(m, m + f.saiz);
    if (f.kaedah === 0) return teks(d);
    return new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  };
}

/** @returns {Promise<string[][]>} baris bagi helaian pertama */
export async function bacaXlsx(buf) {
  const ambil = await bukaZip(buf);
  const wb = await ambil('xl/workbook.xml'); if (!wb) throw new Error('Fail ini bukan fail Excel .xlsx yang sah');
  const rid = wb.match(/<sheet\s[^>]*?r:id="([^"]+)"/)?.[1];
  const rel = [...(await ambil('xl/_rels/workbook.xml.rels') || '').matchAll(/<Relationship\s[^>]*>/g)].map(m => m[0]).find(r => r.includes(`Id="${rid}"`));
  const sasar = rel?.match(/Target="([^"]+)"/)?.[1] || 'worksheets/sheet1.xml';
  const xml = await ambil(sasar.startsWith('/') ? sasar.slice(1) : 'xl/' + sasar);
  if (!xml) throw new Error('Helaian Excel tidak dijumpai');
  const kongsi = [...(await ambil('xl/sharedStrings.xml') || '').matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => isiT(m[1]));
  const baris = [];
  for (const r of xml.matchAll(/<row(?:\s[^>]*)?>([\s\S]*?)<\/row>/g)) {
    const b = [];
    for (const c of r[1].matchAll(/<c(\s[^>]*?)?(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const a = c[1] || '', isi = c[2] || '', huruf = a.match(/\sr="([A-Z]+)/)?.[1], jenis = a.match(/\st="(\w+)"/)?.[1];
      const i = huruf ? [...huruf].reduce((n, h) => n * 26 + h.charCodeAt(0) - 64, 0) - 1 : b.length;
      let v = isi.match(/<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/)?.[1] ?? '';
      if (jenis === 's') v = kongsi[+v] ?? ''; else if (jenis === 'inlineStr') v = isiT(isi); else v = nyah(v);
      if (!jenis && /e\+?\d+$/i.test(v)) v = Number(v).toFixed(0);
      b[i] = v;
    }
    baris.push(Array.from(b, x => x ?? ''));
  }
  return baris;
}

const kemas = s => String(s ?? '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase();

/** Ambil hanya lajur yang diperlukan. No. KP, waris, alamat dan bank tidak disentuh. */
export function petakanMurid(baris) {
  const LAJUR = { id_murid: /^ID MURID$/, nama: /^NAMA( MURID)?$/, jantina: /^JANTINA$/, tahun: /^TAHUN( ?\/ ?TINGKATAN)?$/, kelas: /^(NAMA )?KELAS$/ };
  const LABEL = { id_murid: 'ID MURID', nama: 'NAMA', jantina: 'JANTINA', tahun: 'TAHUN / TINGKATAN', kelas: 'NAMA KELAS' };
  let terbaik = { n: 0 };
  baris.slice(0, 30).forEach((b, i) => {
    const peta = {}; for (const [k, re] of Object.entries(LAJUR)) { const j = b.findIndex(x => re.test(kemas(x))); if (j >= 0) peta[k] = j; }
    const n = Object.keys(peta).length; if (n > terbaik.n) terbaik = { n, i, peta };
  });
  const tiada = Object.keys(LAJUR).filter(k => !(terbaik.peta && k in terbaik.peta));
  if (tiada.length) throw new Error('Lajur wajib tidak dijumpai: ' + tiada.map(k => LABEL[k]).join(', '));
  const murid = [], ralat = [], dilihat = new Set();
  baris.slice(terbaik.i + 1).forEach((b, k) => {
    const g = n => kemas(b[terbaik.peta[n]]), no = terbaik.i + k + 2;
    if (!g('id_murid') && !g('nama')) return;
    const r = { id_murid: g('id_murid'), nama: g('nama'), tahun: g('tahun'), kelas: g('kelas'), jantina: { LELAKI: 'L', L: 'L', PEREMPUAN: 'P', P: 'P' }[g('jantina')] };
    const kosong = Object.keys(LABEL).filter(n => !r[n]);
    if (kosong.length) ralat.push(`Baris ${no}: ${kosong.map(n => LABEL[n]).join(', ')} tiada atau tidak sah`);
    else if (dilihat.has(r.id_murid)) ralat.push(`Baris ${no}: ID MURID berulang`);
    else { dilihat.add(r.id_murid); murid.push(r); }
  });
  return { murid, ralat };
}
export const ialahPrasekolah = m => /PRA ?SEKOLAH/.test(m.tahun);
