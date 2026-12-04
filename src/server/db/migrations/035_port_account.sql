CREATE TABLE port_account (
  port INTEGER PRIMARY KEY,
  account_uid TEXT NOT NULL,
  username TEXT NOT NULL,
  email TEXT,
  note TEXT,
  cipher TEXT NOT NULL,
  iv TEXT NOT NULL
);
