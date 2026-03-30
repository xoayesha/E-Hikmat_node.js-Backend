//PatientAuth.routes.js
const express = require("express");
const router = express.Router();
const PatientAuthController = require("../controllers/PatientAuth.controller");

// Public route, no auth
router.post("/send-otp/", PatientAuthController.sendOtp);

// Verify OTP
router.post("/verify-otp/", PatientAuthController.verifyOtp);

module.exports = router;