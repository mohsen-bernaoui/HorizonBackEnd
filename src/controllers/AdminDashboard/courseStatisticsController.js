const Course = require("../../models/course");
const Grade = require("../../models/grade");

// Get total number of courses
exports.getTotalCourses = async (req, res) => {
  try {
    const totalCourses = await Course.countDocuments();
    res.json({ totalCourses });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get number of students per course
exports.getStudentCountPerCourse = async (req, res) => {
  try {
    const studentCountPerCourse = await Grade.aggregate([
      { $group: { _id: "$courseId", studentCount: { $sum: 1 } } },
    ]);
    res.json(studentCountPerCourse);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
