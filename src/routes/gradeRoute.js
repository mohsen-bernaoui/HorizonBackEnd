const express = require('express');
const router = express.Router();
const gradeController = require('../controllers/gradeController');

// Add a new Grade
router.post('/addGrade', gradeController.addGrade);

//get All Grade
router.get('/AllGrades', gradeController.getAllGrades);

//get Grade par son id 
router.get('/grades/:id', gradeController.getGradeById);

//update Grade
router.put('/updategrades/:id', gradeController.updateGradeById);

//get classe by id +coursesList
router.get('/EtudiantsCourses/:classId', gradeController.getClassAndFormation);

// get grades by Id Student
router.get('/studiantgrades/:studentId', gradeController.getGradesbyIdStudent);

// get grades by Id Class
router.get('/gradesByClassId/:classID', gradeController.getGradesByClassId);











module.exports = router;