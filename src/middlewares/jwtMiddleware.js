//////////////////////////////////////////////////////
// REQUIRE DOTENV MODULE
//////////////////////////////////////////////////////
require("dotenv").config();

//////////////////////////////////////////////////////
// REQUIRE JWT MODULE
//////////////////////////////////////////////////////
const jwt = require("jsonwebtoken");

//////////////////////////////////////////////////////
// SET JWT CONFIGURATION
//////////////////////////////////////////////////////
const secretKey = process.env.JWT_SECRET_KEY;
const tokenDuration = process.env.JWT_EXPIRES_IN;
const tokenAlgorithm = process.env.JWT_ALGORITHM;

//////////////////////////////////////////////////////
// MIDDLEWARE FUNCTION FOR GENERATING JWT TOKEN
//////////////////////////////////////////////////////
module.exports.generateToken = (req, res, next) => {

  if (!secretKey) {
    return res.status(500).json({ message: "JWT secret key is not configured" });
  }

  if (!res.locals.userId) {
    return res.status(500).json({ message: "Cannot generate token: userId is missing" });
  }
  
  const payload = {
    userId: res.locals.userId,
    // Maybe add username and role to this: 
    // username: res.locals.username,
    // role: res.locals.role,
  };

  const options = {
    algorithm: tokenAlgorithm,
    expiresIn: tokenDuration,
  };

  const callback = (err, token) => {
    if (err) {
      console.error("Error jwt.sign:", err);
      return res.status(500).json({ message: "Failed to generate token" });
    }

    res.locals.token = token;

    // Just a default message
    if (!res.locals.message) res.locals.message = "Login successful";

    next();
  };

  jwt.sign(payload, secretKey, options, callback);
};

//////////////////////////////////////////////////////
// MIDDLEWARE FUNCTION FOR SENDING JWT TOKEN
//////////////////////////////////////////////////////
module.exports.sendToken = (req, res, next) => {
  res.status(200).json({
    message: res.locals.message || "Token issued",
    token: res.locals.token,
  });
};

//////////////////////////////////////////////////////
// MIDDLEWARE FUNCTION FOR VERIFYING JWT TOKEN
//////////////////////////////////////////////////////
module.exports.verifyToken = (req, res, next) => {
  if (!secretKey) {
    return res.status(500).json({ message: "JWT secret key is not configured" });
  }

  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token provided" });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({ message: "No token provided" });
  }

  const verifyOptions = {
    algorithms: [tokenAlgorithm], // restrict accepted algorithms
  };

  const callback = (err, decoded) => {
    if (err) {
      return res.status(401).json({ message: "Invalid token" });
    }

    res.locals.userId = decoded.userId;

    // If I included these in payload
    // res.locals.username = decoded.username;
    // res.locals.role = decoded.role;

    next();
  };

  jwt.verify(token, secretKey, verifyOptions, callback);
};
