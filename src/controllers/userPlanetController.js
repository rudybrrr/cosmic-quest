const planetModel = require("../models/planetModel.js");
const userModel = require("../models/userModel.js");
const badgeModel = require("../models/badgeModel.js");

// SHARED Middleware: check user exists -> used by EP13, EP14, EP27
module.exports.checkUserExistMiddleware = (req, res, next) => {
  const data = { id: req.params.user_id };

  const callback = (error, results, fields) => {
    if (error) res.status(500).json(error);
    else if (results.length === 0)
      res.status(404).json({ message: "User not found" });
    else {
      req.user = results[0]; // { user_id, username, points }
      next();
    }
  };

  userModel.selectById(data, callback);
};

// Endpoint 13 - GET /users/:user_id/planets
module.exports.getUnlockedPlanetsByUserId = (req, res, next) => {
  const data = { user_id: req.params.user_id };

  const callback = (error, results, fields) => {
    if (error) res.status(500).json(error);
    else res.status(200).json(results);
  };

  planetModel.selectUnlockedPlanetsByUserId(data, callback);
};

// Middleware: 409 if already unlocked
module.exports.checkPlanetNotUnlockedMiddleware = (req, res, next) => {
  const data = { user_id: req.params.user_id, planet_id: req.params.planet_id };

  const callback = (error, results, fields) => {
    if (error) res.status(500).json(error);
    else if (results.length > 0)
      res.status(409).json({ message: "Planet already unlocked" });
    else next();
  };

  planetModel.selectUserPlanetUnlock(data, callback);
};

// Middleware: 400 if insufficient points (fast fail)
module.exports.checkSufficientPointsMiddleware = (req, res, next) => {
  const userPoints = req.user.points;
  const unlockCost = req.planet.unlock_cost;

  if (userPoints < unlockCost) {
    res.status(400).json({
      message: "Insufficient points to unlock this planet.",
      current_points: userPoints,
      unlock_cost: unlockCost,
    });
  } else next();
};

// Endpoint 14 - POST /users/:user_id/planets/:planet_id/unlock

// 1. Insert Unlock Record
module.exports.unlockPlanetMiddleware = (req, res, next) => {
  const unlockData = {
    user_id: req.params.user_id,
    planet_id: req.params.planet_id,
  };

  const callback = (error, results) => {
    if (error && error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Planet already unlocked" });
    }
    if (error) return res.status(500).json(error);

    // Store insert info for potential rollback
    res.locals.unlockInsertId = results.insertId;
    next();
  };

  planetModel.insertUserPlanetUnlock(unlockData, callback);
};

// 2. Deduct Points (with Rollback)
module.exports.deductPointsOrRollbackMiddleware = (req, res, next) => {
  const deductData = {
    user_id: req.params.user_id,
    points: req.planet.unlock_cost,
  };

  const callback = (err, results) => {
    if (err) return res.status(500).json(err);

    // affectedRows === 0 => insufficient points
    if (results.affectedRows === 0) {
      // Rollback: delete the unlock record we just inserted
      const rollbackData = {
        user_id: req.params.user_id,
        planet_id: req.params.planet_id,
      };

      const rollbackCallback = (errRollback) => {
        if (errRollback) {
           console.error("Rollback failed:", errRollback); 
           return res.status(500).json(errRollback);
        }
        
        return res.status(400).json({
          message: "Insufficient points to unlock this planet.",
          current_points: req.user.points,
          unlock_cost: req.planet.unlock_cost,
        });
      };

      return planetModel.deleteUserPlanetUnlock(rollbackData, rollbackCallback);
    }

    next();
  };

  userModel.deductPointsIfEnoughByUserId(deductData, callback);
};

// 3. Fetch Updated Stats
module.exports.returnUnlockStatsMiddleware = (req, res, next) => {
  const selectData = { id: req.params.user_id };

  const callback = (err, results) => {
    if (err) return res.status(500).json(err);

    res.locals.payload = {
      message: "Planet unlocked successfully",
      user_id: parseInt(req.params.user_id),
      planet_id: parseInt(req.params.planet_id),
      planet_name: req.planet.name,
      points_spent: req.planet.unlock_cost,
      points_remaining: results[0].points,
    };
    next();
  };

  userModel.selectById(selectData, callback);
};

