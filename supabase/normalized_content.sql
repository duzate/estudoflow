-- Normalized study library and personal notes.
-- Safe to run more than once. Legacy user_data is retained as a rollback source.
begin;

create table if not exists public.normalized_study_library_migrations (
  user_id uuid primary key references auth.users(id) on delete cascade,
  migrated_at timestamptz not null default now()
);

create table if not exists public.study_materials (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  title text not null,
  subject text not null,
  category text not null default 'Resumo',
  description text not null default '',
  source_label text not null default '',
  source_url text not null default '',
  estimated_minutes integer not null default 1 check (estimated_minutes > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.study_material_sections (
  user_id uuid not null,
  material_id text not null,
  id text not null,
  heading text not null,
  summary text not null default '',
  body text not null default '',
  position integer not null default 0,
  primary key (user_id, material_id, id),
  foreign key (user_id, material_id) references public.study_materials(user_id, id) on delete cascade
);

create table if not exists public.study_material_cards (
  user_id uuid not null,
  material_id text not null,
  id text not null,
  question text not null,
  answer text not null,
  position integer not null default 0,
  primary key (user_id, material_id, id),
  foreign key (user_id, material_id) references public.study_materials(user_id, id) on delete cascade
);

create table if not exists public.study_material_progress (
  user_id uuid not null,
  material_id text not null,
  is_read boolean not null default false,
  is_favorite boolean not null default false,
  notes text not null default '',
  last_read_at timestamptz,
  edital_discipline_id text,
  edital_topic_id text,
  primary key (user_id, material_id),
  foreign key (user_id, material_id) references public.study_materials(user_id, id) on delete cascade
);

create table if not exists public.study_material_card_reviews (
  user_id uuid not null,
  material_id text not null,
  card_position integer not null,
  repetitions integer not null default 0 check (repetitions >= 0),
  interval_minutes integer not null default 0 check (interval_minutes >= 0),
  due_at timestamptz,
  last_reviewed_at timestamptz,
  last_result text check (last_result in ('remembered', 'forgot')),
  primary key (user_id, material_id, card_position),
  foreign key (user_id, material_id) references public.study_materials(user_id, id) on delete cascade
);

create table if not exists public.study_notes (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  subject_id text,
  title text not null,
  content text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.normalized_study_library_migrations enable row level security;
drop policy if exists "Users read own normalization marker" on public.normalized_study_library_migrations;
create policy "Users read own normalization marker" on public.normalized_study_library_migrations
  for select to authenticated using ((select auth.uid())=user_id);
drop policy if exists "Users mark own normalization" on public.normalized_study_library_migrations;
create policy "Users mark own normalization" on public.normalized_study_library_migrations
  for insert to authenticated with check ((select auth.uid())=user_id);
grant select, insert on public.normalized_study_library_migrations to authenticated;

create or replace function public.get_normalized_study_library()
returns jsonb language plpgsql stable security invoker set search_path=public as $$
declare uid uuid := (select auth.uid());
begin
  if uid is null then raise exception 'Authentication required' using errcode='28000'; end if;
  return jsonb_build_object(
    'normalizedReady', exists(select 1 from public.normalized_study_library_migrations where user_id=uid),
    'notes', coalesce((select jsonb_agg(jsonb_build_object('id',n.id,'subjectId',coalesce(n.subject_id,''),'title',n.title,'content',n.content,'updatedAt',n.updated_at) order by n.updated_at desc) from public.study_notes n where n.user_id=uid),'[]'::jsonb),
    'customStudyContent', coalesce((select jsonb_agg(jsonb_build_object(
      'id',m.id,'title',m.title,'subject',m.subject,'category',m.category,'subtitle',m.category,'description',m.description,
      'sourceLabel',m.source_label,'sourceUrl',m.source_url,'estimatedMinutes',m.estimated_minutes,
      'createdAt',m.created_at,'updatedAt',to_char(m.updated_at at time zone 'UTC','DD/MM/YYYY'),'tags',jsonb_build_array(m.title,m.subject,m.category),'isCustom',true,
      'content',jsonb_build_object(
        'sections',coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'heading',s.heading,'summary',s.summary,'lawText',s.body) order by s.position) from public.study_material_sections s where s.user_id=m.user_id and s.material_id=m.id),'[]'::jsonb),
        'recallCards',coalesce((select jsonb_agg(jsonb_build_object('question',c.question,'answer',c.answer) order by c.position) from public.study_material_cards c where c.user_id=m.user_id and c.material_id=m.id),'[]'::jsonb)
      )) order by m.created_at desc) from public.study_materials m where m.user_id=uid),'[]'::jsonb),
    'studyContentProgress', coalesce((select jsonb_object_agg(p.material_id,jsonb_build_object(
      'isRead',p.is_read,'isFavorite',p.is_favorite,'notes',p.notes,'lastReadAt',p.last_read_at,
      'editalLink',case when p.edital_discipline_id is null then null else jsonb_build_object('disciplineId',p.edital_discipline_id,'topicId',p.edital_topic_id) end,
      'cardReviews',coalesce((select jsonb_object_agg(r.card_position::text,jsonb_build_object('repetitions',r.repetitions,'intervalMinutes',r.interval_minutes,'dueAt',r.due_at,'lastReviewedAt',r.last_reviewed_at,'lastResult',r.last_result)) from public.study_material_card_reviews r where r.user_id=p.user_id and r.material_id=p.material_id),'{}'::jsonb)
    )) from public.study_material_progress p where p.user_id=uid),'{}'::jsonb)
  );
