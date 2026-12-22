-- SPKSKKBN: semua jadual berada dalam skema tertutup `spk`.
-- Pelayar (anon) hanya boleh memanggil fungsi RPC dalam `public`.
create schema if not exists spk;
revoke all on schema spk from public;

create table spk.unit (
  id uuid primary key default gen_random_uuid(),
  kategori text not null check (kategori in ('kelab','sukan','uniform','rumah')),
  nama text not null check (length(nama) between 1 and 120),
  nama_laporan text not null check (length(nama_laporan) between 1 and 160),
  aktif boolean not null default true,
  susunan int not null default 100
);
create unique index unit_nama_unik on spk.unit (kategori, upper(nama));

create table spk.murid (
  id uuid primary key default gen_random_uuid(),
  id_murid text unique,                       -- ID MURID (bukan No. KP); tidak dihantar ke pelayar
  nama text not null check (length(nama) between 1 and 200),
  jantina text check (jantina in ('L','P')),
  tahun text not null check (length(tahun) between 1 and 60),
  kelas text not null check (length(kelas) between 1 and 60),
  kelab_id uuid references spk.unit(id),
  sukan_id uuid references spk.unit(id),
  uniform_id uuid references spk.unit(id),
  rumah_id uuid references spk.unit(id),
  aktif boolean not null default true,
  dikemas_kini timestamptz not null default now()
);

create table spk.staf (
  id uuid primary key default gen_random_uuid(),
  nama text not null check (length(nama) between 1 and 200),
  kelab_id uuid references spk.unit(id),
  sukan_id uuid references spk.unit(id),
  uniform_id uuid references spk.unit(id),
  rumah_id uuid references spk.unit(id),
  aktif boolean not null default true,
  dikemas_kini timestamptz not null default now()
);
create unique index staf_nama_unik on spk.staf (upper(nama));

create table spk.sesi (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references spk.unit(id),
  tahun int not null,
  minggu int not null check (minggu between 1 and 14),
  tarikh date not null check (tarikh between '2020-01-01' and '2100-12-31'),
  pdf_status text not null default 'menunggu' check (pdf_status in ('menunggu','berjaya','gagal')),
  pdf_id text, pdf_url text, pdf_ralat text,
  dikemas_kini timestamptz not null default now(),
  unique (unit_id, tahun, minggu)
);
create table spk.kehadiran (
  sesi_id uuid not null references spk.sesi(id) on delete cascade,
  murid_id uuid not null references spk.murid(id),
  nama text not null, jantina text, tahun text not null, kelas text not null,
  hadir boolean not null,
  primary key (sesi_id, murid_id)
);

create table spk.laporan (
  id uuid primary key,
  jenis text not null check (jenis in ('kelab','sukan','uniform','pemantauan')),
  nama text not null check (length(nama) between 1 and 200),
  tarikh date not null check (tarikh between '2020-01-01' and '2100-12-31'),
  tahun int generated always as (extract(year from tarikh)::int) stored,
  minggu int check (minggu between 1 and 14),
  data jsonb not null check (length(data::text) < 40000),
  pdf_status text not null default 'menunggu' check (pdf_status in ('menunggu','berjaya','gagal')),
  pdf_id text, pdf_url text, pdf_ralat text,
  dicipta timestamptz not null default now(),
  check (jenis = 'pemantauan' or minggu is not null)
);
create index laporan_tahun on spk.laporan (tahun);

-- Tiada log masuk, jadi setiap perubahan disimpan supaya boleh dipulihkan.
create table spk.log (
  id bigint generated always as identity primary key,
  masa timestamptz not null default now(),
  jadual text not null, tindakan text not null, lama jsonb, baharu jsonb
);
create function spk.rekod_log() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and to_jsonb(old) - 'dikemas_kini' = to_jsonb(new) - 'dikemas_kini' then return new; end if;
  insert into spk.log(jadual, tindakan, lama, baharu)
  values (tg_table_name, tg_op, case when tg_op <> 'INSERT' then to_jsonb(old) end, case when tg_op <> 'DELETE' then to_jsonb(new) end);
  return coalesce(new, old);
end $$;
create trigger log_unit after insert or update or delete on spk.unit for each row execute function spk.rekod_log();
create trigger log_murid after insert or update or delete on spk.murid for each row execute function spk.rekod_log();
create trigger log_staf after insert or update or delete on spk.staf for each row execute function spk.rekod_log();
create trigger log_sesi after insert or update or delete on spk.sesi for each row execute function spk.rekod_log();
create trigger log_kehadiran after update or delete on spk.kehadiran for each row execute function spk.rekod_log();

