-- The box "Checked by Halalpreneur", the buying facts, and the day a business came to the website.
-- What MAS really ticked in admin, a JSON list of the keys in src/data/checks.ts
ALTER TABLE businesses ADD COLUMN ticked TEXT NOT NULL DEFAULT '[]';
ALTER TABLE live_businesses ADD COLUMN ticked TEXT NOT NULL DEFAULT '[]';
-- Until now nobody could be approved without all 6 ticks, so for the old ones we know it
UPDATE businesses SET ticked = '["photos","links","prices","number","halal","money"]' WHERE checked_on <> '';
UPDATE live_businesses SET ticked = '["photos","links","prices","number","halal","money"]';

-- checked_on changes when MAS checks again. This day stays, so an old business does not become "newest"
ALTER TABLE businesses ADD COLUMN live_since TEXT NOT NULL DEFAULT '';
ALTER TABLE live_businesses ADD COLUMN live_since TEXT NOT NULL DEFAULT '';
UPDATE businesses SET live_since = checked_on;
UPDATE live_businesses SET live_since = checked_on;

-- Buying facts. All public, all can be empty
ALTER TABLE businesses ADD COLUMN delivers_to TEXT NOT NULL DEFAULT '';
ALTER TABLE businesses ADD COLUMN ready_in TEXT NOT NULL DEFAULT '';
ALTER TABLE businesses ADD COLUMN pay_by TEXT NOT NULL DEFAULT '';
ALTER TABLE businesses ADD COLUMN returns TEXT NOT NULL DEFAULT '';
ALTER TABLE live_businesses ADD COLUMN delivers_to TEXT NOT NULL DEFAULT '';
ALTER TABLE live_businesses ADD COLUMN ready_in TEXT NOT NULL DEFAULT '';
ALTER TABLE live_businesses ADD COLUMN pay_by TEXT NOT NULL DEFAULT '';
ALTER TABLE live_businesses ADD COLUMN returns TEXT NOT NULL DEFAULT '';

-- A product can have its own photo now. It is inside the JSON list "products": {"name", "price", "photo"}
