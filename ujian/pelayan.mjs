// Pelayan ujian tempatan: PGlite + murid REKAAN + PDF olok-olok. Tidak menyentuh Supabase atau Drive.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { pathToFileURL } from 'node:url';

const { PGlite } = await import(process.env.PGLITE ? pathToFileURL(process.env.PGLITE).href : '@electric-sql/pglite');
const db = new PGlite();
await db.exec('create role anon; create role authenticated; create role service_role;');
for (const f of fs.readdirSync('supabase/migrations').sort()) await db.exec(fs.readFileSync('supabase/migrations/' + f, 'utf8'));
const kod = vm.createContext({});
vm.runInContext(fs.readFileSync('apps-script/Kod.js', 'utf8'), kod);
const satu = async (q, p) => { const r = (await db.query(q, p)).rows[0]; return r ? Object.values(r)[0] : null; };
let gagal = false;
const html = new Map();
const JENIS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const hujah = (fungsi, v) => (v && typeof v === 'object' && (!Array.isArray(v) || fungsi === 'import_murid') ? JSON.stringify(v) : v);

http.createServer(async (q, s) => {
  const u = new URL(q.url, 'http://x');
  const json = (o, k = 200) => { s.writeHead(k, { 'content-type': 'application/json' }); s.end(JSON.stringify(o)); };
  try {
    if (q.method === 'POST') {
      let b = '';
      for await (const c of q) b += c;
      const a = b ? JSON.parse(b) : {};
      if (u.pathname === '/ujian/gagal') { gagal = a.gagal; return json({ gagal }); }
      if (u.pathname.startsWith('/rest/v1/rpc/')) {
        const n = u.pathname.split('/').pop().replace(/\W/g, ''), k = Object.keys(a);
        const param = k.map((x, i) => x.replace(/\W/g, '') + ' => $' + (i + 1)).join(',');
        await db.exec('set role anon');
        try { return json(await satu('select public.' + n + '(' + param + ')', k.map(x => hujah(n, a[x])))); }
        catch (e) { return json({ code: e.code, message: e.message }, 400); }
        finally { await db.exec('reset role'); }
      }
      if (u.pathname === '/functions/v1/jana-pdf') {
        const d = await satu('select data_pdf($1,$2)', [a.jenis, a.id]);
        html.set(kod.namaFail(d), kod.binaHtml(d));
        if (gagal) {
          await db.query('select tanda_pdf($1,$2,null,null,$3)', [a.jenis, a.id, 'olok']);
          return json({ ok: false, ralat: 'PDF gagal disimpan ke Google Drive. Rekod selamat; sila cuba semula.' }, 502);
        }
        await db.query('select tanda_pdf($1,$2,$3,$4,null)', [a.jenis, a.id, 'olok', 'https://drive.google.com/file/d/olok/view']);
        return json({ ok: true });
      }
    }
    if (u.pathname === '/ujian/html') return json([...html]);
    // Pastikan ujian tempatan tidak sekali-kali menyentuh pangkalan data sebenar.
    if (u.pathname === '/js/tetapan.js') { s.writeHead(200, { 'content-type': 'text/javascript' }); return s.end("export const SUPABASE_URL='',SUPABASE_KEY='',FOLDER_LAPORAN='https://drive.google.com/';"); }
    const f = path.join(process.cwd(), u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname));
    if (!f.startsWith(process.cwd() + path.sep) || !JENIS[path.extname(f)] || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
    s.writeHead(200, { 'content-type': JENIS[path.extname(f)], 'cache-control': 'no-store' });
    s.end(fs.readFileSync(f));
  } catch (e) { json({ message: String(e) }, 500); }
}).listen(8787, '127.0.0.1', () => console.log('http://localhost:8787'));
