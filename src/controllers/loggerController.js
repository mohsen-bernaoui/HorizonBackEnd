const logger = require("../models/Log");
const mongoose = require("mongoose");
const user = require("../models/user");

const getUserApiLogs = async (req, res) => {
  const { startDate, endDate, userId } = req.params;

  if (!startDate || !endDate) {
    return res
      .status(400)
      .json({ message: "Start date and end date are required." });
  }

  try {
    // Validate userId
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    // Adjust the endDate to include the entire day
    const adjustedEndDate = new Date(
      new Date(endDate).setUTCHours(23, 59, 59, 999)
    );

    // Fetch logs within the date range, excluding GET methods and sorting them by timestamp
    const logs = await logger.aggregate([
      {
        $match: {
          userId: new mongoose.Types.ObjectId(userId),
          method: { $ne: "GET" },
          timestamp: { $gte: new Date(startDate), $lte: adjustedEndDate },
        },
      },
      {
        $sort: { timestamp: 1 }, // Sort by timestamp in ascending order
      },
      {
        $project: {
          timestamp: {
            $dateToString: {
              format: "%Y-%m-%d %H:%M:%S",
              date: "$timestamp",
              timezone: "UTC", // Adjust this if you need a specific timezone
            },
          },
          endpoint: 1,
          method: 1,
          responseStatus: 1,
        },
      },
    ]);

    res.json({ logs });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};



const getUserWorkHours = async (req, res) => {
  const { startDate, endDate, userId } = req.params;

  if (!startDate || !endDate || !userId) {
    return res.status(400).json({ message: "Missing required parameters." });
  }

  try {
    // Validate userId
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    // Adjust the endDate to include the entire day
    const adjustedEndDate = new Date(
      new Date(endDate).setUTCHours(23, 59, 59, 999)
    );

    // Fetch and aggregate logs by date, sorted by timestamp
    const logs = await logger.aggregate([
      {
        $match: {
          userId: new mongoose.Types.ObjectId(userId),
          method: { $ne: "GET" },
          timestamp: { $gte: new Date(startDate), $lte: adjustedEndDate },
        },
      },
      {
        $sort: { timestamp: 1 }, // Sort logs by timestamp in ascending order
      },
      {
        $group: {
          _id: {
            year: { $year: "$timestamp" },
            month: { $month: "$timestamp" },
            day: { $dayOfMonth: "$timestamp" },
          },
          firstRequest: { $min: "$timestamp" },
          lastRequest: { $max: "$timestamp" },
        },
      },
      {
        $project: {
          _id: 0,
          date: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: {
                $dateFromParts: {
                  year: "$_id.year",
                  month: "$_id.month",
                  day: "$_id.day",
                },
              },
              timezone: "UTC", // Adjust this if needed
            },
          },
          firstRequest: {
            $dateToString: {
              format: "%Y-%m-%d %H:%M:%S",
              date: "$firstRequest",
              timezone: "UTC", // Adjust this if you need a specific timezone
            },
          },
          lastRequest: {
            $dateToString: {
              format: "%Y-%m-%d %H:%M:%S",
              date: "$lastRequest",
              timezone: "UTC", // Adjust this if you need a specific timezone
            },
          },
        },
      },
    ]);

    // Process logs to calculate work hours and format data
    const workHoursData = logs.map((log) => {
      const start = new Date(log.firstRequest);
      const end = new Date(log.lastRequest);
      const hoursWorked = (end - start) / (1000 * 60 * 60);

      return {
        date: log.date,
        startTime: log.firstRequest,
        endTime: log.lastRequest,
        hoursWorked: parseFloat(hoursWorked.toFixed(2)),
      };
    });

    res.status(200).json(workHoursData);
  } catch (error) {
    console.error("Error fetching user work hours:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};



module.exports = { getUserApiLogs, getUserWorkHours };
