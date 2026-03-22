const pool = require("../services/db");

// Endpoint 15 helper: check if ChallengePlanet link already exists
module.exports.selectLink = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT challenge_id, planet_id
    FROM ChallengePlanet
    WHERE challenge_id = ? AND planet_id = ?;
  `;
  const VALUES = [data.challenge_id, data.planet_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// Endpoint 15: create ChallengePlanet link
module.exports.insertLink = (data, callback) => {
  const SQLSTATEMENT = `
    INSERT INTO ChallengePlanet (challenge_id, planet_id)
    VALUES (?, ?);
  `;
  const VALUES = [data.challenge_id, data.planet_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// Remove existing links before (to enforce 1-to-1 or support update)
module.exports.deleteByChallengeId = (data, callback) => {
  const SQLSTATEMENT = `
    DELETE FROM ChallengePlanet
    WHERE challenge_id = ?;
  `;
  const VALUES = [data.challenge_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

