import { verifyAccessToken } from "../config/auth.js";
import User from "../modules/auth/user.model.js";

export default async function requireAuth(req, res, next) {
    const bearer = req.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
    const token = bearer || req.cookies?.token;
    if (!token) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    try {
        const payload = verifyAccessToken(token);
        const user = await User.findById(payload.sub);

        if (!user || !user.isActive) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        req.user = user;
        return next();
    } catch (error) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
    }
}
