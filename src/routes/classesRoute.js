const express = require("express");
const router = express.Router();
const classController = require("../controllers/classesController");
const { checkToken } = require("../middlewares/authentication");
const logApiUsage = require("../middlewares/logApiUsage");

router.post("/creation",classController.createClass);
router.get(
  "/AllClasses",
  
  classController.getAllClasses
);
router.put(
  "/Updateclasses",
  checkToken,
  logApiUsage,
  classController.updateClass
);
router.delete(
  "/delete/:id",
  
  classController.deleteClass
);
router.put(
  "/updateclassdetails/:id",
  
  classController.updateClassDetails
);
router.put(
  "/updateClassStudents/:id",
  
  classController.updateClassStudents
);
router.get(
  "/classe/:id",
  
  classController.getclassesById
);
module.exports = router;
