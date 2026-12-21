import "dotenv/config";

import mongoose from "mongoose";
import { z } from "zod";

import connectDB from "../../../config/db.js";
import User from "../user.model.js";
import { hashPassword } from "../auth.service.js";

const inputSchema = z.object({
    USER_EMAIL: z.string().trim().min(1).max(254).transform((value) => value.toLowerCase()),
    USER_PASSWORD: z.string().min(8).max(128),
});

try {
    const input = inputSchema.parse({
        USER_EMAIL: process.env.USER_EMAIL,
        USER_PASSWORD: process.env.USER_PASSWORD,
    });

    await connectDB();
    const existingUser = await User.findOne({ $or: [{ email: input.USER_EMAIL }, { loginId: input.USER_EMAIL }] });

    if (existingUser) {
        console.error("A user with this email already exists. No changes were made.");
        process.exitCode = 1;
    } else {
        await User.create({
            email: input.USER_EMAIL,
            loginId: input.USER_EMAIL,
            passwordHash: await hashPassword(input.USER_PASSWORD),
        });
        console.log("Initial employee created successfully.");
    }
} catch (error) {
    const message = error instanceof z.ZodError
        ? "USER_EMAIL and USER_PASSWORD are required (password: 8-128 characters)."
        : error.message;
    console.error("Could not create initial employee:", message);
    process.exitCode = 1;
} finally {
    await mongoose.disconnect();
}
