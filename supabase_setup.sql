create or replace function public.reset_password_with_answer(
  p_email text,
  p_answer_hash text,
  p_new_password text
) returns boolean
language plpgsql
security definer
set search_path = public, extensions, auth
as $$
declare
  uid uuid;
begin
  if length(p_new_password) < 6 then
    return false;
  end if;

  select id into uid
  from auth.users
  where lower(email) = lower(p_email)
    and raw_user_meta_data ->> 'answer_hash' = p_answer_hash;

  if uid is null then
    return false;
  end if;

  update auth.users
  set encrypted_password = crypt(p_new_password, gen_salt('bf')),
      updated_at = now()
  where id = uid;

  return true;
end;
$$;

revoke all on function public.reset_password_with_answer(text, text, text) from public;
grant execute on function public.reset_password_with_answer(text, text, text) to anon, authenticated;
