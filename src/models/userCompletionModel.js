const pool = require("../services/db");

// DELETE /challenges/{challenge_id} - Endpoint 7 - Deleting any user completions associated with delete challenge
module.exports.deleteByChallengeId = (data, callback) => {
  const SQLSTATEMENT = `
    DELETE FROM UserCompletion
    WHERE challenge_id = ?;
  `;
  const VALUES = [data.id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// POST /challenges/{challenge_id}/
module.exports.createCompletion = (data, callback) => {
  const SQLSTATEMENT = `
    INSERT INTO UserCompletion (user_id, challenge_id, details)
    VALUES (?, ?, ?);
  `;
  const VALUES = [data.user_id, data.challenge_id, data.details];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// GET /challenges/{challenge_id}/ - Endpoint 10
module.exports.selectByChallengeId = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT user_id, details
    FROM UserCompletion
    WHERE challenge_id = ?;
  `;
  const VALUES = [data.id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// Endpoint 19 helper: select completion by completion_id
module.exports.selectByCompletionId = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT completion_id, user_id, challenge_id, details, completed_at
    FROM UserCompletion
    WHERE completion_id = ?;
  `;
  const VALUES = [data.completion_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// Endpoint 18: select completions by filters (user_id and/or challenge_id)
module.exports.selectByFilters = (data, callback) => {
  let SQLSTATEMENT = `
    SELECT 
      UserCompletion.completion_id, 
      UserCompletion.user_id, 
      UserCompletion.challenge_id, 
      UserCompletion.details, 
      UserCompletion.completed_at,
      WellnessChallenge.description AS challenge_title,
      UserCompletion.details AS notes
    FROM UserCompletion
    INNER JOIN WellnessChallenge ON UserCompletion.challenge_id = WellnessChallenge.challenge_id
  `;
  const VALUES = [];
  const conditions = [];

  if (data.user_id !== undefined) {
    conditions.push("UserCompletion.user_id = ?");
    VALUES.push(data.user_id);
  }

  if (data.challenge_id !== undefined) {
    conditions.push("UserCompletion.challenge_id = ?");
    VALUES.push(data.challenge_id);
  }

  if (conditions.length > 0) {
    SQLSTATEMENT += " WHERE " + conditions.join(" AND ");
  }

  SQLSTATEMENT += " ORDER BY completed_at DESC;";

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// Endpoint 20: update completion details by completion_id
module.exports.updateDetailsByCompletionId = (data, callback) => {
  const SQLSTATEMENT = `
    UPDATE UserCompletion
    SET details = ?
    WHERE completion_id = ?;
  `;
  const VALUES = [data.details, data.completion_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// Endpoint 21: delete completion by completion_id
module.exports.deleteByCompletionId = (data, callback) => {
  const SQLSTATEMENT = `
    DELETE FROM UserCompletion
    WHERE completion_id = ?;
  `;
  const VALUES = [data.completion_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// Endpoint 9 & 22 helper: count completions by user (for FIRST_COMPLETION badge)
module.exports.countByUserId = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT COUNT(*) AS completions_count
    FROM UserCompletion
    WHERE user_id = ?;
  `;
  const VALUES = [data.user_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};
