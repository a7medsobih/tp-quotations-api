// src/app.js
import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";

import connectDB from "./config/db.js";
import corsMiddleware from "./config/cors.js";
import apiRateLimit from "./config/rate-limit.js";
import errorHandler from "./middlewares/error-handler.js";
import notFound from "./middlewares/not-found.js";
import authRouter from "./modules/auth/auth.routes.js";
import productRouter from "./modules/products/product.routes.js";
import customerRouter from "./modules/customers/customer.routes.js";
import quotationRouter from "./modules/quotations/quotation.routes.js";
const app = express();

// Vercel supplies and overwrites X-Forwarded-For at its proxy boundary.
app.set("trust proxy", 1);

// Security headers
app.use(helmet());

// CORS configuration
app.use(corsMiddleware);

// Parse request bodies and cookies
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());

app.use(async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        console.error("Database connection failed:", { name: error.name, code: error.code });
        res.status(503).json({ success: false, message: "Service temporarily unavailable" });
    }
});

// API routes
app.use("/api/v1", apiRateLimit);
app.use("/admin/v1", apiRateLimit);

// Health check
app.get("/api/v1/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Technopneumatic Quotation API is running",
        timestamp: new Date().toISOString(),
    });
});

// Admin routes
app.use("/admin/v1/auth", authRouter);
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/products", productRouter);
app.use("/api/v1/customers", customerRouter);
app.use("/api/v1/quotations", quotationRouter);

// Public routes

app.use(notFound);
app.use(errorHandler);

export default app;
