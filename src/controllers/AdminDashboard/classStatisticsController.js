const Class = require("../../models/class");

// Get total number of classes
exports.getTotalClasses = async (req, res) => {
  try {
    const totalClasses = await Class.countDocuments();
    res.json({ totalClasses });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get number of students per class
exports.getStudentCountPerClass = async (req, res) => {
  try {
    const studentCountPerClass = await Class.aggregate([
      { $unwind: "$students" },
      { $group: { _id: "$_id", studentCount: { $sum: 1 } } },
    ]);
    res.json(studentCountPerClass);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
