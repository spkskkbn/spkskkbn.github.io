// Menjana PDF daripada rekod tersimpan. Pelayar hanya menghantar {jenis, id}.
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const balas = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwTVv2zvFr-oFKF8IBVx2Y8f0ZMCz9DaGYABJwjlcl1TlL7ElK8e7kxgXwGh9RyqpwstA/exec";
const URL_ = Deno.env.get("SUPABASE_URL")!;
const KUNCI = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Object.values(JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"))[0] as string;

async function rpc(nama: string, arg: unknown) {
  const r = await fetch(`${URL_}/rest/v1/rpc/${nama}`, {
    method: "POST", body: JSON.stringify(arg),
    headers: { apikey: KUNCI, "Content-Type": "application/json", ...(KUNCI.startsWith("ey") ? { Authorization: `Bearer ${KUNCI}` } : {}) },
  });
  if (!r.ok) throw new Error(`${nama}: ${r.status} ${await r.text()}`);
  return r.status === 204 ? null : await r.json();
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return balas({ ok: false, ralat: "Kaedah tidak dibenarkan" }, 405);
  let jenis = "", id = "";
  try {
    ({ jenis, id } = await req.json());
    if (!["kehadiran", "laporan"].includes(jenis) || !/^[0-9a-f-]{36}$/i.test(id)) return balas({ ok: false, ralat: "Permintaan tidak sah" }, 400);
    if (!await rpc("data_pdf", { p_jenis: jenis, p_id: id })) return balas({ ok: false, ralat: "Rekod tidak dijumpai" }, 404);
    const r = await fetch(APPS_SCRIPT_URL, {
      method: "POST", redirect: "follow", headers: { "Content-Type": "text/plain" }, signal: AbortSignal.timeout(100_000),
      body: JSON.stringify({ jenis, id }),
    });
    const t = await r.text();
    let h; try { h = JSON.parse(t); } catch { throw new Error(`Apps Script membalas ${r.status} bukan JSON`); }
    if (!h.ok || !h.id || !h.saiz) throw new Error(h.ralat ?? "Fail PDF tidak disahkan");
    await rpc("tanda_pdf", { p_jenis: jenis, p_id: id, p_pdf_id: h.id, p_url: h.url, p_ralat: null });
    return balas({ ok: true, url: h.url, nama: h.nama });
  } catch (e) {
    console.error(String(e));
    if (id) await rpc("tanda_pdf", { p_jenis: jenis, p_id: id, p_pdf_id: null, p_url: null, p_ralat: String(e).slice(0, 500) }).catch(() => {});
    return balas({ ok: false, ralat: "PDF gagal disimpan ke Google Drive. Rekod selamat; sila cuba semula." }, 502);
  }
});
