const express = require("express");
const router = express.Router();
const studentController = require("../controllers/studentController");
const { auth, checkToken } = require("../middlewares/authentication");
const logApiUsage = require("../middlewares/logApiUsage");
const { checkPermissionsAndRole } = require("../middlewares/CheckPermission");

router.post("/add", studentController.addStudent);
router.get("/all", studentController.getAllStudents);
router.delete("/deleteStudent/:id", studentController.deleteStudentById);
router.get(
  "/allInfo/:id",
  studentController.getStudentById
);
router.get("/getById/:id", studentController.getStudentById);
router.put("/editStudent/:id", studentController.editStudent);
router.get(
  "/getFormationByStudentId/:id",
  studentController.getFormationByStudentId
);
router.get(
  "/getUnassignedStudent",
  
  studentController.getUnassignedStudents
);
router.get(
  "/getunsAndassstudent/:classId",
  
  studentController.getStudentsForClassEdit
);
module.exports = router;
