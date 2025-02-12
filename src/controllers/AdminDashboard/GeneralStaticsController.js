const Salary = require("../../models/salary"); // Adjust the path as necessary
const Invoice = require("../../models/invoice"); // Adjust the path as necessary
const Teacher = require("../../models/teacher");
const Student = require("../../models/student");
const getTotalEarnings = async (req, res) => {
  try {
    // const start = new Date();
    // const end = new Date();
    // start.setDate(1); // Start of the current month
    // end.setMonth(end.getMonth() + 1); // Start of the next month
    const start = new Date();
    const end = new Date();
    start.setMonth(start.getMonth() - 1);
    start.setDate(1);
    end.setMonth(end.getMonth());
    end.setDate(1);
    end.setHours(0, 0, 0, 0);
    end.setDate(end.getDate() - 1); // Last day of the last month
    // Calculate total invoice earnings (what students have paid)
    const totalInvoiceEarnings = await Invoice.aggregate([
      {
        $match: {
          date: { $gte: start, $lt: end },
          status: "paid",
        },
      },
      {
        $group: {
          _id: null,
          totalEarnings: { $sum: "$totalAmount" },
        },
      },
    ]);

    const totalEarningsFromInvoices =
      totalInvoiceEarnings.length > 0
        ? totalInvoiceEarnings[0].totalEarnings
        : 0;

    // Calculate total salary spending (what has been paid to teachers)
    const totalSalarySpending = await Salary.aggregate([
      {
        $match: {
          month: { $gte: start, $lt: end },
          paid: true,
        },
      },
      {
        $group: {
          _id: null,
          totalSpending: { $sum: "$amount" },
        },
      },
    ]);

    const totalSpendingToTeachers =
      totalSalarySpending.length > 0 ? totalSalarySpending[0].totalSpending : 0;

    // Calculate total earnings (invoices minus spending)
    const totalEarnings = totalEarningsFromInvoices - totalSpendingToTeachers;
    // console.log("🚀 ~ getTotalEarnings ~ totalEarnings:", totalEarnings)

    res.json({ totalEarnings, totalSpending: totalSpendingToTeachers });
  } catch (error) {
    console.error("Error fetching total earnings and spending:", error);
    res
      .status(500)
      .json({ message: "Error fetching total earnings and spending." });
  }
};

const getTotalSpending = async (req, res) => {
  try {
    // const start = new Date();
    // const end = new Date();
    // start.setDate(1); // Start of the current month
    // end.setMonth(end.getMonth() + 1); // Start of the next month
    const start = new Date();
    const end = new Date();
    start.setMonth(start.getMonth() - 1);
    start.setDate(1);
    end.setMonth(end.getMonth());
    end.setDate(1);
    end.setHours(0, 0, 0, 0);
    end.setDate(end.getDate() - 1); // Last day of the last month
    // Calculate total salary spending (what has been paid to teachers)
    const totalSalarySpending = await Salary.aggregate([
      {
        $match: {
          month: { $gte: start, $lt: end },
          paid: true,
        },
      },
      {
        $group: {
          _id: null,
          totalSpending: { $sum: "$amount" },
        },
      },
    ]);

    const totalSpending =
      totalSalarySpending.length > 0 ? totalSalarySpending[0].totalSpending : 0;
      // console.log("🚀 ~ getTotalSpending ~ totalSpending:", totalSpending);

    res.json({ totalSpending });
  } catch (error) {
    console.error("Error fetching total spending:", error);
    res.status(500).json({ message: "Error fetching total spending." });
  }
};

const getTotalStudents = async (req, res) => {
  try {
    const count = await Student.countDocuments(); // Get the total number of students
    res.status(200).json(count); // Respond with just the number
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
};
const getTotalTeachers = async (req, res) => {
  try {
    const count = await Teacher.countDocuments(); // Get the total number of teachers
    res.status(200).json(count); // Respond with just the number
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
};
const getTotalPaidSalaries = async (req, res) => {
  try {
    const count = await Salary.countDocuments({ paid: true }); // Count salaries where paid is true
    res.status(200).json(count); // Respond with just the number
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
};
const getTotalPaidInvoices = async (req, res) => {
  try {
    const count = await Invoice.countDocuments({ status: "paid" }); // Count invoices where status is 'paid'
    res.status(200).json(count); // Respond with just the number
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
};
module.exports = {
  getTotalEarnings,
  getTotalSpending,
  getTotalStudents,
  getTotalTeachers,
  getTotalPaidSalaries,
  getTotalPaidInvoices,
};
