-- Create the 'orders' table to store ShipRocket order data
CREATE TABLE IF NOT EXISTS orders (
  id BIGSERIAL PRIMARY KEY,
  shiprocket_id BIGINT UNIQUE NOT NULL,
  channel_id BIGINT,
  channel_order_id TEXT,
  customer_name TEXT,
  customer_email TEXT,
  customer_phone TEXT,
  customer_address TEXT,
  customer_address_2 TEXT,
  customer_city TEXT,
  customer_state TEXT,
  customer_pincode TEXT,
  customer_country TEXT,
  status TEXT,
  status_code INTEGER,
  total DECIMAL(10, 2),
  tax DECIMAL(10, 2),
  created_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE,
  payment_method TEXT,
  is_cod BOOLEAN,
  products JSONB,
  shipments JSONB,
  synced_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index on shiprocket_id for faster lookups
CREATE INDEX IF NOT EXISTS idx_orders_shiprocket_id ON orders(shiprocket_id);

-- Create index on status for filtering
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);

-- Create index on created_at for ordering
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);

-- Create index on customer_email for searching
CREATE INDEX IF NOT EXISTS idx_orders_customer_email ON orders(customer_email);

-- Create index on channel_order_id for searching
CREATE INDEX IF NOT EXISTS idx_orders_channel_order_id ON orders(channel_order_id);