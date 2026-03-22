const pool = require("../services/db");

const bcrypt = require("bcrypt");
const saltRounds = 10;

const callback = (error, results, fields) => {
  if (error) {
    console.error("Error creating tables:", error);
  } else {
    console.log("Tables created successfully");
  }
  process.exit();
};

// Drop tables with foreign keys first
// Do not drop tables with primary keys because the other tables might reference them
// Create tables in order of dependencies meaning those with tables referencing them first (User first as other tables reference User, then create WellnessChallenge, then UserCompletion)
// Insert data into tables follow the create table order
bcrypt.hash("1234", saltRounds, (error, hash) => {
  if (error) {
    console.error("Error hashing password:", error);
    return process.exit(1);
  } else {
    console.log("Hashed password generated.");

    const SQLSTATEMENT = `
-- Drop tables with any foreign keys first
DROP TABLE IF EXISTS UserBadge;
DROP TABLE IF EXISTS Badge;
DROP TABLE IF EXISTS UserCompletion;
DROP TABLE IF EXISTS ChallengePlanet;
DROP TABLE IF EXISTS UserPlanet;
DROP TABLE IF EXISTS WellnessChallenge;
DROP TABLE IF EXISTS Planet;
DROP TABLE IF EXISTS User;

-- =========================
-- Default tables (REQUIRED BY CA1 BRIEF)
-- =========================
CREATE TABLE User (
  user_id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(255) NOT NULL UNIQUE,
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  points INT NOT NULL DEFAULT 0,

  -- Gamification + simple role-based access (for MAYBE later security stuff)
  role VARCHAR(20) NOT NULL DEFAULT 'user',  -- 'user' | 'admin' (can be used in CA2 with real authentication, admin might not be implemented in CA2, just an idea for now)
  stardust INT NOT NULL DEFAULT 0,
  ore INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- SAMPLE DATA (5 users)
-- 1) Advanced user (lots of points + progress)
-- 2) Mid user (some points + progress)
-- 3) Beginner user (almost nothing)
-- 4) Normal user (low points so leaderboard testing is easy)
-- 5) Power user (lots of points + progress)
INSERT INTO User (username, email, password, points, role, stardust, ore) VALUES
  ('Ethan', 'ethan@example.com', '${hash}', 250, 'user', 40, 25),
  ('Chester', 'chester@example.com', '${hash}', 35, 'user', 6, 3),
  ('Joshua', 'joshua@example.com', '${hash}', 0, 'user', 0, 0),
  ('Matthew', 'matthew@example.com', '${hash}', 5, 'user', 0, 0), 
  ('Nova', 'nova@example.com', '${hash}', 1000, 'user', 100, 100);

CREATE TABLE WellnessChallenge (
  challenge_id INT AUTO_INCREMENT PRIMARY KEY,
  creator_id INT NOT NULL,
  description TEXT NOT NULL,
  points INT NOT NULL,
  CONSTRAINT rel_wc_creator
    FOREIGN KEY (creator_id) REFERENCES User(user_id)
    ON DELETE CASCADE
);

INSERT INTO WellnessChallenge (creator_id, description, points) VALUES
  (1, 'Sleep like a boss - Get 7+ hours of sleep', 10),
  (1, 'Stairs over elevator? Respect. - Take the stairs today', 20),
  (2, 'Digital detox (mini edition) - No phone for 1 hour', 10),
  (2, 'Touch grass IRL - Take a 15-minute walk outside', 10),
  (2, 'IRL > DMs - Talk to a friend face-to-face', 20),
  (3, 'Declutter your chaos - Clean your desk or room', 20),
  (3, 'Help a homie - Assist someone without being asked', 20);

CREATE TABLE UserCompletion (
  completion_id INT AUTO_INCREMENT PRIMARY KEY,
  challenge_id INT NOT NULL,
  user_id INT NOT NULL,
  details TEXT,
  completed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT rel_uc_challenge
    FOREIGN KEY (challenge_id) REFERENCES WellnessChallenge(challenge_id)
    ON DELETE CASCADE,
  CONSTRAINT rel_uc_user
    FOREIGN KEY (user_id) REFERENCES User(user_id)
    ON DELETE CASCADE,
  UNIQUE KEY uniq_uc_once (challenge_id, user_id)
);

INSERT INTO UserCompletion (challenge_id, user_id, details) VALUES
  (1, 1, 'Slept for 8 hours last night!'),
  (2, 2, 'Took the stairs to the 5th floor.'),
  (3, 3, 'Stayed off my phone for an hour while studying.'),
  (4, 4, 'Went for a walk in the park.'),
  (5, 1, 'Had lunch with a friend instead of texting.'),
  (6, 2, 'Cleaned my desk and organised my files.'),
  (7, 3, 'Helped a colleague with their project.'),
  (1, 5, 'Slept for 10 hours like a baby!'),
  (2, 5, 'Ran up the stairs!');

-- =========================
-- Custom tables (Cosmic Quest)
-- =========================
CREATE TABLE Planet (
  planet_id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  unlock_cost INT NOT NULL,
  lore VARCHAR(255)
);

INSERT INTO Planet (name, unlock_cost, lore) VALUES
('Mercury', 10, 'Quick missions. Small steps, fast progress.'),
('Venus', 20, 'Resilience missions — stay steady under pressure.'),
('Earth', 30, 'Consistency missions — habits that stick.'),
('Mars', 40, 'Endurance missions — build momentum.'),
('Jupiter', 60, 'Milestone missions — go beyond your limits.'),
('Saturn', 70, 'Discipline missions — structure and routine.'),
('Uranus', 85, 'Adaptation missions — stay flexible, stay strong.'),
('Neptune', 100, 'Mastery missions — deep commitment.');

CREATE TABLE UserPlanet (
  user_planet_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  planet_id INT NOT NULL,
  unlocked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  -- Colony fields (1 colony per user per planet, stored here)
  colony_level INT NOT NULL DEFAULT 0,
  colony_name VARCHAR(100),
  colony_built_at TIMESTAMP NULL,
  colony_updated_at TIMESTAMP NULL,

  UNIQUE KEY uniq_user_planet (user_id, planet_id),
  CONSTRAINT rel_up_user
    FOREIGN KEY (user_id) REFERENCES User(user_id)
    ON DELETE CASCADE,
  CONSTRAINT rel_up_planet
    FOREIGN KEY (planet_id) REFERENCES Planet(planet_id)
    ON DELETE CASCADE
);

-- SAMPLE DATA (planets + colony progression)
-- Ethan (advanced): multiple unlocked + colonies built/upgraded
-- Chester (mid): one unlocked but NO colony yet (so Endpoint 24 build colony is easy to test)
-- Joshua (beginner): none
-- Matthew (low-progress): none
-- Nova (power user): lots of points + progress
INSERT INTO UserPlanet (user_id, planet_id, colony_level, colony_name, colony_built_at, colony_updated_at) VALUES
  (1, 1, 0, NULL, NULL, NULL),                            -- Ethan unlocked Mercury (no colony here)
  (1, 3, 2, 'Ethan Prime Colony', NOW(), NOW()),          -- Ethan colony level 2 on Earth
  (1, 4, 1, 'Red Ridge Outpost', NOW(), NOW()),           -- Ethan colony level 1 on Mars
  (2, 2, 0, NULL, NULL, NULL),                            -- Chester unlocked Venus (no colony yet)
  (5, 5, 5, 'Nova Prime Colony', NOW(), NOW()),           -- Nova colony level 5 on Jupiter
  (5, 6, 5, 'Nova Prime Colony', NOW(), NOW());           -- Nova colony level 5 on Saturn

-- Planet missions: Connecting challenges to planets
CREATE TABLE ChallengePlanet (
  challenge_id INT NOT NULL,
  planet_id INT NOT NULL,
  PRIMARY KEY (challenge_id, planet_id),
  CONSTRAINT rel_cp_challenge
    FOREIGN KEY (challenge_id) REFERENCES WellnessChallenge(challenge_id)
    ON DELETE CASCADE,
  CONSTRAINT rel_cp_planet
    FOREIGN KEY (planet_id) REFERENCES Planet(planet_id)
    ON DELETE CASCADE
);

INSERT INTO ChallengePlanet (challenge_id, planet_id) VALUES
(1, 3),
(2, 4),
(3, 1),
(4, 3),
(5, 2),
(6, 7),
(7, 6);

-- =========================
-- Badges (automatic awarding later)
-- =========================
CREATE TABLE Badge (
  badge_id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(50) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(255) NOT NULL
);

INSERT INTO Badge (code, name, description) VALUES
('FIRST_COMPLETION', 'First Step', 'Complete your first challenge.'),
('FIRST_PLANET_UNLOCK', 'Star Traveller', 'Unlock your first planet.'),
('FIRST_COLONY_BUILT', 'Settler', 'Build your first colony.'),
('COLONY_LEVEL_2', 'Upgrader', 'Upgrade a colony to level 2.'),
('CHALLENGE_CREATOR', 'Creator', 'Create your first wellness challenge.');

CREATE TABLE UserBadge (
  user_id INT NOT NULL,
  badge_id INT NOT NULL,
  earned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, badge_id),
  CONSTRAINT rel_ub_user
    FOREIGN KEY (user_id) REFERENCES User(user_id)
    ON DELETE CASCADE,
  CONSTRAINT rel_ub_badge
    FOREIGN KEY (badge_id) REFERENCES Badge(badge_id)
    ON DELETE CASCADE
);

-- SAMPLE DATA (so Endpoint 27 returns meaningful progression immediately)
-- Ethan (advanced): multiple badges; Chester (mid): 1 badge; Joshua (beginner): none; Matthew (low-progress): none; Nova (power user): lots of badges
INSERT INTO UserBadge (user_id, badge_id) VALUES
  (1, 1),
  (1, 2),
  (1, 3),
  (1, 4),
  (1, 5),
  (2, 1),
  (2, 2),
  (2, 5),
  (3, 1),
  (3, 5),
  (4, 1),
  (5, 1),
  (5, 2),
  (5, 3),
  (5, 4);
`;
pool.query(SQLSTATEMENT, callback);
  }
});
