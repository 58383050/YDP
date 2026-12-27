CREATE TABLE site_port (
  source TEXT NOT NULL,
  port INTEGER NOT NULL,
  enabled INTEGER NOT NULL,
  PRIMARY KEY(source, port)
);
