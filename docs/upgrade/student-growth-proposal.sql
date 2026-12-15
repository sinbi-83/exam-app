-- 개발안. 운영에는 별도 승인 및 백업·복구 목록 반영 후 적용.
begin;
create table public.student_growth (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  area text not null check (area in ('어휘','문법','독해','서술형')),
  grade text not null,
  material_level text not null check (material_level in ('school','academy','advanced')),
  scope text not null check (scope in ('이전 학년 보강','현행','선행')),
  observation text not null check (length(trim(observation)) between 1 and 300),
  created_at timestamptz not null default now()
);
create index student_growth_history on public.student_growth(user_id,student_id,created_at desc);
alter table public.student_growth enable row level security;
revoke all on public.student_growth from public, anon, authenticated;
grant select on public.student_growth to authenticated;
grant insert(user_id,student_id,area,grade,material_level,scope,observation) on public.student_growth to authenticated;
create policy growth_read on public.student_growth for select to authenticated
using (user_id=auth.uid() and exists(select 1 from public.students s where s.id=student_growth.student_id and s.user_id=auth.uid()));
create policy growth_add on public.student_growth for insert to authenticated
with check (user_id=auth.uid() and exists(select 1 from public.students s where s.id=student_growth.student_id and s.user_id=auth.uid() and s.grade=student_growth.grade));
commit;
