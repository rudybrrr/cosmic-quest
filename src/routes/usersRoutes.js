const express = require("express");
const router = express.Router();

const userController = require("../controllers/userController");
const planetController = require("../controllers/planetController");
const badgeController = require("../controllers/badgeController");
const userPlanetController = require("../controllers/userPlanetController");

const jwtMiddleware = require("../middlewares/jwtMiddleware");
const checkOwnerMiddleware = require("../middlewares/checkOwnerMiddleware");

// place the longer method+url higher
router.get(
  "/leaderboard",
  userController.validateLeaderboardQueryMiddleware,
  userController.getLeaderboard
); // Endpoint 23 Leaderboard (top users by points) has optional query param for limit (default limit is 10)

router.get(
  "/:user_id/stats",
  userController.validateUserIdParamMiddleware,
  userController.getUserEconomyMiddleware,
  userController.getCompletionsCountMiddleware,
  userController.getUnlockedPlanetsCountMiddleware,
  userController.getColoniesCountMiddleware,
  userController.getBadgesCountMiddleware,
  userController.getUserStats
); // Endpoint 22 User stats summary

router.get(
  "/:user_id/planets",
  userPlanetController.checkUserExistMiddleware,
  userPlanetController.getUnlockedPlanetsByUserId
); // Endpoint 13 List unlocked planets by user 

router.get(
  "/:user_id/planets/:planet_id",
  userPlanetController.checkUserExistMiddleware,
  planetController.checkPlanetExistMiddleware,
  userPlanetController.getUserPlanetStatus
); // Endpoint 32 Get user status on a specific planet (unlocked? colony?)
router.post(
  "/:user_id/planets/:planet_id/unlock",
  jwtMiddleware.verifyToken,
  checkOwnerMiddleware.checkOwnerMiddleware,
  userPlanetController.checkUserExistMiddleware,
  planetController.checkPlanetExistMiddleware,
  userPlanetController.checkPlanetNotUnlockedMiddleware,
  userPlanetController.checkSufficientPointsMiddleware,
  userPlanetController.checkSufficientPointsMiddleware,
  userPlanetController.unlockPlanetMiddleware,
  userPlanetController.deductPointsOrRollbackMiddleware,
  userPlanetController.returnUnlockStatsMiddleware,
  userPlanetController.awardPlanetBadgeMiddleware,
  userPlanetController.sendUnlockResponse
); // Endpoint 14 Unlock planet using points

router.post(
  "/:user_id/planets/:planet_id/colony",
  jwtMiddleware.verifyToken,
  checkOwnerMiddleware.checkOwnerMiddleware,
  userPlanetController.checkUserEconomyExistMiddleware,
  planetController.checkPlanetExistMiddleware,
  userPlanetController.checkPlanetUnlockedByUserMiddleware,
  userPlanetController.checkColonyNotBuiltMiddleware,
  userPlanetController.validateBuildColonyBodyMiddleware,
  userPlanetController.deductBuildColonyResourcesMiddleware,
  userPlanetController.buildColonyOrRollbackMiddleware,
  userPlanetController.getBuiltColonyMiddleware,
  userPlanetController.getPostBuildEconomyMiddleware,
  userPlanetController.awardColonyBadgeMiddleware,
  userPlanetController.sendColonyResponse
); // Endpoint 24 Build a colony on unlocked planet

router.put(
  "/:user_id/planets/:planet_id/colony",
  jwtMiddleware.verifyToken,
  checkOwnerMiddleware.checkOwnerMiddleware,
  userPlanetController.checkUserEconomyExistMiddleware,
  planetController.checkPlanetExistMiddleware,
  userPlanetController.checkPlanetUnlockedByUserMiddleware,
  userPlanetController.checkColonyBuiltMiddleware,
  userPlanetController.validateUpgradeColonyBodyMiddleware,
  userPlanetController.deductUpgradeResourcesOrNextMiddleware,
  userPlanetController.updateColonyOrRollbackMiddleware,
  userPlanetController.getUpgradedColonyMiddleware,
  userPlanetController.getPostUpgradeEconomyMiddleware,
  userPlanetController.awardUpgradeBadgeMiddleware,
  userPlanetController.sendUpgradeResponse
); // Endpoint 25 Upgrade / rename colony

router.get(
  "/:user_id/badges",
  userPlanetController.checkUserExistMiddleware,
  badgeController.getBadgesByUserId
); // Endpoint 27 List badges earned by user

router.delete(
  "/:user_id",
  jwtMiddleware.verifyToken,
  checkOwnerMiddleware.checkOwnerMiddleware,
  userController.validateUserIdParamMiddleware, // 400 if invalid :user_id
  userController.checkUserExistsByIdMiddleware, // 404 if not found
  userController.deleteUserSelf // 204 if deleted
); // Endpoint 28 Self-delete user (URL user_id must match token user_id)

router.get("/:user_id/total-points", userController.readUserTotalPoints); // Endpoint 33

router.get("/:user_id", userController.readUserByUserId); // Endpoint 3

router.put(
  "/:user_id",
  jwtMiddleware.verifyToken,
  checkOwnerMiddleware.checkOwnerMiddleware,
  userController.checkUsernameAvailableForUpdateMiddleware, // 400 & 409 check
  userController.checkUserExistsMiddleware, // Check user existence
  userController.updateUserByUserId
); // Endpoint 4

// router.post(
//   "/",
//   userController.checkUsernameAvailableMiddleware, // 409 check + validation
//   userController.createNewUserMiddleware, // insert
//   userController.displayNewUser // last one is endpoint and will send response: 201 + user details
// ); // Endpoint 1

router.get("/", userController.readAllUser); // Endpoint 2

module.exports = router;

