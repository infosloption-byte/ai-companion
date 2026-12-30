-- Kindred account bootstrap and ownership integrity.
-- Profiles are created server-side by the auth.users trigger; no client-side profile insert is required.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, age_confirmed)
  values (new.id, coalesce((new.raw_user_meta_data ->> 'age_confirmed')::boolean, false))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Composite ownership references prevent users attaching their records to another user's companion or conversation.
alter table public.companions add constraint companions_id_user_id_key unique (id, user_id);
alter table public.conversations add constraint conversations_id_user_id_key unique (id, user_id);

alter table public.conversations drop constraint conversations_companion_id_fkey;
alter table public.conversations add constraint conversations_companion_owner_fkey
  foreign key (companion_id, user_id) references public.companions (id, user_id) on delete cascade;

alter table public.messages drop constraint messages_conversation_id_fkey;
alter table public.messages add constraint messages_conversation_owner_fkey
  foreign key (conversation_id, user_id) references public.conversations (id, user_id) on delete cascade;

alter table public.memories drop constraint memories_companion_id_fkey;
alter table public.memories add constraint memories_companion_owner_fkey
  foreign key (companion_id, user_id) references public.companions (id, user_id) on delete cascade;
