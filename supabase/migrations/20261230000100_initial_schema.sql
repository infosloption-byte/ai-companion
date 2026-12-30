-- Kindred initial schema. Apply only to a dedicated ai-companion Supabase project.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  age_confirmed boolean not null default false,
  memory_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.companions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 48),
  personality text not null default 'Warm & thoughtful',
  backstory text not null default '',
  visual_description text not null default '',
  avatar_path text,
  visual_reference_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  companion_id uuid not null references public.companions(id) on delete cascade,
  title text not null default 'A new conversation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null check (char_length(content) <= 12000),
  moderation_status text not null default 'pending' check (moderation_status in ('pending','approved','blocked','review')),
  created_at timestamptz not null default now()
);

create table if not exists public.memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  companion_id uuid references public.companions(id) on delete cascade,
  category text not null check (category in ('about_user','about_companion','relationship','preference')),
  title text not null,
  content text not null check (char_length(content) <= 2000),
  source_message_id uuid references public.messages(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.generated_images (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  companion_id uuid references public.companions(id) on delete set null,
  prompt text not null check (char_length(prompt) <= 1500),
  storage_path text,
  status text not null default 'queued' check (status in ('queued','processing','ready','failed','blocked')),
  created_at timestamptz not null default now()
);

create table if not exists public.safety_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null,
  details text not null default '',
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  created_at timestamptz not null default now()
);

create index if not exists companions_user_id_idx on public.companions(user_id);
create index if not exists conversations_user_id_updated_idx on public.conversations(user_id, updated_at desc);
create index if not exists messages_conversation_created_idx on public.messages(conversation_id, created_at);
create index if not exists memories_user_id_created_idx on public.memories(user_id, created_at desc);
create index if not exists generated_images_user_id_created_idx on public.generated_images(user_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.companions enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.memories enable row level security;
alter table public.generated_images enable row level security;
alter table public.safety_reports enable row level security;

create policy "profile owner can read" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "profile owner can insert" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "profile owner can update" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "owner manages companions" on public.companions for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "owner manages conversations" on public.conversations for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "owner manages messages" on public.messages for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "owner manages memories" on public.memories for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "owner manages generated images" on public.generated_images for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "owner creates safety reports" on public.safety_reports for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "owner reads safety reports" on public.safety_reports for select to authenticated using ((select auth.uid()) = user_id);

-- Private user-owned media. No public read access.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('companion-media','companion-media',false,10485760,array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "users read own companion media" on storage.objects for select to authenticated
using (bucket_id = 'companion-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "users upload own companion media" on storage.objects for insert to authenticated
with check (bucket_id = 'companion-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "users update own companion media" on storage.objects for update to authenticated
using (bucket_id = 'companion-media' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'companion-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "users delete own companion media" on storage.objects for delete to authenticated
using (bucket_id = 'companion-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
