-- Ratings from customers. PRIVATE: only MAS reads this table. What he approves is copied to live_businesses.
-- A line starts when a browser taps the order button, or when it rates with the founder's link. The stars come later.
CREATE TABLE ratings (
  id INTEGER PRIMARY KEY,
  business_id INTEGER NOT NULL REFERENCES businesses (id),
  ticket TEXT NOT NULL,                -- a random number that this browser made for this one business
  came_by TEXT NOT NULL,               -- order = tapped the order button, link = used the founder's rating link
  started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  stars INTEGER CHECK (stars BETWEEN 1 AND 5), -- empty = ordered, but not rated yet
  words TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'waiting', -- waiting, shown, hidden
  rated_at TEXT
);
CREATE UNIQUE INDEX ratings_once ON ratings (business_id, ticket); -- one rating per browser for each business
CREATE INDEX ratings_by_status ON ratings (status, rated_at) WHERE stars IS NOT NULL;

-- The secret end of each founder's rating link: /rate/<code>. MAS can make a new one, then the old link stops.
CREATE TABLE rate_links (
  business_id INTEGER PRIMARY KEY REFERENCES businesses (id),
  code TEXT NOT NULL UNIQUE
);
INSERT INTO rate_links (business_id, code) SELECT id, lower(hex(randomblob(6))) FROM businesses WHERE slug <> '';

-- The public copy of the approved ratings
ALTER TABLE live_businesses ADD COLUMN rating_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE live_businesses ADD COLUMN rating_sum INTEGER NOT NULL DEFAULT 0; -- all stars together. sum / count = the average
ALTER TABLE live_businesses ADD COLUMN ratings TEXT NOT NULL DEFAULT '[]';    -- the newest 10 with words: stars, words and month
