import { SUPABASE_URL, SUPABASE_KEY } from './tetapan.js';
async function hantar(laluan, badan, had) {
  let r;
  try {
    r = await fetch(SUPABASE_URL + laluan, { method: 'POST', body: JSON.stringify(badan), signal: AbortSignal.timeout(had), headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' } });
  } catch { throw new Error(navigator.onLine ? 'Pelayan tidak memberi respons. Sila cuba lagi.' : 'Tiada sambungan internet. Sila sambung dan cuba lagi.'); }
  const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch { /* bukan JSON */ }
  if (!r.ok) throw new Error(j?.ralat || (j?.code === 'P0001' && j.message) || 'Data tidak dapat disimpan. Sila semak maklumat dan cuba lagi.');
  return j;
}
export const rpc = (nama, arg = {}) => hantar('/rest/v1/rpc/' + nama, arg, 30000);
export const janaPdf = (jenis, id) => hantar('/functions/v1/jana-pdf', { jenis, id }, 120000);
