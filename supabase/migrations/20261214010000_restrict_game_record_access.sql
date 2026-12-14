-- Raw gameplay identifiers are server-only. Public APIs return aggregate statistics.
-- Leave existing data intact; revoke direct browser-role access even if a permissive policy exists.
do $$
declare
  record_table text;
begin
  foreach record_table in array array['puzzle_plays', 'puzzle_results', 'wheel_spin_events', 'wheel_spin_totals']
  loop
    if to_regclass(format('public.%I', record_table)) is not null then
      execute format('alter table public.%I enable row level security', record_table);
      execute format('revoke all privileges on table public.%I from public, anon, authenticated', record_table);
      execute format('grant select, insert, update on table public.%I to service_role', record_table);
    end if;
  end loop;
end;
$$;
