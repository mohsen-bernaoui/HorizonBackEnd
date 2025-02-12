const express = require('express');
const router = express.Router();
const diplomaController = require('../controllers/diplomaController');

// Route pour ajouter un diplôme
router.post('/addiploma', diplomaController.addDiploma);
// Route pour récupérer les informations de diplôme par studentId
router.get('/diplomeByStudentId/:studentId', diplomaController.getDiplomaDetailsByStudentId);
//telecharger le diplome en PDF
router.get('/downloadAttestation/:diplomaId', diplomaController.downloadAttestationPDF);
//delete diploma
router.delete("/delete/:diplomaId",diplomaController.deleteDiplomaById);
//get diplomas by classID
router.get("/diplomas/:classId",diplomaController.getDiplomasByClassId);


module.exports = router;
