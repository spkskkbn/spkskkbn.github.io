/* SPKSKKBN: menjana PDF dan menyimpannya dalam 004. KOKURIKULUM/001. SPKSKKBN.
   Reka bentuk dan nama fail mengikut skrip asal "Dahsboard Pelaporan" dan
   "Kehadiran Perjumpaan Kokurikulum". Hanya {jenis, id} diterima; kandungan sentiasa diambil
   terus daripada pangkalan data, jadi orang luar tidak boleh mencipta PDF dengan kandungan sendiri. */
/* SUPABASE_URL, SUPABASE_KEY dan FOLDER ditakrifkan dalam Tetapan.js (tidak diterbitkan; lihat Tetapan.contoh.js). */
var BIDANG = { kelab: 'Kelab & Persatuan', sukan: 'Sukan & Permainan', uniform: 'Unit Beruniform', pemantauan: 'Pemantauan' };

function doPost(e) {
  try {
    var m = JSON.parse(e.postData.contents);
    var d = ambil_(m.jenis, m.id), induk = d && FOLDER[d.jenis] && FOLDER[d.jenis][d.kategori];
    if (!induk) throw new Error('Kategori tidak sah');
    var blob = Utilities.newBlob(binaHtml(d), 'text/html').getAs('application/pdf').setName(namaFail(d));
    var fail = folderTahun_(DriveApp.getFolderById(induk), String(d.tarikh).slice(0, 4)).createFile(blob);
    // Simpanan semula: PDF lama sistem ini dihantar ke tong sampah selepas yang baharu berjaya.
    if (d.pdf_id && d.pdf_id !== fail.getId()) { try { DriveApp.getFileById(d.pdf_id).setTrashed(true); } catch (x) {} }
    return balas_({ ok: true, id: fail.getId(), url: fail.getUrl(), nama: fail.getName(), saiz: fail.getSize() });
  } catch (err) { return balas_({ ok: false, ralat: String(err) }); }
}
function ambil_(jenis, id) {
  if (!/^(kehadiran|laporan)$/.test(jenis) || !/^[0-9a-f-]{36}$/i.test(id)) throw new Error('Permintaan tidak sah');
  var r = UrlFetchApp.fetch(SUPABASE_URL + '/rest/v1/rpc/data_pdf', { method: 'post', contentType: 'application/json', headers: { apikey: SUPABASE_KEY }, payload: JSON.stringify({ p_jenis: jenis, p_id: id }), muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('Pangkalan data membalas ' + r.getResponseCode());
  return JSON.parse(r.getContentText());
}
function doGet() { return balas_({ ok: true, sistem: 'SPKSKKBN' }); }
function balas_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function folderTahun_(induk, tahun) {
  var kunci = LockService.getScriptLock(); kunci.waitLock(20000);
  try { var f = induk.getFoldersByName(tahun); return f.hasNext() ? f.next() : induk.createFolder(tahun); } finally { kunci.releaseLock(); }
}
/* Jalankan sekali dalam editor untuk memberi kebenaran Drive. */
function beriKebenaran() { UrlFetchApp.getRequest(SUPABASE_URL); Logger.log(DriveApp.getFolderById(FOLDER.laporan.kelab).getName()); }

function esc_(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function perenggan_(t) { return String(t || '').split(/\n+/).map(function (x) { return esc_(x.trim()); }).filter(String).join('<br>') || '-'; }
function tarikhPapar_(t) { var p = String(t).split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
function masaPapar_(m) { if (!m) return '-'; var h = parseInt(m, 10); return esc_(m) + (h < 12 ? ' Pagi' : h < 19 ? ' Petang' : ' Malam'); }

function namaFail(d) {
  if (d.jenis === 'kehadiran') return d.nama.toUpperCase() + '_Minggu ' + d.minggu + '_' + tarikhPapar_(d.tarikh) + '.pdf';
  var p = String(d.tarikh).split('-').map(Number);
  return p[0] + '_' + (d.minggu ? 'Minggu ' + d.minggu : 'Minggu') + '_' + d.nama.replace(/\s+/g, '_') + '_' + p.join('-') + '.pdf';
}
function binaHtml(d) { return d.jenis === 'kehadiran' ? htmlKehadiran_(d) : htmlLaporan_(d); }

function htmlKehadiran_(d) {
  var baris = d.murid.map(function (m, i) {
    return '<tr><td>' + (i + 1) + '</td><td>' + esc_(m.nama) + '</td><td></td><td>' + esc_(m.tahun) + '</td><td>' + esc_(m.kelas) + '</td><td>' + (m.hadir ? 'HADIR' : 'TIDAK HADIR') + '</td></tr>';
  }).join('');
  return '<!DOCTYPE html><html><head><meta charset="UTF-8"><style>body{font-family:Arial;font-size:12px;}table{width:100%;border-collapse:collapse;font-size:10px;}th,td{border:1px solid #000;padding:4px;text-align:center;}</style></head><body>' +
    '<h2 style="text-align:center">' + esc_(BIDANG[d.kategori].toUpperCase()) + '</h2><h3 style="text-align:center">' + esc_(d.nama) + '</h3>' +
    '<p><strong>Minggu:</strong> ' + esc_(d.minggu) + ' | <strong>Tarikh:</strong> ' + tarikhPapar_(d.tarikh) + '</p>' +
    '<table><thead><tr><th>BIL</th><th>NAMA</th><th>NO KP</th><th>TAHUN</th><th>KELAS</th><th>KEHADIRAN</th></tr></thead><tbody>' + baris + '</tbody></table>' +
    '<p style="margin-top:30px">Disediakan oleh:</p></body></html>';
}

function htmlLaporan_(d) {
  var P = d.kategori === 'pemantauan';
  function b(l, v) { return '<tr><td class="label">' + l + '</td><td>' + v + '</td></tr>'; }
  function t(x) { return esc_(x) || '-'; }
  function bil(tajuk, l, p) {
    l = Number(l) || 0; p = Number(p) || 0;
    return '<div class="section">' + tajuk + '</div><table><tr><th>Lelaki</th><th>Perempuan</th><th>Jumlah</th></tr><tr><td align="center">' + l + '</td><td align="center">' + p + '</td><td align="center">' + (l + p) + '</td></tr></table>';
  }
  var isi = '<table>' + b(P ? 'Nama Kelab/Sukan/Unit' : 'Nama Aktiviti', t(d.nama)) + b('Tarikh', tarikhPapar_(d.tarikh)) + b('Masa', masaPapar_(d.masa)) +
    (P ? b('Guru Penasihat', (d.guru_penasihat || []).map(esc_).join('<br>') || '-') : b('Tempat', t(d.tempat))) + '</table>';
  if (P) {
    var n = d.penilaian || {};
    isi += bil('Bilangan Ahli Hadir', d.lelaki, d.perempuan) + '<table>' + b('Tajuk Aktiviti', t(d.tajuk)) + '</table>' +
      '<div class="section">Penilaian Aktiviti</div><table>' + b('Persediaan Murid', t(n.persediaan_murid)) + b('Penumpuan Murid', t(n.penumpuan_murid)) +
      b('Penglibatan Murid', t(n.penglibatan_murid)) + b('Aktiviti Kumpulan', t(n.aktiviti_kumpulan)) + '</table>' +
      '<div class="section">Penilaian Guru</div><table>' + b('Persediaan Guru', t(n.persediaan_guru)) + b('Pengetahuan Guru Mengenai Tajuk', t(n.pengetahuan_guru)) +
      b('Keberkesanan Aktiviti', t(n.keberkesanan)) + '</table><table>' + b('Ulasan/Cadangan', perenggan_(d.ulasan)) + '</table>';
  } else {
    isi += bil('Bilangan Murid', d.lelaki, d.perempuan) + bil('Bilangan Guru', d.guru_lelaki, d.guru_perempuan) +
      '<table>' + b('Aktiviti', perenggan_(d.aktiviti)) + b('Objektif', perenggan_(d.objektif)) + b('Pelaksanaan', perenggan_(d.pelaksanaan)) + b('Refleksi', perenggan_(d.refleksi)) + '</table>';
  }
  return '<!DOCTYPE html><html><head><meta charset="UTF-8"><style>@page{size:A4;margin:20px;}body{font-family:Arial;font-size:11pt;}table{width:100%;border-collapse:collapse;margin-top:8px;}td,th{border:1px solid #000;padding:6px;vertical-align:top;}.label{background:#f0f0f0;font-weight:bold;width:30%;}.header{text-align:center;}hr{border:1px solid #000;margin:10px 0 12px;}.section{margin-top:14px;font-weight:bold;}.noborder td{border:none;}.sign-line{border-top:1px solid #000;width:160px;margin:30px auto 5px;}</style></head><body>' +
    '<div class="header"><div style="font-size:14pt;font-weight:bold;">' + (P ? 'BORANG PEMANTAUAN KOKURIKULUM' : 'LAPORAN AKTIVITI KOKURIKULUM') + '</div><div style="font-size:13pt;font-weight:bold;">SEKOLAH KEBANGSAAN KG. BAHAGIA, NABAWAN</div></div>' +
    '<hr><div class="header" style="font-weight:bold;">' + esc_(BIDANG[d.kategori]) + '</div>' + isi +
    '<table class="noborder" style="margin-top:25px;"><tr><td width="50%" align="center">Disediakan oleh<div class="sign-line"></div>' + esc_(d.disediakan) + '</td><td width="50%" align="center">Disahkan oleh<div class="sign-line"></div></td></tr></table></body></html>';
}
