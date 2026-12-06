-- Late Checkout cloud backup: the D1 database `late-checkout-saves`, bound to
-- the Worker as DB. Run once when setting up (it is safe to run again).
--
-- saves:     one row per player, the latest copy. id is a SHA-256 hash of
--            the player's cloud code, so the table reveals no codes.
-- snapshots: one row per player per day, kept 30 days, so a bad overwrite
--            can be undone by hand. The Worker deletes older days itself.
-- usage:     one row per day: how many brand-new codes were taken in. The
--            Worker stops at a daily limit so the database cannot be filled.
--
-- The stored body is { savedAt, receivedAt, save }: the progress and
-- settings, never the save's cloud section (it holds the code).

CREATE TABLE IF NOT EXISTS saves (
  id TEXT PRIMARY KEY,
  saved_at INTEGER NOT NULL,
  received_at INTEGER NOT NULL,
  hash TEXT NOT NULL,
  body TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS snapshots (
  id TEXT NOT NULL,
  day TEXT NOT NULL,
  saved_at INTEGER NOT NULL,
  received_at INTEGER NOT NULL,
  body TEXT NOT NULL,
  PRIMARY KEY (id, day)
);

CREATE INDEX IF NOT EXISTS snapshots_day ON snapshots (day);

CREATE TABLE IF NOT EXISTS usage (
  day TEXT PRIMARY KEY,
  new_saves INTEGER NOT NULL DEFAULT 0
);

-- labels: optional private notes, added by hand in the Cloudflare dashboard
-- to tell a save apart (one row per save id). The Worker never reads or
-- returns them, and they never go in this repo.
CREATE TABLE IF NOT EXISTS labels (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL
);
