const DeviceToken = require('../models/DeviceToken.model.js'); // Model import

/**
 * Create or Update Device Token
 */
async function createOrUpdate(req, res, next) {
  try {
    const uid = req.uid;
    if (!uid) {
      return res.status(401).json({
        error: 'User identifier missing. Token payload must include user_id, sub, uid, or id.',
      });
    }
    const { device_token, device_id, platform, account_role } = req.body;

    console.log("📱 Device token API hit by user:", uid);
    console.log("📦 Received body:", req.body);

    if (!device_token || typeof device_token !== 'string' || !device_token.trim()) {
      console.log("❌ Invalid device token");
      return res.status(400).json({ error: 'device_token is required.' });
    }

    const payload = {
      device_token: device_token.trim(),
      device_id: device_id != null ? String(device_id).trim() || null : null,
      platform: platform || null,
      account_role: account_role || null,
    };

    // Save or update in DB
    const row = await DeviceToken.upsert(uid, payload);

    console.log("✅ Device token saved:", row);

    return res.status(200).json({
      success: true,
      message: "Device token saved successfully.",
      data: row,
    });

  } catch (err) {
    console.error("❌ Device token error:", err);
    next(err);
  }
}

/**
 * List Device Tokens for a User
 */
async function list(req, res, next) {
  try {
    const uid = req.uid;

    console.log("📋 List Device Tokens API hit by user:", uid);

    const tokens = await DeviceToken.listByUser(uid);

    return res.status(200).json({
      success: true,
      tokens,
    });

  } catch (err) {
    console.error("❌ List device tokens error:", err);
    next(err);
  }
}

// ✅ Export correctly to avoid undefined in routes
module.exports = {
  createOrUpdate,
  list,
};