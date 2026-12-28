-- ============================================================
-- 16 型人格测试 · 结果保存表（Supabase）
-- 在 Supabase 项目的 SQL Editor 中整体执行本文件即可。
-- ============================================================

-- 1) 建表
create table if not exists responses (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  visitor_id text not null default '',   -- 匿名访客 ID（同一浏览器持久，用于区分不同答题者）
  version text not null,                -- 'pro' | 'basic' | 'quick'
  result_type text not null,            -- 例如 'INTJ'
  total int not null,                   -- 题目总数
  scores jsonb not null,                -- 各维度得分，如 {"EI":{"E":13,"I":10}, ...}
  answers jsonb not null                -- 逐题作答，数组 [{i,dim,text,choice,selected}, ...]
);

-- 1b) 已存在的旧表补加 visitor_id 列（新表无需执行，重复执行也无害）
alter table responses add column if not exists visitor_id text not null default '';

-- 2) 开启行级安全
alter table responses enable row level security;

-- 3) 允许匿名访客“只写不读”（写入作答），禁止读取他人数据
create policy "allow_anonymous_insert"
  on responses for insert
  to anon
  with check (true);

-- 4) 授权 Data API / PostgREST 访问该表（RLS 仍会限制具体读写）
grant usage on schema public to anon, authenticated;
grant all on table responses to anon, authenticated, service_role;

-- （不创建任何 select/update/delete 策略，因此匿名用户无法读取数据；
--   你本人可在 Supabase 后台 Table Editor / SQL 中查看与导出全部记录。）

-- 可选：按创建时间建立索引，方便排序
create index if not exists responses_created_at_idx on responses (created_at desc);
