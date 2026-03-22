const wellnessChallengeModel = require("../models/wellnessChallengeModel.js");
const challengePlanetModel = require("../models/challengePlanetModel.js");

// Endpoint 15 body validator (creator-only enforcement relies on user_id)
// Endpoint 15 body validator 
// validation of user_id not needed as we use token
module.exports.validateLinkBodyMiddleware = (req, res, next) => {
  next();
};

// Endpoint 15 POST /api/challenges/:challenge_id/planets/:planet_id
module.exports.checkChallengeExistMiddleware = (req, res, next) => {
  const data = { id: req.params.challenge_id };

  const callback = (error, results, fields) => {
    if (error) res.status(500).json(error);
    else if (results.length === 0) {
      res.status(404).json({ message: "Challenge not found" });
    } else {
      next();
    }
  };

  wellnessChallengeModel.getById(data, callback);
};

// Endpoint 15 middleware: 409 if link already exists
module.exports.checkLinkNotExistMiddleware = (req, res, next) => {
  const data = {
    challenge_id: req.params.challenge_id,
    planet_id: req.params.planet_id,
  };

  const callback = (error, results, fields) => {
    if (error) res.status(500).json(error);
    else if (results.length > 0) {
      res
        .status(409)
        .json({ message: "Challenge already linked to this planet" });
    } else {
      next();
    }
  };

  challengePlanetModel.selectLink(data, callback);
};

// Endpoint 15: link challenge to planet (and replace existing link if exists)
// Middleware: delete existing links (to enforce 1-to-1)
module.exports.deleteExistingLinkMiddleware = (req, res, next) => {
  const data = {
    challenge_id: req.params.challenge_id
  };

  const callback = (error, results, fields) => {
    if (error) {
       console.error("Error deleting old links:", error);
       return res.status(500).json(error);
    }
    next();
  };

  challengePlanetModel.deleteByChallengeId(data, callback);
};

// Endpoint 15: link challenge to planet (Insert new link)
module.exports.linkChallengeToPlanet = (req, res, next) => {
  const data = {
    challenge_id: req.params.challenge_id,
    planet_id: req.params.planet_id,
  };

  const callback = (error, results, fields) => {
    if (error && error.code === "ER_DUP_ENTRY") {
      res
        .status(409)
        .json({ message: "Challenge already linked to this planet" });
    } else if (error) {
      res.status(500).json(error);
    } else {
      res.status(201).json({
        message: "Challenge linked to planet successfully",
        challenge_id: parseInt(req.params.challenge_id),
        planet_id: parseInt(req.params.planet_id),
      });
    }
  };

  challengePlanetModel.insertLink(data, callback);
};

