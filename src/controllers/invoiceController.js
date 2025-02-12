const mongoose = require("mongoose");
const Student = require("../models/student");
const Invoice = require("../models/invoice");
const Formation = require("../models/formation");
const Payment = require("../models/payment")

const addInvoice = async (req, res) => {
  try {
    const { studentId, date, status } = req.body;

    // Verify if the student exists and populate formationId within the formations array
    const student = await Student.findById(studentId).populate(
      "enrollmentInfo.formationId"
    );
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    // Retrieve formation details
    const formations = student.enrollmentInfo.formationId;
    if (!formations || formations.length === 0) {
      return res
        .status(404)
        .json({ message: "No formations found for the student" });
    }


    // Détails de la formation
    const amount =
      (formations.tuitionFee || 0) + (formations.registrationFee || 0);

    // Détails de la formation
    const formationDetails = [
      {
        formationId: formations._id,
        amount: amount,
      },
    ];


    // Calculez le montant total
    const totalAmount = formationDetails.reduce(
      (sum, formation) => sum + formation.amount,
      0
    );

    // Créez la nouvelle facture
    const newInvoice = new Invoice({
      studentId: new mongoose.Types.ObjectId(studentId),
      date,
      formations: formationDetails,
      totalAmount,
      status,
    });
    await newInvoice.save();

    // Mettez à jour les informations de facturation de l'étudiant
    student.billingInfo.invoices.push({ invoiceId: newInvoice._id });
    await student.save();

    res.status(201).json(newInvoice);
  } catch (error) {
    console.error("Erreur lors de la création de la facture:", error);
    res.status(400).json({ message: error.message });
  }
};

const getInvoiceByStudentId = async (req, res) => {
  try {
    const { studentId } = req.params;

    // Rechercher l'étudiant par son ID
    const student = await Student.findById(studentId).populate({
      path: "billingInfo.invoices.invoiceId",
      select: "date", // Sélectionner la date de la facture
    });

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    const invoices = student.billingInfo.invoices;

    if (invoices.length === 0) {
      return res
        .status(404)
        .json({ message: "No invoices found for this student" });
    }

    // Trier les factures par date (la plus récente en premier)
    const sortedInvoices = invoices.sort((a, b) => {
      return new Date(b.invoiceId.date) - new Date(a.invoiceId.date);
    });

    // Récupérer la facture la plus récente
    const recentInvoiceId = sortedInvoices[0]?.invoiceId;

    if (!recentInvoiceId) {
      return res
        .status(404)
        .json({ message: "No recent invoice found for this student" });
    }

    const recentInvoice = await Invoice.findById(recentInvoiceId)
      .populate({
        path: "studentId",
        select: "personalInfo enrollmentInfo",
        populate: {
          path: "enrollmentInfo.formationId",
          select: "tuitionFee registrationFee",
        },
      })
      .populate({
        path: "formations.formationId",
        select: "tuitionFee registrationFee",
      });

    if (!recentInvoice) {
      return res.status(404).json({ message: "Recent invoice not found" });
    }

    // Retourner la facture la plus récente
    return res.status(200).json({
      ...recentInvoice.toObject(),
      studentId: recentInvoice.studentId._id,
    });
  } catch (error) {
    console.error("Error retrieving invoices by studentId:", error);
    res.status(500).json({ message: error.message });
  }
};


const getInvoiceWithStudentInfo = async (req, res) => {
  try {
    const { invoiceId } = req.params;

    // 1. Récupérer la facture via son invoiceId
    const invoice = await Invoice.findById(invoiceId).populate({
      path: 'formations.formationId', // Populate formation details in the invoice
      select: 'tuitionFee registrationFee',
    });

    // Vérifier si la facture existe
    if (!invoice) {
      return res.status(404).json({ message: "Invoice not found" });
    }

    // 2. Récupérer les informations de l'étudiant via studentId de la facture
    const student = await Student.findById(invoice.studentId).populate({
      path: 'enrollmentInfo.formationId', // Populate the formation details
      select: 'name tuitionFee registrationFee',
    });

    // Vérifier si l'étudiant existe
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    // 3. Retourner les informations de la facture ainsi que les informations de l'étudiant
    return res.status(200).json({
      invoice: invoice, // Facture récupérée
      student: {
        personalInfo: student.personalInfo,
        enrollmentInfo: student.enrollmentInfo,
        billingInfo: student.billingInfo, // Inclut les factures et paiements si besoin
      },
    });
  } catch (error) {
    console.error("Error retrieving invoice with student info:", error);
    res.status(500).json({ message: error.message });
  }
};


