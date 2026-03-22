const express = require("express");
const router = express.Router();

const wellnessChallengeController = require("../controllers/wellnessChallengeController");
const userCompletionController = require("../controllers/userCompletionController");
const planetController = require("../controllers/planetController");
const challengePlanetController = require("../controllers/challengePlanetController");
const badgeController = require("../controllers/badgeController");
const jwtMiddleware = require("../middlewares/jwtMiddleware");

// place the longer method+url higher
// Endpoint 15 Link challenge to planet (creator-only)
router.post(
  "/:challenge_id/planets/:planet_id",
  jwtMiddleware.verifyToken,
  challengePlanetController.validateLinkBodyMiddleware, // 400 if missing user_id
  challengePlanetController.checkChallengeExistMiddleware, // 404 if challenge not found. Similar to userCompletionController.checkChallengeExistMiddleware, but does not set req.challengePoints (EP15 only needs existence check)
  planetController.checkPlanetExistMiddleware,
  wellnessChallengeController.checkChallengeOwnerMiddleware, // 403 if not creator
  challengePlanetController.checkLinkNotExistMiddleware,
  challengePlanetController.deleteExistingLinkMiddleware,
  challengePlanetController.linkChallengeToPlanet
);

router.get(
  "/:challenge_id/details",
  wellnessChallengeController.getChallengeDetailsByChallengeId
); // Endpoint 17 Challenge details

// Endpoint 9
router.post(
  "/:challenge_id/",
  jwtMiddleware.verifyToken,
  userCompletionController.checkCompletionBodyMiddleware,
  userCompletionController.checkUserExistMiddleware,
  userCompletionController.checkChallengeExistMiddleware, // slightly different from challengePlanetController.checkChallengeExistMiddleware -> the middleware here sets req.challengePoints for EP9 reward calculation
  userCompletionController.createCompletionMiddleware,
  userCompletionController.rewardPointsMiddleware,
  userCompletionController.rewardResourcesMiddleware,
  userCompletionController.checkFirstCompletionMiddleware,
  userCompletionController.awardFirstCompletionBadgeMiddleware,
  userCompletionController.sendCompletionResponse
);

router.delete(
  "/:challenge_id",
  jwtMiddleware.verifyToken,
  wellnessChallengeController.checkChallengeOwnerMiddleware, // 403 Forbidden if not creator
  wellnessChallengeController.deleteChallengeCompletionsMiddleware,
  wellnessChallengeController.deleteChallengeByChallengeId
); // Endpoint 7

router.put(
  "/:challenge_id",
  jwtMiddleware.verifyToken,
  wellnessChallengeController.validateUpdateChallengeBodyMiddleware, // 400
  wellnessChallengeController.checkChallengeOwnerMiddleware, // 404/403
  wellnessChallengeController.updateChallengeByChallengeId
); // Endpoint 8

router.get(
  "/:challenge_id/",
  userCompletionController.getCompletionListByChallengeId
); // Endpoint 10

router.get("/", wellnessChallengeController.readAllChallenges); // Endpoint 6

router.post(
  "/",
  jwtMiddleware.verifyToken,
  wellnessChallengeController.createChallengeMiddleware,
  badgeController.awardChallengeCreatorBadgeMiddleware,
  wellnessChallengeController.sendChallengeCreatedResponse
); // Endpoint 5

module.exports = router;

