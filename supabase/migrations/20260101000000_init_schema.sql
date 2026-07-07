-- FN Texturas — schema inicial
-- Single-tenant na prática (uma única empresa), mas isolado por company_id + RLS
-- como camada de segurança interna.

create extension if not exists pgcrypto;

-- =========================================================
-- Tabelas
-- =========================================================

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text not null unique,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  role text not null check (role in ('admin', 'funcionario')),
  full_name text not null,
  email text not null,
  created_at timestamptz not null default now()
);
create index profiles_company_id_idx on public.profiles(company_id);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null,
  document text,
  email text,
  phone text,
  address text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index clients_company_id_idx on public.clients(company_id);

-- "services" = catálogo de acabamentos/produtos de textura marmorizada
create table public.services (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null,          -- ex: "Marmorato Carrara"
  description text,
  finish_color text,           -- tom/cor do acabamento
  price numeric(12, 2),        -- preço por m²
  unit text not null default 'm²',
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index services_company_id_idx on public.services(company_id);

create table public.finance_entries (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  type text not null check (type in ('entrada', 'saida')),
  amount numeric(12, 2) not null,
  category text,
  description text,
  entry_date date not null default current_date,
  client_id uuid references public.clients(id) on delete set null,
  service_id uuid references public.services(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index finance_entries_company_id_idx on public.finance_entries(company_id);

create table public.agenda_events (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  title text not null,
  description text,
  start_at timestamptz not null,
  end_at timestamptz,
  location text,
  client_id uuid references public.clients(id) on delete set null,
  service_id uuid references public.services(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index agenda_events_company_id_idx on public.agenda_events(company_id);

-- =========================================================
-- Funções auxiliares (SECURITY DEFINER, owned by postgres -> bypass RLS)
-- =========================================================

create or replace function public.current_company_id()
returns uuid
language sql
security definer
stable
set search_path = public
as $$
  select company_id from public.profiles where id = auth.uid();
$$;

create or replace function public.current_role()
returns text
language sql
security definer
stable
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.generate_invite_code()
returns text
language sql
security definer
volatile
set search_path = public
as $$
  select upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 8));
$$;

-- Cria a única empresa da instância + o admin. Recusa se já existir empresa.
create or replace function public.create_company_and_admin(p_company_name text, p_full_name text)
returns public.companies
language plpgsql
security definer
set search_path = public
as $$
declare
  v_company public.companies;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  if exists (select 1 from public.companies) then
    raise exception 'company already exists';
  end if;

  insert into public.companies (name, invite_code)
  values (p_company_name, public.generate_invite_code())
  returning * into v_company;

  insert into public.profiles (id, company_id, role, full_name, email)
  values (auth.uid(), v_company.id, 'admin', p_full_name, (select email from auth.users where id = auth.uid()));

  return v_company;
end;
$$;

-- Funcionário entra com o código de convite gerado pelo admin em Configurações
create or replace function public.redeem_invite_code(p_invite_code text, p_full_name text)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_company public.companies;
  v_profile public.profiles;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  select * into v_company from public.companies where invite_code = upper(p_invite_code);
  if not found then
    raise exception 'invalid invite code';
  end if;

  if exists (select 1 from public.profiles where id = auth.uid()) then
    raise exception 'profile already exists';
  end if;

  insert into public.profiles (id, company_id, role, full_name, email)
  values (auth.uid(), v_company.id, 'funcionario', p_full_name, (select email from auth.users where id = auth.uid()))
  returning * into v_profile;

  return v_profile;
end;
$$;

-- Gera um novo código de convite para a empresa atual (apenas admin, via RLS na tabela)
create or replace function public.regenerate_invite_code()
returns public.companies
language plpgsql
security definer
set search_path = public
as $$
declare
  v_company public.companies;
begin
  if public.current_role() <> 'admin' then
    raise exception 'only admin can regenerate invite code';
  end if;

  update public.companies
  set invite_code = public.generate_invite_code()
  where id = public.current_company_id()
  returning * into v_company;

  return v_company;
end;
$$;

-- =========================================================
-- Row Level Security
-- =========================================================

alter table public.companies enable row level security;
alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.services enable row level security;
alter table public.finance_entries enable row level security;
alter table public.agenda_events enable row level security;

-- companies: qualquer usuário autenticado da empresa pode ver a própria empresa
create policy "companies_select_own" on public.companies
  for select using (id = public.current_company_id());

create policy "companies_update_admin" on public.companies
  for update using (id = public.current_company_id() and public.current_role() = 'admin');

-- profiles: visíveis para colegas da mesma empresa
create policy "profiles_select_same_company" on public.profiles
  for select using (company_id = public.current_company_id());

create policy "profiles_update_self_or_admin" on public.profiles
  for update using (
    id = auth.uid()
    or (company_id = public.current_company_id() and public.current_role() = 'admin')
  );

-- clients: leitura/escrita para qualquer papel da empresa (admin e funcionário)
create policy "clients_select" on public.clients
  for select using (company_id = public.current_company_id());
create policy "clients_insert" on public.clients
  for insert with check (company_id = public.current_company_id());
create policy "clients_update" on public.clients
  for update using (company_id = public.current_company_id());
create policy "clients_delete" on public.clients
  for delete using (company_id = public.current_company_id());

-- services (catálogo de acabamentos): leitura para todos da empresa, escrita para todos os papéis também
create policy "services_select" on public.services
  for select using (company_id = public.current_company_id());
create policy "services_insert" on public.services
  for insert with check (company_id = public.current_company_id());
create policy "services_update" on public.services
  for update using (company_id = public.current_company_id());
create policy "services_delete" on public.services
  for delete using (company_id = public.current_company_id());

-- finance_entries: somente admin (view/edit)
create policy "finance_entries_admin_only" on public.finance_entries
  for all using (company_id = public.current_company_id() and public.current_role() = 'admin')
  with check (company_id = public.current_company_id() and public.current_role() = 'admin');

-- agenda_events: leitura/escrita para qualquer papel da empresa
create policy "agenda_events_select" on public.agenda_events
  for select using (company_id = public.current_company_id());
create policy "agenda_events_insert" on public.agenda_events
  for insert with check (company_id = public.current_company_id());
create policy "agenda_events_update" on public.agenda_events
  for update using (company_id = public.current_company_id());
create policy "agenda_events_delete" on public.agenda_events
  for delete using (company_id = public.current_company_id());

-- =========================================================
-- Grants (o Supabase não expõe tabelas novas à Data API sem isso)
-- =========================================================

grant usage on schema public to authenticated, anon;

grant select, insert, update, delete on
  public.companies,
  public.profiles,
  public.clients,
  public.services,
  public.finance_entries,
  public.agenda_events
to authenticated;

grant execute on function
  public.current_company_id(),
  public.current_role(),
  public.generate_invite_code(),
  public.create_company_and_admin(text, text),
  public.redeem_invite_code(text, text),
  public.regenerate_invite_code()
to authenticated;
