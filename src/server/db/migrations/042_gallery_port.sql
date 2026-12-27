ALTER TABLE site_port ADD COLUMN gallery_account_id INTEGER REFERENCES gallery_account_health(account_id) ON DELETE SET NULL;
