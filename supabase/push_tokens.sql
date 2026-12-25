-- DRAFT, NOT APPLIED. Needs the owner's yes before it runs on the live database.
-- Phone notifications for the Zivofly app:
--   1) push_tokens: each signed-in phone saves its Expo push address here.
--   2) A trigger: when a customer message arrives, every phone of that workspace's
--      members gets "New message from <name>". It runs after the message is saved,
--      sends through pg_net (does not wait), and never blocks or fails the insert.

create table if not exists public.push_tokens (
  token text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  platform text not null check (platform in ('ios', 'android')),
  updated_at timestamptz not null default now()
);
create index if not exists push_tokens_user_id_idx on public.push_tokens (user_id);
alter table public.push_tokens enable row level security;

create policy push_tokens_own_select on public.push_tokens for select to authenticated using (user_id = auth.uid());
create policy push_tokens_own_insert on public.push_tokens for insert to authenticated with check (user_id = auth.uid());
create policy push_tokens_own_update on public.push_tokens for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy push_tokens_own_delete on public.push_tokens for delete to authenticated using (user_id = auth.uid());

create or replace function public.notify_new_customer_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_tokens jsonb;
begin
  if new.direction <> 'inbound' or new.sender_type <> 'customer' then
    return new;
  end if;
  begin
    select coalesce(nullif(c.customer_name, ''), c.customer_handle, 'a customer')
      into v_name from conversations c where c.id = new.conversation_id;

    select jsonb_agg(jsonb_build_object(
             'to', pt.token,
             'title', 'New message from ' || v_name,
             'body', left(coalesce(new.content, 'Sent a file'), 120),
             'sound', 'default',
             'data', jsonb_build_object('path', '/inbox', 'conversation_id', new.conversation_id)))
      into v_tokens
      from workspace_members wm
      join push_tokens pt on pt.user_id = wm.user_id
     where wm.workspace_id = new.workspace_id;

    if v_tokens is not null then
      perform net.http_post(
        url := 'https://exp.host/--/api/v2/push/send',
        body := v_tokens,
        headers := '{"Content-Type": "application/json"}'::jsonb
      );
    end if;
  exception when others then
    -- A notification problem must never stop a message from being saved.
    null;
  end;
  return new;
end;
$$;

drop trigger if exists trg_notify_new_customer_message on public.messages;
create trigger trg_notify_new_customer_message
  after insert on public.messages
  for each row execute function public.notify_new_customer_message();
