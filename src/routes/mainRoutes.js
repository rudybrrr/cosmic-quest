const express = require("express");
const router = express.Router();

// Comment out unused routes instead of deleting them

const usersRoutes = require("./usersRoutes");
router.use("/users", usersRoutes); // Refer to CA1 brief

const authRoutes = require("./authRoutes");
router.use("/auth", authRoutes);

const challengesRoutes = require("./challengesRoutes");
router.use("/challenges", challengesRoutes);

const planetsRoutes = require("./planetsRoutes");
router.use("/planets", planetsRoutes); // Endpoint 11 & 12 routes

const completionsRoutes = require("./completionsRoutes");
router.use("/completions", completionsRoutes); // Endpoints 18-21 routes

const badgesRoutes = require("./badgesRoutes");
router.use("/badges", badgesRoutes); // Endpoints 26

module.exports = router;

