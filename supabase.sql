create table public.videos (
  id bigint generated always as identity primary key,
  title text not null,
  url text not null check (url like 'https://%'),
  created_at timestamptz not null default now()
);
-- কোনো policy নেই: শুধু সার্ভারের secret key দিয়ে পড়া ও লেখা যাবে
alter table public.videos enable row level security;
grant select, insert, delete on public.videos to service_role;
