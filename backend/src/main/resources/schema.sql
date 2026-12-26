CREATE TABLE IF NOT EXISTS nova_shop (
    id UUID PRIMARY KEY,
    mode_name VARCHAR(12) NOT NULL CHECK(mode_name IN ('CUSTOMER','ADMIN')),
    expires_at BIGINT NOT NULL,
    next_number INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS nova_expiry ON nova_shop(expires_at);
CREATE TABLE IF NOT EXISTS nova_inventory (
    shop_id UUID REFERENCES nova_shop(id) ON DELETE CASCADE,
    sku VARCHAR(20) NOT NULL,
    units INTEGER NOT NULL CHECK(units BETWEEN 0 AND 999),
    revision INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY(shop_id, sku)
);
CREATE TABLE IF NOT EXISTS nova_order (
    shop_id UUID REFERENCES nova_shop(id) ON DELETE CASCADE,
    order_no INTEGER NOT NULL,
    idempotency UUID NOT NULL,
    created_at BIGINT NOT NULL,
    order_state VARCHAR(12) NOT NULL CHECK(order_state IN ('PAID','PACKED','SHIPPED')),
    PRIMARY KEY(shop_id, order_no),
    UNIQUE(shop_id,idempotency)
);
CREATE TABLE IF NOT EXISTS nova_item (
    shop_id UUID NOT NULL,
    order_no INTEGER NOT NULL,
    sku VARCHAR(20) NOT NULL,
    quantity INTEGER NOT NULL CHECK(quantity BETWEEN 1 AND 50),
    unit_price INTEGER NOT NULL CHECK(unit_price > 0),
    PRIMARY KEY(shop_id,order_no,sku),
    FOREIGN KEY(shop_id,order_no) REFERENCES nova_order(shop_id,order_no) ON DELETE CASCADE
);
