CREATE TABLE gallery_account_health (
  account_id INTEGER PRIMARY KEY REFERENCES platform_account(id) ON DELETE CASCADE,
  login_state TEXT NOT NULL DEFAULT 'unknown' CHECK(login_state IN ('unknown','valid','lapsed')),
  checked_at INTEGER,
  last_used INTEGER NOT NULL DEFAULT 0
);
