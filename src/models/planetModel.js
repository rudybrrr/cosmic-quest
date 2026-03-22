const pool = require("../services/db");

// Endpoint 11 - GET /planets
module.exports.selectAllPlanets = (callback) => {
  const SQLSTATEMENT = `
    SELECT planet_id, name, unlock_cost, lore
    FROM Planet
    ORDER BY unlock_cost ASC, name ASC;
  `;
  pool.query(SQLSTATEMENT, callback);
};

// Middleware helper: check planet exists
module.exports.selectPlanetById = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT planet_id, name, unlock_cost, lore
    FROM Planet
    WHERE planet_id = ?;
  `;
  const VALUES = [data.planet_id];
  pool.query(SQLSTATEMENT, VALUES, callback);
};

// Endpoint 12 - GET /planets/:planet_id/challenges
module.exports.selectChallengesByPlanetId = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT wc.challenge_id, wc.creator_id, wc.description, wc.points
    FROM ChallengePlanet cp
    INNER JOIN WellnessChallenge wc ON wc.challenge_id = cp.challenge_id
    WHERE cp.planet_id = ?
    ORDER BY wc.challenge_id ASC;
  `;
  const VALUES = [data.planet_id];
  pool.query(SQLSTATEMENT, VALUES, callback);
};

// Endpoint 13 - GET /users/:user_id/planets
module.exports.selectUnlockedPlanetsByUserId = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT p.planet_id, p.name, p.unlock_cost, p.lore, up.unlocked_at, up.colony_level, up.colony_name
    FROM UserPlanet up
    INNER JOIN Planet p ON p.planet_id = up.planet_id
    WHERE up.user_id = ?
    ORDER BY up.unlocked_at DESC;
  `;
  const VALUES = [data.user_id];
  pool.query(SQLSTATEMENT, VALUES, callback);
};

// Middleware helper: check already unlocked
module.exports.selectUserPlanetUnlock = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT user_planet_id
    FROM UserPlanet
    WHERE user_id = ? AND planet_id = ?;
  `;
  const VALUES = [data.user_id, data.planet_id];
  pool.query(SQLSTATEMENT, VALUES, callback);
};

// Endpoint 14 helper: insert unlock record
module.exports.insertUserPlanetUnlock = (data, callback) => {
  const SQLSTATEMENT = `
    INSERT INTO UserPlanet (user_id, planet_id)
    VALUES (?, ?);
  `;
  const VALUES = [data.user_id, data.planet_id];
  pool.query(SQLSTATEMENT, VALUES, callback);
};

// Endpoint 14 helper: undo unlock record if needed
module.exports.deleteUserPlanetUnlock = (data, callback) => {
  const SQLSTATEMENT = `
    DELETE FROM UserPlanet
    WHERE user_id = ? AND planet_id = ?;
  `;
  const VALUES = [data.user_id, data.planet_id];
  pool.query(SQLSTATEMENT, VALUES, callback);
};

// Endpoint 24/25 helper: get UserPlanet row (checks unlocked + colony status)
module.exports.selectUserPlanetByUserAndPlanet = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT
      user_planet_id,
      user_id,
      planet_id,
      unlocked_at,
      colony_level,
      colony_name,
      colony_built_at,
      colony_updated_at
    FROM UserPlanet
    WHERE user_id = ? AND planet_id = ?;
  `;
  const VALUES = [data.user_id, data.planet_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// Endpoint 24: build colony (set level=1 + name + timestamps)
module.exports.buildColonyByUserAndPlanet = (data, callback) => {
  const SQLSTATEMENT = `
    UPDATE UserPlanet
    SET colony_level = 1,
        colony_name = ?,
        colony_built_at = NOW(),
        colony_updated_at = NOW()
    WHERE user_id = ? AND planet_id = ?;
  `;
  const VALUES = [data.colony_name, data.user_id, data.planet_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// Endpoint 25: upgrade and/or rename colony
module.exports.updateColonyByUserAndPlanet = (data, callback) => {
  const SQLSTATEMENT = `
    UPDATE UserPlanet
    SET
      colony_level = ?,
      colony_name = ?,
      colony_updated_at = NOW()
    WHERE user_id = ? AND planet_id = ?;
  `;
  const VALUES = [data.colony_level, data.colony_name, data.user_id, data.planet_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// Endpoint 14 & 22 helper: count unlocked planets by user
module.exports.countUnlockedPlanetsByUserId = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT COUNT(*) AS unlocked_planets_count
    FROM UserPlanet
    WHERE user_id = ?;
  `;
  const VALUES = [data.user_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// Endpoint 24 & 22 helper: count colonies built by user (colony_level > 0) (for FIRST_COLONY_BUILT badge)
module.exports.countColoniesByUserId = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT COUNT(*) AS colonies_built_count
    FROM UserPlanet
    WHERE user_id = ? AND colony_level > 0;
  `;
  const VALUES = [data.user_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

