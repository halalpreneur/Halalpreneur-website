-- The bazaar: Ramadan and Eid, Eid al-Adha or a wedding season.

-- One line for each round. MAS sets it in admin. Old rounds stay, a new season gets a new line.
CREATE TABLE bazaars (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,                  -- which words it uses, see src/data/bazaar.ts
  is_on INTEGER NOT NULL DEFAULT 0,    -- the switch in admin
  opens TEXT NOT NULL,                 -- the day the bazaar opens, like 2027-02-01
  starts TEXT NOT NULL DEFAULT '',     -- the first day of Ramadan ( or of the season ). Can be empty
  big_day TEXT NOT NULL,               -- Eid, or the last day of the season. The bazaar closes after it
  title TEXT NOT NULL DEFAULT '',      -- empty = the words of its kind
  line TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- The shops in a round. Public pages read it only together with live_businesses, and never the columns "new_...".
CREATE TABLE bazaar_shops (
  bazaar_id INTEGER NOT NULL,
  business_id INTEGER NOT NULL,
  aisle TEXT NOT NULL,
  last_day TEXT NOT NULL,              -- the last day to order
  offer TEXT NOT NULL DEFAULT '',      -- shown to everyone, after MAS said yes
  member_offer TEXT NOT NULL DEFAULT '', -- the small extra for members with a card, after MAS said yes
  new_offer TEXT NOT NULL DEFAULT '',  -- words that wait for MAS
  new_member_offer TEXT NOT NULL DEFAULT '',
  waiting INTEGER NOT NULL DEFAULT 0,  -- 1 = new words wait
  joined_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  changed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (bazaar_id, business_id)
);