end $$;

create or replace function public.save_normalized_study_library(p_notes jsonb,p_materials jsonb,p_progress jsonb)
returns void language plpgsql security invoker set search_path=public as $$
declare uid uuid := (select auth.uid()); m jsonb; s jsonb; c jsonb; p record; r record; i integer;
begin
  if uid is null then raise exception 'Authentication required' using errcode='28000'; end if;
  insert into public.normalized_study_library_migrations(user_id) values(uid) on conflict(user_id) do nothing;
  delete from public.study_notes where user_id=uid;
  delete from public.study_materials where user_id=uid;
  for m in select value from jsonb_array_elements(case when jsonb_typeof(p_materials)='array' then p_materials else '[]'::jsonb end) loop
    if coalesce(m->>'id','')='' then continue; end if;
    insert into public.study_materials(user_id,id,title,subject,category,description,source_label,source_url,estimated_minutes,created_at,updated_at)
    values(uid,m->>'id',coalesce(m->>'title','Sem título'),coalesce(m->>'subject','Sem matéria'),coalesce(m->>'category','Resumo'),coalesce(m->>'description',''),coalesce(m->>'sourceLabel',''),coalesce(m->>'sourceUrl',''),greatest(1,coalesce((m->>'estimatedMinutes')::integer,1)),coalesce(nullif(m->>'createdAt','')::timestamptz,now()),now());
    i:=0;
    for s in select value from jsonb_array_elements(case when jsonb_typeof(m->'content'->'sections')='array' then m->'content'->'sections' else '[]'::jsonb end) loop
      insert into public.study_material_sections(user_id,material_id,id,heading,summary,body,position) values(uid,m->>'id',coalesce(s->>'id',(m->>'id')||'-section-'||i),coalesce(s->>'heading',m->>'title','Material'),coalesce(s->>'summary',''),coalesce(s->>'lawText',''),i); i:=i+1;
    end loop;
    i:=0;
    for c in select value from jsonb_array_elements(case when jsonb_typeof(m->'content'->'recallCards')='array' then m->'content'->'recallCards' else '[]'::jsonb end) loop
      if coalesce(c->>'question','')<>'' and coalesce(c->>'answer','')<>'' then insert into public.study_material_cards(user_id,material_id,id,question,answer,position) values(uid,m->>'id',(m->>'id')||'-card-'||i,c->>'question',c->>'answer',i); i:=i+1; end if;
    end loop;
  end loop;
  for m in select value from jsonb_array_elements(case when jsonb_typeof(p_notes)='array' then p_notes else '[]'::jsonb end) loop
    if coalesce(m->>'id','')<>'' then insert into public.study_notes(user_id,id,subject_id,title,content,updated_at) values(uid,m->>'id',nullif(m->>'subjectId',''),coalesce(m->>'title','Anotação'),coalesce(m->>'content',''),coalesce(nullif(m->>'updatedAt','')::timestamptz,now())); end if;
  end loop;
  delete from public.study_material_progress where user_id=uid;
  for p in select key,value from jsonb_each(case when jsonb_typeof(p_progress)='object' then p_progress else '{}'::jsonb end) loop
    if exists(select 1 from public.study_materials where user_id=uid and id=p.key) then
      insert into public.study_material_progress(user_id,material_id,is_read,is_favorite,notes,last_read_at,edital_discipline_id,edital_topic_id)
      values(uid,p.key,coalesce((p.value->>'isRead')::boolean,false),coalesce((p.value->>'isFavorite')::boolean,false),coalesce(p.value->>'notes',''),nullif(p.value->>'lastReadAt','')::timestamptz,p.value->'editalLink'->>'disciplineId',p.value->'editalLink'->>'topicId');
      for r in select key,value from jsonb_each(case when jsonb_typeof(p.value->'cardReviews')='object' then p.value->'cardReviews' else '{}'::jsonb end) loop
        insert into public.study_material_card_reviews(user_id,material_id,card_position,repetitions,interval_minutes,due_at,last_reviewed_at,last_result)
        values(uid,p.key,r.key::integer,coalesce((r.value->>'repetitions')::integer,0),coalesce((r.value->>'intervalMinutes')::integer,0),nullif(r.value->>'dueAt','')::timestamptz,nullif(r.value->>'lastReviewedAt','')::timestamptz,r.value->>'lastResult');
      end loop;
    end if;
  end loop;
