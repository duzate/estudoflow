-- Normalized question bank: run once in Supabase SQL Editor.
begin;

create table if not exists public.questions (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  subject_id text,
  type text not null default 'multiple_choice',
  statement text not null,
  alternatives jsonb not null default '[]'::jsonb,
  correct_answer text not null,
  explanation text not null default '',
  source text not null default '',
  difficulty text not null default 'medium',
  created_at timestamptz not null default now(),
  attempt_count integer not null default 0,
  correct_count integer not null default 0,
  last_is_correct boolean,
  last_selected_answer text,
  last_attempt_at timestamptz,
  primary key (user_id, id)
);

create index if not exists questions_user_created_idx
  on public.questions (user_id, created_at desc, id);
create index if not exists questions_user_subject_idx
  on public.questions (user_id, subject_id, created_at desc);
create index if not exists questions_user_difficulty_idx
  on public.questions (user_id, difficulty, created_at desc);
create index if not exists questions_user_attempt_status_idx
  on public.questions (user_id, attempt_count, last_is_correct);

create table if not exists public.question_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id text not null,
  selected_answer text not null,
  is_correct boolean not null,
  attempted_at timestamptz not null default now(),
  constraint question_attempts_question_fk
    foreign key (user_id, question_id)
    references public.questions (user_id, id) on delete cascade,
  constraint question_attempts_legacy_unique
    unique (user_id, question_id, attempted_at, selected_answer, is_correct)
);

create index if not exists question_attempts_user_time_idx
  on public.question_attempts (user_id, attempted_at desc);
create index if not exists question_attempts_user_question_idx
  on public.question_attempts (user_id, question_id, attempted_at desc);

alter table public.questions enable row level security;
alter table public.question_attempts enable row level security;

grant select, insert, update, delete on public.questions to authenticated;
grant select, insert, update, delete on public.question_attempts to authenticated;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='questions' and policyname='Users manage their questions') then
    create policy "Users manage their questions" on public.questions
      for all to authenticated using ((select auth.uid()) = user_id)
      with check ((select auth.uid()) = user_id);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='question_attempts' and policyname='Users manage their question attempts') then
    create policy "Users manage their question attempts" on public.question_attempts
      for all to authenticated using ((select auth.uid()) = user_id)
      with check ((select auth.uid()) = user_id);
  end if;
end $$;

create or replace function public.update_question_attempt_summary()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  update public.questions
  set attempt_count = attempt_count + 1,
      correct_count = correct_count + case when new.is_correct then 1 else 0 end,
      last_is_correct = new.is_correct,
      last_selected_answer = new.selected_answer,
      last_attempt_at = new.attempted_at
  where user_id = new.user_id and id = new.question_id;
  return new;
end;
$$;

do $$
begin
  if not exists (select 1 from pg_trigger where tgname='question_attempt_summary_after_insert') then
    create trigger question_attempt_summary_after_insert
      after insert on public.question_attempts
      for each row execute function public.update_question_attempt_summary();
  end if;
end $$;

-- Copy the previous per-user JSON question data into normalized tables. Keep the
-- legacy JSON field during this migration so data remains available for verification.
insert into public.questions (
  user_id, id, subject_id, type, statement, alternatives, correct_answer,
  explanation, source, difficulty, created_at
)
select
  d.user_id,
  coalesce(nullif(q.item->>'id', ''), 'q-' || md5(q.item::text)),
  nullif(q.item->>'subjectId', ''),
  coalesce(nullif(q.item->>'type', ''), 'multiple_choice'),
  coalesce(q.item->>'statement', ''),
  coalesce(q.item->'alternatives', '[]'::jsonb),
  coalesce(q.item->>'correctAnswer', ''),
  coalesce(q.item->>'explanation', ''),
  coalesce(q.item->>'source', ''),
  coalesce(nullif(q.item->>'difficulty', ''), 'medium'),
  coalesce(nullif(q.item->>'createdAt', '')::timestamptz, now())
from public.user_data d
cross join lateral jsonb_array_elements(
  case when jsonb_typeof(d.data->'questions') = 'array' then d.data->'questions' else '[]'::jsonb end
) as q(item)
where d.data ? 'questions'
on conflict (user_id, id) do nothing;

