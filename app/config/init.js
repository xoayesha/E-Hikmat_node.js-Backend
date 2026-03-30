require('dotenv').config();
const path = require('path');

function getDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const name = process.env.NODE_DB_NAME;
  const user = process.env.NODE_DB_USER;
  const password = process.env.NODE_DB_PASSWORD;
  const host = process.env.NODE_DB_HOST || '127.0.0.1';
  const port = process.env.NODE_DB_PORT || '5432';
  if (!name || !user || password === undefined) return null;
  const enc = encodeURIComponent;
  return `postgresql://${enc(user)}:${enc(password)}@${host}:${port}/${enc(name)}`;
}

const config = {
  // ✅ Use environment HOST if provided, else default to 0.0.0.0 (all interfaces)
  host: process.env.HOST ? process.env.HOST.trim() : '0.0.0.0',

  // Port
  port: parseInt(process.env.PORT || '3000', 10),

  // CORS
  corsOrigins: process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(',').map((o) => o.trim())
    : ['*'],

  // PostgreSQL database URL
  databaseUrl: getDatabaseUrl(),

  // Firebase service account
  firebaseServiceAccountPath:
    process.env.GOOGLE_APPLICATION_CREDENTIALS ||
    path.join(__dirname, '..', '..', 'ehikmat-firebase-adminsdk.json'),

  // JWT secret
  jwtSecret: process.env.JWT_SECRET || process.env.SECRET_KEY || '',

  // Django backend integration
  djangoBaseUrl: process.env.DJANGO_BASE_URL || '',
  djangoAppointmentsPrefix: process.env.DJANGO_APPOINTMENTS_PREFIX || 'api/appointments',
};

module.exports = config;