-- Sana Sudan: generate in-app activity notifications and keep conversations ordered.
begin;

create or replace function public.notify_social_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  recipient uuid;
  actor_name text;
begin
  if tg_table_name = 'likes' then
    select p.user_id into recipient from public.posts p where p.id = new.post_id;
    if recipient is not null and recipient <> new.user_id then
      select coalesce(pr.display_name,'عضو سَنا سودان') into actor_name from public.profiles pr where pr.id = new.user_id;
      insert into public.notifications(recipient_id,actor_id,kind,entity_id,body)
      values(recipient,new.user_id,'like',new.post_id,coalesce(actor_name,'عضو') || ' أعجب بمنشورك.');
    end if;
  elsif tg_table_name = 'comments' then
    select p.user_id into recipient from public.posts p where p.id = new.post_id;
    if recipient is not null and recipient <> new.user_id then
      select coalesce(pr.display_name,'عضو سَنا سودان') into actor_name from public.profiles pr where pr.id = new.user_id;
      insert into public.notifications(recipient_id,actor_id,kind,entity_id,body)
      values(recipient,new.user_id,'comment',new.post_id,coalesce(actor_name,'عضو') || ' علّق على منشورك.');
    end if;
  elsif tg_table_name = 'followers' then
    select coalesce(pr.display_name,'عضو سَنا سودان') into actor_name from public.profiles pr where pr.id = new.follower_id;
    insert into public.notifications(recipient_id,actor_id,kind,entity_id,body)
    values(new.followed_id,new.follower_id,'follow',new.follower_id,coalesce(actor_name,'عضو') || ' بدأ بمتابعتك.');
  elsif tg_table_name = 'friend_requests' then
    select coalesce(pr.display_name,'عضو سَنا سودان') into actor_name from public.profiles pr where pr.id = new.sender_id;
    insert into public.notifications(recipient_id,actor_id,kind,entity_id,body)
    values(new.receiver_id,new.sender_id,'friend_request',new.id,coalesce(actor_name,'عضو') || ' أرسل إليك طلب صداقة.');
  elsif tg_table_name = 'messages' then
    update public.conversations set last_message_at = new.created_at where id = new.conversation_id;
    insert into public.notifications(recipient_id,actor_id,kind,entity_id,body)
    select cm.user_id,new.sender_id,'message',new.id,'وصلتك رسالة جديدة.'
    from public.conversation_members cm
    where cm.conversation_id = new.conversation_id and cm.user_id <> new.sender_id;
  end if;
  return new;
end;
$$;

drop trigger if exists notify_like_activity on public.likes;
create trigger notify_like_activity after insert on public.likes
for each row execute function public.notify_social_activity();

drop trigger if exists notify_comment_activity on public.comments;
create trigger notify_comment_activity after insert on public.comments
for each row execute function public.notify_social_activity();

drop trigger if exists notify_follow_activity on public.followers;
create trigger notify_follow_activity after insert on public.followers
for each row execute function public.notify_social_activity();

drop trigger if exists notify_friend_request_activity on public.friend_requests;
create trigger notify_friend_request_activity after insert on public.friend_requests
for each row execute function public.notify_social_activity();

drop trigger if exists notify_message_activity on public.messages;
create trigger notify_message_activity after insert on public.messages
for each row execute function public.notify_social_activity();

commit;