alter table spk.unit enable row level security;
alter table spk.murid enable row level security;
alter table spk.staf enable row level security;
alter table spk.sesi enable row level security;
alter table spk.kehadiran enable row level security;
alter table spk.laporan enable row level security;
alter table spk.log enable row level security;

create function spk.kemas(t text) returns text language sql immutable set search_path = '' as
$$ select nullif(upper(btrim(regexp_replace(replace(coalesce(t,''), chr(160), ' '), '\s+', ' ', 'g'))), '') $$;

-- Pastikan unit yang dipilih daripada kategori yang betul.
create function spk.semak_unit() returns trigger language plpgsql set search_path = '' as $$
begin
  if (new.kelab_id is not null and not exists (select 1 from spk.unit where id = new.kelab_id and kategori = 'kelab'))
  or (new.sukan_id is not null and not exists (select 1 from spk.unit where id = new.sukan_id and kategori = 'sukan'))
  or (new.uniform_id is not null and not exists (select 1 from spk.unit where id = new.uniform_id and kategori = 'uniform'))
  or (new.rumah_id is not null and not exists (select 1 from spk.unit where id = new.rumah_id and kategori = 'rumah'))
  then raise exception 'Kategori kokurikulum tidak sepadan'; end if;
  return new;
end $$;
create trigger semak_unit_murid before insert or update on spk.murid for each row execute function spk.semak_unit();
create trigger semak_unit_staf before insert or update on spk.staf for each row execute function spk.semak_unit();

insert into spk.unit (kategori, nama, nama_laporan, susunan) values
 ('kelab','PERSATUAN BAHASA MELAYU','Persatuan Bahasa Melayu',1),
 ('kelab','PERSATUAN BAHASA INGGERIS','Persatuan Bahasa Inggeris',2),
 ('kelab','PERSATUAN SAINS & MATEMATIK','Persatuan Sains & Matematik',3),
 ('kelab','KELAB SENI BUDAYA','Kelab Seni Budaya',4),
 ('kelab','KELAB BAHASA ARAB & PENDIDIKAN ISLAM','Kelab Bahasa Arab & Pendidikan Islam',5),
 ('kelab','KELAB SPBT','Kelab SPBT',6),
 ('kelab','KELAB PENCEGAHAN JENAYAH','Kelab Pencegahan Jenayah',7),
 ('sukan','KELAB BOLA SEPAK','Kelab Bola Sepak',1),
 ('sukan','KELAB BADMINTON','Kelab Badminton',2),
 ('sukan','KELAB BOLA TAMPAR','Kelab Bola Tampar',3),
 ('sukan','KELAB BOLA JARING','Kelab Bola Jaring',4),
 ('sukan','KELAB SEPAK TAKRAW','Kelab Sepak Takraw',5),
 ('sukan','KELAB BOLA BALING','Kelab Bola Baling',6),
 ('uniform','PENGAKAP','Pengakap',1),
 ('uniform','TKRS','Tunas Kadet Remaja Sekolah (TKRS)',2),
 ('uniform','BSMM','Bulan Sabit Merah Malaysia (BSMM)',3),
 ('uniform','PPIM','Pergerakan Puteri Islam Malaysia (PPIM)',4),
 ('rumah','SHARK','Shark',1),('rumah','EAGLE','Eagle',2),('rumah','LION','Lion',3),('rumah','CHEETAH','Cheetah',4);

