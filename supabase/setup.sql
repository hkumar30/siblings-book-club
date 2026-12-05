-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Then set the club passcode with the last statement (change the word first).

-- Each reader's place in each book
create table if not exists progress (
  book       text not null,
  reader     text not null,
  page       integer not null check (page >= 0),
  total      integer not null check (total > 0),   -- pages in their edition (100 for Kindle %)
  kindle     boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (book, reader)
);

-- The passcode lives where the public key can't read it
create table if not exists club_secret (id int primary key default 1, passcode text not null);

alter table progress    enable row level security;
alter table club_secret enable row level security;

-- Anyone may read progress; nobody may write it directly
drop policy if exists "read progress" on progress;
create policy "read progress" on progress for select using (true);

-- Writes go through this function, which checks the passcode
create or replace function set_progress(p_book text, p_reader text, p_page int, p_total int, p_kindle boolean, p_code text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from club_secret where id = 1 and passcode = p_code) then
    raise exception 'wrong passcode';
  end if;
  if p_total <= 0 or p_page < 0 or p_page > p_total then
    raise exception 'page out of range';
  end if;
  insert into progress (book, reader, page, total, kindle, updated_at)
  values (p_book, p_reader, p_page, p_total, p_kindle, now())
  on conflict (book, reader) do update
    set page = excluded.page, total = excluded.total, kindle = excluded.kindle, updated_at = now();
end;
$$;

revoke all on function set_progress from public;
grant execute on function set_progress to anon;

-- Change 'your-passcode' to the word the three of you will use
insert into club_secret (id, passcode) values (1, 'your-passcode')
  on conflict (id) do update set passcode = excluded.passcode;
