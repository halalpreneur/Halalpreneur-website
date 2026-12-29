-- Learning about people without a login.
-- "visit" is a random number, made new for every visit. It is never saved next to a contact.
ALTER TABLE interests ADD COLUMN visit TEXT NOT NULL DEFAULT '';
CREATE UNIQUE INDEX interests_once ON interests (visit, category); -- one visit counts once for each category
CREATE INDEX interests_by_date ON interests (created_at);
-- What was chosen next to the search words
ALTER TABLE events ADD COLUMN category TEXT NOT NULL DEFAULT '';
ALTER TABLE events ADD COLUMN city TEXT NOT NULL DEFAULT '';
-- The step "contact" in the table events has NO visit number, and only the day (not the hour), like the
-- table contacts. So nobody can find out later which visit belongs to which person.
