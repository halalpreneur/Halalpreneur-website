-- Many good shops: a quick form with "add more later", shop tips, and the first 50 places.

-- The secret end of the founder's own link /list/more/<code>. With it a founder adds more answers later. PRIVATE
ALTER TABLE businesses ADD COLUMN more_code TEXT NOT NULL DEFAULT '';
UPDATE businesses SET more_code = lower(hex(randomblob(12)));
CREATE UNIQUE INDEX businesses_by_more_code ON businesses (more_code) WHERE more_code <> '';

-- What a founder added with that link. It waits here until MAS looks at it. PRIVATE
CREATE TABLE additions (
  business_id INTEGER PRIMARY KEY REFERENCES businesses (id), -- one waiting packet for each business, the last one wins
  answers TEXT NOT NULL,               -- JSON, only the answers that are different: {"about":"..."}
  photos TEXT NOT NULL,                -- JSON, the names of the new photos: {"logo":"HP-7K3F2M/..."}
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- "One of the first 50": 1 for the first business that ever went live, then 2, 3... It stays when a business is removed
ALTER TABLE businesses ADD COLUMN place_no INTEGER NOT NULL DEFAULT 0;
ALTER TABLE live_businesses ADD COLUMN place_no INTEGER NOT NULL DEFAULT 0;
UPDATE businesses SET place_no = (SELECT COUNT(*) FROM businesses o WHERE o.live_since <> '' AND (o.live_since < businesses.live_since OR (o.live_since = businesses.live_since AND o.id <= businesses.id))) WHERE live_since <> '';
UPDATE live_businesses SET place_no = (SELECT place_no FROM businesses WHERE id = live_businesses.business_id);

-- "I know a good shop". PRIVATE: only MAS sees it, and nothing here ever shows on the website.
CREATE TABLE shop_tips (
  id INTEGER PRIMARY KEY,
  shop TEXT NOT NULL,
  city TEXT NOT NULL,
  instagram TEXT NOT NULL UNIQUE,      -- the name without @. The same shop twice is one line
  code TEXT NOT NULL UNIQUE,           -- the end of the invitation link: /list/form?invite=<code>
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'invited', 'no')),
  business_id INTEGER,                 -- the owner said yes and sent the form
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
-- Who told us: only a random number from that phone, so the phone can ask "is my shop live now?". No name
CREATE TABLE tip_tickets (
  tip_id INTEGER NOT NULL REFERENCES shop_tips (id),
  ticket TEXT NOT NULL,
  PRIMARY KEY (tip_id, ticket)
);
CREATE INDEX tips_by_ticket ON tip_tickets (ticket);
