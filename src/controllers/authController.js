const userModel = require("../models/userModel");

// ------------------------------
// VALIDATORS
// ------------------------------
module.exports.validateRegisterBodyMiddleware = (req, res, next) => {
  const { username, email, password } = req.body || {};

  if (!username || typeof username !== "string" || username.trim() === "") {
    return res.status(400).json({ message: "username is required" });
  }

  // Email format check
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || typeof email !== "string" || !emailRegex.test(email)) {
    return res.status(400).json({ message: "Valid email is required (e.g. user@example.com)" });
  }

  // Password complexity check (min 8 chars, at least one letter and one number)
  if (!password || typeof password !== "string" || password.length < 8) {
    return res.status(400).json({ message: "Password must be at least 8 characters long" });
  }
  
  if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
    return res.status(400).json({ message: "Password must contain both letters and numbers" }); 
  }

  res.locals.username = username.trim();
  res.locals.email = email.trim();
  next();
};

module.exports.validateLoginBodyMiddleware = (req, res, next) => {
  const body = req.body || {};
  const password = body.password;

  // Allow username OR email OR identifier
  const identifier =
    (typeof body.identifier === "string" && body.identifier.trim()) ||
    (typeof body.username === "string" && body.username.trim()) ||
    (typeof body.email === "string" && body.email.trim());

  if (!identifier) {
    return res.status(400).json({ message: "identifier (username/email) is required" });
  }

  if (!password || typeof password !== "string" || password.trim() === "") {
    return res.status(400).json({ message: "password is required" });
  }

  res.locals.identifier = identifier;
  next();
};

// ------------------------------
// REGISTER FLOW
// ------------------------------

// 409 if username OR email exists
module.exports.checkUsernameOrEmailExistMiddleware = (req, res, next) => {
  const data = {
    username: res.locals.username,
    email: res.locals.email,
  };

  const callback = (error, results) => {
    if (error) {
      console.error("Error checkUsernameOrEmailExistMiddleware:", error);
      return res.status(500).json(error);
    }

    if (results.length > 0) {
      return res.status(409).json({
        message: "Username or email already exists",
      });
    }

    next();
  };

  userModel.checkUsernameOrEmailExists(data, callback);
};

// After bcryptMiddleware.hashPassword sets res.locals.hash,
// insert user with email + password
module.exports.registerMiddleware = (req, res, next) => {
  const data = {
    username: res.locals.username,
    email: res.locals.email,
    password: res.locals.hash, // from bcrypt hashPassword middleware
  };

  const callback = (error, results) => {
    if (error) {
      console.error("Error registerMiddleware:", error);
      return res.status(500).json(error);
    }

    // Store for downstream usage if needed (e.g. JWT generation)
    res.locals.userId = results.insertId;
    res.locals.message = "User registered successfully";

    next();
  };

  userModel.insertAuthUser(data, callback);
};

// ------------------------------
// LOGIN FLOW
// ------------------------------

// Load user by username OR email, set res.locals.hash & res.locals.userId for bcrypt + jwt middlewares
module.exports.loginLoadUserMiddleware = (req, res, next) => {
  const data = { identifier: res.locals.identifier };

  const callback = (error, results) => {
    if (error) {
      console.error("Error loginLoadUserMiddleware:", error);
      return res.status(500).json(error);
    }

    // Better security practice: don't reveal if user exists.
    if (results.length === 0) {
      return res.status(401).json({ message: "Invalid username/email or password" });
    }

    const user = results[0];

    // For bcrypt compare
    res.locals.hash = user.password;

    // For jwt generateToken
    res.locals.userId = user.user_id;

    // For frontend 
    res.locals.username = user.username;
    res.locals.role = user.role;

    next();
  };

  userModel.selectAuthUserByUsernameOrEmail(data, callback);
};

// Me ! 
module.exports.meMiddleware = (req, res, next) => {
  const userId = res.locals.userId;

  const callback = (error, results) => {
    if (error) {
      console.error("Error meMiddleware:", error);
      return res.status(500).json(error);
    }

    if (results.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({
      message: "Current user fetched successfully",
      user: results[0],
    });
  };

  userModel.selectEconomyById({ id: userId }, callback);
};

