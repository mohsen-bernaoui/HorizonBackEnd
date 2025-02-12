const Student = require("../models/student");
const Formation = require("../models/formation");
const Invoice = require("../models/invoice");
const mongoose = require("mongoose");
const Course = require("../models/course");

const addStudent = async (req, res) => {
  try {
    const studentData = req.body;

    // Créer un nouvel étudiant
    const newStudent = new Student(studentData);
    await newStudent.save();

    // Récupérer les informations de la formation associée à l'étudiant
    const formations = await Formation.findById(
      newStudent.enrollmentInfo.formationId
    );

    if (!formations) {
      return res
        .status(404)
        .json({ message: "Formation not found for the student" });
    }

    // Calculer le montant de la facture en fonction des frais de formation
    const totalAmount =
      (formations.tuitionFee || 0) + (formations.registrationFee || 0);

    // Récupérer l'option du type de facture et du pourcentage de réduction depuis la requête
    const { invoiceType = "monthly", discountPercentage = 0 } = req.body;

    // Calculer le montant total avec réduction
    const discountedAmount = totalAmount * (1 - discountPercentage / 100);

    // Créer une nouvelle facture pour l'étudiant
    const newInvoice = new Invoice({
      studentId: new mongoose.Types.ObjectId(newStudent._id),
      date: new Date(),
      formations: [
        {
          formationId: formations._id,
          amount: discountedAmount,
        },
      ],
      invoiceType,
      discountPercentage,
      totalAmount: discountedAmount,
      status: "unpaid",
    });

    await newInvoice.save();

    // Associer la facture à l'étudiant
    newStudent.billingInfo.invoices.push({ invoiceId: newInvoice._id });
    await newStudent.save();

    res.status(201).json({
      student: newStudent,
      invoice: newInvoice,
    });
  } catch (error) {
    console.error("Error creating student or invoice:", error);
    res.status(400).json({ message: error.message });
  }
};

const getAllStudents = async (req, res) => {
  try {
    const { search, state, formation, classId, sortBy } = req.query;

    // Helper function to ensure arrays are handled correctly
    const parseToArray = (value) => {
      if (!value) return [];
      return Array.isArray(value) ? value : value.split(","); // Split if it's a comma-separated string
    };

    // Build the query filters dynamically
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
        "enrollmentInfo.formationId": { $in: parseToArray(formation) },
      }),
      ...(classId && {
        "enrollmentInfo.classId": { $in: parseToArray(classId) },
      }),
    };

    // Apply sorting logic
    const sort = sortBy ? { [sortBy]: 1 } : { createdAt: -1 }; // Default sort by `createdAt` in descending order

    // Fetch students from the database with filtering and sorting
    const students = await Student.find(filters)
      .populate({
        path: "enrollmentInfo.formationId",
        select: "name",
      })
      .populate({
        path: "enrollmentInfo.classId",
        select: "level",
      })
      .sort(sort); // Apply sorting

    // Send the response with the students list
    res.status(200).json(students);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteStudentById = async (req, res) => {
  const studentId = req.params.id;
  try {
    // Chercher l'étudiant
    const student = await Student.findById(studentId);

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    // Supprimer toutes les factures associées à cet étudiant
    const invoicesToDelete = student.billingInfo.invoices.map(
      (invoice) => invoice.invoiceId
    );
    await Invoice.deleteMany({ _id: { $in: invoicesToDelete } });

    // Supprimer l'étudiant
    await Student.findByIdAndDelete(studentId);

    res.status(200).json({
      message: "Student and associated invoices deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Error deleting student and invoices",
      error: error.message,
    });
  }
};

const getStudentById = async (req, res) => {
  try {
    const id = req.params.id;
    const student = await Student.findById(id)
      .populate({
        path: "enrollmentInfo.formationId",
        select: "name",
      })
      .populate({
        path: "enrollmentInfo.classId",
        select: "level",
      });
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }
    res.json(student);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const editStudent = async (req, res) => {
  const studentId = req.params.id;
  const updatedData = req.body;
  try {
    // Directly format the data from the request body
    const formattedData = {};

    if (updatedData.personalInfo) {
      formattedData.personalInfo = {};

      // Update fields only if they exist in the request body
      if (updatedData.personalInfo.firstName)
        formattedData.personalInfo.firstName =
          updatedData.personalInfo.firstName;
      if (updatedData.personalInfo.lastName)
        formattedData.personalInfo.lastName = updatedData.personalInfo.lastName;
      if (updatedData.personalInfo.dateOfBirth)
        formattedData.personalInfo.dateOfBirth =
          updatedData.personalInfo.dateOfBirth;
      if (updatedData.personalInfo.address)
        formattedData.personalInfo.address = updatedData.personalInfo.address;
      if (updatedData.personalInfo.phoneNumber)
        formattedData.personalInfo.phoneNumber =
          updatedData.personalInfo.phoneNumber;
      if (updatedData.personalInfo.email)
        formattedData.personalInfo.email = updatedData.personalInfo.email;
    }

    if (updatedData.enrollmentInfo) {
      formattedData.enrollmentInfo = {};

      // Update fields only if they exist in the request body
      if (updatedData.enrollmentInfo.registrationDate)
        formattedData.enrollmentInfo.registrationDate =
          updatedData.enrollmentInfo.registrationDate;
      if (updatedData.enrollmentInfo.formationId)
        formattedData.enrollmentInfo.formationId =
          updatedData.enrollmentInfo.formationId;
      if (updatedData.enrollmentInfo.classId)
        formattedData.enrollmentInfo.classId =
          updatedData.enrollmentInfo.classId;
    }

    // Perform the update
    const updatedStudent = await Student.findByIdAndUpdate(
      studentId,
      formattedData,
      {
        new: true, // Return the updated document
        runValidators: true, // Validate data before saving
      }
    );

    if (!updatedStudent) {
      return res.status(404).json({ message: "Student not found" });
    }

    res.status(200).json(updatedStudent);
  } catch (error) {
    console.error("Error updating student:", error);
    res
      .status(400)
      .json({ message: "Failed to update student", error: error.message });
  }
};

const getFormationByStudentId = async (req, res) => {
  try {
    const studentId = req.params.id;
    // Retrieve the student by ID and populate the formationId field
    const student = await Student.findById(studentId).populate({
      path: "enrollmentInfo.formationId",
      select: "name type description level registrationFee tuitionFee courses",
    });

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    // Get the formation details from the student object
    const formation = student.enrollmentInfo.formationId;

    if (!formation) {
      return res
        .status(404)
        .json({ message: "Formation not found for this student" });
    }

    res.status(200).json(formation);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getUnassignedStudents = async (req, res) => {
  try {
    const unassignedStudents = await Student.find({
      "enrollmentInfo.classId": { $exists: false },
    });

    res.status(200).json(unassignedStudents);
  } catch (err) {
    res.status(500).json({
      message: "Error fetching unassigned students",
      error: err.message,
    });
  }
};
const getStudentsForClassEdit = async (req, res) => {
  const { classId } = req.params;

  try {
    const assignedStudents = await Student.find({
      "enrollmentInfo.classId": classId,
    });

    const unassignedStudents = await Student.find({
      "enrollmentInfo.classId": { $exists: false },
    });

    res.status(200).json({
      assignedStudents,
      unassignedStudents,
    });
  } catch (err) {
    res.status(500).json({
      message: "Error fetching students for editing class",
      error: err.message,
    });
  }
};
module.exports = {
  addStudent,
  getAllStudents,
  deleteStudentById,
  getStudentById,
  editStudent,
  getFormationByStudentId,
  getUnassignedStudents,
  getStudentsForClassEdit,
};
