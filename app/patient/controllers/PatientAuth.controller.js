//PatientAuth.controller.js
const PatientOtpService = require("../services/PatientOtp.service");

// Public API: send OTP
exports.sendOtp = async (req, res) => {
  try {
    const { phone, user_type } = req.body;

    // Validate input
    if (!phone || !user_type) {
      return res.status(400).json({
        detail: "Phone and user_type are required"
      });
    }

    // Call service to generate/send OTP
    const result = await PatientOtpService.sendOtp(phone, user_type);

    return res.status(200).json({
      detail: "OTP sent successfully.",
      provider: result.provider,
      status: "SENT"
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      detail: "Failed to send OTP"
    });
  }
};

// ✅ Verify OTP
const jwt = require("jsonwebtoken");
const config = require("../../config/init.js");

exports.verifyOtp = async (req, res) => {
  try {
    const { phone, code, user_type } = req.body;

    if (!phone || !code || !user_type) {
      return res.status(400).json({ detail: "phone, code and user_type are required" });
    }

    const result = await PatientOtpService.verifyOtp(phone, code, user_type);

    if (result.error) {
      return res.status(result.error).json({ detail: result.message });
    }

    const patient = result.userMeta; // should have id, phone, user_type

    // ✅ Generate JWT token with patient id
    const token = jwt.sign(
      {
        id: patient.id,       // must include id for booking
        phone: patient.phone,
        user_type: patient.user_type
      },
      config.jwtSecret,
      { expiresIn: "7d" }
    );

    return res.status(200).json({
      message: "OTP verified successfully",
      token,
      user: patient
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({ detail: "Failed to verify OTP" });
  }
};