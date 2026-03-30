const jwt = require("jsonwebtoken");
const config = require("../config/init.js");

exports.requireAuth = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        detail: "Missing or invalid Authorization header. Use: Bearer <your-jwt-token>",
      });
    }

    const token = authHeader.split(" ")[1].trim();

    if (!token) {
      return res.status(401).json({ detail: "Authorization token is empty." });
    }

    const payload = jwt.verify(token, config.jwtSecret);

    // Make sure ID is present
    if (!payload.id) {
      return res.status(403).json({ message: "User ID not found in token" });
    }

    req.user = payload;
    req.uid = payload.id;

    next();
  } catch (err) {
    console.error("❌ JWT verification failed:", err.message);
    return res.status(401).json({ detail: "Invalid or expired token" });
  }
};

exports.generateToken = (payload, expiresIn = "7d") => {
  return jwt.sign(payload, config.jwtSecret, { expiresIn });
};