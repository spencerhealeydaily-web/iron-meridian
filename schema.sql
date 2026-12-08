-- War website database (Cloudflare D1). The server creates these tables itself on first use
-- (functions/api/[[path]].js, SCHEMA); this file is the same SQL for reference or manual setup.
-- Safe to run again: nothing is dropped.
CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE, salt TEXT NOT NULL, hash TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
-- Saves and the news feed. path = '<edition>:<game path>', e.g. 'war:data/users/<id>/save'.
CREATE TABLE IF NOT EXISTS docs (path TEXT PRIMARY KEY, data TEXT NOT NULL, updated INTEGER NOT NULL);
-- Claude calls per player per day, for the daily limit.
CREATE TABLE IF NOT EXISTS usage (user_id TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (user_id, day));
