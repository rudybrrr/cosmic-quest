const userModel = require("../models/userModel.js");
const userCompletionModel = require("../models/userCompletionModel.js");
const planetModel = require("../models/planetModel.js");
const badgeModel = require("../models/badgeModel.js");

// Create new user - POST /api/users 
// EP1: username must be completely unique (any existing row => 409)
// module.exports.checkUsernameAvailableMiddleware = (req, res, next) => {
//   const { username } = req.body || {};
// 
//   // 400 if username missing
//   if (!username) {
//     res.status(400).json({message: "Username is missing, please try again."});
//     return;
//   }
// 
//   const data = { username };
// 
//   const callback = (error, results, fields) => {
//     if (error) {
//       console.error("Error checking username:", error);
//       res.status(500).json(error);
//     } else if (results.length > 0) {
//       // username already exists -> 409 Conflict
//       res.status(409).json({
//         message: "Username is already associated with another user.",
//       });
//     } else {
//       // username is available, pass data to next middleware
//       res.locals.newUserData = data;
//       next();
//     }
//   };
// 
//   userModel.selectByUsername(data, callback);
// };

// module.exports.createNewUserMiddleware = (req, res, next) => {
//   const data = res.locals.newUserData;
// 
//   const callback = (error, results, fields) => {
//     if (error) {
//       console.error("Error createNewUser:", error);
//       res.status(500).json(error);
//     } else {
//       res.locals.id = results.insertId;
//       next();
//     }
//   };
//   userModel.newUser(data, callback);
// };

// module.exports.displayNewUser = (req, res, next) => { // Endpoint 1
//   const data = {
//     id: res.locals.id, // from previous middleware
//   };
// 
//   const callback = (error, results, fields) => {
//     if (error) {
//       console.error("Error displayNewUser:", error);
//       res.status(500).json(error);
//     } else if (results.length == 0) {
//       res.status(404).json({
//         message: "User not found",
//       });
//     } else {
//       res.status(201).json({
//         message: "User created successfully",
//         user: results[0],
//       }); // Note question output expected shown without square brackets
//     }
//   };
//   userModel.selectById(data, callback);
// };

// Read all users - GET /api/users
module.exports.readAllUser = (req, res, next) => {
  const callback = (error, results, fields) => {
    if (error) {
      console.error("Error readAllUser:", error);
      res.status(500).json(error);
    } else {
      res.status(200).json(results);
    }
  };
  userModel.selectAll(callback);
};

// Read user by user_id - GET /api/users/{user_id} aka /api/users/:user_id
module.exports.readUserByUserId = (req, res, next) => {
  const data = {
    id: req.params.user_id, 
  };

  const callback = (error, results, fields) => {
    if (error) {
      console.error("Error readUserByUserId:", error);
      res.status(500).json(error);
    } else if (results.length == 0) {
      res.status(404).json({
        message: "User not found",
      });
    } else {
      res.status(200).json(results[0]); 
    }
  };
  userModel.selectById(data, callback);
};

// Update user details by user_id - PUT /api/users/{user_id} aka /api/users/:user_id
// EP4: username must be unique EXCEPT allow same username for the same user_id
module.exports.checkUsernameAvailableForUpdateMiddleware = (req, res, next) => {
  const { username } = req.body;
  const userId = req.params.user_id;

  if (!username) {
    res.status(400).json({message: "Username is missing, please try again."});
    return;
  }

  const data = { username };

  const callback = (error, results, fields) => {
    if (error) {
      console.error("Error checking username for update:", error);
      res.status(500).json(error);
    } else if (results.length > 0 && results[0].user_id != userId) {
      // another user already has this username -> 409 
      res.status(409).json({
        message: "Username is already associated with another user.",
      });
    } else {
      // either no one has this username OR it's the same user -> allow update
      res.locals.updateUserData = {
        id: userId,
        username,
        // points removed from update
      };
      next();
    }
  };

  userModel.selectByUsername(data, callback);
};