insert into public.question_attempts (user_id, question_id, selected_answer, is_correct, attempted_at)
select
  d.user_id,
  coalesce(nullif(q.item->>'id', ''), 'q-' || md5(q.item::text)),
  coalesce(a.item->>'selectedAnswer', ''),
  coalesce((a.item->>'isCorrect')::boolean, false),
  coalesce(nullif(a.item->>'date', '')::timestamptz, now())
from public.user_data d
cross join lateral jsonb_array_elements(
  case when jsonb_typeof(d.data->'questions') = 'array' then d.data->'questions' else '[]'::jsonb end
) as q(item)
cross join lateral jsonb_array_elements(
  case when jsonb_typeof(q.item->'attempts') = 'array' then q.item->'attempts' else '[]'::jsonb end
) as a(item)
where d.data ? 'questions'
on conflict on constraint question_attempts_legacy_unique do nothing;

create or replace function public.get_question_bank_stats()
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  with own_questions as (
    select * from public.questions where user_id = (select auth.uid())
  ),
  subject_stats as (
    select coalesce(subject_id, '') as subject_id,
      count(*)::integer as total,
      count(*) filter (where attempt_count > 0)::integer as attempted,
      coalesce(sum(attempt_count), 0)::integer as total_attempts,
      coalesce(sum(correct_count), 0)::integer as correct
    from own_questions group by subject_id
  ),
  difficulty_stats as (
    select difficulty,
      count(*)::integer as total,
      coalesce(sum(attempt_count), 0)::integer as attempts,
      coalesce(sum(correct_count), 0)::integer as correct
    from own_questions group by difficulty
  )
  select jsonb_build_object(
    'totalQuestions', (select count(*)::integer from own_questions),
    'totalAttempts', (select coalesce(sum(attempt_count), 0)::integer from own_questions),
    'totalCorrect', (select coalesce(sum(correct_count), 0)::integer from own_questions),
    'notAttemptedCount', (select count(*)::integer from own_questions where attempt_count = 0),
    'missedCount', (select count(*)::integer from own_questions where attempt_count > 0 and last_is_correct = false),
    'subjectStats', coalesce((select jsonb_object_agg(subject_id, jsonb_build_object('total',subject_stats.total,'attempted',subject_stats.attempted,'totalAttempts',subject_stats.total_attempts,'correct',subject_stats.correct)) from subject_stats), '{}'::jsonb),
    'difficultyStats', coalesce((select jsonb_object_agg(difficulty, jsonb_build_object('total',difficulty_stats.total,'attempts',difficulty_stats.attempts,'correct',difficulty_stats.correct)) from difficulty_stats), '{}'::jsonb)
  );
$$;

grant execute on function public.get_question_bank_stats() to authenticated;

create or replace function public.merge_user_study_data(p_data jsonb)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  insert into public.user_data (user_id, data, updated_at)
  values ((select auth.uid()), coalesce(p_data, '{}'::jsonb), now())
  on conflict (user_id) do update
    set data = coalesce(public.user_data.data, '{}'::jsonb) || excluded.data,
        updated_at = now();
end;
$$;

grant execute on function public.merge_user_study_data(jsonb) to authenticated;

create or replace function public.random_user_questions(
  p_subject_id text default null,
  p_difficulty text default null,
  p_filter text default 'all',
  p_limit integer default 10
)
returns setof public.questions
language sql
volatile
security invoker
set search_path = public
as $$
  select q.* from public.questions q
  where q.user_id = (select auth.uid())
    and (p_subject_id is null or q.subject_id = p_subject_id)
    and (p_difficulty is null or q.difficulty = p_difficulty)
    and (p_filter <> 'unsolved' or q.attempt_count = 0)
    and (p_filter <> 'missed' or (q.attempt_count > 0 and q.last_is_correct = false))
  order by random()
  limit greatest(1, least(coalesce(p_limit, 10), 100));
$$;

grant execute on function public.random_user_questions(text, text, text, integer) to authenticated;

commit;
