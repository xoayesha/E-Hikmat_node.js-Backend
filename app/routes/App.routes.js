const express = require("express");

const authMiddleware = require("../middleware/auth.js");
const deviceTokenController = require("../controllers/DeviceToken.controller.js");
const notificationController = require("../controllers/Notification.controller.js");
const videoCallController = require("../controllers/VideoCall.controller.js");
const appointmentController = require("../controllers/Appointment.controller.js");

// Patient routes
const patientAuthRoutes = require("../patient/routes/PatientAuth.routes");
const patientProfileRoutes = require("../patient/routes/PatientProfile.routes");
const patientAppointmentRoutes = require('../patient/routes/Appointment.routes.js');
// router.use('/appointments', patientAppointmentRoutes); // mount under /api

const router = express.Router();

// =========================
// 🔹 Top-level protected routes
// =========================

// Device token APIs
router.post(
  "/device-token",
  authMiddleware.requireAuth,
  deviceTokenController.createOrUpdate
);

router.get(
  "/device-token",
  authMiddleware.requireAuth,
  deviceTokenController.list
);
// router.get("/device-token", deviceTokenController.list);

// Test notification
router.post(
  "/send-notification",
  authMiddleware.requireAuth,
  notificationController.sendTestNotification
);

// Video call APIs
router.post(
  "/:appointment_id/video/start",
  authMiddleware.requireAuth,
  videoCallController.startCall
);

router.get(
  "/:appointment_id/video/status",
  authMiddleware.requireAuth,
  videoCallController.getStatus
);

// Appointment data
router.get(
  "/:appointment_id",
  authMiddleware.requireAuth,
  appointmentController.getAppointmentData
);

// =========================
// 🔹 Patient routes
// =========================

// Auth (OTP etc.)
router.use("/patient", patientAuthRoutes);

// Profile (GET + PUT profile)
router.use("/patient", patientProfileRoutes);

// Appointments (public routes)
router.use("/appointments", patientAppointmentRoutes); // ✅ Fixed

// =========================
// 🔹 Debug: Log all routes (including nested)
// =========================
const listRoutes = (stack, prefix = "") => {
  stack.forEach((layer) => {
    if (layer.route) {
      const methods = Object.keys(layer.route.methods)
        .join(", ")
        .toUpperCase();

      console.log(`${methods} ${prefix}${layer.route.path}`);
    } else if (layer.name === "router" && layer.handle.stack) {
      listRoutes(
        layer.handle.stack,
        prefix + (layer.regexp.source.includes("patient") ? "/patient" : "")
      );
    }
  });
};

listRoutes(router.stack);

// =========================
// ✅ Export
// =========================
module.exports = router;