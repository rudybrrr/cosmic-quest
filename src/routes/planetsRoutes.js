const express = require("express");
const router = express.Router();

const planetController = require("../controllers/planetController");

router.get(
  "/:planet_id/challenges",
  planetController.checkPlanetExistMiddleware,
  planetController.getChallengesByPlanetId
); // Endpoint 12 List planet missions (challenges on a planet)

router.get(
  "/:planet_id",
  planetController.checkPlanetExistMiddleware,
  planetController.getPlanetDetailsByPlanetId
); // Endpoint 16 Get a single planet's details by planet_id

router.get("/", planetController.getAllPlanets); // Endpoint 11

module.exports = router;

