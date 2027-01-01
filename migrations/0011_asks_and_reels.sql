-- "Ask the ummah": a customer writes what they need, and founders who fit answer.
-- PRIVATE: name and phone are only for MAS. Founders see what, city, date and budget, nothing else.
CREATE TABLE asks (
  id INTEGER PRIMARY KEY,
  ref TEXT NOT NULL UNIQUE,            -- like A-7K3F2M, for MAS
  send_id TEXT NOT NULL UNIQUE,        -- made on the phone, so sending twice saves once
  code TEXT NOT NULL UNIQUE,           -- the secret end of the customer's private link: /ask/<code>
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'open', 'rejected', 'closed')),
  what TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL,
  need_by TEXT NOT NULL DEFAULT '',    -- the day the customer needs it. Empty = no day
  ends TEXT NOT NULL,                  -- after this day the request is closed
  budget TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  reason TEXT NOT NULL DEFAULT '',     -- why MAS said no, shown to the customer
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX asks_by_status ON asks (status, ends);

-- The founders that MAS chose for a request. Only they can see it and answer it.
CREATE TABLE ask_matches (
  ask_id INTEGER NOT NULL REFERENCES asks (id),
  business_id INTEGER NOT NULL REFERENCES businesses (id),
  PRIMARY KEY (ask_id, business_id)
);
CREATE INDEX ask_matches_by_business ON ask_matches (business_id);

CREATE TABLE ask_answers (
  ask_id INTEGER NOT NULL REFERENCES asks (id),
  business_id INTEGER NOT NULL REFERENCES businesses (id),
  price TEXT NOT NULL,
  message TEXT NOT NULL DEFAULT '',
  seen INTEGER NOT NULL DEFAULT 0,     -- 1 = MAS has seen it in admin
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (ask_id, business_id)
);

-- Short links for reels: /r/<code>. The counts carry the code of the reel that brought the visit.
CREATE TABLE reels (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  target TEXT NOT NULL,                -- a page of our website, like /explore
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
ALTER TABLE events ADD COLUMN reel TEXT NOT NULL DEFAULT '';
CREATE INDEX events_by_reel ON events (reel, kind) WHERE reel <> '';
