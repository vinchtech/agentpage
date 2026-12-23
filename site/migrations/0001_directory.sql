-- Sites that asked to be in the directory, and the pages on their public list.
CREATE TABLE sites (
  host TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  -- waiting: a person still has to look. listed: its pages may show. refused: a person said no.
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'listed', 'refused')),
  report TEXT NOT NULL,
  added_at TEXT NOT NULL,
  -- When its list was last read. Empty: not yet.
  checked_at TEXT,
  -- How many times in a row it could not be read.
  misses INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE pages (
  url TEXT PRIMARY KEY,
  host TEXT NOT NULL REFERENCES sites (host) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL DEFAULT '',
  -- human-only, ai-assisted, ai-autonomous, or empty when the page says nothing.
  words TEXT,
  version TEXT,
  -- 1 when the page was there with its mark the last time.
  shown INTEGER NOT NULL DEFAULT 0,
  first_seen TEXT,
  last_seen TEXT,
  checked_at TEXT,
  misses INTEGER NOT NULL DEFAULT 0,
  -- When its picture was taken. Empty: no picture.
  picture_at TEXT,
  picture_tried_at TEXT
);

CREATE INDEX pages_shown ON pages (shown, first_seen DESC);
CREATE INDEX pages_host ON pages (host);
CREATE INDEX pages_checked ON pages (checked_at);
