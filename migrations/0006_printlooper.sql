-- Printlooper Partner API order tracking (non-PII) and atomic rate-limiting quotas

CREATE TABLE IF NOT EXISTS printlooper_orders (
	checkout_id TEXT PRIMARY KEY,
	order_id TEXT,
	file_id TEXT NOT NULL,
	reference TEXT,
	status TEXT NOT NULL DEFAULT 'open',
	scale_denominator INTEGER NOT NULL DEFAULT 100,
	plan_name TEXT,
	material TEXT,
	color_hex TEXT,
	strength TEXT,
	quantity INTEGER NOT NULL DEFAULT 1,
	total_cents INTEGER,
	markup_cents INTEGER,
	supplier_name TEXT,
	carrier TEXT,
	tracking_number TEXT,
	tracking_url TEXT,
	livemode INTEGER NOT NULL DEFAULT 1,
	created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
	updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_printlooper_orders_order_id ON printlooper_orders (order_id);
CREATE INDEX IF NOT EXISTS idx_printlooper_orders_status ON printlooper_orders (status, created_at);

CREATE TABLE IF NOT EXISTS printlooper_quotas (
	bucket_key TEXT PRIMARY KEY,
	used INTEGER NOT NULL DEFAULT 0,
	updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
