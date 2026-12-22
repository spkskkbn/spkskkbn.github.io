# Reka bentuk: Sistem Pengurusan Kokurikulum SK Kg. Bahagia, Nabawan (PWA)

**Diluluskan pengguna 22/12/2026** (pilihan: tanpa PIN, tanpa No. KP).

## Tujuan
Satu PWA menggantikan dua halaman Canva (pengurusan + pelaporan). Data kekal merentas peranti; setiap laporan tersimpan sebagai PDF dalam Google Drive sekolah.

## Keputusan pengguna
- Tiada log masuk dan tiada PIN. Sesiapa yang ada pautan boleh membaca dan mengubah data.
- No. KP tidak dibaca, dihantar atau disimpan. Lajur NO KP dalam PDF kehadiran kekal tetapi kosong.
- Nama sistem, warna hijau-biru (#10b981 → #3b82f6), reka bentuk PDF dan nama fail kekal.
- Repo: organisasi GitHub `spkskkbn`. Pangkalan data: organisasi Supabase baharu. Kedua-duanya milik akaun sekolah.

## Pendekatan
1. **Dipilih:** PWA statik → Supabase (RPC sahaja) → Edge Function → Apps Script milik sekolah → Drive. PDF dibina daripada data tersimpan dan kejayaan disahkan.
2. Pelayar → Apps Script terus (kod lama): rahsia terdedah, kejayaan tidak dapat disahkan.
3. Akaun perkhidmatan Google: tiada kuota storan sendiri dan bergantung pada dasar domain KPM.

## Tingkah laku
- **Import murid** membaca ID MURID, NAMA, JANTINA, TAHUN/TINGKATAN, NAMA KELAS sahaja; baris pengepala dikesan automatik. Prasekolah dikecualikan secara lalai. Pratonton (baharu/kemas kini/tidak aktif) sebelum disahkan. Kunci: ID MURID; murid ditambah manual tanpa ID dipadankan melalui nama. Aktiviti kekal. Murid yang tiada → tidak aktif.
- ID MURID tidak pernah dihantar kembali kepada pelayar.
- **Padam** = tidak aktif (boleh dipulihkan). Semua perubahan direkod dalam log dalaman.
- **Kehadiran:** satu sesi bagi setiap unit + tahun + minggu (1–14); simpan semula mengemas kini sesi dan menggantikan PDF.
- **Laporan:** kelab, sukan, uniform, pemantauan. Bilangan L/P diisi automatik daripada sesi kehadiran yang sepadan. ID dijana di pelayar supaya hantaran berulang tidak menghasilkan pendua.
- **PDF:** status `menunggu` / `berjaya` / `gagal`; kegagalan boleh dicuba semula. PDF Pemantauan mencetak guru penasihat, tajuk, 7 penilaian dan ulasan.
- **Drive:** folder kategori sedia ada → folder tahun (dicipta jika tiada).
- **Dashboard:** jumlah laporan, sesi, purata kehadiran, unit belum melapor; matriks unit × minggu mengikut tahun.

## Bukan matlamat
Log masuk; No. KP; mengubah atau memadam fail Drive lama; AI sebenar bagi butang Jana (kekal templat sedia ada).
