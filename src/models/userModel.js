const pool = require("../services/db");

// Create new user - POST /users
module.exports.selectByUsername = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT
      user_id,
      username,
      points
    FROM User
    WHERE username = ?;
  `;
  const VALUES = [data.username];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// module.exports.newUser = (data, callback) => { 
//     const SQLSTATEMENT = `
//         INSERT INTO User (username)
//         VALUES (?); 
//     `; 
//     const VALUES = [data.username]; 
//     pool.query(SQLSTATEMENT, VALUES, callback);
// }; 

module.exports.selectById = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT
        user_id, 
        username, 
        points
    FROM User
    WHERE user_id = ?;
    `;
  const VALUES = [data.id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// Read all users - GET /users
module.exports.selectAll = (callback) => { // Basic Ex Task 1
  const SQLSTATEMENT = `
    SELECT 
        user_id, 
        username, 
        points,
        created_at
    FROM User;
    `;

  pool.query(SQLSTATEMENT, callback);
};

// Update user details by user_id - PUT /users/{user_id} aka /users/:user_id
module.exports.updateById = (data, callback) => {
    const SQLSTATEMENT = `
        UPDATE User 
        SET username = ?
        WHERE user_id = ?;
        `;
    const VALUES = [data.username, data.id];

    pool.query(SQLSTATEMENT, VALUES, callback);
};

// POST /challenges/{challenge_id}/ - Endpoint 9
module.exports.addPointsByUserId = (data, callback) => {
  const SQLSTATEMENT = `
    UPDATE User
    SET points = points + ?
    WHERE user_id = ?;
  `;
  const VALUES = [data.points, data.user_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// Endpoint 14 helper: deduct points only if enough points
module.exports.deductPointsIfEnoughByUserId = (data, callback) => {
  const SQLSTATEMENT = `
    UPDATE User
    SET points = points - ?
    WHERE user_id = ? AND points >= ?;
  `;
  const VALUES = [data.points, data.user_id, data.points];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// Endpoint 22 & 24/25 helper: get user's economy fields (does NOT affect endpoints 1-4)
module.exports.selectEconomyById = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT user_id, username, email, points, stardust, ore, created_at
    FROM User
    WHERE user_id = ?;
  `;
  const VALUES = [data.id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// ... (other functions) ...

// Login helper: select user by username OR email (must return password)
// Used by: POST /api/auth/login
module.exports.selectAuthUserByUsernameOrEmail = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT
      user_id,
      username,
      email,
      password,
      role,
      points,
      created_at
    FROM User
    WHERE username = ? OR email = ?
    LIMIT 1;
  `;
  const VALUES = [data.identifier, data.identifier]; // identifier = username OR email

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// Endpoint 24 helper: deduct resources only if enough (atomic check)
module.exports.deductResourcesIfEnoughByUserId = (data, callback) => {
  const SQLSTATEMENT = `
    UPDATE User
    SET stardust = stardust - ?, ore = ore - ?
    WHERE user_id = ?
      AND stardust >= ?
      AND ore >= ?;
  `;
  const VALUES = [
    data.stardust_cost,
    data.ore_cost,
    data.user_id,
    data.stardust_cost,
    data.ore_cost,
  ];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// Rollback helper (no transaction): add resources back if later step fails
// Also used in endpoint 9 to add resources to user (collect resources)
module.exports.addResourcesByUserId = (data, callback) => {
  const SQLSTATEMENT = `
    UPDATE User
    SET stardust = stardust + ?, ore = ore + ?
    WHERE user_id = ?;
  `;
  const VALUES = [data.stardust, data.ore, data.user_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// Endpoint 23: GET /users/leaderboard
module.exports.selectLeaderboard = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT
      u.user_id,
      u.username,
      (u.points + COALESCE(SUM(p.unlock_cost), 0)) AS points
    FROM User u
    LEFT JOIN UserPlanet up
      ON up.user_id = u.user_id
    LEFT JOIN Planet p
      ON p.planet_id = up.planet_id
    GROUP BY u.user_id, u.username, u.points
    ORDER BY points DESC, u.user_id ASC
    LIMIT ?;
  `;
  const VALUES = [data.limit];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// Endpoint 33 helper: Calculate total points (usable + spent) for a single user
module.exports.selectTotalPointsByUserId = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT
      (u.points + COALESCE(SUM(p.unlock_cost), 0)) AS total_points
    FROM User u
    LEFT JOIN UserPlanet up
      ON up.user_id = u.user_id
    LEFT JOIN Planet p
      ON p.planet_id = up.planet_id
    WHERE u.user_id = ?
    GROUP BY u.user_id, u.points;
  `;
  const VALUES = [data.user_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// Endpoint 28: DELETE /users/:user_id (self-delete) - delete user by id
module.exports.deleteById = (data, callback) => {
  const SQLSTATEMENT = `
    DELETE FROM User
    WHERE user_id = ?;
  `;
  const VALUES = [data.id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// ==============
// CA2 Auth Helpers 
// ==============

// Register helper: check if username OR email already exists
// Used by: POST /api/auth/register
module.exports.checkUsernameOrEmailExists = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT user_id, username, email
    FROM User
    WHERE username = ? OR email = ?
    LIMIT 1;
  `;
  const VALUES = [data.username, data.email];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

// Register helper: insert user with email + hashed password
// Used by: POST /api/auth/register
module.exports.insertAuthUser = (data, callback) => {
  const SQLSTATEMENT = `
    INSERT INTO User (username, email, password)
    VALUES (?, ?, ?);
  `;
  const VALUES = [data.username, data.email, data.password];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

