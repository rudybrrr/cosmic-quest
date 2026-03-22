const wellnessChallengeModel = require("../models/wellnessChallengeModel.js");
const userCompletionModel = require("../models/userCompletionModel.js");

// POST /challenge - Endpoint 5
// POST /challenge - Endpoint 5
module.exports.createChallengeMiddleware = (req, res, next) => {
  /* 
    Req Body: description, points
    Creator ID: from res.locals.userId (token)
  */
  const { description, points } = req.body || {};
  const userId = res.locals.userId;

  if (!description || points === undefined) {
    return res.status(400).json({message: "Missing required data. Try again."});
  }

  // Point Limits
  if (points < 5 || points > 30) {
    return res.status(400).json({message: "Points must be between 5 and 30."});
  }

  // Minimum Description Length - Prevent empty or gibberish
  if (description.length <= 3) {
    return res.status(400).json({message: "Description must be at least 4 characters long."});
  }

  const data = {
    description: description,
    creator_id: userId, 
    points: points,
  };

  const callback = (error, results, fields) => {
    if (error) {
      console.error("Error createChallengeMiddleware:", error);
      return res.status(500).json(error);
    }

    res.locals.newChallenge = {
      challenge_id: results.insertId,
      description: data.description,
      creator_id: data.creator_id,
      points: data.points,
    };
    
    next();
  };

  wellnessChallengeModel.insertChallenge(data, callback);
};

module.exports.sendChallengeCreatedResponse = (req, res, next) => {
  return res.status(201).json(res.locals.newChallenge);
};

// GET /api/challenges - Endpoint 6
module.exports.readAllChallenges = (req, res, next) => {
  const callback = (error, results, fields) => {
    if (error) {
      console.error("Error readAllChallenges:", error);
      res.status(500).json(error);
    } else {
      res.status(200).json(results);
    }
  };
  wellnessChallengeModel.selectAll(callback);
};

// Endpoint 17: GET /api/challenges/:challenge_id/details
module.exports.getChallengeDetailsByChallengeId = (req, res, next) => {
  const data = { id: req.params.challenge_id };

  const callback = (error, results, fields) => {
    if (error) {
      console.error("Error getChallengeDetailsByChallengeId:", error);
      return res.status(500).json(error);
    } else if (results.length === 0) {
      return res.status(404).json({ message: "Challenge not found" });
    } else {
      return res.status(200).json(results[0]);
    }
  };

  wellnessChallengeModel.getById(data, callback);
};


// Endpoint 7: Middleware to delete user completions associated with a challenge
module.exports.deleteChallengeCompletionsMiddleware = (req, res, next) => {
  const data = {
    id: req.params.challenge_id,
  };

  const callback = (error, results, fields) => {
    if (error) {
      console.error("Error deleteChallengeCompletionsMiddleware:", error);
      return res.status(500).json(error);
    }
    // Proceed to delete the challenge regardless of whether completions existed or were deleted
    next();
  };

  userCompletionModel.deleteByChallengeId(data, callback);
};

// Endpoint 7: DELETE /api/challenges/:challenge_id 
module.exports.deleteChallengeByChallengeId = (req, res, next) => {
  const data = {
    id: req.params.challenge_id,
  };

  const callback = (error, results, fields) => {
    if (error) {
      console.error("Error deleteChallengeByChallengeId:", error);
      return res.status(500).json(error);
    } else if (results.affectedRows == 0) {
      return res.status(404).json({
        message: "Challenge not found",
      });
    } else {
      return res.sendStatus(204);
    }
  };

  wellnessChallengeModel.deleteById(data, callback);
};

// PUT /api/challenges/{challenge_id} - Endpoint 8
module.exports.validateUpdateChallengeBodyMiddleware = (req, res, next) => {
  const { description, points } = req.body || {};

  if (!description || points === undefined) {
    return res
      .status(400)
      .json({ message: "Missing description or points." });
  }

  if (points < 5 || points > 30) {
    return res.status(400).json({message: "Points must be between 5 and 30."});
  }

  if (description.length <= 3) {
    return res.status(400).json({message: "Description must be at least 4 characters long."});
  }

  next();
};

// REUSED MIDDLEWARE (creator-only): used by EP8, EP15
module.exports.checkChallengeOwnerMiddleware = (req, res, next) => {
  const data = {
    id: req.params.challenge_id,
  };

  const callback = (error, results, fields) => {
    if (error) {
      console.error("Error checkChallengeOwnerMiddleware", error);
      res.status(500).json(error);
    } else if (results.length == 0) {
      res.status(404).json({ message: "Challenge not found." });
    } else if (results[0].creator_id != res.locals.userId) {
      res
        .status(403)
        .json({ message: "You are not the creator of this challenge." });
    } else {
      next();
    }
  };

  wellnessChallengeModel.getById(data, callback);
};

module.exports.updateChallengeByChallengeId = (req, res, next) => {
  const data = {
    id: req.params.challenge_id, 
    description: req.body.description, 
    points: req.body.points
  }; 

  const callback = (error, results, fields) => {
    if (error) {
      console.error("Error updateChallengeByChallengeId:", error); 
      res.status(500).json(error); 
    } else {
      res.status(200).json({
        challenge_id: parseInt(req.params.challenge_id), 
        description: req.body.description, 
        creator_id: res.locals.userId, 
        points: req.body.points
      })
    }
  }

  wellnessChallengeModel.updateById(data, callback); 
}

