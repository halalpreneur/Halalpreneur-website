-- What the admin page needs. PRIVATE, like everything in the table businesses.
ALTER TABLE businesses ADD COLUMN slug TEXT NOT NULL DEFAULT '';       -- made at the first approval, then it never changes
ALTER TABLE businesses ADD COLUMN checked_on TEXT NOT NULL DEFAULT ''; -- the day MAS approved it
ALTER TABLE businesses ADD COLUMN featured INTEGER NOT NULL DEFAULT 0;
ALTER TABLE businesses ADD COLUMN to_founder TEXT NOT NULL DEFAULT ''; -- what to fix, or why not. It goes into the WhatsApp message
CREATE UNIQUE INDEX businesses_by_slug ON businesses (slug) WHERE slug <> '';
