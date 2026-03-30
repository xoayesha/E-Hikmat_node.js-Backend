//app>database> js init.js>
const { Pool } = require('pg');
const config = require('../config/init.js');

let pool = null;

// SQL for all tables
const SQL = {
  // ===============================
  // DEVICE TOKENS
  // ===============================
  createDeviceTable: `
    CREATE TABLE IF NOT EXISTS device_tokens (
      id SERIAL PRIMARY KEY,
      user_id VARCHAR(255) NOT NULL,
      device_token TEXT NOT NULL,
      device_id VARCHAR(255),
      platform VARCHAR(50) NOT NULL DEFAULT 'unknown',
      account_role VARCHAR(50) NOT NULL DEFAULT 'unknown',
      user_type VARCHAR(50) NOT NULL DEFAULT 'unknown',
      is_active BOOLEAN NOT NULL DEFAULT true,
      last_seen TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE(user_id, device_id)
    );
  `,
  indexUser: 'CREATE INDEX IF NOT EXISTS idx_device_tokens_user_id ON device_tokens(user_id);',
  indexDevice: 'CREATE INDEX IF NOT EXISTS idx_device_tokens_device_id ON device_tokens(device_id);',
  indexActive: 'CREATE INDEX IF NOT EXISTS idx_device_tokens_is_active ON device_tokens(is_active);',

  // ===============================
  // OTP TABLE
  // ===============================
  createOtpTable: `
    CREATE TABLE IF NOT EXISTS otps (
      id SERIAL PRIMARY KEY,
      phone VARCHAR(20),
      code VARCHAR(6),
      user_type VARCHAR(20),
      expires_at BIGINT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `,

  // ===============================
  // PATIENT TABLE
  // ===============================
  createPatientTable: `
    CREATE TABLE IF NOT EXISTS patients (
      id SERIAL PRIMARY KEY,
      phone VARCHAR(20) UNIQUE,
      name VARCHAR(100),
      gender VARCHAR(10),
      dob VARCHAR(20),
      email VARCHAR(100),
      city VARCHAR(100),
      marital_status VARCHAR(20),
      blood_group VARCHAR(10),
      profile_image TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `,

  // ===============================
  // APPOINTMENTS TABLE (NEW)
  // ===============================
  createAppointmentTable: `
    CREATE TABLE IF NOT EXISTS appointments (
      id SERIAL PRIMARY KEY,
      hakeem_id INT NOT NULL,
      date DATE NOT NULL,
      start_time TIME NOT NULL,
      end_time TIME NOT NULL,
      mode VARCHAR(20) NOT NULL DEFAULT 'online',
      status VARCHAR(20) NOT NULL DEFAULT 'active',
      capacity INT NOT NULL DEFAULT 1,
      max_bookings INT NOT NULL DEFAULT 1,
      fee INT NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
  `,

  // Add this to your SQL object in app/database/init.js
createPatientAppointmentsTable: `
  CREATE TABLE IF NOT EXISTS patient_appointments (
    id SERIAL PRIMARY KEY,
    patient_id INT NOT NULL,
    slot_id INT NOT NULL REFERENCES appointments(id),
    mode VARCHAR(20) NOT NULL DEFAULT 'online',
    status VARCHAR(20) NOT NULL DEFAULT 'pending_payment',
    payment_method VARCHAR(50),
    payment_status VARCHAR(50) NOT NULL DEFAULT 'unpaid',
    amount INT NOT NULL DEFAULT 0,
    notes TEXT,
    medical_report TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(patient_id, slot_id)
  );
`,
};

async function init() {
  if (!config.databaseUrl) {
    console.warn('⚠️ Database not set. Please set DATABASE_URL in .env');
    return;
  }

  try {
    if (!pool) {
      pool = new Pool({
        connectionString: config.databaseUrl,
        max: 10,
        idleTimeoutMillis: 30000,
      });
      console.log('✅ PostgreSQL pool created');
    }

    const client = await pool.connect();
    try {
      // DEVICE TOKENS
      await client.query(SQL.createDeviceTable);
      await client.query(SQL.indexUser);
      await client.query(SQL.indexDevice);
      await client.query(SQL.indexActive);

      // OTP
      await client.query(SQL.createOtpTable);

      // PATIENT
      await client.query(SQL.createPatientTable);

      // APPOINTMENTS
      // APPOINTMENTS
      await client.query(SQL.createAppointmentTable); // ✅ match the property name
    
      await client.query(SQL.createPatientAppointmentsTable);
      console.log('✅ All tables ensured (device_tokens, otps, patients, appointments)');
    } finally {
      client.release();
    }
  } catch (err) {
    console.error('❌ Database initialization failed:', err.message);
    throw err; // re-throw for server start to catch
  }
}

// Get initialized pool
function getPool() {
  if (!pool) {
    console.warn('⚠️ Database pool not initialized. Call init() first.');
  }
  return pool;
}

module.exports = { init, getPool };