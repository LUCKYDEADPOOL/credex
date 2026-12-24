-- TokenTrim by Meterline — Supabase / Postgres Schema
-- Keeps public report data (`reports`) strictly separated from PII (`leads`)
-- so public share URLs (/r/[slug]) never expose email or company_name.

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  workload_json jsonb not null,
  results_json jsonb not null,
  current_monthly_usd numeric(12, 2) not null,
  optimized_monthly_usd numeric(12, 2) not null,
  annual_savings_usd numeric(12, 2) not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_reports_slug on public.reports (slug);
create index if not exists idx_reports_created_at on public.reports (created_at desc);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  email text not null,
  company_name text,
  role text,
  spend_band text,
  signup_type text not null check (signup_type in ('save_report', 'price_drop_alert')),
  wants_call boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_leads_report_id on public.leads (report_id);
create index if not exists idx_leads_email on public.leads (email);
