const express = require("express");
const router = express.Router();
const courseController = require("../controllers/courseController");
const { checkToken } = require("../middlewares/authentication");
const logApiUsage = require("../middlewares/logApiUsage");
// Add a new course
router.post(
  "/addCourse",
    courseController.addCourse
  );

// Get all courses
router.get(
  "/getAllCourses",

  courseController.getAllCourses
);

// Update a course by id
router.put(
  "/updateCourse/:id",
  courseController.updateCourseById
);

// Get a course by name
router.get(
  "/getCourse/:id",
  courseController.getCourseById
);

// Delete a course by id
router.delete(
  "/deleteCourse/:id",
  courseController.deleteCourseById
);

// Delete a list of course by id
router.post(
  "/deleteCourses",
  courseController.deleteCoursesByIds
);

module.exports = router;
