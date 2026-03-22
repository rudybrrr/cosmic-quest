const userCompletionModel = require("../models/userCompletionModel.js");
const wellnessChallengeModel = require("../models/wellnessChallengeModel.js");
const userModel = require("../models/userModel.js");
const badgeModel = require("../models/badgeModel.js");

// POST /api/challenges/{challenge_id}/ - Endpoint 9
module.exports.checkCompletionBodyMiddleware = (req, res, next) => {
// 1. Remove user_id check from body (we get it from token)
  const { details } = req.body;

  if (!details) {
    res.status(400).json({
      message: "details missing"
    });
  } else {
    next();
  }
};

module.exports.checkUserExistMiddleware = (req, res, next) => {
  const data = { id: res.locals.userId };

  const callback = (error, results, fields) => {
    if (error) res.status(500).json(error);
    else if (results.length == 0) {
      res.status(404).json({ message: "User not found" });
    } else {
      next();
    }
  };

  userModel.selectById(data, callback);
};

module.exports.checkChallengeExistMiddleware = (req, res, next) => {
  const data = { id: req.params.challenge_id };

  const callback = (error, results, fields) => {
    if (error) res.status(500).json(error);
    else if (results.length == 0) {
      res.status(404).json({ message: "Challenge not found" });
    } else {
      req.challengePoints = results[0].points; // save points for next step
      next();
    }
  };

  wellnessChallengeModel.getById(data, callback);
};

// 1. Create Completion
module.exports.createCompletionMiddleware = (req, res, next) => {
  const data = {
    user_id: res.locals.userId,
    challenge_id: req.params.challenge_id,
    details: req.body.details
  };

  const callback = (error, results, fields) => {
    // 409 when user already completed the same challenge (uniq_uc_once)
    if (error && error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "User already completed this challenge"
      });
    }

    if (error) return res.status(500).json(error);

    res.locals.complete_id = results.insertId;
    next();
  };

  userCompletionModel.createCompletion(data, callback);
};

// 2. Reward Points
module.exports.rewardPointsMiddleware = (req, res, next) => {
  const data = {
    user_id: res.locals.userId,
    points: req.challengePoints
  };

  const callback = (error, results) => {
    if (error) return res.status(500).json(error);
    next();
  };

  userModel.addPointsByUserId(data, callback);
};

// 3. Reward Resources
module.exports.rewardResourcesMiddleware = (req, res, next) => {
  const stardustEarned = 1;
  const oreEarned = req.challengePoints >= 20 ? 1 : 0;

  const data = {
    user_id: res.locals.userId,
    stardust: stardustEarned,
    ore: oreEarned
  };

  const callback = (error, results) => {
    if (error) return res.status(500).json(error);
    next();
  };

  userModel.addResourcesByUserId(data, callback);
};

// 4. Check First Completion
module.exports.checkFirstCompletionMiddleware = (req, res, next) => {
  const data = { user_id: res.locals.userId };

  const callback = (error, results) => {
    if (error) return res.status(500).json(error);
    
    // If count is 1, this was their very first completion (since we just inserted it)
    if (results.length > 0 && results[0].completions_count === 1) {
      res.locals.isFirstCompletion = true;
    }
    next();
  };

  userCompletionModel.countByUserId(data, callback);
};

// 5. Award Badge (Specific for EP9 First Completion)
module.exports.awardFirstCompletionBadgeMiddleware = (req, res, next) => {
  if (res.locals.isFirstCompletion) {
    const data = { user_id: res.locals.userId, code: "FIRST_COMPLETION" };

    const callback = (error, results) => {
      if (error) console.error("Badge award error FIRST_COMPLETION:", error);
      // Continue even if badge fails (non-critical)
      next();
    };

    badgeModel.awardBadgeByCode(data, callback);
  } else {
    next();
  }
};

// 6. Send Response
module.exports.sendCompletionResponse = (req, res, next) => {
  const finalResponse = {
    complete_id: res.locals.complete_id,
    challenge_id: parseInt(req.params.challenge_id),
    user_id: res.locals.userId,
    details: req.body.details
  };
  
  res.status(201).json(finalResponse);
};

// GET /api/challenges/{challenge_id}/ - Endpoint 10
module.exports.getCompletionListByChallengeId = (req, res, next) => {
  const data = {
    id: req.params.challenge_id
  };

  const callback = (error, results, fields) => {
    if (error) {
      console.error("Error getCompletionListByChallengeId:", error);
      res.status(500).json(error);
    } else if (results.length == 0) {
      res.status(404).json({
        message: "No user attempts found for this challenge."
      });
    } else {
      res.status(200).json(results);
    }
  };

  userCompletionModel.selectByChallengeId(data, callback);
};

