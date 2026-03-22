const pool = require("../services/db");

// module.exports.anySuitableFunctionName = (callback) => { // Endpoint number

// }

// POST /challenge - Endpoint 5
module.exports.insertChallenge = (data, callback) => {
  const SQLSTATEMENT = `
    INSERT INTO WellnessChallenge (creator_id, description, points)
    VALUES (?, ?, ?);
    `;
  const VALUES = [data.creator_id, data.description, data.points];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// GET /challenges - Endpoint 6

module.exports.selectAll = (callback) => {
  const SQLSTATEMENT = `
    SELECT wc.*, MAX(cp.planet_id) as planet_id 
    FROM WellnessChallenge wc
    LEFT JOIN ChallengePlanet cp ON wc.challenge_id = cp.challenge_id
    GROUP BY wc.challenge_id;
    `;

  pool.query(SQLSTATEMENT, callback);
};

// DELETE /challenges - Endpoint 7
module.exports.deleteById = (data, callback) => {
  const SQLSTATEMENT = `
    DELETE FROM WellnessChallenge 
    WHERE challenge_id = ?;
    `;
  const VALUES = [data.id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// PUT /challenges/{challenge_id} - Endpoint 8
module.exports.getById = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT wc.*, MAX(cp.planet_id) as planet_id
    FROM WellnessChallenge wc
    LEFT JOIN ChallengePlanet cp ON wc.challenge_id = cp.challenge_id
    WHERE wc.challenge_id = ?
    GROUP BY wc.challenge_id;
  `;
  const VALUES = [data.id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

module.exports.updateById = (data, callback) => {
  const SQLSTATEMENT = `
    UPDATE WellnessChallenge
    SET description = ?, points = ?
    WHERE challenge_id = ?;
  `;
  const VALUES = [data.description, data.points, data.id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

