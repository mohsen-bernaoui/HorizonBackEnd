const express = require('express');
const router = express.Router();
const invoiceController = require('../controllers/invoiceController');
const { checkToken } = require("../middlewares/authentication");
const logApiUsage = require("../middlewares/logApiUsage");


router.post('/add',checkToken,logApiUsage, invoiceController.addInvoice);
router.get(
  "/getInvoiceById/:studentId",
  invoiceController.getInvoiceByStudentId
);
router.get(
  "/getInvoiceWithStudentInfo/:invoiceId",
  invoiceController.getInvoiceWithStudentInfo
);
router.put(
  "/updateInvoice/:studentId/:invoiceId",
  invoiceController.updateInvoice
);
router.put(
  "/updateInvoiceStatus/:id/:status",
  invoiceController.updateInvoiceStatus
);
router.get(
  "/getAllInvoices",
  invoiceController.get_All_Invoices
);
router.get(
  "/getInvoicesByCurrentMonthAndYear",
  invoiceController.getInvoicesByCurrentMonthAndYear
);
router.delete(
  "/deleteInvoiceById/:id",
  invoiceController.deleteInvoiceById
);


module.exports = router;