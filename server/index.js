import dns from "dns";
dns.setDefaultResultOrder("ipv4first");
try {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
} catch (e) {
  // Use default OS DNS if setServers fails
}

import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import cookieParser from "cookie-parser";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import connectDB from "./config/db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Routes
import registrationRoutes from "./routes/registrationRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import staffRoutes from "./routes/staffRoutes.js";
import calendarRoutes from "./routes/calendarRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";
import ktuRoutes from "./routes/ktuRoutes.js";
import clientRoutes from "./routes/clientRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import certificateRoutes from "./routes/certificateRoutes.js";
import expenseRoutes from "./routes/expenseRoutes.js";
import transferRoutes from "./routes/transferRoutes.js";
import refundRoutes from "./routes/refundRoutes.js";
import creditRoutes from "./routes/creditRoutes.js";
import backupRoutes from "./routes/backupRoutes.js";
import robotsRoutes from "./routes/robots.js";

// Middleware
import { notFound, errorHandler } from "./middleware/errorMiddleware.js";

const isTest = process.env.NODE_ENV === "test";
dotenv.config({ path: path.join(__dirname, ".env") });
dotenv.config({ path: path.join(__dirname, "../.env") });
dotenv.config();
if (isTest) {
  process.env.NODE_ENV = "test";
}


const app = express();

// Security Headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        connectSrc: ["'self'", "https:", "http:"],
        imgSrc: ["'self'", "data:", "blob:", "https:"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        workerSrc: ["'self'"],
        manifestSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "data:", "https://fonts.gstatic.com"],
      },
    },
  })
);

// CORS Configuration
const allowedOrigins = process.env.CLIENT_ORIGIN
  ? process.env.CLIENT_ORIGIN.split(",").map((o) => o.trim())
  : ["http://localhost:5173", "http://localhost:3000"];

app.use(
  cors({
    origin: (origin, callback) => {
      // allow requests with no origin, wildcard, or matching allowed origins
      if (!origin || allowedOrigins.includes("*") || allowedOrigins.includes(origin) || process.env.NODE_ENV !== "production") {
        return callback(null, true);
      }
      return callback(new Error("CORS policy violation: Origin not allowed"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "x-refresh-token"],
  })
);

// Body parsers
app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true, limit: "5mb" }));
app.use(cookieParser());

// Auth Rate Limiter
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 40, // 40 requests per IP per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication requests. Please try again after 15 minutes.",
  },
  skip: () => process.env.NODE_ENV === "test",
});



// API Routes
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/registrations", registrationRoutes);
app.use("/api/staff", staffRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/ktu", ktuRoutes);
app.use("/api/clients", clientRoutes);
app.use("/api/calendar", calendarRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/certificates", certificateRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/transfers", transferRoutes);
app.use("/api/refunds", refundRoutes);
app.use("/api/credits", creditRoutes);
app.use("/api/backup", backupRoutes);

// Web Crawler & SEO rules
app.use("/robots.txt", robotsRoutes);

// Serve Frontend in Production (Single Web App Deployment)
const frontendDistPath = path.join(__dirname, "../frontend/dist");
if (fs.existsSync(frontendDistPath) && process.env.NODE_ENV !== "test") {
  app.use(
    express.static(frontendDistPath, {
      setHeaders: (res, filePath) => {
        const baseName = path.basename(filePath);
        if (baseName === "sw.js") {
          res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
          res.setHeader("Service-Worker-Allowed", "/");
        } else if (baseName === "manifest.webmanifest") {
          res.setHeader("Content-Type", "application/manifest+json; charset=utf-8");
          res.setHeader("Cache-Control", "no-cache");
        }
      },
    })
  );
  app.use((req, res, next) => {
    if (req.method === "GET" && !req.originalUrl.startsWith("/api")) {
      return res.sendFile(path.join(frontendDistPath, "index.html"));
    }
    next();
  });
} else {
  // Base Route for API-only or test environments
  app.get("/", (req, res) => {
    res.send("API is running...");
  });
}

// Error Handling Middleware
app.use(notFound);
app.use(errorHandler);

// Server Init
const PORT = process.env.PORT || 5000;
if (process.env.NODE_ENV !== "test") {
  connectDB();
  app.listen(PORT, () =>
    console.log(`🚀 Server running on http://0.0.0.0:${PORT}`)
  );
}

export default app;