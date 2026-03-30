//Appointment.routes.js
const express = require('express');
const router = express.Router();

// Correct path
const appointmentController = require('../controllers/Appointment.controller.js'); 
const authMiddleware = require('../../middleware/auth.js'); // if auth.js is in app/middleware/

// Routes
router.get('/slots/available', appointmentController.getAvailableSlots);
router.post('/book', authMiddleware.requireAuth, appointmentController.bookAppointment);

module.exports = router;