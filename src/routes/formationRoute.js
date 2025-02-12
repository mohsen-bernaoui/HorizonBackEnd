const express = require('express');
const router = express.Router();
const formationController = require('../controllers/formationController');
const {
  checkToken,
} = require("../middlewares/authentication");
const logApiUsage = require("../middlewares/logApiUsage");
// Add a new formation
router.post(
  "/addFormation",
  checkToken,
  logApiUsage,
  formationController.addFormation
);

// Get all formations
router.get(
  "/getAllFormations",
  formationController.getAllFormations
);

// Update a formation by id
router.put(
  "/updateFormation/:id",
 // checkToken,
 // logApiUsage,
  formationController.updateFormationById
);

// Get a formation by id
router.get(
  "/getFormation/:id",
  //checkToken,
  //logApiUsage,
  formationController.getFormationById
);

// Delete a formation by id
router.delete(
  "/deleteFormation/:id",
  checkToken,
  logApiUsage,
  formationController.deleteFormationById
);

router.post(
  "/deleteFormation",
  formationController.deleteFormationsByIds
);
router.get(
  "/getcourses/:id/courses",
  checkToken,
  logApiUsage,
  formationController.getcourses
);

//Add Formation With Id
router.post('/addFormationwithId', formationController.addFormationwithId);

module.exports = router;
