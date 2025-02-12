const Grade = require("../../models/grade");
const Student = require("../../models/student");
const Diploma = require("../../models/diploma"); // Ensure you have a Diploma model
const Absence = require("../../models/Absences");

const getGradeTrendData = async (req, res) => {
  try {
    const { startDate, endDate } = req.params;
    if (!startDate || !endDate) {
      return res
        .status(400)
        .json({ error: "startDate and endDate are required" });
    }

    const grades = await Grade.aggregate([
      {
        $match: {
          // Use the dateCreated or evaluationDate field, depending on your requirement
          dateCreated: {
            $gte: new Date(startDate),
            $lte: new Date(endDate),
          },
        },
      },
      {
        $lookup: {
          from: "students", // Make sure the collection name matches exactly
          localField: "studentId",
          foreignField: "_id",
          as: "studentInfo",
        },
      },
      {
        $lookup: {
          from: "courses", // Make sure the collection name matches exactly
          localField: "courseId",
          foreignField: "_id",
          as: "courseInfo",
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$dateCreated" }, // Use dateCreated for grouping
          },
          averageGrade: { $avg: "$grade" }, // Calculate the average grade for each date
          studentCount: { $sum: 1 }, // Count the number of grades
          students: { $push: "$studentInfo" }, // Collect student info if needed
          courses: { $push: "$courseInfo" }, // Collect course info if needed
        },
      },
      {
        $sort: { _id: 1 }, // Sort by date
      },
    ]);

    // Format the response data as needed for the chart
    const trendData = grades.map((g) => ({
      date: g._id,
      value: g.averageGrade,
      studentCount: g.studentCount,
      students: g.students,
      courses: g.courses,
    }));
    res.json(trendData); // Send the data back to the client
  } catch (error) {
    console.error("Error fetching grade trend data:", error);
    res.status(500).json({ error: "Server error" });
  }
};

