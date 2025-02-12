const express = require('express');
const router = express.Router();
const payementController = require('../controllers/paymentController');
const { checkToken } = require("../middlewares/authentication");
const logApiUsage = require("../middlewares/logApiUsage");
 
router.post("/add",
   payementController.addPayment
);
router.put(
  "/UpdateReceipt/:paymentId",
  payementController.updateReceipt
);
router.get(
  "/getPaymentsByStudentId/:studentId",
  payementController.getPaymentsByStudentId
);
router.get(
  "/receiptPDF/:paymentId",
  payementController.exportReceiptAsPDF
);
router.delete(
  "/deletePayment/:paymentId",
  payementController.deletePayment
);


module.exports = router;