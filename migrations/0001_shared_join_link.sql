-- Adds a session-scoped join capability. Only its SHA-256 hash is stored.
ALTER TABLE dining_sessions ADD COLUMN join_token_hash TEXT;
