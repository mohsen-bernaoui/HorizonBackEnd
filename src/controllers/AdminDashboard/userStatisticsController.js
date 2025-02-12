const User = require("../../models/user");

// Get total number of users
exports.getTotalUsers = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    res.json({ totalUsers });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get user count by role
exports.getUserCountByRole = async (req, res) => {
  try {
    const userCountByRole = await User.aggregate([
      { $group: { _id: "$role", count: { $sum: 1 } } },
    ]);
    res.json(userCountByRole);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get user count by status
exports.getUserCountByStatus = async (req, res) => {
  try {
    const userCountByStatus = await User.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);
    res.json(userCountByStatus);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
const usersByRole = await User.aggregate([
  { $group: { _id: "$role", count: { $sum: 1 } } },
]);
const activeUsers = await User.countDocuments({ status: "actif" });
const inactiveUsers = await User.countDocuments({ status: "inactif" });
const usersOverTime = await User.aggregate([
  {
    $group: {
      _id: {
        year: { $year: "$dateCreated" },
        month: { $month: "$dateCreated" },
      },
      count: { $sum: 1 },
    },
  },
  { $sort: { "_id.year": -1, "_id.month": -1 } },
]);