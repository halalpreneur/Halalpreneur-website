-- Notifications on the phone, and the Friday Drop.

-- Phones that turned notifications on. PRIVATE. No name, no contact, no visit number, and only the day they joined.
CREATE TABLE phones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  address TEXT NOT NULL UNIQUE,        -- where Google, Apple or Mozilla takes a message for this phone. Secret
  p256dh TEXT NOT NULL,                -- with these two we lock a message, so only this phone can read it
  auth TEXT NOT NULL,
  our_key TEXT NOT NULL,               -- the start of our own public key. After a new key this phone must join again
  city TEXT NOT NULL DEFAULT '',       -- empty = all of India
  likes TEXT NOT NULL DEFAULT '',      -- like |Travel|Education| and empty = everything
  ahead INTEGER NOT NULL DEFAULT 330,  -- how many minutes its clock is before UTC, so we know when it is night there
  joined_on TEXT NOT NULL DEFAULT (date('now', '+330 minutes')),
  last_sent TEXT NOT NULL DEFAULT '',  -- the last two times we wrote to it. More is not needed for "at most 2 in a week"
  sent_before TEXT NOT NULL DEFAULT '',
  last_turn INTEGER NOT NULL DEFAULT 0, -- the last message it got, so it never gets one twice
  bad INTEGER NOT NULL DEFAULT 0       -- how often it did not answer
);

-- What MAS wrote.
CREATE TABLE news (
  id INTEGER PRIMARY KEY AUTOINCREMENT, -- also the "turn"
  once TEXT NOT NULL UNIQUE,           -- made by the page, so a double tap sends once
  title TEXT NOT NULL,
  words TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '',
  opens TEXT NOT NULL,                 -- the page behind it, like /friday
  status TEXT NOT NULL DEFAULT 'sending' CHECK (status IN ('sending', 'done', 'stopped')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  next_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, -- not before this time: some phones have night now, or did not answer
  reached INTEGER NOT NULL DEFAULT 0,  -- we go through the phones in the order of their id, and we are here now
  last_phone INTEGER NOT NULL,         -- phones that joined later do not get this message
  sent INTEGER NOT NULL DEFAULT 0,
  gone INTEGER NOT NULL DEFAULT 0      -- phones that do not exist any more. We deleted them
);
CREATE INDEX news_open ON news (id) WHERE status = 'sending';

-- 1 = checked and ready, but it waits for the Friday Drop. The status is still "new", so it can't be on the website
ALTER TABLE businesses ADD COLUMN friday INTEGER NOT NULL DEFAULT 0;
-- The day it opened in a Friday Drop. Empty = it opened alone
ALTER TABLE businesses ADD COLUMN drop_on TEXT NOT NULL DEFAULT '';
ALTER TABLE live_businesses ADD COLUMN drop_on TEXT NOT NULL DEFAULT '';
