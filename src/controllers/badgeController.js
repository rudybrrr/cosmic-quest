const badgeModel = require("../models/badgeModel");

// Endpoint 26: GET /api/badges
module.exports.getAllBadges = (req, res, next) => {
  const callback = (error, results, fields) => {
    if (error) return res.status(500).json(error);
    return res.status(200).json(results);
  };

  badgeModel.selectAll({}, callback);
};

// Endpoint 27: GET /api/users/:user_id/badges
module.exports.getBadgesByUserId = (req, res, next) => {
  const data = { user_id: req.params.user_id };

  const callback = (error, results, fields) => {
    if (error) return res.status(500).json(error);
    // list endpoint -> return [] if none
    return res.status(200).json(results);
  };

  badgeModel.selectByUserId(data, callback);
};

// Middleware to award challenge creator badge - EP 5
module.exports.awardChallengeCreatorBadgeMiddleware = (req, res, next) => {
  if (!res.locals.newChallenge) {
    // Should not happen if placed correctly in chain, but good safety check
    return next();
  }

  const data = {
    user_id: res.locals.newChallenge.creator_id,
    code: 'CHALLENGE_CREATOR'
  };

  const callback = (error, results, fields) => {
    if (error) {
      console.error("Error awarding CHALLENGE_CREATOR badge:", error);
    } 
    next();
  };

  badgeModel.awardBadgeByCode(data, callback);
};