-- ============ RPC UNTUK PELAYAR ============
create function public.data_awal() returns jsonb language sql stable security definer set search_path = '' as $$
select jsonb_build_object(
 'unit', coalesce((select jsonb_agg(to_jsonb(u) order by u.kategori, u.susunan, u.nama) from spk.unit u), '[]'),
 'murid', coalesce((select jsonb_agg(to_jsonb(m) - 'id_murid' - 'dikemas_kini' order by m.nama) from spk.murid m), '[]'),
 'staf', coalesce((select jsonb_agg(to_jsonb(s) - 'dikemas_kini' order by s.nama) from spk.staf s), '[]'),
 'sesi', coalesce((select jsonb_agg(to_jsonb(s) - 'pdf_id' - 'pdf_ralat' || k.b order by s.tarikh desc)
    from spk.sesi s cross join lateral (select jsonb_build_object(
      'ahli', count(*), 'hadir', count(*) filter (where hadir),
      'hadir_l', count(*) filter (where hadir and jantina='L'),
      'hadir_p', count(*) filter (where hadir and jantina='P')) b from spk.kehadiran where sesi_id = s.id) k), '[]'),
 'laporan', coalesce((select jsonb_agg(to_jsonb(l) - 'data' - 'pdf_id' - 'pdf_ralat'
    || jsonb_build_object('disediakan', l.data->>'disediakan', 'aktiviti', coalesce(l.data->>'aktiviti', l.data->>'tajuk')) order by l.dicipta desc) from spk.laporan l), '[]'))
$$;

create function public.simpan_unit(p jsonb) returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid := nullif(p->>'id','')::uuid; n text := spk.kemas(p->>'nama'); nl text := nullif(btrim(p->>'nama_laporan'),'');
begin
  if n is null then raise exception 'Nama diperlukan'; end if;
  if v is null then
    insert into spk.unit(kategori,nama,nama_laporan) values (p->>'kategori', n, coalesce(nl, initcap(n))) returning id into v;
  else
    update spk.unit set nama = n, nama_laporan = coalesce(nl, nama_laporan), aktif = coalesce((p->>'aktif')::boolean, aktif) where id = v;
    if not found then raise exception 'Rekod tidak dijumpai'; end if;
  end if;
  return v;
exception when unique_violation then raise exception 'Nama ini sudah wujud dalam senarai';
end $$;

create function public.simpan_murid(p jsonb) returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid := nullif(p->>'id','')::uuid; n text := spk.kemas(p->>'nama'); k text := spk.kemas(p->>'kelas'); t text := spk.kemas(p->>'tahun');
begin
  if v is null then
    if n is null or k is null or t is null then raise exception 'Nama, tahun dan kelas diperlukan'; end if;
    if exists (select 1 from spk.murid where upper(nama) = n and upper(kelas) = k and upper(tahun) = t) then
      raise exception 'Murid ini telah wujud dalam kelas tersebut'; end if;
    insert into spk.murid(nama,jantina,tahun,kelas) values (n, nullif(p->>'jantina',''), t, k) returning id into v;
  else
    update spk.murid set nama = coalesce(n,nama), kelas = coalesce(k,kelas), tahun = coalesce(t,tahun),
      jantina = case when p ? 'jantina' then nullif(p->>'jantina','') else jantina end,
      kelab_id = case when p ? 'kelab_id' then nullif(p->>'kelab_id','')::uuid else kelab_id end,
      sukan_id = case when p ? 'sukan_id' then nullif(p->>'sukan_id','')::uuid else sukan_id end,
      uniform_id = case when p ? 'uniform_id' then nullif(p->>'uniform_id','')::uuid else uniform_id end,
      rumah_id = case when p ? 'rumah_id' then nullif(p->>'rumah_id','')::uuid else rumah_id end,
      aktif = coalesce((p->>'aktif')::boolean, aktif), dikemas_kini = now() where id = v;
    if not found then raise exception 'Rekod tidak dijumpai'; end if;
  end if;
  return v;
end $$;

create function public.simpan_staf(p jsonb) returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid := nullif(p->>'id','')::uuid; n text := spk.kemas(p->>'nama');
begin
  if v is null then
    if n is null then raise exception 'Nama staf diperlukan'; end if;
    insert into spk.staf(nama) values (n) returning id into v;
  else
    update spk.staf set nama = coalesce(n,nama),
      kelab_id = case when p ? 'kelab_id' then nullif(p->>'kelab_id','')::uuid else kelab_id end,
      sukan_id = case when p ? 'sukan_id' then nullif(p->>'sukan_id','')::uuid else sukan_id end,
      uniform_id = case when p ? 'uniform_id' then nullif(p->>'uniform_id','')::uuid else uniform_id end,
      rumah_id = case when p ? 'rumah_id' then nullif(p->>'rumah_id','')::uuid else rumah_id end,
      aktif = coalesce((p->>'aktif')::boolean, aktif), dikemas_kini = now() where id = v;
    if not found then raise exception 'Rekod tidak dijumpai'; end if;
  end if;
  return v;
exception when unique_violation then raise exception 'Nama staf ini sudah wujud';
end $$;

