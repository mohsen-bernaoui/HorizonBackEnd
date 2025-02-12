const express = require('express');
const router = express.Router();
const absencesController = require('../controllers/absencesController');


//get liste des etudaints by classID
router.get('/etudiantsbyclassId/:classId', absencesController.listeEtudiantsByClass);
//ajout absence 
router.post('/ajouterAbsence/:classId', absencesController.AjoutAbsence);
//affiche les absences ppour chaque etudiant
router.get('/afficheAbsence/:studentId', absencesController.getStudentAbsences);
//affiche la liste des cours pour chaque classe
router.get('/coursByClassId/:classId', absencesController.getClassCourses);
//modifier absences by absenceId
router.put('/updateRaison/:absenceId', absencesController.updateAbsenceReason);




module.exports = router;