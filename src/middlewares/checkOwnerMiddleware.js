// Security: Ownership Check Middleware
module.exports.checkOwnerMiddleware = (req, res, next) => {
    // 1. Get userId from token (stored in res.locals by jwtMiddleware)
    const loggedInUserId = res.locals.userId; 

    // 2. Get user_id from route params (e.g. /users/:user_id)
    const targetUserId = req.params.user_id;

    // 3. Check if they exist
    // Since verifyToken is placed before this, missing loggedInUserId means unauth
    if (!loggedInUserId) {
        return res.status(401).json({ message: "Unauthorized" });
    }

    if (!targetUserId || Number.isNaN(Number(targetUserId))) {
        return res.status(400).json({ message: "Invalid user_id in URL" });
    }

    // 4. Compare them (convert to strings to be safe)
    if (String(loggedInUserId) !== String(targetUserId)) {
        return res.status(403).json({ message: "Forbidden: You are not the correct user." });
    }

    // 5. If match, proceed
    next();
};