const updateInvoice = async (req, res) => {
  try {
    const { studentId, invoiceId } = req.params; // L'ID de l'étudiant et l'ID de la facture
    const { date, status, invoiceType, discountPercentage } = req.body; // Ajout de discountPercentage

    // Rechercher la facture en fonction de l'ID de la facture et de l'ID de l'étudiant
    const invoiceDetails = await Invoice.findOne({
      _id: invoiceId,
      studentId: studentId, // Assurez-vous que cet ID correspond bien à celui de l'étudiant
    }).populate("formations.formationId");

    if (!invoiceDetails) {
      return res.status(404).json({ message: "Invoice not found for this student" });
    }

    // Mettre à jour les détails de la facture si fournis
    if (date) invoiceDetails.date = date;
    if (status) invoiceDetails.status = status;
    if (invoiceType) invoiceDetails.invoiceType = invoiceType; // Mise à jour de invoiceType

    // Mettre à jour le pourcentage de remise, s'il est fourni
    if (discountPercentage !== undefined) {
      if (discountPercentage < 0 || discountPercentage > 100) {
        return res.status(400).json({ message: "Discount percentage must be between 0 and 100." });
      }
      invoiceDetails.discountPercentage = discountPercentage;
    }

    // Recalculer les montants en fonction des formations
    const updatedFormations = await Promise.all(
      invoiceDetails.formations.map(async (formation) => {
        const formationDetails = await Formation.findById(formation.formationId);
        if (formationDetails) {
          formation.amount =
            (formationDetails.tuitionFee || 0) + (formationDetails.registrationFee || 0);
        }
        return formation;
      })
    );

    invoiceDetails.formations = updatedFormations;

    // Calculez le montant total avant remise
    let totalAmount = updatedFormations.reduce(
      (sum, formation) => sum + formation.amount,
      0
    );

    // Appliquez la remise si le pourcentage de remise est défini
    if (invoiceDetails.discountPercentage > 0) {
      const discountAmount = (totalAmount * invoiceDetails.discountPercentage) / 100;
      totalAmount = totalAmount - discountAmount;
    }

    // Mettre à jour le montant total après remise
    invoiceDetails.totalAmount = totalAmount;

    // Enregistrer les modifications
    await invoiceDetails.save();

    res.status(200).json(invoiceDetails);
  } catch (error) {
    console.error("Erreur lors de la mise à jour de la facture:", error);
    res.status(400).json({ message: error.message });
  }
};


const get_All_Invoices = async (req, res) => {
  try {
      // Récupérer toutes les factures en populant les informations de l'étudiant
      const invoices = await Invoice.find().populate({
          path: 'studentId', // Champ de référence pour l'étudiant
          select: 'personalInfo', // Sélectionne uniquement les informations personnelles
      });

      // Récupérer les paiements associés à chaque facture et les informations de formation
      const invoicesWithStudentNamesAndPayments = await Promise.all(
          invoices.map(async (invoice) => {
              const { firstName, lastName } = invoice.studentId.personalInfo;

              // Récupérer tous les paiements associés à cette facture
              const payments = await Payment.find({ invoiceId: invoice._id });

              // Assurez-vous que la référence à la formation est correcte
              const formationInfo = await Formation.findOne({ _id: invoice.formations[0].formationId });

              return {
                  ...invoice.toObject(), // Convertir en objet pour manipulation
                  studentName: {
                      firstName,
                      lastName,
                  },
                  payments,
                  formationInfo, // Ajouter les informations de formation
              };
          })
      );

      res.status(200).json(invoicesWithStudentNamesAndPayments);
  } catch (err) {
      console.error("Erreur lors de la récupération des factures:", err);
      res.status(500).json({ message: "Internal server error" });
  }
}; 

