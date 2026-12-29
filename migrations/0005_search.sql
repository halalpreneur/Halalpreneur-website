-- Finding a business easily.
-- The words customers use to find a business. The founder writes them, and they are public.
ALTER TABLE businesses ADD COLUMN search_words TEXT NOT NULL DEFAULT '';
ALTER TABLE live_businesses ADD COLUMN search_words TEXT NOT NULL DEFAULT '';

-- "Tell us what you need": what people asked for when the search had nothing. No name, no contact.
CREATE TABLE needs (
  id INTEGER PRIMARY KEY,
  visit TEXT NOT NULL,                 -- a random number, new for every visit
  words TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '',   -- our guess
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX needs_once ON needs (visit, words);
CREATE INDEX needs_by_date ON needs (created_at);

-- MAS connects words that found nothing with a business or with a category.
CREATE TABLE word_links (
  words TEXT PRIMARY KEY,
  category TEXT NOT NULL DEFAULT '',
  business_id INTEGER REFERENCES businesses (id),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK ((category <> '') <> (business_id IS NOT NULL)) -- one of the two
);
