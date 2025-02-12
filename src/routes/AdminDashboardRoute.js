const express = require("express");
const router = express.Router();
const teacherStatisticsController = require("../controllers/AdminDashboard/teacherStatisticsController");
const studentStatisticsController = require("../controllers/AdminDashboard/studentStatisticsController");
const GeneralStatisticsController = require("../controllers/AdminDashboard/GeneralStaticsController");
const { checkToken } = require("../middlewares/authentication");
const logApiUsage = require("../middlewares/logApiUsage");

router.get(
  "/average-salary/:startDate/:endDate",
  checkToken,
  logApiUsage,
  teacherStatisticsController.averagesalary
);
router.get(
  "/formation-Distribution/:startDate/:endDate",
  checkToken,
  logApiUsage,
  teacherStatisticsController.formationDistribution
);
router.get(
  "/salary-Payment-Methods/:startDate/:endDate",
  checkToken,
  logApiUsage,
  teacherStatisticsController.salaryPaymentMethods
);
router.get(
  "/salary-Payments-Status/:startDate/:endDate",
  checkToken,
  logApiUsage,
  teacherStatisticsController.salaryPaymentsStatus
);
router.get(
  "/get-Teacher-Age-Distribution/:startDate/:endDate",
  checkToken,
  logApiUsage,
  teacherStatisticsController.getTeacherAgeDistribution
);
router.get(
  "/get-Teacher-Count-Over-Time/:startDate/:endDate",
  checkToken,
  logApiUsage,
  teacherStatisticsController.getTeacherCountOverTime
);
router.get(
  "/teacher-Course-Count/:startDate/:endDate",
  checkToken,
  logApiUsage,
  teacherStatisticsController.getTeacherCountOverTime
);
router.get(
  "/get-Teacher-Salary-Trend/:startDate/:endDate",
  checkToken,
  logApiUsage,
  teacherStatisticsController.getTeacherSalaryTrend
);
router.get(
  "/get-Grade-Trend-Data/:startDate/:endDate",
  checkToken,
  logApiUsage,
  studentStatisticsController.getGradeTrendData
);
// router.get(
//   "/get-Attendance-Data/:startDate/:endDate",
//   checkToken,
//   logApiUsage,
//   studentStatisticsController.getAttendanceData
// );
router.get(
  "/get-Diploma-Count-Data/:startDate/:endDate",
  checkToken,
  logApiUsage,
  studentStatisticsController.getDiplomaCountData
);
router.get(
  "/get-Student-Count-Data/:startDate/:endDate",
  checkToken,
  logApiUsage,
  studentStatisticsController.getStudentCountData
);
router.get(
  "/get-Student-Course-Enrollement/:startDate/:endDate",
  checkToken,
  logApiUsage,
  studentStatisticsController.getStudentCourseEnrollement
);
router.get(
  "/get-Student-Attendence/:startDate/:endDate",
  checkToken,
  logApiUsage,
  studentStatisticsController.getStudentAttendence
);
router.get(
  "/get-Student-Status/:startDate/:endDate",
  checkToken,
  logApiUsage,
  studentStatisticsController.getStudentStatus
);
router.get(
  "/get-Total-Earnings",
  checkToken,
  logApiUsage,
  GeneralStatisticsController.getTotalEarnings
);
router.get(
  "/get-Total-Spending",
  checkToken,
  logApiUsage,
  GeneralStatisticsController.getTotalSpending
);
router.get(
  "/get-Total-Students",
  checkToken,
  logApiUsage,
  GeneralStatisticsController.getTotalStudents
);
router.get(
  "/get-Total-Teachers",
  checkToken,
  logApiUsage,
  GeneralStatisticsController.getTotalTeachers
);
router.get(
  "/get-Total-Paid-Salaries",
  checkToken,
  logApiUsage,
  GeneralStatisticsController.getTotalPaidSalaries
);
router.get(
  "/get-Total-Paid-Invoices",
  checkToken,
  logApiUsage,
  GeneralStatisticsController.getTotalPaidInvoices
);
module.exports = router;
