const pool = require("../services/db");

// Endpoint 26: GET /badges
module.exports.selectAll = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT badge_id, code, name, description
    FROM Badge
    ORDER BY badge_id ASC;
  `;
  const VALUES = [];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// Endpoint 27: GET /users/:user_id/badges
module.exports.selectByUserId = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT
      b.badge_id,
      b.code,
      b.name,
      b.description,
      ub.earned_at
    FROM UserBadge ub
    JOIN Badge b ON ub.badge_id = b.badge_id
    WHERE ub.user_id = ?
    ORDER BY ub.earned_at DESC;
  `;
  const VALUES = [data.user_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// Endpoint 22 helper: count badges earned by user
module.exports.countByUserId = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT COUNT(*) AS badges_earned_count
    FROM UserBadge
    WHERE user_id = ?;
  `;
  const VALUES = [data.user_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// Helper: award a badge to a user by badge code (idempotent)
module.exports.awardBadgeByCode = (data, callback) => {
  const SQLSTATEMENT = `
    INSERT IGNORE INTO UserBadge (user_id, badge_id)
    SELECT ?, b.badge_id
    FROM Badge b
    WHERE b.code = ?;
  `;
  const VALUES = [data.user_id, data.code];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