// 4. Award Badge
module.exports.awardPlanetBadgeMiddleware = (req, res, next) => {
  const countData = { user_id: req.params.user_id };

  const callbackCount = (err, rows) => {
    if (!err && rows.length > 0 && rows[0].unlocked_planets_count === 1) {
      const badgeData = { user_id: req.params.user_id, code: "FIRST_PLANET_UNLOCK" };
      
      const callbackAward = (errBadge) => {
        if (errBadge) console.error("Badge award error FIRST_PLANET_UNLOCK:", errBadge);
        next();
      };
      
      return badgeModel.awardBadgeByCode(badgeData, callbackAward);
    }
    next();
  };

  planetModel.countUnlockedPlanetsByUserId(countData, callbackCount);
};

// 5. Send Response
module.exports.sendUnlockResponse = (req, res, next) => {
  return res.status(201).json(res.locals.payload);
};

// =====================================
// Endpoints 24-25: Colonies (UserPlanet)
// =====================================

// Simple, explainable costs (adjust later if you want)
const COLONY_BUILD_COST = { stardust: 5, ore: 2 };
const COLONY_UPGRADE_COST = { stardust: 3, ore: 2 };
const COLONY_MAX_LEVEL = 5;

// SHARED Middleware: load user economy fields (role/resources) -> used by EP24, EP25
module.exports.checkUserEconomyExistMiddleware = (req, res, next) => {
  const data = { id: req.params.user_id };

  const callback = (error, results) => {
    if (error) return res.status(500).json(error);
    if (results.length === 0) return res.status(404).json({ message: "User not found" });

    req.userEconomy = results[0]; // { user_id, username, points, role, stardust, ore }
    next();
  };

  userModel.selectEconomyById(data, callback);
};

// SHARED Middleware: check planet unlocked for this user, and store userPlanet row  -> used by EP24, EP25
module.exports.checkPlanetUnlockedByUserMiddleware = (req, res, next) => {
  const data = { user_id: req.params.user_id, planet_id: req.params.planet_id };

  const callback = (error, results) => {
    if (error) return res.status(500).json(error);
    if (results.length === 0) {
      return res.status(404).json({ message: "Planet not unlocked for this user" });
    }

    req.userPlanet = results[0];
    next();
  };

  planetModel.selectUserPlanetByUserAndPlanet(data, callback);
};

// Middleware: 409 if colony already exists
module.exports.checkColonyNotBuiltMiddleware = (req, res, next) => {
  if (req.userPlanet.colony_level && req.userPlanet.colony_level > 0) {
    return res.status(409).json({ message: "Colony already exists on this planet" });
  }
  next();
};

// Middleware: 404/409 if colony not built yet (for upgrades)
module.exports.checkColonyBuiltMiddleware = (req, res, next) => {
  if (!req.userPlanet.colony_level || req.userPlanet.colony_level <= 0) {
    return res.status(404).json({ message: "Colony not built on this planet yet" });
  }
  next();
};

// Endpoint 24 body validation
module.exports.validateBuildColonyBodyMiddleware = (req, res, next) => {
  const { colony_name } = req.body || {};

  if (!colony_name || typeof colony_name !== "string" || colony_name.trim().length === 0) {
    return res.status(400).json({ message: "colony_name is required" });
  }

  if (colony_name.length > 100) {
    return res.status(400).json({ message: "colony_name must be 100 characters or less" });
  }

  req.colony_name = colony_name.trim();
  next();
};

// Endpoint 24: deduct resources first (no transaction -> rollback later if needed)
module.exports.deductBuildColonyResourcesMiddleware = (req, res, next) => {
  const data = {
    user_id: req.params.user_id,
    stardust_cost: COLONY_BUILD_COST.stardust,
    ore_cost: COLONY_BUILD_COST.ore,
  };

  const callback = (error, results) => {
    if (error) return res.status(500).json(error);

    if (results.affectedRows === 0) {
      // not enough resources
      return res.status(400).json({
        message: "Insufficient resources to build colony",
        required: COLONY_BUILD_COST,
        current: {
          stardust: req.userEconomy.stardust,
          ore: req.userEconomy.ore,
        },
      });
    }

    // store cost for rollback if build fails
    req.resourceDeducted = { stardust: COLONY_BUILD_COST.stardust, ore: COLONY_BUILD_COST.ore };
    next();
  };

  userModel.deductResourcesIfEnoughByUserId(data, callback);
};

// Endpoint 24: build colony

