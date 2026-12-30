-- 1 for the sites of the maker of this directory. They may be in it without a list or a mark, and their pages say whose they are.
ALTER TABLE sites ADD COLUMN ours INTEGER NOT NULL DEFAULT 0 CHECK (ours IN (0, 1));
-- 1 when we put the page in ourselves: it needs no list and no mark, only to be there.
ALTER TABLE pages ADD COLUMN by_hand INTEGER NOT NULL DEFAULT 0 CHECK (by_hand IN (0, 1));
