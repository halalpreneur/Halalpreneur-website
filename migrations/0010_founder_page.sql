-- The founder's private page /my/<code>. The code is the column more_code ( 0008 ), now the one secret link of a founder.

-- The day MAS first opened the listing in admin. Until then the founder reads "We got it", after it "We are checking it"
ALTER TABLE businesses ADD COLUMN seen_on TEXT NOT NULL DEFAULT '';
-- "Taking a break": the shop is paused until this day. Empty = open. 9999-12-31 = until the founder says so
ALTER TABLE businesses ADD COLUMN paused_until TEXT NOT NULL DEFAULT '';
ALTER TABLE live_businesses ADD COLUMN paused_until TEXT NOT NULL DEFAULT '';
-- The day the founder asked to delete the page. Empty = never asked
ALTER TABLE businesses ADD COLUMN delete_asked TEXT NOT NULL DEFAULT '';

-- A waiting change can also take photos away, or put another photo first. Both hold names of photos
ALTER TABLE additions ADD COLUMN gone TEXT NOT NULL DEFAULT '[]';
ALTER TABLE additions ADD COLUMN first_photo TEXT NOT NULL DEFAULT '';

-- For the numbers of one business on the founder's page
CREATE INDEX events_by_business ON events (business_id, kind, created_at);
