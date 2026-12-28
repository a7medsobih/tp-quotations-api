export default function errorHandler(err, req, res, next) {
    if (res.headersSent) {
        return next(err);
    }

    if (err.message === "Origin not allowed by CORS") {
        return res.status(403).json({
            success: false,
            message: "Origin not allowed",
        });
    }

    if (err.type === "entity.parse.failed") {
        return res.status(400).json({
            success: false,
            code: "INVALID_REQUEST",
        });
    }

    console.error(err);

    if (err.code === 11000) {
        return res.status(409).json({ success: false, code: "DUPLICATE_RECORD" });
    }

    return res.status(err.status || 500).json({
        success: false,
        code: err.code || "INTERNAL_ERROR",
        ...(process.env.NODE_ENV !== "production" && err.details ? { details: err.details } : {}),
    });
}
