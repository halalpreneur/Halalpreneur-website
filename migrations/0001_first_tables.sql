-- All tables of the website. Cloudflare D1 is a small SQL database.
-- "Migration" means: one step that changes the database. Never edit an old one, add a new file.

-- Everything a founder sent. PRIVATE. Public pages must never read this table.
CREATE TABLE businesses (
  id INTEGER PRIMARY KEY,
  ref TEXT NOT NULL UNIQUE,            -- the reference number the founder sees, like HP-7K3F2M
  send_id TEXT NOT NULL UNIQUE,        -- made on the founder's phone, so sending twice saves once
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'approved', 'needs a fix', 'rejected', 'removed')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  emailed_at TEXT,                     -- empty = the email to MAS did not go out

  -- Private answers. They are never copied to live_businesses.
  private_whatsapp TEXT NOT NULL,
  private_email TEXT NOT NULL DEFAULT '',
  private_revenue TEXT NOT NULL DEFAULT '',

  -- Public answers
  founder TEXT NOT NULL,
  name TEXT NOT NULL,
  line TEXT NOT NULL,
  category TEXT NOT NULL,
  city TEXT NOT NULL,
  region TEXT NOT NULL,                -- state or country
  sells_in TEXT NOT NULL,
  stage TEXT NOT NULL,
  since INTEGER,                       -- year started
  about TEXT NOT NULL,
  why TEXT NOT NULL DEFAULT '',
  products TEXT NOT NULL DEFAULT '[]', -- JSON list: [{"name":"Cake","price":"₹650"}]
  order_by TEXT NOT NULL,
  order_to TEXT NOT NULL,              -- the public order number or link
  how_to_order TEXT NOT NULL DEFAULT '',
  offer TEXT NOT NULL DEFAULT '',
  links TEXT NOT NULL DEFAULT '[]',    -- JSON list: [{"name":"Instagram","url":"https://..."}]
  looking_for TEXT NOT NULL DEFAULT '[]',
  proof TEXT NOT NULL DEFAULT '',
  open_to_investors INTEGER NOT NULL DEFAULT 0,

  -- Photos are in KV. Here we keep only their names. Each has a "-big" and a "-small" version.
  founder_photo TEXT NOT NULL DEFAULT '',
  logo TEXT NOT NULL DEFAULT '',
  photos TEXT NOT NULL DEFAULT '[]',
  photos_missing INTEGER NOT NULL DEFAULT 0, -- photos that could not be saved

  agreed_at TEXT NOT NULL,             -- when the founder ticked the 4 boxes
  agreed_text TEXT NOT NULL            -- the exact words they agreed to
);
CREATE INDEX businesses_by_status ON businesses (status, created_at);

-- The guard: public pages read ONLY this table. It has no place for a private answer.
-- Only the approve action in admin writes here.
CREATE TABLE live_businesses (
  business_id INTEGER PRIMARY KEY REFERENCES businesses (id),
  slug TEXT NOT NULL UNIQUE,           -- the end of the address: /b/crumbs-by-sana
  checked_on TEXT NOT NULL,
  featured INTEGER NOT NULL DEFAULT 0,
  founder TEXT NOT NULL,
  name TEXT NOT NULL,
  line TEXT NOT NULL,
  category TEXT NOT NULL,
  city TEXT NOT NULL,
  region TEXT NOT NULL,
  sells_in TEXT NOT NULL,
  stage TEXT NOT NULL,
  since INTEGER,
  about TEXT NOT NULL,
  why TEXT NOT NULL DEFAULT '',
  products TEXT NOT NULL DEFAULT '[]',
  price_from INTEGER NOT NULL DEFAULT 0,
  order_by TEXT NOT NULL,
  order_to TEXT NOT NULL,
  how_to_order TEXT NOT NULL DEFAULT '',
  offer TEXT NOT NULL DEFAULT '',
  links TEXT NOT NULL DEFAULT '[]',
  looking_for TEXT NOT NULL DEFAULT '[]',
  proof TEXT NOT NULL DEFAULT '',
  open_to_investors INTEGER NOT NULL DEFAULT 0,
  founder_photo TEXT NOT NULL DEFAULT '',
  logo TEXT NOT NULL DEFAULT '',
  photos TEXT NOT NULL DEFAULT '[]'
);
CREATE INDEX live_by_date ON live_businesses (checked_on);

-- What people tapped in "What are you looking for?". No name, no contact.
CREATE TABLE interests (
  id INTEGER PRIMARY KEY,
  category TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- People who left a contact. PRIVATE.
CREATE TABLE contacts (
  member_no INTEGER PRIMARY KEY AUTOINCREMENT, -- "Ummah member no. 27". A number is never used again
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  whatsapp TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  wants_updates INTEGER NOT NULL DEFAULT 0,
  agreed_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (whatsapp <> '' OR email <> '')
);

-- Which browser supported which business. The primary key allows each pair only once.
CREATE TABLE supports (
  business_id INTEGER NOT NULL REFERENCES businesses (id),
  browser_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (business_id, browser_id)
);

-- The counts: page opened, order tapped, shared, searched, invite seen...
-- "visit" is a random number. It is never saved next to a contact.
CREATE TABLE events (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL,
  visit TEXT NOT NULL,
  business_id INTEGER,
  detail TEXT NOT NULL DEFAULT '',     -- for a search: the words
  results INTEGER,                     -- for a search: how many it found. 0 = found nothing
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX events_by_kind ON events (kind, created_at);

-- Investors who ask for an introduction. PRIVATE.
CREATE TABLE intro_requests (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  linkedin TEXT NOT NULL,
  business_id INTEGER REFERENCES businesses (id), -- empty = any founder that fits
  category TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- "Report this page". PRIVATE.
CREATE TABLE reports (
  id INTEGER PRIMARY KEY,
  business_id INTEGER NOT NULL REFERENCES businesses (id),
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- MAS's own notes about a business. PRIVATE.
CREATE TABLE admin_notes (
  id INTEGER PRIMARY KEY,
  business_id INTEGER NOT NULL REFERENCES businesses (id),
  note TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
