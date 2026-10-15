const pool = require("./db");

async function migrate() {
  // Idempotent baseline tables. Existing tables are preserved; never drop customer data.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS owners (
      id SERIAL PRIMARY KEY,
      name VARCHAR(150) NOT NULL,
      mobile VARCHAR(20) NOT NULL UNIQUE,
      dairy_name VARCHAR(180) NOT NULL,
      password_hash TEXT NOT NULL DEFAULT 'SUPABASE_AUTH',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  // Ensure a fresh database has the business tables before adding ownership fields.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS farmers (
      id SERIAL PRIMARY KEY,
      name VARCHAR(150) NOT NULL,
      mobile VARCHAR(20) NOT NULL,
      village VARCHAR(150),
      farmer_number VARCHAR(30) NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS milk_collections (
      id SERIAL PRIMARY KEY,
      farmer_id INTEGER NOT NULL REFERENCES farmers(id) ON DELETE RESTRICT,
      collection_date DATE NOT NULL,
      session VARCHAR(10) NOT NULL CHECK (session IN ('Morning','Evening')),
      quantity NUMERIC(10,2) NOT NULL CHECK (quantity > 0),
      fat NUMERIC(5,2) NOT NULL CHECK (fat > 0),
      snf NUMERIC(5,2) CHECK (snf IS NULL OR snf > 0),
      degree NUMERIC(5,2) CHECK (degree IS NULL OR degree > 0),
      rate NUMERIC(10,2) NOT NULL CHECK (rate > 0),
      amount NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS payments (
      id SERIAL PRIMARY KEY,
      farmer_id INTEGER NOT NULL REFERENCES farmers(id) ON DELETE RESTRICT,
      payment_date DATE NOT NULL,
      type VARCHAR(20) NOT NULL CHECK (type IN ('Payment','Advance')),
      amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
      note TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  // Backfill columns used by the current API on older installations.
  await pool.query(`ALTER TABLE farmers ADD COLUMN IF NOT EXISTS name VARCHAR(150)`);
  await pool.query(`ALTER TABLE farmers ADD COLUMN IF NOT EXISTS mobile VARCHAR(20)`);
  await pool.query(`ALTER TABLE farmers ADD COLUMN IF NOT EXISTS village VARCHAR(150)`);
  await pool.query(`ALTER TABLE farmers ADD COLUMN IF NOT EXISTS farmer_number VARCHAR(30)`);
  // Existing farmers receive their database ID as an initial searchable number.
  // Owners can later change it to their preferred number, unique within their dairy.
  await pool.query(`UPDATE farmers SET farmer_number = id::text WHERE farmer_number IS NULL OR BTRIM(farmer_number) = ''`);
  await pool.query(`ALTER TABLE farmers ALTER COLUMN farmer_number SET NOT NULL`);
  await pool.query(`ALTER TABLE farmers ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`);
  await pool.query(`ALTER TABLE milk_collections ADD COLUMN IF NOT EXISTS collection_date DATE`);
  await pool.query(`ALTER TABLE milk_collections ADD COLUMN IF NOT EXISTS session VARCHAR(10)`);
  await pool.query(`ALTER TABLE milk_collections ADD COLUMN IF NOT EXISTS quantity NUMERIC(10,2)`);
  await pool.query(`ALTER TABLE milk_collections ADD COLUMN IF NOT EXISTS fat NUMERIC(5,2)`);
  await pool.query(`ALTER TABLE milk_collections ADD COLUMN IF NOT EXISTS snf NUMERIC(5,2)`);
  await pool.query(`ALTER TABLE milk_collections ALTER COLUMN snf DROP NOT NULL`);
  await pool.query(`ALTER TABLE milk_collections ADD COLUMN IF NOT EXISTS degree NUMERIC(5,2)`);
  await pool.query(`ALTER TABLE milk_collections ADD COLUMN IF NOT EXISTS rate NUMERIC(10,2)`);
  await pool.query(`ALTER TABLE milk_collections ADD COLUMN IF NOT EXISTS amount NUMERIC(12,2)`);
  await pool.query(`ALTER TABLE milk_collections ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`);
  await pool.query(`ALTER TABLE payments ADD COLUMN IF NOT EXISTS payment_date DATE`);
  await pool.query(`ALTER TABLE payments ADD COLUMN IF NOT EXISTS type VARCHAR(20)`);
  await pool.query(`ALTER TABLE payments ADD COLUMN IF NOT EXISTS amount NUMERIC(12,2)`);
  await pool.query(`ALTER TABLE payments ADD COLUMN IF NOT EXISTS note TEXT`);
  await pool.query(`ALTER TABLE payments ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`);

  await pool.query(`ALTER TABLE owners ADD COLUMN IF NOT EXISTS email VARCHAR(254)`);
  await pool.query(`ALTER TABLE owners ADD COLUMN IF NOT EXISTS supabase_user_id UUID`);
  await pool.query(`ALTER TABLE owners ADD COLUMN IF NOT EXISTS account_status VARCHAR(20) NOT NULL DEFAULT 'active'`);
  await pool.query(`ALTER TABLE owners ADD COLUMN IF NOT EXISTS subscription_plan VARCHAR(40) NOT NULL DEFAULT 'trial'`);
  await pool.query(`ALTER TABLE owners ADD COLUMN IF NOT EXISTS subscription_expires_at TIMESTAMPTZ`);
  await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS owners_supabase_user_unique ON owners(supabase_user_id) WHERE supabase_user_id IS NOT NULL`);
  await pool.query(`CREATE TABLE IF NOT EXISTS registration_requests (
    id BIGSERIAL PRIMARY KEY, name VARCHAR(150) NOT NULL, dairy_name VARCHAR(180) NOT NULL,
    email VARCHAR(254) NOT NULL, mobile VARCHAR(20) NOT NULL, village VARCHAR(150),
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), reviewed_at TIMESTAMPTZ, reviewed_by VARCHAR(254), review_note TEXT
  )`);
  await pool.query(`CREATE INDEX IF NOT EXISTS registration_requests_status_created_idx ON registration_requests(status, created_at DESC)`);
  await pool.query(`ALTER TABLE owners ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ`);
  await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS owners_email_unique ON owners (LOWER(email)) WHERE email IS NOT NULL`);

  await pool.query(`ALTER TABLE farmers ADD COLUMN IF NOT EXISTS owner_id INTEGER REFERENCES owners(id) ON DELETE CASCADE`);
  await pool.query(`ALTER TABLE farmers ADD COLUMN IF NOT EXISTS preferred_message_method VARCHAR(20) NOT NULL DEFAULT 'WhatsApp'`);
  // Soft-delete fields: archived farmers remain linked to all historic collections/payments.
  await pool.query(`ALTER TABLE farmers ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE`);
  await pool.query(`ALTER TABLE farmers ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ`);
  await pool.query(`ALTER TABLE farmers ADD COLUMN IF NOT EXISTS deleted_by INTEGER REFERENCES owners(id) ON DELETE SET NULL`);
  await pool.query(`CREATE TABLE IF NOT EXISTS farmer_change_history (
    id BIGSERIAL PRIMARY KEY,
    owner_id INTEGER NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
    farmer_id INTEGER NOT NULL REFERENCES farmers(id) ON DELETE CASCADE,
    changed_by INTEGER REFERENCES owners(id) ON DELETE SET NULL,
    action VARCHAR(20) NOT NULL CHECK (action IN ('updated','archived','restored')),
    old_values JSONB,
    new_values JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
  await pool.query(`CREATE INDEX IF NOT EXISTS farmer_change_history_farmer_idx ON farmer_change_history(owner_id, farmer_id, created_at DESC)`);

  // Older single-dairy versions may have enforced mobile uniqueness globally.
  // Drop only a UNIQUE constraint whose sole column is farmers.mobile, then
  // enforce uniqueness within each owner/dairy instead. Existing farmer rows
  // are preserved; a duplicate within the same owner will make migration fail
  // visibly so it can be reviewed rather than deleting or merging records.
  const globalMobileUnique = await pool.query(`
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    JOIN LATERAL unnest(c.conkey) WITH ORDINALITY AS keycol(attnum, ord) ON TRUE
    JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = keycol.attnum
    WHERE n.nspname = 'public' AND t.relname = 'farmers' AND c.contype = 'u'
    GROUP BY c.conname
    HAVING array_agg(a.attname ORDER BY keycol.ord) = ARRAY['mobile']::name[]
  `);
  for (const row of globalMobileUnique.rows) {
    await pool.query(`ALTER TABLE farmers DROP CONSTRAINT IF EXISTS \"${row.conname.replaceAll('"', '""')}\"`);
  }
  await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS farmers_owner_mobile_unique ON farmers(owner_id, mobile)`);
  await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS farmers_owner_number_unique ON farmers(owner_id, farmer_number)`);
  await pool.query(`CREATE INDEX IF NOT EXISTS farmers_owner_number_idx ON farmers(owner_id, farmer_number)`);

  // For a previously single-owner installation, assign old records to its oldest owner.
  // If there are multiple owners already, unassigned records are deliberately not assigned automatically.
  const owners = await pool.query(`SELECT id FROM owners ORDER BY id ASC LIMIT 2`);
  if (owners.rows.length === 1) {
    await pool.query(`UPDATE farmers SET owner_id = $1 WHERE owner_id IS NULL`, [owners.rows[0].id]);
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS auth_otp_challenges (
      id BIGSERIAL PRIMARY KEY,
      purpose VARCHAR(20) NOT NULL CHECK (purpose IN ('register','reset')),
      email VARCHAR(254) NOT NULL,
      mobile VARCHAR(20) NOT NULL,
      name VARCHAR(150),
      dairy_name VARCHAR(180),
      otp_hash CHAR(64) NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      consumed_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await pool.query(`CREATE INDEX IF NOT EXISTS auth_otp_email_created_idx ON auth_otp_challenges (LOWER(email), created_at DESC)`);
  await pool.query(`CREATE INDEX IF NOT EXISTS farmers_owner_id_idx ON farmers(owner_id)`);
  await pool.query(`CREATE INDEX IF NOT EXISTS milk_collections_farmer_date_idx ON milk_collections(farmer_id, collection_date DESC)`);
  await pool.query(`CREATE INDEX IF NOT EXISTS payments_farmer_date_idx ON payments(farmer_id, payment_date DESC)`);

  // Duplicate sessions must be reviewed before enabling the unique constraint.
  const duplicateSessions = await pool.query(`
    SELECT farmer_id, collection_date, session, COUNT(*)::int AS count
    FROM milk_collections
    GROUP BY farmer_id, collection_date, session
    HAVING COUNT(*) > 1
    LIMIT 1
  `);
  if (duplicateSessions.rows.length) {
    throw new Error("Duplicate milk sessions exist. Review duplicate farmer/date/session records before enabling the unique constraint.");
  }
  await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS milk_collections_farmer_date_session_unique ON milk_collections(farmer_id, collection_date, session)`);
  console.log("Database migrations completed");
}

module.exports = migrate;
