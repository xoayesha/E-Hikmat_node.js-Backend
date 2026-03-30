const jwt = require("jsonwebtoken");
const { getPool } = require("../../database/init");

// ===============================
// SEND OTP
// ===============================
exports.sendOtp = async (phone, user_type) => {
  const pool = getPool();

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expires = Date.now() + 5 * 60 * 1000; // 5 min

  try {
    await pool.query("DELETE FROM otps WHERE phone = $1", [phone]);

    await pool.query(
      `INSERT INTO otps (phone, code, user_type, expires_at)
       VALUES ($1, $2, $3, $4)`,
      [phone, otp, user_type, expires]
    );

    console.log(`📲 OTP for ${phone}: ${otp}`);
    return { provider: "twilio" };
  } catch (err) {
    console.error("Send OTP DB Error:", err.message);
    throw err;
  }
};

// ===============================
// VERIFY OTP
// ===============================
exports.verifyOtp = async (phone, code, user_type) => {
  const pool = getPool();

  try {
    const result = await pool.query(
      "SELECT * FROM otps WHERE phone = $1",
      [phone]
    );

    if (result.rows.length === 0) {
      return { error: 404, message: "OTP not found for this phone number" };
    }

    const entry = result.rows[0];

    if (entry.user_type !== user_type) {
      return { error: 400, message: "Invalid user type" };
    }

    if (Date.now() > entry.expires_at) {
      await pool.query("DELETE FROM otps WHERE phone = $1", [phone]);
      return { error: 400, message: "OTP expired" };
    }

    if (entry.code !== code) {
      return { error: 400, message: "Invalid OTP code" };
    }

    await pool.query("DELETE FROM otps WHERE phone = $1", [phone]);

    // ✅ Get patient ID from patients table
    let patientRes = await pool.query(
      "SELECT id FROM patients WHERE phone = $1",
      [phone]
    );

    let patientId = patientRes.rows[0]?.id || null;

    const payload = {
      id: patientId,      // Important: add ID here
      phone,
      user_type
    };

    const accessToken = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: "15m",
    });

    const refreshToken = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    const userMeta = {
      refresh: refreshToken,
      access: accessToken,
      user_id: patientId,
      phone,
      is_verified: true,
      provider: "twilio",
      user_type,
      status: "active",
      is_new_user: false,
      profile_id: patientId,
      next_action: "dashboard",
      needs_profile: false,
      account_role: "both",
      patient_status: "active",
      hakeem_status: "pending",
      hakeem_name: "Dr. Ahmad",
      has_patient_profile: true,
      has_hakeem_profile: true,
    };

    return { success: true, userMeta };
  } catch (err) {
    console.error("Verify OTP Error:", err.message);
    throw err;
  }
};