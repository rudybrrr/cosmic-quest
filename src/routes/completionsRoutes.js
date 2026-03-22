const express = require("express");
const router = express.Router();

const userCompletionController = require("../controllers/userCompletionController");
const jwtMiddleware = require("../middlewares/jwtMiddleware");

// Endpoint 18: GET /completions?user_id=&challenge_id=
router.get(
  "/",
  userCompletionController.checkCompletionQueryMiddleware,
  userCompletionController.getCompletionsByFilter
);

// Endpoint 19: GET /completions/:completion_id
router.get(
  "/:completion_id",
  userCompletionController.checkCompletionIdParamMiddleware,
  userCompletionController.checkCompletionExistByIdMiddleware,
  userCompletionController.getCompletionById
);

// Endpoint 20: PUT /completions/:completion_id
router.put(
  "/:completion_id",
  jwtMiddleware.verifyToken,
  userCompletionController.checkCompletionIdParamMiddleware,
  userCompletionController.checkUpdateCompletionBodyMiddleware,
  userCompletionController.checkCompletionExistByIdMiddleware,
  userCompletionController.checkCompletionOwnershipMiddleware,
  userCompletionController.updateCompletionDetailsMiddleware,
  userCompletionController.returnUpdatedCompletion
);

// Endpoint 21: DELETE /completions/:completion_id
router.delete(
  "/:completion_id",
  jwtMiddleware.verifyToken,
  userCompletionController.checkCompletionIdParamMiddleware,
  userCompletionController.checkCompletionExistByIdMiddleware,
  userCompletionController.checkCompletionOwnershipMiddleware,
  userCompletionController.deleteCompletionById
);

module.exports = router;

