// Appointment.controller.js
const AppointmentService = require('../services/Appointment.service.js');

/**
 * GET /api/appointments/slots/available
 * List available appointment slots
 */
exports.getAvailableSlots = async (req, res) => {
  try {
    const { hakeem_id, date, mode } = req.query;
    const slots = await AppointmentService.getAvailableSlots({ hakeem_id, date, mode });
    res.status(200).json(slots);
  } catch (err) {
    console.error('❌ getAvailableSlots error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * POST /api/appointments/book
 * Book an appointment slot
 * Requires JWT auth middleware to populate req.user
 */
exports.bookAppointment = async (req, res) => {
  try {
    const user = req.user;

    // ✅ Check if user is patient and has a valid ID
    if (!user || user.user_type !== 'patient' || !user.id) {
      return res.status(403).json({ message: 'User is not a patient or invalid user ID' });
    }

    const { slot_id, payment_method, notes, medical_report } = req.body;

    // Validate input
    if (!slot_id || !payment_method) {
      return res.status(400).json({ message: 'slot_id and payment_method are required' });
    }

    // Book appointment
    const booking = await AppointmentService.bookAppointment({
      patient_id: user.id,  // Now guaranteed to exist from JWT
      slot_id,
      payment_method,
      notes,
      medical_report,
    });

    res.status(201).json(booking);
  } catch (err) {
    console.error('❌ bookAppointment error:', err);

    // Handle custom error from service
    if (err.status && err.message) {
      return res.status(err.status).json({ message: err.message });
    }

    res.status(500).json({ message: 'Server error' });
  }
};