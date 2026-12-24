CREATE TABLE subscriptions(endpoint TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE, data TEXT NOT NULL);
CREATE INDEX push_owner ON subscriptions(user_id);
