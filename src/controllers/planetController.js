const planetModel = require("../models/planetModel.js");

// Endpoint 11 - GET /api/planets
module.exports.getAllPlanets = (req, res, next) => {
  const callback = (error, results, fields) => {
    if (error) res.status(500).json(error);
    else res.status(200).json(results);
  };

  planetModel.selectAllPlanets(callback);
};

// Middleware: check planet exists
// REUSED MIDDLEWARE: used by EP12, EP16, EP14, EP15, EP24, EP25
module.exports.checkPlanetExistMiddleware = (req, res, next) => {
  const data = { planet_id: req.params.planet_id };

  const callback = (error, results, fields) => {
    if (error) res.status(500).json(error);
    else if (results.length === 0)
      res.status(404).json({ message: "Planet not found" });
    else {
      req.planet = results[0]; // { planet_id, name, unlock_cost, lore } -> store for Endpoint 16 (and reuse anywhere else)
      next();
    }
  };

  planetModel.selectPlanetById(data, callback);
};

// Endpoint 12 - GET /api/planets/:planet_id/challenges
module.exports.getChallengesByPlanetId = (req, res, next) => {
  const data = { planet_id: req.params.planet_id };

  const callback = (error, results, fields) => {
    if (error) res.status(500).json(error);
    else res.status(200).json(results);
  };

  planetModel.selectChallengesByPlanetId(data, callback);
};

// Endpoint 16: GET /api/planets/:planet_id
module.exports.getPlanetDetailsByPlanetId = (req, res, next) => {
  return res.status(200).json(req.planet);
};