const getInvoicesByCurrentMonthAndYear = async (req, res) => {
  try {
    // Obtenir la date actuelle
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth(); // Les mois sont indexés de 0 à 11

    // Construire les dates de début et de fin du mois actuel
    const startOfMonth = new Date(year, month, 1);
    const endOfMonth = new Date(year, month + 1, 0, 23, 59, 59, 999);

    // Trouver tous les paiements dans ce mois et cette année
    const payments = await Payment.find({
      date: {
        $gte: startOfMonth,
        $lte: endOfMonth,
      },
    });

    if (payments.length === 0) {
      return res.status(404).json({ message: "No payments found for the current month and year" });
    }

    // Récupérer les IDs des factures associées à ces paiements
    const invoiceIds = [...new Set(payments.map(payment => payment.invoiceId.toString()))];

    // Trouver les factures associées à ces IDs
    const invoices = await Invoice.find({
      _id: { $in: invoiceIds }
    })
    .populate({
      path: 'studentId',
      select: 'personalInfo',
    })
    .populate({
      path: 'formations.formationId',
      select: 'tuitionFee registrationFee name', // Ajoutez le champ name si nécessaire
    });

    // Inclure les paiements et les informations de formation dans les factures
    const invoicesWithDetails = await Promise.all(
      invoices.map(async (invoice) => {
        const { firstName, lastName } = invoice.studentId.personalInfo;

        // Récupérer les paiements associés à cette facture
        const invoicePayments = await Payment.find({ invoiceId: invoice._id });

        // Obtenir les détails de la formation
        const formationDetails = await Promise.all(
          invoice.formations.map(async (formation) => {
            const formationInfo = await Formation.findById(formation.formationId);
            return {
              formationId: formation.formationId,
              tuitionFee: formationInfo?.tuitionFee || 0,
              registrationFee: formationInfo?.registrationFee || 0,
              name: formationInfo?.name || 'Unknown',
            };
          })
        );

        return {
          ...invoice.toObject(),
          studentName: {
            firstName,
            lastName,
          },
          payments: invoicePayments,
          formationInfo: formationDetails,
        };
      })
    );

    res.status(200).json(invoicesWithDetails);
  } catch (error) {
    console.error("Error retrieving invoices by current month and year:", error);
    res.status(500).json({ message: error.message });
  }
};
  

const deleteInvoiceById = async (req, res) => {
  const id = req.params.id;

  try {
    const invoice = await Invoice.findByIdAndDelete(id);

    if (!invoice) {
      return res.status(404).send();
    }

    res.status(200).send(invoice);
  } catch (error) {
    res.status(500).send(error);
  }
};

const updateInvoiceStatus = async (req, res) => {
  try {
    const { id, status } = req.params;

    // Vérifiez que le statut est "paid" ou "unpaid"
    if (status !== "paid" && status !== "unpaid") {
      return res.status(400).json({ message: "Invalid status. Must be 'paid' or 'unpaid'." });
    }

    const invoice = await Invoice.findById(id);

    if (!invoice) {
      return res.status(404).json({ message: "Invoice not found" });
    }

    invoice.status = status;
    await invoice.save();

    res.status(200).json(invoice);
  } catch (error) {
    console.error("Erreur lors de la mise à jour du statut de la facture:", error);
    res.status(400).json({ message: error.message });
  }
};



module.exports = {
  addInvoice,
  getInvoiceByStudentId,
  updateInvoice,
  get_All_Invoices,
  deleteInvoiceById,
  updateInvoiceStatus,
  getInvoiceWithStudentInfo,
  getInvoicesByCurrentMonthAndYear,
};
