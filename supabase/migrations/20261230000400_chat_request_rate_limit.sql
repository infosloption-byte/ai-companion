-- Per-user rolling-window rate limit for chat requests.
create table if not exists public.chat_rate_limits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  window_started_at timestamptz not null default now(),
  request_count integer not null default 0 check (request_count >= 0),
  updated_at timestamptz not null default now()
);

alter table public.chat_rate_limits enable row level security;
revoke all on table public.chat_rate_limits from anon, authenticated;

create or replace function public.consume_chat_quota(
  p_limit integer default 30,
  p_window_seconds integer default 3600
)
returns boolean
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_allowed boolean := false;
begin
  if v_user_id is null or p_limit < 1 or p_window_seconds < 1 then
    return false;
  end if;

  insert into public.chat_rate_limits (user_id, window_started_at, request_count, updated_at)
  values (v_user_id, now(), 1, now())
  on conflict (user_id) do update
    set window_started_at = case
          when public.chat_rate_limits.window_started_at + make_interval(secs => p_window_seconds) <= now()
          then now()
          else public.chat_rate_limits.window_started_at
        end,
        request_count = case
          when public.chat_rate_limits.window_started_at + make_interval(secs => p_window_seconds) <= now()
          then 1
          else public.chat_rate_limits.request_count + 1
        end,
        updated_at = now()
    where public.chat_rate_limits.window_started_at + make_interval(secs => p_window_seconds) <= now()
       or public.chat_rate_limits.request_count < p_limit
  returning true into v_allowed;

  return coalesce(v_allowed, false);
end;
$$;

revoke all on function public.consume_chat_quota(integer, integer) from public, anon;
grant execute on function public.consume_chat_quota(integer, integer) to authenticated;
