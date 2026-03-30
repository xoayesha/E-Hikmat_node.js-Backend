const { getPool } = require('../database/init.js');

const ALLOWED_ROLES = ['patient', 'hakeem', 'unknown'];
const ALLOWED_PLATFORMS = ['android', 'ios', 'web', 'unknown'];

function getAccountRole(role) {
  const r = (role || '').toLowerCase();
  return ALLOWED_ROLES.includes(r) ? r : 'unknown';
}

function getPlatform(platform) {
  const p = (platform || '').toLowerCase();
  return ALLOWED_PLATFORMS.includes(p) ? p : 'unknown';
}

function serializeRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    device_token: row.device_token,
    device_id: row.device_id || null,
    platform: row.platform,
    account_role: row.account_role,
    user_type: row.user_type,
    is_active: row.is_active,
    last_seen: row.last_seen,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

async function upsert(userId, data) {
  if (userId === undefined || userId === null || String(userId).trim() === '') {
    throw new Error('user_id is required for device token.');
  }
  const pool = getPool();
  if (!pool) {
    throw new Error('Database not configured. Set DATABASE_URL.');
  }
  const {
    device_token,
    device_id = null,
    platform = 'unknown',
    account_role = 'unknown',
  } = data;
  const role = getAccountRole(account_role);
  const plat = getPlatform(platform);
  const now = new Date();
  const query = `
    INSERT INTO device_tokens (user_id, device_token, device_id, platform, account_role, user_type, is_active, last_seen, updated_at)
    VALUES ($1, $2, $3, $4, $5, $6, true, $7, $8)
    ON CONFLICT (user_id, device_id)
    DO UPDATE SET
      device_token = EXCLUDED.device_token,
      platform = EXCLUDED.platform,
      account_role = EXCLUDED.account_role,
      user_type = EXCLUDED.user_type,
      is_active = true,
      last_seen = EXCLUDED.last_seen,
      updated_at = EXCLUDED.updated_at
    RETURNING *
  `;
  const values = [userId, device_token, device_id || null, plat, role, role, now, now];
  const result = await pool.query(query, values);
  return serializeRow(result.rows[0]);
}

async function listByUser(userId) {
  const pool = getPool();
  if (!pool) return [];
  const result = await pool.query(
    `SELECT * FROM device_tokens WHERE user_id = $1 AND is_active = true ORDER BY last_seen DESC`,
    [userId]
  );
  return result.rows.map(serializeRow);
}

async function getByUserAndDeviceId(userId, deviceId) {
  const pool = getPool();
  if (!pool) return null;
  const result = await pool.query(
    `SELECT * FROM device_tokens WHERE user_id = $1 AND device_id = $2 AND is_active = true LIMIT 1`,
    [userId, deviceId]
  );
  return serializeRow(result.rows[0]);
}

async function getAllActiveTokens() {
  const pool = getPool();
  if (!pool) return [];
  const result = await pool.query(
    `SELECT * FROM device_tokens WHERE is_active = true ORDER BY last_seen DESC`
  );
  return result.rows.map(serializeRow);
}

module.exports = {
  upsert,
  listByUser,
  getByUserAndDeviceId,
  getAllActiveTokens,
  getAccountRole,
  getPlatform,
  serializeRow,
};