const getDiplomaCountData = async (req, res) => {
  try {
    const { startDate, endDate } = req.params; // Expecting the dates from params

    if (!startDate || !endDate) {
      return res
        .status(400)
        .json({ error: "startDate and endDate are required" });
    }

    // Query the database for diplomas created within the date range
    const diplomaCounts = await Diploma.aggregate([
      {
        $match: {
          dateCreated: {
            $gte: new Date(startDate),
            $lte: new Date(endDate),
          },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m", date: "$dateCreated" }, // Group by year and month
          },
          count: { $sum: 1 }, // Count the number of diplomas
        },
      },
      {
        $sort: { _id: 1 }, // Sort by month
      },
    ]);

    // Format the response data as needed
    const formattedCounts = diplomaCounts.map((item) => ({
      month: item._id, // Month in 'YYYY-MM' format
      count: item.count, // Count of diplomas for that month
    }));

    res.json(formattedCounts); // Send the formatted data back to the client
  } catch (error) {
    console.error("Error fetching diploma count data:", error);
    res.status(500).json({ error: "Server error" });
  }
};
const getStudentCountData = async (req, res) => {
  try {
    const { startDate, endDate } = req.params;
    if (!startDate || !endDate) {
      return res
        .status(400)
        .json({ error: "startDate and endDate are required" });
    }

    // Query the database for students created within the date range
    const students = await Student.aggregate([
      {
        $match: {
          "enrollmentInfo.registrationDate": {
            $gte: new Date(startDate),
            $lte: new Date(endDate),
          },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m",
              date: "$enrollmentInfo.registrationDate",
            }, // Group by year and month
          },
          count: { $sum: 1 }, // Count the number of students
        },
      },
      {
        $sort: { _id: 1 }, // Sort by date
      },
    ]);

    // Format the response data
    const studentCountData = students.map((s) => ({
      month: s._id,
      count: s.count,
    }));
    res.json(studentCountData); // Send the data back to the client
  } catch (error) {
    console.error("Error fetching student count data:", error);
    res.status(500).json({ error: "Server error" });
  }
};
const getStudentCourseEnrollement = async (req, res) => {
  try {
    const { startDate, endDate } = req.params;
    if (!startDate || !endDate) {
      return res
        .status(400)
        .json({ error: "startDate and endDate are required" });
    }

    // Query the database for students created within the date range
    const students = await Student.aggregate([
      {
        $match: {
          "enrollmentInfo.registrationDate": {
            $gte: new Date(startDate),
            $lte: new Date(endDate),
          },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m",
              date: "$enrollmentInfo.registrationDate",
            }, // Group by year and month
          },
          count: { $sum: 1 }, // Count the number of students
        },
      },
      {
        $sort: { _id: 1 }, // Sort by date
      },
    ]);

    // Format the response data
    const studentCountData = students.map((s) => ({
      month: s._id,
      count: s.count,
    }));

    res.json(studentCountData); // Send the data back to the client
  } catch (error) {
    console.error("Error fetching student count data:", error);
    res.status(500).json({ error: "Server error" });
  }
};
const getStudentAttendence = async (req, res) => {
  try {
    const { startDate, endDate } = req.params;
    if (!startDate || !endDate) {
      return res
        .status(400)
        .json({ error: "startDate and endDate are required" });
    }

    // Query the database for absences within the date range
    const absences = await Absence.aggregate([
      {
        $match: {
          createdAt: {
            $gte: new Date(startDate),
            $lte: new Date(endDate),
          },
        },
      },
      {
        $lookup: {
          from: "students", // Name of the student collection
          localField: "studentId",
          foreignField: "_id",
          as: "studentInfo",
        },
      },
      {
        $unwind: "$studentInfo",
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m",
              date: "$createdAt",
            },
          },
          justifiedCount: {
            $sum: {
              $cond: [{ $eq: ["$reason", "Justifiée"] }, 1, 0],
            },
          },
          nonJustifiedCount: {
            $sum: {
              $cond: [{ $eq: ["$reason", "non justifiée"] }, 1, 0],
            },
          },
        },
      },
      {
        $sort: { _id: 1 }, // Sort by date
      },
    ]);

    // Format the response data
    const attendanceData = absences.map((a) => ({
      month: a._id,
      justified: a.justifiedCount,
      nonJustified: a.nonJustifiedCount,
    }));

    res.json(attendanceData); // Send the data back to the client
  } catch (error) {
    console.error("Error fetching attendance data:", error);
    res.status(500).json({ error: "Server error" });
  }
};
const getStudentStatus = async (req, res) => {
  try {
    const { startDate, endDate } = req.params;
    if (!startDate || !endDate) {
      return res
        .status(400)
        .json({ error: "startDate and endDate are required" });
    }

    // Query the database for students created within the date range
    const students = await Student.aggregate([
      {
        $match: {
          "enrollmentInfo.registrationDate": {
            $gte: new Date(startDate),
            $lte: new Date(endDate),
          },
        },
      },
      {
        $project: {
          hasDiploma: {
            $gt: [{ $size: { $ifNull: ["$academicRecords.diplomas", []] } }, 0],
          },
        },
      },
      {
        $group: {
          _id: "$hasDiploma", // Group by whether the student has a diploma
          count: { $sum: 1 },
        },
      },
    ]);

    // Prepare response data
    const responseData = [];

    // Add Graduated and Enrolled counts to the response array
    const graduatedCount =
      students.find((student) => student._id === true)?.count || 0;
    const enrolledCount =
      students.find((student) => student._id === false)?.count || 0;

    responseData.push({ status: "Graduated", count: graduatedCount });
    responseData.push({ status: "Enrolled", count: enrolledCount });
    // console.log("🚀 ~ getStudentStatus ~ responseData", responseData);
    res.json(responseData); // Send the data back to the client
  } catch (error) {
    console.error("Error fetching student status data:", error);
    res.status(500).json({ error: "Server error" });
  }
};

module.exports = {
  getGradeTrendData,
  getDiplomaCountData,
  getStudentCountData,
  // getAttendanceData,
  getStudentCourseEnrollement,
  getStudentAttendence,
  getStudentStatus,
};
