
require("dotenv").config();

const express = require("express");
const cors = require("cors");

const farmerRoutes = require("./routes/farmers");
const milkCollectionRoutes = require("./routes/milkCollections");
const paymentRoutes = require("./routes/payments");
const authRoutes = require("./routes/auth");
const adminRoutes = require("./routes/admin");

const pool = require("./db");
const { requireAuth } = require("./middleware");

const app = express();

// Trust the hosting platform's proxy when needed.
app.set("trust proxy", 1);

// Configure allowed frontend origins.
const configuredOrigins = (process.env.CORS_ORIGINS || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow requests without an Origin header, such as server-to-server calls.
      if (!origin || configuredOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Origin not allowed by CORS"));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true
  })
);

app.use(express.json({ limit: "1mb" }));

// Basic security headers.
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

// Root endpoint.
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Dairy Management API is running"
  });
});

// Health check: verifies that the API function responds.
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Backend is healthy",
    environment: process.env.NODE_ENV || "development"
  });
});

// Database diagnostic endpoint for local development only.
app.get("/api/db-test", async (req, res, next) => {
  if (process.env.NODE_ENV === "production") {
    return res.status(404).json({
      success: false,
      message: "Not found"
    });
  }

  try {
    const result = await pool.query("SELECT NOW() AS current_time");

    return res.status(200).json({
      success: true,
      message: "Database connection successful",
      databaseTime: result.rows[0].current_time
    });
  } catch (error) {
    return next(error);
  }
});

// Authentication routes.
app.use("/api/auth", authRoutes);

// Admin routes.
// Ensure admin routes perform their own authorization checks.
app.use("/api/admin", adminRoutes);

// Protected application routes.
// These assume ./middleware exports the requireAuth function directly.
app.use("/api/farmers", requireAuth, farmerRoutes);
app.use("/api/milk-collections", requireAuth, milkCollectionRoutes);
app.use("/api/payments", requireAuth, paymentRoutes);

// Unknown route handler.
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
});

// Central error handler.
app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  console.error("API error:", error.message || error);

  const isCorsError = error.message === "Origin not allowed by CORS";

  res.status(isCorsError ? 403 : 500).json({
    success: false,
    message: isCorsError
      ? "This website is not allowed to access the API."
      : "Internal server error"
  });
});

// Vercel imports this Express app.
module.exports = app;