end $$;

grant execute on function public.get_normalized_study_library() to authenticated;
grant execute on function public.save_normalized_study_library(jsonb,jsonb,jsonb) to authenticated;

create index if not exists study_materials_user_subject_idx on public.study_materials(user_id, subject, title);
create index if not exists study_material_progress_user_review_idx on public.study_material_progress(user_id, is_read, is_favorite);
create index if not exists study_notes_user_subject_idx on public.study_notes(user_id, subject_id, updated_at desc);

alter table public.study_materials enable row level security;
alter table public.study_material_sections enable row level security;
alter table public.study_material_cards enable row level security;
alter table public.study_material_progress enable row level security;
alter table public.study_material_card_reviews enable row level security;
alter table public.study_notes enable row level security;

do $$
declare t text;
begin
  foreach t in array array['study_materials','study_material_sections','study_material_cards','study_material_progress','study_material_card_reviews','study_notes'] loop
    execute format('drop policy if exists %I on public.%I', 'Users manage own ' || t, t);
    execute format('create policy %I on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', 'Users manage own ' || t, t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- Copy the existing JSON documents into relational rows. Keep user_data unchanged
-- until the application has been switched and the migrated data has been verified.
insert into public.study_materials (user_id,id,title,subject,category,description,source_label,source_url,estimated_minutes,created_at,updated_at)
select d.user_id, m.item->>'id', coalesce(m.item->>'title','Sem título'), coalesce(m.item->>'subject','Sem matéria'),
  coalesce(m.item->>'category','Resumo'), coalesce(m.item->>'description',''), coalesce(m.item->>'sourceLabel',''),
  coalesce(m.item->>'sourceUrl',''), greatest(1,coalesce((m.item->>'estimatedMinutes')::integer,1)),
  coalesce((m.item->>'createdAt')::timestamptz,now()), coalesce((m.item->>'createdAt')::timestamptz,now())
from public.user_data d
cross join lateral jsonb_array_elements(case when jsonb_typeof(d.data->'customStudyContent')='array' then d.data->'customStudyContent' else '[]'::jsonb end) m(item)
where nullif(m.item->>'id','') is not null
on conflict (user_id,id) do nothing;

insert into public.normalized_study_library_migrations(user_id)
select user_id from public.user_data on conflict(user_id) do nothing;

insert into public.study_material_sections(user_id,material_id,id,heading,summary,body,position)
select d.user_id, m.item->>'id', coalesce(s.item->>'id',(m.item->>'id')||'-section-'||s.ordinality),
  coalesce(s.item->>'heading',m.item->>'title','Material'), coalesce(s.item->>'summary',''), coalesce(s.item->>'lawText',''), (s.ordinality-1)::integer
from public.user_data d
cross join lateral jsonb_array_elements(case when jsonb_typeof(d.data->'customStudyContent')='array' then d.data->'customStudyContent' else '[]'::jsonb end) m(item)
cross join lateral jsonb_array_elements(case when jsonb_typeof(m.item->'content'->'sections')='array' then m.item->'content'->'sections' else '[]'::jsonb end) with ordinality s(item,ordinality)
where nullif(m.item->>'id','') is not null
on conflict (user_id,material_id,id) do nothing;

insert into public.study_material_cards(user_id,material_id,id,question,answer,position)
select d.user_id,m.item->>'id',(m.item->>'id')||'-card-'||c.ordinality,c.item->>'question',c.item->>'answer',(c.ordinality-1)::integer
from public.user_data d
cross join lateral jsonb_array_elements(case when jsonb_typeof(d.data->'customStudyContent')='array' then d.data->'customStudyContent' else '[]'::jsonb end) m(item)
cross join lateral jsonb_array_elements(case when jsonb_typeof(m.item->'content'->'recallCards')='array' then m.item->'content'->'recallCards' else '[]'::jsonb end) with ordinality c(item,ordinality)
where nullif(m.item->>'id','') is not null and coalesce(c.item->>'question','')<>'' and coalesce(c.item->>'answer','')<>''
on conflict (user_id,material_id,id) do nothing;

insert into public.study_material_progress(user_id,material_id,is_read,is_favorite,notes,last_read_at,edital_discipline_id,edital_topic_id)
select d.user_id,p.key,coalesce((p.value->>'isRead')::boolean,false),coalesce((p.value->>'isFavorite')::boolean,false),
  coalesce(p.value->>'notes',''), nullif(p.value->>'lastReadAt','')::timestamptz,
  p.value->'editalLink'->>'disciplineId',p.value->'editalLink'->>'topicId'
from public.user_data d cross join lateral jsonb_each(case when jsonb_typeof(d.data->'studyContentProgress')='object' then d.data->'studyContentProgress' else '{}'::jsonb end) p
join public.study_materials m on m.user_id=d.user_id and m.id=p.key
on conflict (user_id,material_id) do nothing;

insert into public.study_material_card_reviews(user_id,material_id,card_position,repetitions,interval_minutes,due_at,last_reviewed_at,last_result)
select d.user_id,p.key,r.key::integer,coalesce((r.value->>'repetitions')::integer,0),coalesce((r.value->>'intervalMinutes')::integer,0),
 nullif(r.value->>'dueAt','')::timestamptz,nullif(r.value->>'lastReviewedAt','')::timestamptz,r.value->>'lastResult'
from public.user_data d cross join lateral jsonb_each(case when jsonb_typeof(d.data->'studyContentProgress')='object' then d.data->'studyContentProgress' else '{}'::jsonb end) p
cross join lateral jsonb_each(case when jsonb_typeof(p.value->'cardReviews')='object' then p.value->'cardReviews' else '{}'::jsonb end) r
join public.study_materials m on m.user_id=d.user_id and m.id=p.key
on conflict (user_id,material_id,card_position) do nothing;

insert into public.study_notes(user_id,id,subject_id,title,content,updated_at)
select d.user_id,n.item->>'id',nullif(n.item->>'subjectId',''),coalesce(n.item->>'title','Anotação'),coalesce(n.item->>'content',''),coalesce((n.item->>'updatedAt')::timestamptz,now())
from public.user_data d
cross join lateral jsonb_array_elements(case when jsonb_typeof(d.data->'notes')='array' then d.data->'notes' else '[]'::jsonb end) n(item)
where nullif(n.item->>'id','') is not null
on conflict (user_id,id) do nothing;

commit;
