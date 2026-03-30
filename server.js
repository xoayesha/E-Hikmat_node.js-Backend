// server.js
require('dotenv').config();   // 👈 Must be first

const http = require('http');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');
const chalk = require('chalk').default; // ✅ FIXED
const config = require('./app/config/init.js');
const { init: initDb } = require('./app/database/init.js');
const { registerCallHandlers } = require('./app/socket.js');
const AppRoutes = require('./app/routes/App.routes.js');
const { health } = require('./app/controllers/App.controller.js');
const { errorHandler } = require('./app/middleware/init.js');
const { initFirebase } = require('./app/services/firebase.js');

const app = express();

// =======================
// Middleware
// =======================
app.use(cors({ origin: config.corsOrigins, credentials: true }));
app.use(express.json());

// =======================
// ✅ Request logger (fixed)
// =======================
app.use((req, res, next) => {
  const start = Date.now();

  res.on('finish', () => {
    let methodColor;

    switch (req.method) {
      case 'GET':
        methodColor = chalk.green(req.method);
        break;
      case 'POST':
        methodColor = chalk.blue(req.method);
        break;
      case 'PUT':
        methodColor = chalk.yellow(req.method);
        break;
      case 'DELETE':
        methodColor = chalk.red(req.method);
        break;
      default:
        methodColor = chalk.white(req.method);
    }

    console.log(
      `${methodColor} ${chalk.cyan(req.originalUrl)} -> ${chalk.magenta(res.statusCode)} (${Date.now() - start}ms)`
    );
  });

  next();
});

// =======================
// Static files
// =======================
app.use("/uploads", express.static("uploads"));
app.use("/uploads", express.static("app/uploads"));
console.log("📂 Serving static files from /uploads");

// =======================
// Health check
// =======================
app.get('/health', health);

// =======================
// Routes
// =======================
app.use('/api', AppRoutes);

// =======================
// Error handler
// =======================
app.use(errorHandler);

// =======================
// Server + Socket.io
// =======================
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: config.corsOrigins, credentials: true },
  path: '/socket.io',
});

app.set('io', io);
registerCallHandlers(io);

// =======================
// Log all routes
// =======================
function logRoutes() {
  console.log("\n🚀 Registered routes:");

  app._router.stack.forEach((middleware) => {
    if (middleware.route) {
      const method = Object.keys(middleware.route.methods)[0].toUpperCase();
      console.log(`${method} ${middleware.route.path}`);
    } else if (middleware.name === 'router') {
      middleware.handle.stack.forEach((handler) => {
        if (handler.route) {
          const methods = Object.keys(handler.route.methods)
            .map(m => m.toUpperCase())
            .join(", ");
          console.log(`${methods} ${handler.route.path}`);
        }
      });
    }
  });

  console.log("");
}

// =======================
// Start server
// =======================
async function start() {
  try {
    initFirebase();
    await initDb();

    // ✅ FIXED HOST (no more EADDR errors)
    const HOST = '0.0.0.0';
    const PORT = config.port || 3001;

    server.listen(PORT, HOST, () => {
      console.log(`\n🟢 Server running at http://localhost:${PORT}`);

      // API references
      console.log(`Send OTP: POST http://localhost:${PORT}/api/patient/send-otp`);
      console.log(`Verify OTP: POST http://localhost:${PORT}/api/patient/verify-otp`);
      console.log(`Profile: GET http://localhost:${PORT}/api/patient/profile`);
      console.log(`Update Profile: PUT http://localhost:${PORT}/api/patient/profile`);
      console.log(`Slots: GET http://localhost:${PORT}/api/appointments/slots/available`);
      console.log(`Book: POST http://localhost:${PORT}/api/appointments/book`);

      logRoutes();

      console.log("🔑 JWT Secret loaded:", config.jwtSecret ? "✅ Yes" : "❌ No");
    });

  } catch (err) {
    console.error('❌ Failed to start server', err);
    process.exit(1);
  }
}

start();