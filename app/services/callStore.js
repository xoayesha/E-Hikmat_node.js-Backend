/**
 * In-memory store for active call state per appointment.
 * Used to return "ringing" (notification sent) vs "calling" (notification failed)
 * and for optional GET .../video/status.
 */
const store = new Map();

function setCall(appointmentId, data) {
  const key = String(appointmentId);
  store.set(key, { ...data, updated_at: new Date().toISOString() });
}

function getCall(appointmentId) {
  return store.get(String(appointmentId)) || null;
}

function deleteCall(appointmentId) {
  store.delete(String(appointmentId));
}

module.exports = { setCall, getCall, deleteCall };
