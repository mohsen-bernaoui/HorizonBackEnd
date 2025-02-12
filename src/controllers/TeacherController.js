const Salary = require("../models/salary");
const Teacher = require("../models/teacher");
const Schedule = require("../models/schedule");

const createTeacher = async (req, res) => {
  try {
    const teacher = new Teacher(req.body);
    await teacher.save();
    res.status(201).json(teacher);
  } catch (error) {
    console.error("Error creating teacher:", error);
    if (error.errors) {
      console.error("Validation errors:", error.errors);
    }
    res.status(400).json({ error: error.message });
  }
};

// Get all teachers
const getAllTeachers = async (req, res) => {
  try {
    const { search, state, formation, course, sortBy } = req.query;
    const parseToArray = (value) => {
      if (!value) return [];
      return Array.isArray(value) ? value : value.split(","); // Split if it's a comma-separated string
    };

    const filters = {
      ...(search && {
        $or: [
          { "personalInfo.firstName": { $regex: new RegExp(search, "i") } }, // Case-insensitive
          { "personalInfo.lastName": { $regex: new RegExp(search, "i") } }, // Case-insensitive
        ],
      }),
      ...(state && {
        "personalInfo.address.state": { $in: parseToArray(state, "i") }, // Case-insensitive
      }),
      ...(formation && {
        "employmentInfo.formation": { $in: parseToArray(formation) },
      }),
      ...(course && {
        "employmentInfo.course": { $in: parseToArray(course) },
      }),
    };

    const sort = sortBy ? { [sortBy]: 1 } : { createdAt: -1 }; // Default sort by `createdAt` in descending order

    const teachers = await Teacher.find(filters)
      .populate({
        path: "employmentInfo.formation",
        select: "name _id",
      })
      .populate({
        path: "employmentInfo.course",
        select: "name _id",
      });
    res.status(200).json(teachers);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getTeacherById = async (req, res) => {
  try {
    const teacher = await Teacher.findById(req.params.id)
      .populate({
        path: "employmentInfo.formation",
        select: "name _id",
      })
      .populate({
        path: "employmentInfo.course",
        select: "name _id",
      });
    if (!teacher) {
      return res.status(404).json({ error: "Teacher not found" });
    }
    res.status(200).json(teacher);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Update a teacher
const updateTeacher = async (req, res) => {
  const teacherId = req.params.id; // Get the teacher's ID from the URL parameter
  const updatedTeacherData = req.body;
  try {
    // Find the teacher by ID and update it with the new data
    const teacher = await Teacher.findById(teacherId);

    if (!teacher) {
      return res.status(404).json({ message: "Teacher not found" });
    }

    // Update the teacher's data with the new values
    teacher.personalInfo =
      updatedTeacherData.personalInfo || teacher.personalInfo;
    teacher.employmentInfo =
      updatedTeacherData.employmentInfo || teacher.employmentInfo;
    teacher.salaryInfo = updatedTeacherData.salaryInfo || teacher.salaryInfo;

    // Save the updated teacher document
    await teacher.save();

    // Respond with a success message and the updated teacher data
    return res.status(200).json({
      message: "Teacher updated successfully",
      data: teacher,
    });
  } catch (error) {
    console.error("Error updating teacher:", error);
    return res
      .status(500)
      .json({ message: "Server error", error: error.message });
  }
};

const deleteTeacher = async (req, res) => {
  try {
    const teacher = await Teacher.findByIdAndDelete(req.params.id);
    if (!teacher) {
      return res.status(404).json({ error: "Teacher not found" });
    }
    res.status(200).json({ message: "Teacher deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

////////////// SALARY ////////////////

const calculateSalary = async (teacherId, bonuses = [], deductions = []) => {
  const teacher = await Teacher.findById(teacherId);
  if (!teacher) throw new Error("Teacher not found");

  const baseAmount =
    teacher.salaryInfo.hourlyRate * teacher.salaryInfo.workHours;

  const totalBonuses = bonuses.reduce(
    (sum, bonus) => sum + (bonus.amount || 0),
    0
  );
  const totalDeductions = deductions.reduce(
    (sum, deduction) => sum + (deduction.amount || 0),
    0
  );

  return baseAmount + totalBonuses - totalDeductions;
};

const createSalary = async (req, res) => {
  try {
    const { teacherId, method, details, month, paymentDate } = req.body;
    const { bonuses = [], deductions = [] } = details || {};

    const amount = await calculateSalary(teacherId, bonuses, deductions);

    const salary = new Salary({
      teacherId,
      method,
      amount,
      details: { bonuses, deductions },
      month,
      paymentDate,
    });

    const savedSalary = await salary.save();
    res.status(201).json(savedSalary);
  } catch (error) {
    console.error("Error during salary creation:", error);
    res.status(500).json({ error: error.message });
  }
};

const getAllSalaries = async (req, res) => {
  try {
    const salaries = await Salary.find().populate(
      "teacherId",
      "personalInfo.firstName personalInfo.lastName"
    );
    res.status(200).json(salaries);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const updateSalary = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      method,
      bonuses = [],
      deductions = [],
      paymentDate,
      paid,
    } = req.body;

    const salary = await Salary.findById(id);
    if (!salary) return res.status(404).json({ error: "Salary not found" });

    // Recalculate the salary amount if bonuses or deductions are updated
    if (bonuses.length || deductions.length) {
      salary.amount = await calculateSalary(
        salary.teacherId,
        bonuses,
        deductions
      );
    }

    salary.method = method || salary.method;
    salary.details.bonuses = bonuses;
    salary.details.deductions = deductions;
    salary.paymentDate = paymentDate || salary.paymentDate;
    salary.paid = paid !== undefined ? paid : salary.paid;

    const updatedSalary = await salary.save();
    res.status(200).json(updatedSalary);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const deleteSalary = async (req, res) => {
  try {
    const { id } = req.params;
    const salary = await Salary.findByIdAndDelete(id);
    if (!salary) return res.status(404).json({ error: "Salary not found" });
    res.status(200).json({ message: "Salary deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getSalaryById = async (req, res) => {
  try {
    const { id } = req.params;
    const salary = await Salary.findById(id).populate({
      path: "teacherId",
      select: "personalInfo salaryInfo employmentInfo",
      populate: {
        path: "employmentInfo.formation", 
        select: "_id name",
      },
    });
    if (!salary) return res.status(404).json({ error: "Salary not found" });
    res.status(200).json(salary);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getSalariesByTeacherId = async (req, res) => {
  try {
    const { teacherId } = req.params;
    const salaries = await Salary.find({ teacherId }).populate(
      "teacherId",
      "personalInfo.firstName personalInfo.lastName"
    );
    if (!salaries || salaries.length === 0)
      return res
        .status(404)
        .json({ error: "No salaries found for this teacher" });
    res.status(200).json(salaries);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

////////////////////////

const getTeacherSchedule = async (req, res) => {
  try {
    const teacherId = req.params.teacherId;

    // Fetch the teacher's schedule from the Schedule collection
    const schedule = await Schedule.find({
      "days.times.teacher": teacherId,
    })
      .populate({
        path: "classId",
        populate: {
          path: "formationId", // Populate formationId within classId
          select: "name", // Adjust this to select specific fields of formationId
        },
      }) 
      .populate("days.times.room", "nameSalle") // Populate room name, adjust as needed
      .populate("days.times.course", "name") // Populate course name, adjust as needed
      .populate("days.times.teacher", "_id personalInfo"); // Populate teacher name (in case it's required)

    if (!schedule || schedule.length === 0) {
      return res
        .status(404)
        .json({ message: "Schedule not found for this teacher" });
    }

    // Return the teacher's schedule
    return res.status(200).json(schedule);
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({
        message: "An error occurred while fetching the schedule",
        error,
      });
  }
};

module.exports = {
  createTeacher,
  getAllTeachers,
  getTeacherById,
  updateTeacher,
  deleteTeacher,
  createSalary,
  updateSalary,
  deleteSalary,
  getAllSalaries,
  getSalariesByTeacherId,
  getSalaryById,
  getTeacherSchedule,
};