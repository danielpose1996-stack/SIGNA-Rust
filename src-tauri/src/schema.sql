PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 5000;
PRAGMA journal_mode = WAL;
BEGIN IMMEDIATE;
CREATE TABLE IF NOT EXISTS catalog (
  id INTEGER PRIMARY KEY CHECK(id=1),
  revision INTEGER NOT NULL CHECK(revision>=0),
  body TEXT NOT NULL CHECK(json_valid(body) AND json_type(body)='object'
    AND json_type(body,'$.terms') IS 'array' AND json_type(body,'$.courses') IS 'array'
    AND json_type(body,'$.settings') IS 'object')
) STRICT;
INSERT OR IGNORE INTO catalog VALUES (1,0,'{"terms":[],"courses":[],"settings":{}}');
PRAGMA user_version = 1;
COMMIT;
