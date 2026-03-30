const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');
const config = require('../config/init.js');

let initialized = false;

function loadServiceAccount() {
  const p = config.firebaseServiceAccountPath;
  if (!p) throw new Error('Firebase service account path not set');
  const resolved = path.isAbsolute(p) ? p : path.resolve(process.cwd(), p);
  const data = fs.readFileSync(resolved, 'utf8');
  return JSON.parse(data);
}

function initFirebase() {
  if (initialized) return admin.app();
  try {
    const serviceAccount = loadServiceAccount();
    admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
    initialized = true;
  } catch (err) {
    console.error('Firebase Admin init error:', err.message);
    throw err;
  }
  return admin.app();
}

function getMessaging() {
  if (!initialized) initFirebase();
  return admin.messaging();
}

function getAuth() {
  if (!initialized) initFirebase();
  return admin.auth();
}

module.exports = { initFirebase, getMessaging, getAuth };
