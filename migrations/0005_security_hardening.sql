-- Security hardening:
-- 1) Browser-bound, single-use checkout license claim flow (prevents session_id replay and GA4 URL leakage)
-- 2) Atomic pre-call AI trace attempt reservation counters (per-IP & global daily caps)

ALTER TABLE orders ADD COLUMN checkout_token_hash TEXT;
ALTER TABLE orders ADD COLUMN key_claimed_at TEXT;

-- Mark any already-paid historical orders as claimed so old return links cannot be replayed
UPDATE orders
SET key_claimed_at = COALESCE(paid_at, CURRENT_TIMESTAMP)
WHERE status = 'paid' AND key_claimed_at IS NULL;

CREATE TABLE IF NOT EXISTS checkout_claims (
	token_hash TEXT PRIMARY KEY,
	order_id TEXT NOT NULL UNIQUE,
	license_key TEXT NOT NULL,
	tier TEXT NOT NULL CHECK (tier IN ('single', 'pro', 'studio')),
	amount_cents INTEGER NOT NULL,
	email TEXT,
	newly_paid INTEGER NOT NULL DEFAULT 0,
	expires_at TEXT NOT NULL,
	consumed_at TEXT,
	created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_checkout_claims_order ON checkout_claims (order_id);

CREATE TABLE IF NOT EXISTS ai_trace_quotas (
	bucket_key TEXT PRIMARY KEY,
	used INTEGER NOT NULL DEFAULT 0,
	updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
