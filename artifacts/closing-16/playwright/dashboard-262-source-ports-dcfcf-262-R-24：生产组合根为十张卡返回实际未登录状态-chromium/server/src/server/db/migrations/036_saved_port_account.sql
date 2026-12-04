ALTER TABLE port_account RENAME TO port_account_v35;

CREATE TABLE port_account (
  port INTEGER PRIMARY KEY,
  account_uid TEXT,
  username TEXT,
  email TEXT,
  note TEXT,
  cipher TEXT,
  iv TEXT,
  saved_account_id INTEGER REFERENCES platform_account(id) ON DELETE CASCADE,
  CHECK (
    (saved_account_id IS NULL AND account_uid IS NOT NULL AND username IS NOT NULL
      AND cipher IS NOT NULL AND iv IS NOT NULL)
    OR
    (saved_account_id IS NOT NULL AND account_uid IS NULL AND username IS NULL
      AND cipher IS NULL AND iv IS NULL)
  )
);

INSERT INTO port_account (port, account_uid, username, email, note, cipher, iv)
SELECT port, account_uid, username, email, note, cipher, iv FROM port_account_v35;

DROP TABLE port_account_v35;
