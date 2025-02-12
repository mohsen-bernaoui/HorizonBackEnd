const express = require("express");
const router = express.Router();
const { auth } = require("../middlewares/authentication");
const logApiUsage = require("../middlewares/logApiUsage");
const { checkToken } = require("../middlewares/authentication");
const { checkPermissionsAndRole } = require("../middlewares/CheckPermission");
const teacherController = require("../controllers/TeacherController");

// Create a new teacher
router.post(
  "/add",

  teacherController.createTeacher
);

// Get all teachers
router.get(
  "/getAll",

  teacherController.getAllTeachers
);

// Get a teacher by ID
router.get(
  "/getById/:id",

  teacherController.getTeacherById
);

// Update a teacher
router.put("/update/:id", teacherController.updateTeacher);

// Delete a teacher
router.delete(
  "/delete/:id",

  teacherController.deleteTeacher
);

router.post("/salaries/create", teacherController.createSalary);

router.get("/salaries", teacherController.getAllSalaries);

router.put("/salaries/update/:id", teacherController.updateSalary);

router.delete("/salaries/delete/:id", teacherController.deleteSalary);

router.get("/salaries/getById/:id", teacherController.getSalaryById);

router.get(
  "/salaries/teacher/:teacherId",
  teacherController.getSalariesByTeacherId
);

router.get(
  "/getTeacherSchedule/:teacherId",
  teacherController.getTeacherSchedule
);

module.exports = router;