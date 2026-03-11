-- ================================================
-- SabãoCalc — Script SQL para o Supabase
-- Cole no SQL Editor do painel do Supabase
-- ================================================

-- 1. Tabela de fórmulas
create table if not exists formulas (
  id           text primary key,
  user_id      uuid references auth.users not null,
  name         text not null,
  category     text default '',
  margin       numeric default 45,
  tax_rate     numeric default 0,
  labor_cost   numeric default 0,
  other_costs  numeric default 0,
  yield_qty    numeric default 1,
  cure_time    text default '',
  batch_unit   text default 'barras',
  ingredients  jsonb default '[]',
  price_history jsonb default '[]',
  created_at   timestamptz default now(),
  updated_at   timestamptz default now()
);

-- 2. Tabela de vendas diárias
create table if not exists sales (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references auth.users not null,
  date       date not null,
  entries    jsonb default '[]',
  note       text default '',
  created_at timestamptz default now(),
  unique(user_id, date)
);

-- 3. Tabela de configurações (meta mensal)
create table if not exists settings (
  user_id    uuid primary key references auth.users,
  goal       numeric default 0,
  updated_at timestamptz default now()
);

-- 4. Segurança por usuário (RLS)
alter table formulas enable row level security;
alter table sales    enable row level security;
alter table settings enable row level security;

create policy "Usuário lê/escreve suas fórmulas" on formulas
  for all using (auth.uid() = user_id);

create policy "Usuário lê/escreve suas vendas" on sales
  for all using (auth.uid() = user_id);

create policy "Usuário lê/escreve suas configurações" on settings
  for all using (auth.uid() = user_id);
