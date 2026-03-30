const axios = require('axios');
const config = require('../config/init.js');

/**
 * GET /api/appointments/:appointment_id
 * Fetches appointment data from Django. Forwards the request's Authorization header.
 */
async function getAppointmentData(req, res, next) {
  try {
    const appointmentId = req.params.appointment_id;
    if (!config.djangoBaseUrl) {
      return res.status(503).json({
        error: 'Django backend not configured. Set DJANGO_BASE_URL in .env.',
      });
    }
    const base = config.djangoBaseUrl.replace(/\/$/, '');
    const prefix = (config.djangoAppointmentsPrefix || 'api/appointments').replace(/^\//, '');
    const url = `${base}/${prefix}/${appointmentId}/`;
    const headers = {};
    if (req.headers.authorization) {
      headers.Authorization = req.headers.authorization;
    }
    const response = await axios.get(url, {
      headers,
      timeout: 15000,
      validateStatus: () => true,
    });
    res.status(response.status).json(response.data);
  } catch (err) {
    if (err.response) {
      return res.status(err.response.status).json(err.response.data);
    }
    if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND') {
      return res.status(502).json({
        error: 'Could not reach Django backend.',
        detail: err.message,
      });
    }
    next(err);
  }
}

module.exports = { getAppointmentData };
