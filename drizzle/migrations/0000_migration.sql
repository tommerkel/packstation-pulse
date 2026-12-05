create table public.tracked_stations (key text primary key, label text, added_at timestamptz not null default now());
create table public.snapshots (id bigserial primary key, station_key text not null, taken_at timestamptz not null default now(), free_s int not null default 0, free_m int not null default 0, free_l int not null default 0, free_xl int not null default 0);
create index snapshots_station_time on public.snapshots(station_key, taken_at desc);
grant all on public.tracked_stations to service_role;
grant all on public.snapshots to service_role;
grant usage, select on sequence public.snapshots_id_seq to service_role;
alter table public.tracked_stations enable row level security;
alter table public.snapshots enable row level security;