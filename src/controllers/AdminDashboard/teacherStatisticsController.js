const Teacher = require("../../models/teacher");
const Salary = require("../../models/salary");
const Formation = require("../../models/formation"); // Assuming there's a Formation model

const averagesalary = async (req, res) => {
  try {
    const { startDate, endDate } = req.params;
    if (!startDate || !endDate) {
      return res
        .status(400)
        .json({ message: "Start date and end date are required." });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999); // Include the full end of the day

    const averageSalaries = await Salary.aggregate([
      {
        $facet: {
          paidSalaries: [
            {
              $match: {
                paymentDate: {
                  $gte: start,
                  $lte: end,
                },
              },
            },
            {
              $group: {
                _id: {
                  year: { $year: "$paymentDate" },
                  month: { $month: "$paymentDate" },
                  paid: "$paid",
                },
                averageSalary: { $avg: "$amount" },
              },
            },
          ],
          unpaidSalaries: [
            {
              $match: {
                paid: false, // Match unpaid records
              },
            },
            {
              $group: {
                _id: {
                  year: { $year: "$dateCreated" }, // Group by the dateCreated for unpaid records
                  month: { $month: "$dateCreated" },
                  paid: "$paid",
                },
                averageSalary: { $avg: "$amount" },
              },
            },
          ],
        },
      },
      {
        $project: {
          allSalaries: { $concatArrays: ["$paidSalaries", "$unpaidSalaries"] },
        },
      },
      {
        $unwind: "$allSalaries",
      },
      {
        $replaceRoot: { newRoot: "$allSalaries" },
      },
      {
        $sort: { "_id.year": 1, "_id.month": 1, "_id.paid": 1 },
      },
      {
        $project: {
          month: {
            $concat: [
              { $toString: "$_id.year" },
              "-",
              {
                $cond: {
                  if: { $lt: ["$_id.month", 10] },
                  then: "0",
                  else: "",
                },
              },
              { $toString: "$_id.month" },
            ],
          },
          monthNumber: "$_id.month",
          paid: {
            $cond: {
              if: { $eq: ["$_id.paid", true] },
              then: "Paid",
              else: "Unpaid",
            },
          },
          averageSalary: 1,
        },
      },
    ]);

    res.json(averageSalaries);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error fetching salary data." });
  }
};
const formationDistribution = async (req, res) => {
  const { startDate, endDate } = req.params;

  try {
    // Validate dates
    if (!startDate || !endDate) {
      return res
        .status(400)
        .json({ message: "Start date and end date are required." });
    }

    // Parse the start and end dates
    const start = new Date(startDate);
    const end = new Date(endDate);

    // MongoDB aggregation to calculate formation distribution based on teachers
    const formationDistributionData = await Teacher.aggregate([
      {
        $match: {
          "employmentInfo.hireDate": {
            $gte: start,
            $lte: end,
          },
        },
      },
      {
        $lookup: {
          from: "formations", // Assuming Formation is the referenced collection
          localField: "employmentInfo.formation",
          foreignField: "_id",
          as: "formationData",
        },
      },
      {
        $unwind: "$formationData", // Flatten the array
      },
      {
        $group: {
          _id: "$formationData.name", // Group by formation name
          teacherCount: { $sum: 1 }, // Count the number of teachers per formation
        },
      },
      {
        $project: {
          name: "$_id",
          value: "$teacherCount", // Map the result to match the chart's expected format
        },
      },
    ]);
    res.json(formationDistributionData);
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ message: "Error fetching formation distribution data." });
  }
};
const salaryPaymentMethods = async (req, res) => {
  const { startDate, endDate } = req.params;

  try {
    // Validate dates
    if (!startDate || !endDate) {
      return res
        .status(400)
        .json({ message: "Start date and end date are required." });
    }

    // Parse the start and end dates
    const start = new Date(startDate);
    const end = new Date(endDate);

    // MongoDB aggregation to count salary payment methods within the date range
    const paymentMethodsData = await Salary.aggregate([
      {
        $match: {
          month: {
            $gte: start,
            $lte: end,
          },
        },
      },
      {
        $group: {
          _id: "$method", // Group by payment method (Check, Cash, Bank Transfer)
          count: { $sum: 1 }, // Count occurrences
        },
      },
      {
        $project: {
          name: "$_id", // Rename `_id` to `name` (for payment method names)
          value: "$count", // Rename `count` to `value` (for payment method counts)
        },
      },
    ]);

    if (!paymentMethodsData.length) {
      return res
        .status(404)
        .json({ message: "No data found for the given date range." });
    }

    res.json(paymentMethodsData);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error fetching payment methods data." });
  }
};
const salaryPaymentsStatus = async (req, res) => {
  const { startDate, endDate } = req.params;
  
  try {
    // Validate the input dates
    if (!startDate || !endDate) {
      return res
        .status(400)
        .json({ message: "Start date and end date are required." });
    }

    // Parse the start and end dates
    const start = new Date(startDate);
    const end = new Date(endDate);

    // MongoDB aggregation to count paid and unpaid salaries within the date range
    const paymentsData = await Salary.aggregate([
      {
        $match: {
          month: {
            $gte: start,
            $lte: end,
          },
        },
      },
      {
        $group: {
          _id: "$paid", // Group by the "paid" field (true for paid, false for unpaid)
          count: { $sum: 1 }, // Count the number of documents for each group
        },
      },
      {
        $project: {
          status: {
            $cond: { if: "$_id", then: "Paid", else: "Unpaid" }, // Label the group (Paid/Unpaid)
          },
          count: 1, // Keep the count as it is
        },
      },
    ]);
    // Send the data back to the frontend
    res.json(paymentsData);
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ message: "Error fetching salary payment status data." });
  }
};
const calculateAge = (dateOfBirth) => {
  const today = new Date();
  const birthDate = new Date(dateOfBirth);

  // If dateOfBirth is invalid or undefined, return NaN
  if (isNaN(birthDate.getTime())) return NaN;

  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();

  // Adjust if the birthday hasn't occurred yet this year
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && today.getDate() < birthDate.getDate())
  ) {
    age--;
  }

  return age;
};

