//PatientProfile.routes.js
const express = require("express");
const router = express.Router();

// Controllers
const PatientProfileController = require("../controllers/PatientProfile.controller");

// Middleware
const authMiddleware = require("../../middleware/auth");

// ===============================
// GET patient profile (authenticated)
// ===============================
router.get(
  "/profile/",
  authMiddleware.requireAuth,
  PatientProfileController.getProfile
);

// ===============================
// UPDATE / CREATE patient profile
// ===============================
router.put(
  "/profile/",
  authMiddleware.requireAuth,
  PatientProfileController.updateProfile
);

module.exports = router;