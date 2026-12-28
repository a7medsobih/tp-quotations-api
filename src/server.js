// src/server.js
import "dotenv/config";

import express from "express";
import app from "./app.js";
import connectDB from "./config/db.js";

const PORT = process.env.PORT || 5001;
const server = express();

server.use(async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        console.error("Database connection failed:", error.message);
        res.status(503).json({
            success: false,
            message: "Service temporarily unavailable",
        });
    }
});
server.use(app);

if (process.env.NODE_ENV !== "production") {
    const startServer = async () => {
        try {
            await connectDB();

            server.listen(PORT, "0.0.0.0", () => {
                console.log(`Server running on port ${PORT}`);
                console.log(`Health check: http://localhost:${PORT}/api/v1/health`);
            });
        } catch (error) {
            console.error("Failed to start server:", error.message);
            process.exit(1);
        }
    };

    startServer();
}

export default server;
