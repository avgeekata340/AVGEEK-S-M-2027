BEGIN;

CREATE TABLE IF NOT EXISTS public.story_pilots (
  id BIGSERIAL PRIMARY KEY,
  handle TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  salt TEXT NOT NULL,
  secret_hex TEXT NOT NULL,
  level INTEGER NOT NULL DEFAULT 0 CHECK (level BETWEEN 0 AND 25),
  avg_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.story_live_pilots (
  uid BIGINT PRIMARY KEY,
  handle TEXT NOT NULL,
  name TEXT NOT NULL,
  seen_ms BIGINT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'off' CHECK (mode IN ('all', 'group', 'off')),
  grp BIGINT NOT NULL DEFAULT 0,
  armed SMALLINT NOT NULL DEFAULT 0 CHECK (armed IN (0, 1)),
  state JSONB
);

CREATE INDEX IF NOT EXISTS idx_story_live_pilots_seen ON public.story_live_pilots (seen_ms DESC);
CREATE INDEX IF NOT EXISTS idx_story_live_pilots_grp ON public.story_live_pilots (grp) WHERE grp > 0;
CREATE INDEX IF NOT EXISTS idx_story_live_pilots_handle ON public.story_live_pilots (handle);

CREATE TABLE IF NOT EXISTS public.story_invites (
  id BIGSERIAL PRIMARY KEY,
  sender_uid BIGINT NOT NULL,
  sender_name TEXT NOT NULL,
  target_uid BIGINT NOT NULL,
  grp BIGINT NOT NULL,
  created_ms BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_story_invites_target ON public.story_invites (target_uid, created_ms DESC);

CREATE TABLE IF NOT EXISTS public.story_events (
  id BIGSERIAL PRIMARY KEY,
  room BIGINT NOT NULL,
  from_uid BIGINT NOT NULL,
  from_name TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('shot', 'blast', 'down', 'cm', 'chat')),
  data JSONB NOT NULL,
  created_ms BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_story_events_room_id ON public.story_events (room, id);

CREATE TABLE IF NOT EXISTS public.story_career (
  uid BIGINT PRIMARY KEY,
  points INTEGER NOT NULL DEFAULT 0,
  wins INTEGER NOT NULL DEFAULT 0,
  losses INTEGER NOT NULL DEFAULT 0,
  kills INTEGER NOT NULL DEFAULT 0,
  downs INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.story_guard (
  uid BIGINT PRIMARY KEY,
  salt TEXT NOT NULL,
  secret_hex TEXT NOT NULL,
  fails INTEGER NOT NULL DEFAULT 0,
  at_ms BIGINT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.story_sessions (
  token_hash TEXT PRIMARY KEY,
  uid BIGINT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'db' CHECK (kind IN ('db', 'avg', 'revoked')),
  sub TEXT NOT NULL,
  name TEXT NOT NULL,
  expires_ms BIGINT NOT NULL,
  revoked_ms BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_story_sessions_uid ON public.story_sessions (uid);
CREATE INDEX IF NOT EXISTS idx_story_sessions_expires ON public.story_sessions (expires_ms);

CREATE TABLE IF NOT EXISTS public.story_matches (
  id BIGINT PRIMARY KEY,
  owner_uid BIGINT NOT NULL,
  status SMALLINT NOT NULL DEFAULT 0,
  won SMALLINT NOT NULL DEFAULT 0,
  host_uid BIGINT NOT NULL,
  at_ms BIGINT NOT NULL,
  home TEXT NOT NULL,
  away TEXT NOT NULL,
  air SMALLINT NOT NULL DEFAULT 0,
  bots JSONB,
  bots_at_ms BIGINT NOT NULL DEFAULT 0,
  seats JSONB NOT NULL,
  updated_ms BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_story_matches_updated ON public.story_matches (updated_ms DESC);

ALTER TABLE public.story_pilots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.story_live_pilots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.story_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.story_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.story_career ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.story_guard ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.story_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.story_matches ENABLE ROW LEVEL SECURITY;

COMMIT;

SELECT count(*) AS tablo_sayisi, count(*) FILTER (WHERE relrowsecurity) AS rls_acik
FROM pg_catalog.pg_class
WHERE relnamespace = 'public'::regnamespace AND relkind IN ('r', 'p')
AND relname IN ('story_pilots', 'story_live_pilots', 'story_invites', 'story_events', 'story_career', 'story_guard', 'story_sessions', 'story_matches');
