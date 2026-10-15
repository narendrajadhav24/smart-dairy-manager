const express = require("express");
const cors = require("cors");
require("dotenv").config();

const pool = require("./db");

const farmerRoutes = require("./routes/farmers");
const milkCollectionRoutes = require("./routes/milkCollections");
const paymentRoutes = require("./routes/payments");
const authRoutes = require("./routes/auth");
const adminRoutes = require("./routes/admin");
const { requireAuth } = require("./middleware");
const migrate = require("./migrate");

const app = express();

const PORT = Number(process.env.PORT || 5000);

const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// ========================================
// CORS
// ========================================
app.use(
  cors({
    origin(origin, callback) {
      // Requests without Origin (health checks and local scripts) are allowed.
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Origin is not allowed by CORS"));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// ========================================
// SECURITY HEADERS
// ========================================
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()"
  );
  next();
});

// ========================================
// JSON BODY PARSER
// ========================================
app.use(express.json({ limit: "100kb" }));

// ========================================
// ROOT API
// ========================================
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Dairy Management API is running",
  });
});

// ========================================
// HEALTH CHECK
// ========================================
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Backend is healthy",
  });
});

// ========================================
// DATABASE TEST
// Disabled in production
// ========================================
app.get("/api/db-test", async (req, res) => {
  if (process.env.NODE_ENV === "production") {
    return res.status(404).json({
      success: false,
      message: "Route not found",
    });
  }

  try {
    const result = await pool.query("SELECT NOW() AS current_time");

    return res.json({
      success: true,
      message: "PostgreSQL connected successfully",
      database: process.env.DB_NAME,
      time: result.rows[0].current_time,
    });
  } catch (error) {
    console.error("Database connection error:", {
      message: error?.message || String(error),
      code: error?.code,
    });

    return res.status(500).json({
      success: false,
      message: "PostgreSQL connection failed",
      ...(process.env.NODE_ENV === "production"
        ? {}
        : { error: error?.message || String(error) }),
    });
  }
});

// ========================================
// API ROUTES
// ========================================
app.use("/api/farmers", requireAuth, farmerRoutes);
app.use("/api/milk-collections", requireAuth, milkCollectionRoutes);
app.use("/api/payments", requireAuth, paymentRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);

// ========================================
// 404 - ROUTE NOT FOUND
// ========================================
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found",
  });
});

// ========================================
// GLOBAL ERROR HANDLER
// ========================================
app.use((error, req, res, next) => {
  console.error("Unhandled server error:", error?.message || String(error));

  if (res.headersSent) {
    return next(error);
  }

  return res.status(error?.status || 500).json({
    success: false,
    message:
      error?.status === 413
        ? "Request body is too large"
        : "Internal server error",
  });
});

// ========================================
// START SERVER AFTER MIGRATIONS
// ========================================
migrate()
  .then(() => {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Dairy backend running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Database migration failed. Server was not started.");

    // Log useful diagnostic information without logging environment variables
    // or the database connection string.
    console.error("Migration error type:", typeof error);
    console.error("Migration error message:", error?.message || String(error));
    console.error("Migration error code:", error?.code || "not provided");

    if (error?.detail) {
      console.error("Migration error detail:", error.detail);
    }

    if (error?.hint) {
      console.error("Migration error hint:", error.hint);
    }

    if (error?.table) {
      console.error("Migration error table:", error.table);
    }

    if (error?.column) {
      console.error("Migration error column:", error.column);
    }

    if (error?.constraint) {
      console.error("Migration error constraint:", error.constraint);
    }

    if (error?.stack) {
      console.error("Migration error stack:", error.stack);
    }

    process.exit(1);
  });