// ================================
// Endpoints 18-21: /api/completions
// ================================

// Endpoint 18 middleware: validate query params
module.exports.checkCompletionQueryMiddleware = (req, res, next) => {
  const { user_id, challenge_id } = req.query;

  if (!user_id && !challenge_id) {
    return res.status(400).json({
      message: "Provide user_id and/or challenge_id as query parameter(s)."
    });
  }

  const filter = {};

  if (user_id !== undefined) {
    const parsedUserId = parseInt(user_id, 10);
    if (Number.isNaN(parsedUserId) || parsedUserId <= 0) {
      return res.status(400).json({ message: "Invalid user_id" });
    }
    filter.user_id = parsedUserId;
  }

  if (challenge_id !== undefined) {
    const parsedChallengeId = parseInt(challenge_id, 10);
    if (Number.isNaN(parsedChallengeId) || parsedChallengeId <= 0) {
      return res.status(400).json({ message: "Invalid challenge_id" });
    }
    filter.challenge_id = parsedChallengeId;
  }

  req.completionFilter = filter;
  next();
};

// Endpoint 18: GET /api/completions?user_id=&challenge_id=
module.exports.getCompletionsByFilter = (req, res, next) => {
  const data = req.completionFilter;

  const callback = (error, results, fields) => {
    if (error) {
      console.error("Error getCompletionsByFilter:", error);
      return res.status(500).json(error);
    }
    // Return [] if none found
    return res.status(200).json(results);
  };

  userCompletionModel.selectByFilters(data, callback);
};

// Shared middleware: validate completion_id param -> used by EP19, EP20, EP21
module.exports.checkCompletionIdParamMiddleware = (req, res, next) => {
  const parsedId = parseInt(req.params.completion_id, 10);
  if (Number.isNaN(parsedId) || parsedId <= 0) {
    return res.status(400).json({ message: "Invalid completion_id" });
  }
  req.completion_id = parsedId;
  next();
};

// Shared middleware: check completion exists by completion_id -> used by EP19, EP20, EP21
module.exports.checkCompletionExistByIdMiddleware = (req, res, next) => {
  const data = { completion_id: req.completion_id };

  const callback = (error, results, fields) => {
    if (error) {
      console.error("Error checkCompletionExistByIdMiddleware:", error);
      return res.status(500).json(error);
    } else if (results.length === 0) {
      return res.status(404).json({ message: "Completion not found" });
    } else {
      req.completion = results[0];
      next();
    }
  };

  userCompletionModel.selectByCompletionId(data, callback);
};

// Endpoint 19: GET /api/completions/:completion_id
module.exports.getCompletionById = (req, res, next) => {
  return res.status(200).json(req.completion);
};

// Shared middleware: check ownership -> used by EP20, EP21
module.exports.checkCompletionOwnershipMiddleware = (req, res, next) => {
  if (req.completion.user_id !== res.locals.userId) {
    return res.status(403).json({ message: "Forbidden: You are not the owner of this completion" });
  }
  next();
};

// Endpoint 20 middleware: validate body
module.exports.checkUpdateCompletionBodyMiddleware = (req, res, next) => {
  const { details } = req.body || {};

  if (!details) {
    return res.status(400).json({ message: "details is required" });
  }

  next();
};

// Endpoint 20: PUT /api/completions/:completion_id
module.exports.updateCompletionDetailsMiddleware = (req, res, next) => {
  const data = {
    completion_id: req.completion_id,
    details: req.body.details
  };

  const callback = (error, results) => {
    if (error) {
      console.error("Error updateCompletionDetailsMiddleware:", error);
      return res.status(500).json(error);
    }
    next();
  };

  userCompletionModel.updateDetailsByCompletionId(data, callback);
};

module.exports.returnUpdatedCompletion = (req, res, next) => {
  const data = { completion_id: req.completion_id };

  const callback = (error, results) => {
    if (error) {
      console.error("Error returnUpdatedCompletion:", error);
      return res.status(500).json(error);
    } else if (results.length === 0) {
      return res.status(404).json({ message: "Completion not found" });
    }

    return res.status(200).json(results[0]);
  };

  userCompletionModel.selectByCompletionId(data, callback);
};

// Endpoint 21: DELETE /api/completions/:completion_id
module.exports.deleteCompletionById = (req, res, next) => {
  const data = { completion_id: req.completion_id };

  const callback = (error, results, fields) => {
    if (error) {
      console.error("Error deleteCompletionById:", error);
      return res.status(500).json(error);
    }
    return res.sendStatus(204);
  };

  userCompletionModel.deleteByCompletionId(data, callback);
};

