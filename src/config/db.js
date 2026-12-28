// src/config/db.js
import mongoose from "mongoose";

let connectionPromise;

const connectDB = async () => {
    const { MONGODB_URI } = process.env;

    if (!MONGODB_URI) {
        throw new Error("MONGODB_URI is missing from environment variables");
    }

    // A Vercel function can be reused for several requests. Reuse its existing
    // Mongoose connection instead of opening a new connection on every request.
    if (mongoose.connection.readyState === 1) {
        return mongoose.connection;
    }

    if (!connectionPromise) {
        console.info("MongoDB connection starting", { readyState: mongoose.connection.readyState });
        connectionPromise = mongoose.connect(MONGODB_URI)
            .then(() => {
                console.log(`MongoDB connected: ${mongoose.connection.host}`);
                return mongoose.connection;
            })
            .catch((error) => {
                console.error("MongoDB connection attempt failed", {
                    name: error.name,
                    code: error.code,
                    reason: error.reason?.type,
                    readyState: mongoose.connection.readyState,
                });
                throw error;
            })
            .finally(() => {
                connectionPromise = undefined;
            });
    }

    return connectionPromise;
};

export default connectDB;