// Helper function to group by age ranges
const groupByAgeRange = (age) => {
  if (age >= 20 && age <= 30) return "20-30";
  if (age >= 31 && age <= 40) return "31-40";
  if (age >= 41 && age <= 50) return "41-50";
  if (age >= 51 && age <= 60) return "51-60";
  return "60+";
};

// Controller function to get the age distribution of teachers
const getTeacherAgeDistribution = async (req, res) => {
  try {
    // Fetch all teachers from the database
    const teachers = await Teacher.find({}, { "personalInfo.dateOfBirth": 1 }); // Only select dateOfBirth from personalInfo

    if (!teachers || teachers.length === 0) {
      return res.status(404).json({ message: "No teachers found" });
    }

    // Calculate age distribution
    const ageDistribution = {};

    teachers.forEach((teacher) => {
      const dob = teacher.personalInfo?.dateOfBirth;
      const age = calculateAge(dob);
      if (!isNaN(age)) {
        const ageRange = groupByAgeRange(age);

        // Initialize or increment the count for this age range
        ageDistribution[ageRange] = (ageDistribution[ageRange] || 0) + 1;
      }
    });

    // Format the response
    const formattedData = Object.keys(ageDistribution).map((ageRange) => ({
      ageRange,
      count: ageDistribution[ageRange],
    }));
    res.json(formattedData);
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ message: "Error fetching teacher age distribution" });
  }
};
const getTeacherCountOverTime = async (req, res) => {
  const { startDate, endDate } = req.params;

  try {
    // Validate the date inputs
    if (!startDate || !endDate) {
      return res
        .status(400)
        .json({ message: "Start date and end date are required." });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    // Ensure the start date is less than the end date
    if (start > end) {
      return res
        .status(400)
        .json({ message: "Start date must be earlier than end date." });
    }

    // Aggregate data to count the number of teachers hired per day within the date range
    const teacherCounts = await Teacher.aggregate([
      {
        $match: {
          "employmentInfo.hireDate": {
            $gte: start,
            $lte: end,
          },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$employmentInfo.hireDate",
            },
          },
          count: { $sum: 1 }, // Count the number of teachers per day
        },
      },
      {
        $sort: { _id: 1 }, // Sort by date in ascending order
      },
    ]);

    // Format the result for the chart
    const formattedData = teacherCounts.map((entry) => ({
      date: entry._id, // Date (e.g., "2024-09-24")
      count: entry.count, // Number of teachers hired on that date
    }));

    res.json(formattedData);
  } catch (error) {
    console.error("Error fetching teacher data:", error);
    res
      .status(500)
      .json({
        message: "An error occurred while fetching teacher count data.",
      });
  }
};
const teacherCourseCount = async (req, res) => {
  const { startDate, endDate } = req.params;

  try {
    if (!startDate || !endDate) {
      return res
        .status(400)
        .json({ message: "Start and end dates are required." });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    // Aggregate courses per teacher within the specified date range
    const courseCounts = await Teacher.aggregate([
      {
        $lookup: {
          from: "courses", // Assuming "courses" is the collection name
          localField: "_id",
          foreignField: "teacherId", // Assuming "teacherId" is the reference in the Course collection
          as: "assignedCourses",
        },
      },
      {
        $addFields: {
          coursesCount: { $size: "$assignedCourses" }, // Calculate the number of courses
        },
      },
      {
        $project: {
          teacher: {
            $concat: ["$personalInfo.firstName", " ", "$personalInfo.lastName"],
          }, // Teacher's name
          courses: "$coursesCount", // Number of courses
        },
      },
      {
        $match: {
          "assignedCourses.startDate": { $gte: start, $lte: end },
        },
      },
    ]);
    res.json(courseCounts);
  } catch (error) {
    console.error("Error fetching teacher course count:", error);
    res.status(500).json({ message: "Error fetching teacher course count." });
  }
};
const getTeacherSalaryTrend = async (req, res) => {
  const { startDate, endDate } = req.params;

  try {
    const start = new Date(startDate);
    const end = new Date(endDate);

    const paymentMethodsData = await Salary.aggregate([
      {
        $match: {
          paymentDate: { $gte: start, $lte: end },
          paid: true,
        },
      },
      {
        $group: {
          _id: {
            method: "$method",
            month: { $month: "$paymentDate" },
            year: { $year: "$paymentDate" },
          },
          totalAmount: { $sum: "$amount" }, // Sum the amounts for each method per month
        },
      },
      {
        $project: {
          _id: 0,
          method: "$_id.method",
          month: "$_id.month",
          year: "$_id.year",
          totalAmount: 1,
        },
      },
    ]);

    // Initialize default response structure for all methods and months
    const methods = ["Bank Transfer", "Check", "Cash", "Other"];
    const defaultResponse = methods.map((method) => ({
      method,
      monthlyData: Array.from({ length: 12 }, (_, i) => ({
        month: i + 1,
        totalAmount: 0,
      })),
    }));

    // Populate the default response with actual data
    paymentMethodsData.forEach(({ method, month, totalAmount }) => {
      const methodData = defaultResponse.find((m) => m.method === method);
      if (methodData) {
        methodData.monthlyData[month - 1].totalAmount = totalAmount; // Update the corresponding month
      }
    });

    return res.json(defaultResponse);
  } catch (error) {
    console.error("Error fetching salary payment methods:", error);
    return res
      .status(500)
      .json({ message: "Error fetching salary payment methods." });
  }
};


module.exports = {
  averagesalary,
  formationDistribution,
  salaryPaymentMethods,
  salaryPaymentsStatus,
  getTeacherAgeDistribution,
  getTeacherCountOverTime,
  teacherCourseCount,
  getTeacherSalaryTrend,
};
