const express = require("express");
const router = express.Router();
const loggerController = require("../controllers/loggerController");
const { checkToken } = require("../middlewares/authentication");
const logApiUsage = require("../middlewares/logApiUsage");

router.get(
  "/getUserApiLogs/:startDate/:endDate/:userId",
  checkToken,
  logApiUsage,
  loggerController.getUserApiLogs
);
router.get(
  "/getUserWorkHours/:startDate/:endDate/:userId",
  checkToken,
  logApiUsage,
  loggerController.getUserWorkHours
);

module.exports = router;
