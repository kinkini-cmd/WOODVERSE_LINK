-- Lets a retried checkout return the original order instead of creating a second one.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS idempotency_key TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_customer_idempotency
  ON orders(customer_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

-- Lookups that previously scanned the whole table.
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_quotations_customer ON quotations(customer_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_id, created_at);
CREATE INDEX IF NOT EXISTS idx_messages_recipient ON messages(recipient_id, created_at);

-- The bundled product pictures were converted from .png to .webp, but saved products still
-- pointed at the old files. Uploaded pictures are stored elsewhere and are not touched.
UPDATE products SET image_url = regexp_replace(image_url, '\.png$', '.webp')
WHERE image_url ~ '^/assets/[a-z0-9-]+\.png$';