module.exports.checkUserExistsMiddleware = (req, res, next) => {
  const data = res.locals.updateUserData; // { id, username, points }

  // Check if user exists before updating
  const callback = (error, results, fields) => {
    if (error) {
      console.error("Error processUserUpdateMiddleware:", error);
      return res.status(500).json(error);
    }
    if (results.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    res.locals.existingUser = results[0]; // Store existing user for response construction
    next();
  };

  userModel.selectById(data, callback);
};

module.exports.updateUserByUserId = (req, res, next) => {
  const data = res.locals.updateUserData; 

  const callback = (error, results, fields) => {
    if (error) {
      console.error("Error updateUserByUserId:", error);
      res.status(500).json(error);
    } else {
      // Construct response using existing ID and new data, avoiding a second selectById call
      const responseData = {
          user_id: res.locals.existingUser.user_id,
          username: data.username,
          points: res.locals.existingUser.points // Return existing points, not new ones
      };
      res.status(200).json(responseData);
    }
  };

  userModel.updateById(data, callback);
};

// Endpoint 23 middleware: validate leaderboard query (limit optional)
module.exports.validateLeaderboardQueryMiddleware = (req, res, next) => {
  let limit = 10; // default

  if (req.query.limit !== undefined) {
    const parsed = parseInt(req.query.limit, 10);
    if (Number.isNaN(parsed) || parsed <= 0 || parsed > 50) {
      return res.status(400).json({ message: "limit must be an integer between 1 and 50" });
    }
    limit = parsed;
  }

  res.locals.leaderboardLimit = limit;
  next();
};

// Endpoint 23: GET /api/users/leaderboard
module.exports.getLeaderboard = (req, res, next) => {
  const data = { limit: res.locals.leaderboardLimit };

  const callback = (error, results, fields) => {
    if (error) {
      console.error("Error getLeaderboard:", error);
      return res.status(500).json(error);
    }

    const leaderboard = results.map((row, index) => ({
      rank: index + 1,
      user_id: row.user_id,
      username: row.username,
      points: row.points,
    }));

    return res.status(200).json({
      limit: data.limit,
      leaderboard,
    });
  };

  userModel.selectLeaderboard(data, callback);
};

// Endpoint 22 middleware: validate :user_id param
module.exports.validateUserIdParamMiddleware = (req, res, next) => {
  const userId = parseInt(req.params.user_id, 10);

  if (Number.isNaN(userId) || userId <= 0) {
    return res.status(400).json({ message: "user_id must be a positive integer" });
  }

  res.locals.user_id = userId;
  next();
};

// Endpoint 22: GET /api/users/:user_id/stats
// 1. Get user economy
module.exports.getUserEconomyMiddleware = (req, res, next) => {
  const userId = res.locals.user_id;

  const callback = (error, results) => {
    if (error) return res.status(500).json(error);
    if (results.length === 0) return res.status(404).json({ message: "User not found" });

    res.locals.userEconomy = results[0]; // { user_id, username, points, stardust, ore }
    next();
  };

  userModel.selectEconomyById({ id: userId }, callback);
};

// 2. Count completions
module.exports.getCompletionsCountMiddleware = (req, res, next) => {
  const userId = res.locals.user_id;

  const callback = (error, results) => {
    if (error) return res.status(500).json(error);
    
    // Initialize stats object if not exists
    if (!res.locals.stats) res.locals.stats = {};
    
    res.locals.stats.completions = results[0].completions_count;
    next();
  };

  userCompletionModel.countByUserId({ user_id: userId }, callback);
};

// 3. Count unlocked planets
module.exports.getUnlockedPlanetsCountMiddleware = (req, res, next) => {
  const userId = res.locals.user_id;

  const callback = (error, results) => {
    if (error) return res.status(500).json(error);
    
    res.locals.stats.unlocked_planets = results[0].unlocked_planets_count;
    next();
  };

  planetModel.countUnlockedPlanetsByUserId({ user_id: userId }, callback);
};

// 4. Count colonies built
module.exports.getColoniesCountMiddleware = (req, res, next) => {
  const userId = res.locals.user_id;

  const callback = (error, results) => {
    if (error) return res.status(500).json(error);
    
    res.locals.stats.colonies_built = results[0].colonies_built_count;
    next();
  };

  planetModel.countColoniesByUserId({ user_id: userId }, callback);
};

// 5. Count badges earned
module.exports.getBadgesCountMiddleware = (req, res, next) => {
  const userId = res.locals.user_id;

  const callback = (error, results) => {
    if (error) return res.status(500).json(error);
    
    res.locals.stats.badges_earned = results[0].badges_earned_count;
    next();
  };

  badgeModel.countByUserId({ user_id: userId }, callback);
};

// Endpoint 22: GET /users/:user_id/stats - Final assembly
module.exports.getUserStats = (req, res, next) => {
  const user = res.locals.userEconomy;
  const stats = res.locals.stats;

  res.status(200).json({
    user_id: user.user_id,
    username: user.username,
    usable_points: user.points,
    resources: {
      stardust: user.stardust,
      ore: user.ore,
    },
    stats: {
      completions: stats.completions,
      unlocked_planets: stats.unlocked_planets,
      colonies_built: stats.colonies_built,
      badges_earned: stats.badges_earned,
    },
    created_at: user.created_at,
  });
};

// Endpoint 28: Self-delete user 
// DELETE /api/users/:user_id
// Ownership check ensures user_id matches logged in user.
// Flow: 400 invalid :user_id -> 403 mismatch -> 404 not found -> 204 deleted

module.exports.checkUserExistsByIdMiddleware = (req, res, next) => {
  const userId = res.locals.user_id;

  const callback = (error, results) => {
    if (error) {
      console.error("Error checkUserExistsByIdMiddleware:", error);
      return res.status(500).json(error);
    }
    if (results.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }
    next();
  };

  userModel.selectById({ id: userId }, callback);
};

module.exports.deleteUserSelf = (req, res, next) => {
  const userId = res.locals.user_id;

  const callback = (error, results) => {
    if (error) return res.status(500).json(error);

    // If somehow nothing deleted, treat as 404 
    if (results.affectedRows === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(204).send();
  };

  // user exists check done in previous middleware
  userModel.deleteById({ id: userId }, callback);
};

// Endpoint 33 - GET /api/users/:user_id/total-points
module.exports.readUserTotalPoints = (req, res, next) => {
    const data = { user_id: req.params.user_id };

    const callback = (error, results) => {
        if (error) {
            console.error("Error readUserTotalPoints:", error);
            return res.status(500).json(error);
        }
        if (results.length === 0) {
            return res.status(404).json({ message: "User not found" });
        }
        return res.status(200).json(results[0]);
    };

    userModel.selectTotalPointsByUserId(data, callback);
};

