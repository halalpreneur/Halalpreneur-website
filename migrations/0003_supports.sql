-- The number under "I support this". Public pages read only live_businesses, so the count is kept here too.
-- The real list, one line for each browser, stays in the table supports.
ALTER TABLE live_businesses ADD COLUMN supports INTEGER NOT NULL DEFAULT 0;
