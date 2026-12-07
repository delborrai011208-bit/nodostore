-- Nodo-Store V5.11 targeted customer-account upgrade
-- Run this complete file in Supabase SQL Editor after deploying V5.11.

alter table public.customer_profiles
  add column if not exists contact_email text;

alter table public.customer_profiles
  add column if not exists ordering_enabled boolean not null default true;

alter table public.customer_profiles
  add column if not exists login_enabled boolean not null default true;

update public.customer_profiles
set ordering_enabled=true
where ordering_enabled is null;

update public.customer_profiles
set login_enabled=true
where login_enabled is null;

update public.customer_profiles
set contact_email=null
where trim(coalesce(contact_email,''))='';

-- Customers must not be able to change account-management flags directly.
drop policy if exists "Customers can update own profile" on public.customer_profiles;

drop policy if exists "Admins can update customer profiles" on public.customer_profiles;
create policy "Admins can update customer profiles"
on public.customer_profiles
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Admin directory used by Admin > Customers.
drop function if exists public.admin_customer_directory();

create function public.admin_customer_directory()
returns table(
  user_id uuid,
  username text,
  full_name text,
  phone text,
  email text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  ordering_enabled boolean,
  login_enabled boolean,
  order_count bigint,
  total_spent numeric,
  latest_order_at timestamptz
)
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;

  return query
  select
    p.user_id,
    p.username,
    p.full_name,
    coalesce(p.phone,'')::text,
    coalesce(p.contact_email,'')::text,
    p.created_at,
    u.last_sign_in_at,
    p.ordering_enabled,
    p.login_enabled,
    count(o.id)::bigint,
    coalesce(sum(case when o.status <> 'cancelled' then o.total_amount else 0 end),0)::numeric,
    max(o.created_at)
  from public.customer_profiles p
  join auth.users u on u.id=p.user_id
  left join public.orders o on o.user_id=p.user_id
  where not exists(select 1 from public.admin_users a where a.user_id=p.user_id)
  group by
    p.user_id,p.username,p.full_name,p.phone,p.contact_email,p.created_at,
    u.last_sign_in_at,p.ordering_enabled,p.login_enabled
  order by p.created_at desc;
end;
$$;

revoke all on function public.admin_customer_directory() from public;
grant execute on function public.admin_customer_directory() to authenticated;

notify pgrst, 'reload schema';

-- Verification
select
  column_name,
  data_type
from information_schema.columns
where table_schema='public'
  and table_name='customer_profiles'
  and column_name in ('contact_email','ordering_enabled','login_enabled')
order by column_name;