// 1. Build Colony (with Rollback)
module.exports.buildColonyOrRollbackMiddleware = (req, res, next) => {
  const data = {
    user_id: req.params.user_id,
    planet_id: req.params.planet_id,
    colony_name: req.colony_name,
  };

  const callback = (error, results) => {
    if (error) {
      // rollback resources
      const rollback = {
        user_id: req.params.user_id,
        stardust: req.resourceDeducted.stardust,
        ore: req.resourceDeducted.ore,
      };
      
      const rollbackCallback = (err2) => {
        if (err2) return res.status(500).json(err2);
        return res.status(500).json(error);
      };

      return userModel.addResourcesByUserId(rollback, rollbackCallback);
    }
    next();
  };

  planetModel.buildColonyByUserAndPlanet(data, callback);
};

// 2. Get Built Colony Info
module.exports.getBuiltColonyMiddleware = (req, res, next) => {
  const data = { user_id: req.params.user_id, planet_id: req.params.planet_id };

  const callback = (err, rows) => {
    if (err) return res.status(500).json(err);
    res.locals.builtColony = rows[0];
    next();
  };

  planetModel.selectUserPlanetByUserAndPlanet(data, callback);
};

// 3. Get User Economy (Post-Build) & Construct Payload
module.exports.getPostBuildEconomyMiddleware = (req, res, next) => {
  const data = { id: req.params.user_id };

  const callback = (err, rows) => {
    if (err) return res.status(500).json(err);
    
    res.locals.payload = {
      message: "Colony built successfully",
      user_id: parseInt(req.params.user_id),
      planet_id: parseInt(req.params.planet_id),
      planet_name: req.planet.name,
      colony: res.locals.builtColony,
      build_cost: COLONY_BUILD_COST,
      resources_remaining: {
        stardust: rows[0].stardust,
        ore: rows[0].ore,
      },
    };
    next();
  };

  userModel.selectEconomyById(data, callback);
};

// 4. Award Badge
module.exports.awardColonyBadgeMiddleware = (req, res, next) => {
  const data = { user_id: req.params.user_id };

  const callbackCount = (err, rows) => {
    if (!err && rows.length > 0 && rows[0].colonies_built_count === 1) {
      const badgeCallback = (err6) => {
        if (err6) console.error("Badge award error FIRST_COLONY_BUILT:", err6);
        next();
      };
      
      return badgeModel.awardBadgeByCode(
        { user_id: req.params.user_id, code: "FIRST_COLONY_BUILT" },
        badgeCallback
      );
    }
    next();
  };

  planetModel.countColoniesByUserId(data, callbackCount);
};

// 5. Send Response
module.exports.sendColonyResponse = (req, res, next) => {
  return res.status(201).json(res.locals.payload);
};

// Endpoint 25 body validation (rename and/or upgrade)
module.exports.validateUpgradeColonyBodyMiddleware = (req, res, next) => {
  const { colony_name, upgrade } = req.body || {};

  const wantsRename = colony_name !== undefined;
  const wantsUpgrade = upgrade === true;

  if (!wantsRename && !wantsUpgrade) {
    return res.status(400).json({ message: "Provide colony_name and/or upgrade=true" });
  }

  if (wantsRename) {
    if (typeof colony_name !== "string" || colony_name.trim().length === 0) {
      return res.status(400).json({ message: "colony_name must be a non-empty string" });
    }
    if (colony_name.length > 100) {
      return res.status(400).json({ message: "colony_name must be 100 characters or less" });
    }
    req.new_colony_name = colony_name.trim();
  } else {
    req.new_colony_name = req.userPlanet.colony_name;
  }

  req.wantsUpgrade = wantsUpgrade;
  next();
};

// Endpoint 25: upgrade/rename colony

// 1. Deduct Resources (Conditional)
module.exports.deductUpgradeResourcesOrNextMiddleware = (req, res, next) => {
  if (!req.wantsUpgrade) return next();

  const data = {
    user_id: req.params.user_id,
    stardust_cost: COLONY_UPGRADE_COST.stardust,
    ore_cost: COLONY_UPGRADE_COST.ore,
  };

  const callback = (err, results) => {
    if (err) return res.status(500).json(err);

    if (results.affectedRows === 0) {
      return res.status(400).json({
        message: "Insufficient resources to upgrade colony",
        required: COLONY_UPGRADE_COST,
        current: {
          stardust: req.userEconomy.stardust,
          ore: req.userEconomy.ore,
        },
      });
    }

    // Mark that we deducted resources, so next step knows to rollback if it fails
    req.resourceDeducted = { stardust: COLONY_UPGRADE_COST.stardust, ore: COLONY_UPGRADE_COST.ore };
    next();
  };

  userModel.deductResourcesIfEnoughByUserId(data, callback);
};

