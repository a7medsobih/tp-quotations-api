import { signAccessToken } from "../../config/auth.js";
import User from "./user.model.js";

import { changePasswordSchema, loginSchema } from "./auth.schema.js";
import { comparePassword, hashPassword } from "./auth.service.js";

const invalidCredentials = (res) =>
    res.status(401).json({ success: false, message: "Invalid email or password" });

const cookieOptions = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
});

const userResponse = (user) => ({
    id: user._id,
    email: user.email,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
});

const parseBody = (schema, body, res) => {
    const result = schema.safeParse(body);
    if (!result.success) {
        res.status(400).json({ success: false, message: "Invalid request data" });
        return null;
    }
    return result.data;
};

export const login = async (req, res, next) => {
    try {
        const input = parseBody(loginSchema, req.body, res);
        if (!input) return;

        const user = await User.findOne({
            $or: [{ email: input.email }, { loginId: input.email }],
        }).select("+passwordHash");
        if (!user || !user.isActive || !(await comparePassword(input.password, user.passwordHash))) {
            return invalidCredentials(res);
        }

        // Backfill the identifier for accounts created before loginId was added.
        if (!user.loginId) user.loginId = input.email;
        user.lastLoginAt = new Date();
        await user.save();
        res.cookie("token", signAccessToken(user), { ...cookieOptions(), maxAge: 24 * 60 * 60 * 1000 });

        return res.status(200).json({
            success: true,
            message: "Logged in successfully",
            data: { user: userResponse(user) },
        });
    } catch (error) {
        return next(error);
    }
};

export const logout = (req, res) => {
    res.clearCookie("token", cookieOptions());
    return res.status(200).json({ success: true, message: "Logged out successfully" });
};

export const me = (req, res) =>
    res.status(200).json({
        success: true,
        data: { user: userResponse(req.user) },
    });

export const changePassword = async (req, res, next) => {
    try {
        const input = parseBody(changePasswordSchema, req.body, res);
        if (!input) return;

        const user = await User.findById(req.user._id).select("+passwordHash");
        if (!user || !(await comparePassword(input.currentPassword, user.passwordHash))) {
            return res.status(400).json({ success: false, message: "Current password is incorrect" });
        }

        user.passwordHash = await hashPassword(input.newPassword);
        await user.save();
        return res.status(200).json({ success: true, message: "Password changed successfully" });
    } catch (error) {
        return next(error);
    }
};
