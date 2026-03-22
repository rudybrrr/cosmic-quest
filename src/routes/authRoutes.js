const express = require("express");
const router = express.Router();

const authController = require("../controllers/authController");
const bcryptMiddleware = require("../middlewares/bcryptMiddleware");
const jwtMiddleware = require("../middlewares/jwtMiddleware");

// Endpoint 29: POST /api/auth/register
router.post(
  "/register",
  authController.validateRegisterBodyMiddleware,
  authController.checkUsernameOrEmailExistMiddleware,
  bcryptMiddleware.hashPassword,
  authController.registerMiddleware,
  jwtMiddleware.generateToken,
  jwtMiddleware.sendToken
);

// Endpoint 30: POST /api/auth/login
router.post(
  "/login",
  authController.validateLoginBodyMiddleware,
  authController.loginLoadUserMiddleware,
  bcryptMiddleware.comparePassword,
  jwtMiddleware.generateToken,
  jwtMiddleware.sendToken
);

// Endpoint 31: GET /api/auth/me 
router.get(
  "/me",
  jwtMiddleware.verifyToken,
  authController.meMiddleware
);

module.exports = router;
