const Grade = require('../models/grade');
const Student = require('../models/student');
const Class = require('../models/class');
const Formation = require('../models/formation');


// Add new Grades
const addGrade = async (req, res) => {
    try {
        // Extraire les données des grades depuis la requête
        const gradesData = req.body.grades;

        // Accumuler les résultats des opérations
        let results = {
            updated: [], // Notes mises à jour
            added: [],   // Nouvelles notes ajoutées
            errors: []   // Erreurs rencontrées
        };

        for (const gradeData of gradesData) {
            try {
                // Vérifier si le grade existe déjà en tenant compte de studentId, courseId et classId
                const existingGrade = await Grade.findOne({
                    studentId: gradeData.studentId,
                    courseId: gradeData.courseId,
                    classId: gradeData.classId, // Ajout de la vérification de classId
                });

                if (existingGrade) {
                    // Si le grade existe déjà, mettre à jour la note
                    existingGrade.grade = gradeData.grade;
                    existingGrade.updatedGrade = new Date(); // Mettre à jour la date de modification
                    await existingGrade.save();

                    results.updated.push({
                        studentId: gradeData.studentId,
                        courseId: gradeData.courseId,
                        classId: gradeData.classId,
                        message: 'La note a été mise à jour avec succès'
                    });

                    continue; // Passer au grade suivant
                }

                // Si le grade n'existe pas, créer un nouveau grade avec la date de création actuelle
                const newGrade = new Grade({
                    ...gradeData,
                    dateCreated: new Date(), // Initialisation de la date de création
                    updatedGrade: new Date() // Initialisation de la date de mise à jour
                });

                await newGrade.save();

                // Mettre à jour l'étudiant avec l'ID du nouveau grade
                await Student.findByIdAndUpdate(
                    gradeData.studentId,
                    { $push: { 'academicRecords.grades': { gradeId: newGrade._id } } },
                    { new: true, useFindAndModify: false }
                );

                // Mettre à jour la classe avec l'ID du nouveau grade
                await Class.findByIdAndUpdate(
                    gradeData.classId,
                    { $push: { 'grades': { gradeId: newGrade._id } } },
                    { new: true, useFindAndModify: false }
                );

                // Ajouter le grade aux résultats ajoutés
                results.added.push(newGrade);

            } catch (innerError) {
                console.error(`Error processing grade for student ${gradeData.studentId} and course ${gradeData.courseId}:`, innerError);
                results.errors.push({
                    studentId: gradeData.studentId,
                    courseId: gradeData.courseId,
                    classId: gradeData.classId,
                    message: innerError.message
                });
            }
        }

        // Renvoyer les résultats de l'opération
        res.status(200).json(results);
    } catch (error) {
        console.error('Error creating/updating grades:', error);
        res.status(400).json({ message: 'Erreur lors de la création ou mise à jour des notes' });
    }
};




//Get All Grade
const getAllGrades = async (req, res) => {
    try {
        const grades = await Grade.find().populate('studentId').populate('courseId');
        res.status(200).json(grades);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

//Get Grade By ID
const getGradeById = async (req, res) => {
    try {
        const gradeId = req.params.id;
        const grade = await Grade.findById(gradeId).populate('studentId').populate('courseId');
        if (!grade) {
            return res.status(404).json({ message: 'Grade not found' });
        }
        res.status(200).json(grade);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

//update Grade
const updateGradeById = async (req, res) => {
    try {
        const gradeId = req.params.id;
        const { grade } = req.body;

        // Trouver et mettre à jour la note du grade
        const updatedGrade = await Grade.findByIdAndUpdate(
            gradeId,
            { grade },
            { new: true, useFindAndModify: false }
        );

        if (!updatedGrade) {
            return res.status(404).json({ message: 'Grade not found' });
        }

        res.status(200).json(updatedGrade);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

//get classeById
const getClassById = async (classId) => {
    try {
        // Récupérer la classe par son ID
        const classData = await Class.findById(classId).populate('students.studentId');
        if (!classData) throw new Error('Class not found');

        // Récupérer la formation associée à cette classe
        const formationData = await Formation.findById(classData.formationId);
        if (!formationData) throw new Error('Formation not found');

        return { classData, formationData };
    } catch (error) {
        throw new Error(error.message);
    }
};


//get classe by id and get courses by id formation (course name)
const getClassAndFormation = async (req, res) => {
    try {
        const { classId } = req.params;
        const { classData, formationData } = await getClassById(classId);

        const studentList = classData.students.map(student => ({
            id: student.studentId._id,
            name: `${student.studentId.personalInfo.firstName} ${student.studentId.personalInfo.lastName}`
        }));

        const courseList = formationData.courses.map(course => ({
            id: course.courseId, // Ajoutez courseId ici
            name: course.courseName,
            coefficient: course.coefficient
        }));

        res.json({ students: studentList, courses: courseList });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

//get grades de chaque etudiant 

const getGradesbyIdStudent = async (req, res) => {
    const { studentId } = req.params;

    try {
        // Find the student by ID
        const student = await Student.findById(studentId).populate('academicRecords.grades.gradeId');
        if (!student) {
            return res.status(404).json({ message: 'Student not found' });
        }

        // Extract first name and last name
        const { firstName, lastName } = student.personalInfo;

        // Get the student's grades
        const grades = student.academicRecords.grades.map(record => record.gradeId);

        // Organize grades by formation and class
        const results = {};

        for (const grade of grades) {
            const classInfo = await Class.findById(grade.classId).populate('formationId');
            if (!classInfo || !classInfo.formationId) {
                continue; // Skip this grade
            }

            const formation = classInfo.formationId;

            if (!results[formation._id]) {
                results[formation._id] = {
                    formationName: formation.name,
                    formationType: formation.type,
                    formationLevel: formation.level,
                    courses: formation.courses.map(course => ({
                        courseId: course.courseId,
                        courseName: course.courseName,
                        coefficient: course.coefficient,
                        grade: 'No grade'
                    }))
                };
            }

            // Assign grades to courses
            const courseIndex = results[formation._id].courses.findIndex(course => course.courseId.equals(grade.courseId));
            if (courseIndex > -1) {
                results[formation._id].courses[courseIndex].grade = grade.grade;
            }
        }

        // Include first name and last name in the response
        res.json({
            studentName: `${firstName} ${lastName}`,
            grades: results
        });
    } catch (error) {
        console.error('Error fetching student grades:', error);
        res.status(500).json({ message: 'Server error' });
    }
};


// Fonction pour obtenir les notes d'une classe en fonction de son classID
const getGradesByClassId = async (req, res) => {
    const { classID } = req.params; // Récupérer le classID depuis les paramètres de la requête

    try {
        const grades = await Grade.find({ classId: classID });

        if (!grades || grades.length === 0) {
            return res.status(404).json({ message: 'Aucune note trouvée pour cette classe.' });
        }

        return res.status(200).json(grades);
    } catch (error) {
        console.error('Erreur lors de la récupération des notes :', error);
        return res.status(500).json({ message: 'Erreur serveur.' });
    }
};





module.exports ={
    addGrade,
    getAllGrades,
    getGradeById,
    updateGradeById,
    getClassAndFormation,
    getGradesbyIdStudent,
    getGradesByClassId 
}
