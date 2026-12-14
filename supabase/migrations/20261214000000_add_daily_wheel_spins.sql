-- One shared total per Eastern calendar day. Spin IDs make network retries idempotent.
create table if not exists public.wheel_spin_events (
  spin_id uuid primary key,
  spin_day date not null,
  created_at timestamptz not null default now()
);
create table if not exists public.wheel_spin_totals (
  spin_day date primary key,
  total_spins bigint not null default 0 check (total_spins >= 0)
);
alter table public.wheel_spin_events enable row level security;
alter table public.wheel_spin_totals enable row level security;
revoke all on public.wheel_spin_events, public.wheel_spin_totals from anon, authenticated;
grant select, insert, update on public.wheel_spin_events, public.wheel_spin_totals to service_role;

create or replace function public.wheel_spin_total(p_spin_id uuid default null)
returns table (spin_day date, total_spins bigint, resets_at timestamptz)
language plpgsql
set search_path = ''
as $$
declare
  v_day date := (statement_timestamp() at time zone 'America/New_York')::date;
  v_inserted integer;
begin
  if p_spin_id is not null then
    insert into public.wheel_spin_events (spin_id, spin_day)
      values (p_spin_id, v_day)
      on conflict on constraint wheel_spin_events_pkey do nothing;
    get diagnostics v_inserted = row_count;
    if v_inserted = 1 then
      insert into public.wheel_spin_totals as totals (spin_day, total_spins)
        values (v_day, 1)
        on conflict on constraint wheel_spin_totals_pkey
        do update set total_spins = totals.total_spins + 1;
    end if;
  end if;
  return query select
    v_day,
    coalesce((select totals.total_spins from public.wheel_spin_totals as totals where totals.spin_day = v_day), 0::bigint),
    ((v_day + 1)::timestamp at time zone 'America/New_York');
end;
$$;
revoke all on function public.wheel_spin_total(uuid) from public, anon, authenticated;
grant execute on function public.wheel_spin_total(uuid) to service_role;
