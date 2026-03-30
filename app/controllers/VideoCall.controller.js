const crypto = require('crypto');
const { getMessaging } = require('../services/firebase.js');
const { getPool } = require('../database/init.js');
const { setCall, getCall } = require('../services/callStore.js');

const CALLER_TYPES = ['patient', 'hakeem'];

/**
 * POST /api/appointments/:appointment_id/video/start
 * Start a video call: send FCM incoming_call (with appointment_id) to receiver and emit socket.
 * Frontend sends all needed data (receiver_user_id, caller_name, receiver_name, etc.).
 */
async function startCall(req, res, next) {
  try {
    const appointmentId = req.params.appointment_id;
    const callerUserId = req.uid;
    const body = req.body || {};
    const callerType = (body.caller_type || '').toLowerCase();
    const startedAt = body.started_at || new Date().toISOString();
    const callerName = body.caller_name || 'Caller';
    const receiverName = body.receiver_name || 'Receiver';
    const receiverUserId = body.receiver_user_id != null ? String(body.receiver_user_id).trim() : null;

    if (!CALLER_TYPES.includes(callerType)) {
      return res.status(400).json({
        error: 'Invalid caller_type. Must be "patient" or "hakeem".',
      });
    }
    if (!receiverUserId) {
      return res.status(400).json({
        error: 'receiver_user_id is required (the user to receive the call and notification).',
      });
    }

    const callUuid = crypto.randomUUID();
    const notificationPayload = {
      appointment_id: String(appointmentId),
      call_uuid: callUuid,
      caller_type: callerType,
      caller_name: callerName,
      receiver_name: receiverName,
      started_at: startedAt,
      notification_type: 'incoming_call',
    };

    let sentCount = 0;
    let failedCount = 0;
    let tokensUsed = [];

    const pool = getPool();
    if (pool) {
      const result = await pool.query(
        `SELECT device_token FROM device_tokens WHERE user_id = $1 AND is_active = true ORDER BY last_seen DESC`,
        [receiverUserId]
      );
      tokensUsed = result.rows.map((r) => r.device_token).filter(Boolean);
    }

    const messaging = getMessaging();
    const dataPayload = {
      type: 'incoming_call',
      notification_type: 'incoming_call',
      appointment_id: String(appointmentId),
      call_uuid: callUuid,
      caller_type: callerType,
      caller_name: callerName,
      receiver_name: receiverName,
      started_at: startedAt,
    };

    if (tokensUsed.length > 0) {
      const message = {
        notification: {
          title: 'Incoming Call',
          body: `${callerName} is calling you`,
        },
        data: Object.fromEntries(
          Object.entries(dataPayload).map(([k, v]) => [k, String(v)])
        ),
        android: { priority: 'high', notification: { sound: 'default', channelId: 'incoming_call' } },
        apns: { payload: { aps: { sound: 'default' } } },
      };
      for (const token of tokensUsed) {
        try {
          await messaging.send({ ...message, token });
          sentCount++;
        } catch (err) {
          failedCount++;
          console.warn('FCM send failed for one token:', err.code || err.message);
        }
      }
    }

    const notificationSent = sentCount > 0;
    const callStatus = notificationSent ? 'ringing' : 'calling';

    setCall(appointmentId, {
      appointment_id: appointmentId,
      call_uuid: callUuid,
      call_status: callStatus,
      notification_sent: notificationSent,
      caller_type: callerType,
      started_at: startedAt,
      caller_name: callerName,
      receiver_name: receiverName,
      receiver_user_id: receiverUserId,
      caller_user_id: callerUserId,
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`user:${receiverUserId}`).emit('incoming_call', {
        appointment_id: appointmentId,
        call_uuid: callUuid,
        caller_type: callerType,
        caller_name: callerName,
        receiver_name: receiverName,
        started_at: startedAt,
        call_status: callStatus,
      });
    }

    const notification = {
      message: notificationSent
        ? 'incoming_call notification sent successfully'
        : 'No FCM tokens for receiver; notification not sent.',
      notification_type: 'incoming_call',
      target: 'receiver',
      appointment_id: String(appointmentId),
      sent_successfully: notificationSent,
      sent_count: sentCount,
      failed_count: failedCount,
      total_tokens: tokensUsed.length,
    };

    return res.status(200).json({
      appointment_id: parseInt(appointmentId, 10) || appointmentId,
      call_uuid: callUuid,
      video_start_time: startedAt,
      started_at: startedAt,
      caller_name: callerName,
      receiver_name: receiverName,
      caller_type: callerType,
      call_status: callStatus,
      message: notificationSent
        ? 'Call started successfully. Notification sent to receiver.'
        : 'Call started. Notification could not be sent (no receiver tokens).',
      is_retry: false,
      notification,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/appointments/:appointment_id/video/status
 * Return current call status (ringing = notification sent, calling = not sent).
 */
async function getStatus(req, res, next) {
  try {
    const appointmentId = req.params.appointment_id;
    const call = getCall(appointmentId);
    if (!call) {
      return res.status(404).json({ error: 'No active call for this appointment.' });
    }
    return res.status(200).json({
      appointment_id: appointmentId,
      call_uuid: call.call_uuid,
      call_status: call.call_status,
      notification_sent: call.notification_sent,
      started_at: call.started_at,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { startCall, getStatus };
