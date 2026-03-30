/**
 * Flush (delete all rows) from device_tokens table.
 * Run from project root:  node scripts/flush-device-tokens.js
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { Pool } = require('pg');

function getDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const name = process.env.NODE_DB_NAME;
  const user = process.env.NODE_DB_USER;
  const password = process.env.NODE_DB_PASSWORD;
  const host = process.env.NODE_DB_HOST || '127.0.0.1';
  const port = process.env.NODE_DB_PORT || '5432';
  if (!name || !user || password === undefined) return null;
  const enc = encodeURIComponent;
  return `postgresql://${enc(user)}:${enc(password)}@${host}:${port}/${enc(name)}`;
}

async function flush() {
  const url = getDatabaseUrl();
  if (!url) {
    console.error('❌ No database configured. Set NODE_DB_* or DATABASE_URL in .env');
    process.exit(1);
  }
  const pool = new Pool({ connectionString: url });
  try {
    const result = await pool.query('TRUNCATE TABLE device_tokens RESTART IDENTITY');
    console.log('✅ device_tokens table flushed (all rows deleted, ID sequence reset).');
  } catch (err) {
    console.error('❌ Flush failed:', err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

flush();
