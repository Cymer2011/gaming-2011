CREATE TABLE IF NOT EXISTS devlogs (
  id UUID PRIMARY KEY,
  game_slug TEXT NOT NULL,
  version TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  changes_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  media_url TEXT,
  archived BOOLEAN NOT NULL DEFAULT FALSE,
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE devlogs ADD COLUMN IF NOT EXISTS media_url TEXT;
ALTER TABLE devlogs ADD COLUMN IF NOT EXISTS archived BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE devlogs ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
CREATE INDEX IF NOT EXISTS devlogs_game_slug_idx ON devlogs (game_slug);
CREATE INDEX IF NOT EXISTS devlogs_published_at_idx ON devlogs (published_at DESC);

CREATE TABLE IF NOT EXISTS playtest_reports (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  game_slug TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  media_url TEXT,
  timestamp_mmss TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','confirmed','fixed','dismissed')),
  archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE playtest_reports ADD COLUMN IF NOT EXISTS archived BOOLEAN NOT NULL DEFAULT FALSE;
CREATE INDEX IF NOT EXISTS playtest_reports_game_slug_idx ON playtest_reports (game_slug);
CREATE INDEX IF NOT EXISTS playtest_reports_status_idx ON playtest_reports (status);

CREATE TABLE IF NOT EXISTS tier_lists (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  share_slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  tiers_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_public BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS tier_lists_user_id_idx ON tier_lists (user_id);
CREATE INDEX IF NOT EXISTS tier_lists_share_slug_idx ON tier_lists (share_slug);

CREATE TABLE IF NOT EXISTS game_credits (
  id UUID PRIMARY KEY,
  game_slug TEXT NOT NULL,
  role TEXT NOT NULL,
  name TEXT NOT NULL,
  profile_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS game_credits_game_slug_idx ON game_credits (game_slug);

CREATE TABLE IF NOT EXISTS qa_threads (
  id UUID PRIMARY KEY,
  game_slug TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  upvotes INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS qa_threads_game_slug_idx ON qa_threads (game_slug);
CREATE INDEX IF NOT EXISTS qa_threads_upvotes_idx ON qa_threads (upvotes DESC);

CREATE TABLE IF NOT EXISTS qa_replies (
  id UUID PRIMARY KEY,
  thread_id UUID NOT NULL REFERENCES qa_threads(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  answer TEXT NOT NULL,
  is_developer BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS qa_replies_thread_id_idx ON qa_replies (thread_id);

CREATE TABLE IF NOT EXISTS qa_thread_votes (
  thread_id UUID NOT NULL REFERENCES qa_threads(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (thread_id, user_id)
);

