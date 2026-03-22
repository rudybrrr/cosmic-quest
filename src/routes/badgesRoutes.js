const express = require("express");
const router = express.Router();

const badgeController = require("../controllers/badgeController");

// Endpoint 26: GET /badges
router.get("/", badgeController.getAllBadges);

module.exports = router;