// 2. Update Colony (Rename/Upgrade) with Rollback
module.exports.updateColonyOrRollbackMiddleware = (req, res, next) => {
  const currentLevel = req.userPlanet.colony_level;
  const newLevel = req.wantsUpgrade ? currentLevel + 1 : currentLevel;
  
  // Check max level (again, just in case)
  if (req.wantsUpgrade && currentLevel >= COLONY_MAX_LEVEL) {
    if (req.resourceDeducted) {
        const refundCallback = () => res.status(409).json({ message: `Colony already at max level (${COLONY_MAX_LEVEL})` });
        return userModel.addResourcesByUserId({ ...req.resourceDeducted, user_id: req.params.user_id }, refundCallback);
    }
    return res.status(409).json({ message: `Colony already at max level (${COLONY_MAX_LEVEL})` });
  }

  const data = {
    user_id: req.params.user_id,
    planet_id: req.params.planet_id,
    colony_level: newLevel,
    colony_name: req.new_colony_name,
  };

  const callback = (err) => {
    if (err) {
      // If we deducted resources, we MUST rollback
      if (req.resourceDeducted) {
        const rollback = {
          user_id: req.params.user_id,
          stardust: req.resourceDeducted.stardust,
          ore: req.resourceDeducted.ore,
        };
        const rollbackCallback = (err2) => {
            if (err2) return res.status(500).json(err2);
            return res.status(500).json(err);
        };
        return userModel.addResourcesByUserId(rollback, rollbackCallback);
      }
      return res.status(500).json(err);
    }
    
    // Pass info to next middlewares
    req.upgradeApplied = req.wantsUpgrade;
    req.newLevel = newLevel;
    next();
  };

  planetModel.updateColonyByUserAndPlanet(data, callback);
};

// 3. Get Upgraded Colony Info
module.exports.getUpgradedColonyMiddleware = (req, res, next) => {
  const data = { user_id: req.params.user_id, planet_id: req.params.planet_id };

  const callback = (err, rows) => {
    if (err) return res.status(500).json(err);
    res.locals.upgradedColony = rows[0];
    next();
  };

  planetModel.selectUserPlanetByUserAndPlanet(data, callback);
};

// 4. Get User Economy & Construct Payload
module.exports.getPostUpgradeEconomyMiddleware = (req, res, next) => {
  const data = { id: req.params.user_id };

  const callback = (err, rows) => {
    if (err) return res.status(500).json(err);

    res.locals.payload = {
      message: "Colony updated successfully",
      user_id: parseInt(req.params.user_id),
      planet_id: parseInt(req.params.planet_id),
      planet_name: req.planet.name,
      colony: res.locals.upgradedColony,
      upgrade_applied: req.upgradeApplied,
      upgrade_cost: req.upgradeApplied ? COLONY_UPGRADE_COST : { stardust: 0, ore: 0 },
      resources_remaining: {
        stardust: rows[0].stardust,
        ore: rows[0].ore,
      },
    };
    next();
  };

  userModel.selectEconomyById(data, callback);
};

// 5. Award Badge
module.exports.awardUpgradeBadgeMiddleware = (req, res, next) => {
  // award COLONY_LEVEL_2 only when upgrade applied and newLevel becomes 2
  if (req.upgradeApplied && req.newLevel === 2) {
      const badgeCallback = (err) => {
          if (err) console.error("Badge award error COLONY_LEVEL_2:", err);
          next();
      };
      
      return badgeModel.awardBadgeByCode(
          { user_id: req.params.user_id, code: "COLONY_LEVEL_2" },
          badgeCallback
      );
  }
  next();
};

// 6. Send Response
module.exports.sendUpgradeResponse = (req, res, next) => {
  return res.status(200).json(res.locals.payload);
};

// Endpoint 32 - GET /api/users/:user_id/planets/:planet_id
module.exports.getUserPlanetStatus = (req, res, next) => {
  const data = { user_id: req.params.user_id, planet_id: req.params.planet_id };

  const callback = (error, results) => {
    if (error) return res.status(500).json(error);
    if (results.length === 0) {
      return res.status(404).json({ message: "Not unlocked" });
    }
    return res.status(200).json(results[0]);
  };

  planetModel.selectUserPlanetByUserAndPlanet(data, callback);
};


