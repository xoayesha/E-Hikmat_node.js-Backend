const { getMessaging } = require('../services/firebase.js');
const { getPool } = require('../database/init.js');

const TEST_MESSAGE =
  'Nodejs backend notification is working. This notification fired from backend.';

async function sendTestNotification(req, res, next) {
  try {
    const uid = req.uid;

    console.log('🔔 /send-notification API HIT');
    console.log('👤 User ID from JWT:', uid);

    const pool = getPool();
    let deviceTokenFromDB = null;

    // 1️⃣ Try getting latest active token from database
    if (pool) {
      const result = await pool.query(
        `SELECT device_token 
         FROM device_tokens 
         WHERE user_id = $1 
         AND is_active = true 
         ORDER BY last_seen DESC 
         LIMIT 1`,
        [uid]
      );

      deviceTokenFromDB = result.rows[0]?.device_token || null;

      console.log('📱 Token from DB:', deviceTokenFromDB);
    }

    // 2️⃣ Or allow token from request body
    const tokenFromBody = req.body?.device_token || req.body?.token;
    if (tokenFromBody) {
      console.log('📩 Token from Request Body:', tokenFromBody);
    }

    const fcmToken = tokenFromBody || deviceTokenFromDB;

    if (!fcmToken) {
      console.log('❌ No FCM token found.');
      return res.status(400).json({
        error:
          'No FCM token available. Register device first or send device_token in request body.',
      });
    }

    // 3️⃣ Prepare Firebase message
    const messaging = getMessaging();

    const message = {
      notification: {
        title: 'Test Notification',
        body: TEST_MESSAGE,
      },
      data: {
        type: 'test',
        message: TEST_MESSAGE,
      },
      token: fcmToken,
      android: {
        priority: 'high',
        notification: {
          sound: 'default',
        },
      },
      apns: {
        payload: {
          aps: {
            sound: 'default',
          },
        },
      },
    };

    console.log('🚀 Sending notification to Firebase...');

    // 4️⃣ Send notification
    const messageId = await messaging.send(message);

    console.log('✅ Firebase Message ID:', messageId);

    return res.status(200).json({
      success: true,
      message: 'Test notification sent successfully.',
      messageId,
    });

  } catch (err) {
    console.error('❌ Notification Error:', err);

    if (
      err.code === 'messaging/invalid-registration-token' ||
      err.code === 'messaging/registration-token-not-registered'
    ) {
      return res.status(400).json({
        error: 'Invalid or expired device token. Please re-register device.',
        detail: err.message,
      });
    }

    next(err);
  }
}

module.exports = { sendTestNotification };