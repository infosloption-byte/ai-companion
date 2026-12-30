-- Lock down the auth bootstrap function: it is trigger-only, never an RPC endpoint.
revoke all on function public.handle_new_user() from public;
revoke all on function public.handle_new_user() from anon;
revoke all on function public.handle_new_user() from authenticated;

-- Cover the ownership foreign keys and common user-owned lookups.
create index if not exists conversations_companion_owner_idx on public.conversations(companion_id,user_id);
create index if not exists messages_conversation_owner_idx on public.messages(conversation_id,user_id);
create index if not exists messages_user_id_idx on public.messages(user_id);
create index if not exists memories_companion_owner_idx on public.memories(companion_id,user_id);
create index if not exists memories_source_message_idx on public.memories(source_message_id);
create index if not exists generated_images_companion_idx on public.generated_images(companion_id);
create index if not exists safety_reports_user_id_idx on public.safety_reports(user_id);