create function public.tambah_staf_pukal(p text[]) returns jsonb language plpgsql security definer set search_path = '' as $$
declare baharu int; jumlah int;
begin
  if cardinality(p) > 500 then raise exception 'Terlalu banyak nama'; end if;
  with n as (select distinct spk.kemas(x) nama from unnest(p) x), i as (
    insert into spk.staf(nama) select nama from n where nama is not null on conflict do nothing returning 1)
  select (select count(*) from i), (select count(*) from n where nama is not null) into baharu, jumlah;
  return jsonb_build_object('baharu', baharu, 'sedia_ada', jumlah - baharu);
end $$;

-- p_sahkan = false: pratonton sahaja, tiada data berubah.
create function public.import_murid(p jsonb, p_sahkan boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare hasil jsonb;
begin
  if jsonb_typeof(p) <> 'array' or jsonb_array_length(p) = 0 then raise exception 'Tiada data murid yang sah dalam fail'; end if;
  if jsonb_array_length(p) > 3000 then raise exception 'Fail melebihi had 3000 murid'; end if;
  perform pg_advisory_xact_lock(7846);
  drop table if exists pg_temp.masuk;
  create temp table masuk on commit drop as
    select distinct on (idm) idm, nama, jantina, tahun, kelas, null::uuid padan from (
      select btrim(x->>'id_murid') idm, spk.kemas(x->>'nama') nama, x->>'jantina' jantina, spk.kemas(x->>'tahun') tahun, spk.kemas(x->>'kelas') kelas
      from jsonb_array_elements(p) x) q
    where idm <> '' and nama is not null and tahun is not null and kelas is not null and jantina in ('L','P');
  if (select count(*) from pg_temp.masuk) <> jsonb_array_length(p) then
    raise exception 'Ada baris tidak lengkap atau ID murid berulang dalam fail'; end if;
  update pg_temp.masuk i set padan = m.id from spk.murid m where m.id_murid = i.idm;
  -- Murid yang ditambah secara manual (tiada ID) dipadankan melalui nama yang unik.
  update pg_temp.masuk i set padan = m.id from spk.murid m
   where i.padan is null and m.id_murid is null and upper(m.nama) = i.nama
     and (select count(*) from spk.murid z where z.id_murid is null and upper(z.nama) = i.nama) = 1
     and (select count(*) from pg_temp.masuk z where z.nama = i.nama) = 1;
  select jsonb_build_object(
    'jumlah', (select count(*) from pg_temp.masuk),
    'baharu', (select count(*) from pg_temp.masuk where padan is null),
    'kemas_kini', (select count(*) from pg_temp.masuk i join spk.murid m on m.id = i.padan
        where (m.nama,m.jantina,m.tahun,m.kelas,m.aktif) is distinct from (i.nama,i.jantina,i.tahun,i.kelas,true)),
    'tidak_aktif', (select count(*) from spk.murid m where m.aktif and not exists (select 1 from pg_temp.masuk i where i.padan = m.id)))
  into hasil;
  if p_sahkan then
    update spk.murid m set aktif = false, dikemas_kini = now() where m.aktif and not exists (select 1 from pg_temp.masuk i where i.padan = m.id);
    update spk.murid m set id_murid = i.idm, nama = i.nama, jantina = i.jantina, tahun = i.tahun, kelas = i.kelas, aktif = true, dikemas_kini = now()
      from pg_temp.masuk i where i.padan = m.id
       and (m.id_murid,m.nama,m.jantina,m.tahun,m.kelas,m.aktif) is distinct from (i.idm,i.nama,i.jantina,i.tahun,i.kelas,true);
    insert into spk.murid(id_murid,nama,jantina,tahun,kelas) select idm,nama,jantina,tahun,kelas from pg_temp.masuk where padan is null;
  end if;
  drop table pg_temp.masuk;
  return hasil;
end $$;

create function public.simpan_kehadiran(p_unit uuid, p_minggu int, p_tarikh date, p_hadir uuid[]) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid; kat text; t int := extract(year from p_tarikh)::int;
begin
  select kategori into kat from spk.unit where id = p_unit;
  if kat is null or kat = 'rumah' then raise exception 'Sila pilih kelab, sukan atau unit beruniform'; end if;
  insert into spk.sesi(unit_id,tahun,minggu,tarikh) values (p_unit,t,p_minggu,p_tarikh)
    on conflict (unit_id,tahun,minggu) do update set tarikh = excluded.tarikh, pdf_status = 'menunggu', dikemas_kini = now()
    returning id into v;
  -- Ahli semasa dimasukkan; ahli lama yang sudah bertukar unit kekal dalam rekod sesi asal.
  insert into spk.kehadiran(sesi_id,murid_id,nama,jantina,tahun,kelas,hadir)
    select v,m.id,m.nama,m.jantina,m.tahun,m.kelas, m.id = any(coalesce(p_hadir,'{}')) from spk.murid m
     where m.aktif and p_unit = case kat when 'kelab' then m.kelab_id when 'sukan' then m.sukan_id else m.uniform_id end
  on conflict (sesi_id,murid_id) do update set hadir = excluded.hadir where spk.kehadiran.hadir is distinct from excluded.hadir;
  update spk.kehadiran k set hadir = k.murid_id = any(coalesce(p_hadir,'{}'))
   where k.sesi_id = v and k.hadir is distinct from (k.murid_id = any(coalesce(p_hadir,'{}')));
  if not exists (select 1 from spk.kehadiran where sesi_id = v) then raise exception 'Unit ini belum mempunyai ahli'; end if;
  return v;
end $$;

create function public.butiran_sesi(p_id uuid) returns jsonb language sql stable security definer set search_path = '' as $$
 select coalesce(jsonb_agg(jsonb_build_object('murid_id',murid_id,'nama',nama,'jantina',jantina,'tahun',tahun,'kelas',kelas,'hadir',hadir) order by nama),'[]') from spk.kehadiran where sesi_id = p_id $$;

create function public.simpan_laporan(p_id uuid, p_jenis text, p_nama text, p_tarikh date, p_minggu int, p_data jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
begin
  if nullif(btrim(p_data->>'disediakan'),'') is null then raise exception 'Nama penyedia laporan diperlukan'; end if;
  insert into spk.laporan(id,jenis,nama,tarikh,minggu,data) values (p_id,p_jenis,btrim(p_nama),p_tarikh,p_minggu,p_data) on conflict (id) do nothing;
  return p_id;
end $$;

-- ============ PDF: data_pdf dibaca oleh Apps Script; tanda_pdf untuk Edge Function sahaja ============
create function public.data_pdf(p_jenis text, p_id uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if p_jenis = 'kehadiran' then
    return (select jsonb_build_object('jenis','kehadiran','kategori',u.kategori,'nama',u.nama,'minggu',s.minggu,'tarikh',s.tarikh,'pdf_id',s.pdf_id,
      'murid', public.butiran_sesi(s.id)) from spk.sesi s join spk.unit u on u.id = s.unit_id where s.id = p_id);
  end if;
  return (select l.data || jsonb_build_object('jenis','laporan','kategori',l.jenis,'nama',l.nama,'minggu',l.minggu,'tarikh',l.tarikh,'pdf_id',l.pdf_id) from spk.laporan l where l.id = p_id);
end $$;
create function public.tanda_pdf(p_jenis text, p_id uuid, p_pdf_id text, p_url text, p_ralat text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_jenis = 'kehadiran' then
    update spk.sesi set pdf_status = case when p_ralat is null then 'berjaya' else 'gagal' end, pdf_id = coalesce(p_pdf_id,pdf_id), pdf_url = coalesce(p_url,pdf_url), pdf_ralat = p_ralat where id = p_id;
  else
    update spk.laporan set pdf_status = case when p_ralat is null then 'berjaya' else 'gagal' end, pdf_id = coalesce(p_pdf_id,pdf_id), pdf_url = coalesce(p_url,pdf_url), pdf_ralat = p_ralat where id = p_id;
  end if;
end $$;

revoke execute on all functions in schema spk from public;
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.data_awal(), public.simpan_unit(jsonb), public.simpan_murid(jsonb), public.simpan_staf(jsonb),
  public.tambah_staf_pukal(text[]), public.import_murid(jsonb,boolean), public.simpan_kehadiran(uuid,int,date,uuid[]),
  public.butiran_sesi(uuid), public.simpan_laporan(uuid,text,text,date,int,jsonb), public.data_pdf(text,uuid) to anon, authenticated;
grant execute on function public.data_pdf(text,uuid), public.tanda_pdf(text,uuid,text,text,text) to service_role;
