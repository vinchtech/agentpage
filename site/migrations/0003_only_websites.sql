-- The directory lists websites, never their pages.
DROP TABLE pages;
-- Made again, because SQLite can't change a CHECK. No site was listed yet.
DROP TABLE sites;
CREATE TABLE sites (
  host TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  -- One line about the site, for its card.
  about TEXT NOT NULL DEFAULT '',
  -- waiting: a person still has to look. refused: a person said no. gone: its agent-pages.json has been away for days.
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'listed', 'refused', 'gone')),
  -- 1 for a site of our own. It needs no agent-pages.json.
  ours INTEGER NOT NULL DEFAULT 0 CHECK (ours IN (0, 1)),
  added_at TEXT NOT NULL,
  checked_at TEXT,
  misses INTEGER NOT NULL DEFAULT 0,
  -- When the picture of its front page was taken. Empty: no picture.
  picture_at TEXT,
  picture_tried_at TEXT
);
