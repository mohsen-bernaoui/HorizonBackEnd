const Class = require('../models/class');
const Absence = require('../models/Absences'); 
const Student = require('../models/student');
const Formation = require('../models/formation');





// récupérer la liste des étudiants d'une classe donnée
const listeEtudiantsByClass = async (req, res) => {
    try {
        const classId = req.params.classId;

        // Cherchez la classe avec les IDs des étudiants et populates les détails de chaque étudiant
        const classData = await Class.findById(classId).populate({
            path: 'students.studentId', 
            select: 'personalInfo.firstName personalInfo.lastName'
        });

        if (!classData) {
            return res.status(404).json({ message: 'Classe non trouvée.' });
        }

        // Extraire les noms et prénoms des étudiants
        const students = classData.students.map(student => ({
            studentId: student.studentId._id,
            firstName: student.studentId.personalInfo.firstName,
            lastName: student.studentId.personalInfo.lastName
        }));

        // Réponse avec la liste des étudiants
        res.status(200).json(students);
    } catch (error) {
        res.status(500).json({ error: 'Erreur lors de la récupération des étudiants.' });
    }
};

// enregistrer la présence ou absence pour une classe
const AjoutAbsence = async (req, res) => {
    try {
        const classId = req.params.classId;
        const { attendance, timeStart, timeEnd, courseName, dayScheme } = req.body;

        // Validation des paramètres du corps de la requête
        if (!Array.isArray(attendance) || !classId || !courseName || !dayScheme || dayScheme.length === 0) {
            return res.status(400).json({ error: 'Paramètres manquants ou invalides.' });
        }

        // Pour chaque étudiant dans l'appel
        for (let record of attendance) {
            const { studentId, present, reason } = record;

            if (!studentId) {
                continue; // Si studentId est manquant, on passe à l'enregistrement suivant
            }

            const absenceReason = present ? null : (reason || 'non justifiée'); // Si absent, la raison par défaut est 'non justifiée'

            // Si l'étudiant est absent, créer une absence dans le modèle Absence
            if (!present) {
                // Créer une absence dans le modèle Absence
                const newAbsence = await Absence.create({
                    studentId,
                    classId,
                    reason: absenceReason,
                    courseName,
                    dayScheme
                });

                // Ajouter l'ID de l'absence directement au tableau absences dans le modèle Student
                await Student.findByIdAndUpdate(
                    studentId,
                    { $push: { 'academicRecords.absences': { absenceId: newAbsence._id } } },
                    { new: true, useFindAndModify: false }
                );
            }
        }

        res.status(200).json({ message: 'Appel enregistré avec succès.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Erreur lors de l\'enregistrement de l\'appel.' });
    }
};




// affichage des absences pour chaque etudiant 
const getStudentAbsences = async (req, res) => {
    try {
        const studentId = req.params.studentId;

        if (!studentId) {
            return res.status(400).json({ error: "ID de l'étudiant manquant." });
        }

        // Récupérer les absences de l'étudiant
        const absences = await Absence.find({ studentId }).exec();

        if (!absences.length) {
            return res.status(404).json({ message: "Aucune absence trouvée pour cet étudiant." });
        }

        // Préparer la structure pour regrouper les absences par formation
        const absencesByFormation = {};

        for (const absence of absences) {
            // Trouver la classe associée
            const classData = await Class.findById(absence.classId).exec();
            if (!classData) continue;

            // Trouver la formation associée à la classe
            const formationData = await Formation.findById(classData.formationId).exec();
            if (!formationData) continue;

            const formationId = formationData._id;

            // Ajouter les absences dans la formation correspondante
            if (!absencesByFormation[formationId]) {
                absencesByFormation[formationId] = {
                    formationName: formationData.name,
                    formationLevel: formationData.level,
                    classLevel: classData.level,
                    absences: [],
                    totalAbsences: 0,
                };
            }

            absencesByFormation[formationId].absences.push({
                id: absence._id, // ID de l'absence
                courseName: absence.courseName,
                absencesDetails: absence.dayScheme.map(dayScheme => ({
                    day: dayScheme.day.toISOString(), // Date au format ISO 8601
                    times: dayScheme.times.map(timeSlot => ({
                        timeStart: timeSlot.timeStart,
                        timeEnd: timeSlot.timeEnd
                    }))
                })),
                reason: absence.reason || 'Non justifiée',
            });

            absencesByFormation[formationId].totalAbsences += 1;
        }

        // Convertir les absences regroupées en tableau pour faciliter l'affichage
        const formattedData = Object.values(absencesByFormation);

        // Calculer le total global des absences
        const totalAbsences = absences.reduce((sum) => sum + 1, 0);

        res.status(200).json({
            groupedAbsences: formattedData,
            totalAbsences
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Erreur lors de la récupération des absences.' });
    }
};



// Affiche la liste de cours pour chaque classe 
const getClassCourses = async (req, res) => {
    try {
        const classId = req.params.classId; // Récupération de l'ID de la classe depuis les paramètres de la requête
        
        // Récupérer la classe par son ID
        const classData = await Class.findById(classId);
        
        if (!classData) {
            return res.status(404).json({ message: 'Classe non trouvée' });
        }

        // Récupérer la formationId depuis la classe
        const formationId = classData.formationId;

        // Chercher la formation associée
        const formation = await Formation.findById(formationId).populate('courses.courseId'); // Récupérer aussi les détails des cours
        
        if (!formation) {
            return res.status(404).json({ message: 'Formation non trouvée' });
        }

        // Renvoyer la liste des cours de la formation
        return res.status(200).json({ courses: formation.courses });
    } catch (error) {
        console.error('Erreur lors de la récupération des cours:', error);
        return res.status(500).json({ message: 'Erreur serveur' });
    }
};

//modifier le raison de l'absence a partir de absenceId
const updateAbsenceReason = async (req, res) => {
    try {
        const absenceId = req.params.absenceId; // Récupérer l'ID de l'absence à partir des paramètres de la requête
        const newReason = req.body.reason; // Récupérer la nouvelle raison à partir du corps de la requête

        

        // Vérifier si l'ID de l'absence et la nouvelle raison sont fournis
        if (!absenceId) {
            return res.status(400).json({ error: "ID de l'absence manquant." });
        }
        if (!newReason) {
            return res.status(400).json({ error: "Nouvelle raison manquante." });
        }

        // Rechercher l'absence par ID et mettre à jour la raison
        const updatedAbsence = await Absence.findByIdAndUpdate(
            absenceId,
            { reason: newReason },
            { new: true } // Retourne le document mis à jour
        );

        // Si l'absence n'est pas trouvée
        if (!updatedAbsence) {
            return res.status(404).json({ message: "Absence non trouvée." });
        }

        // Retourner la réponse avec la nouvelle raison mise à jour
        res.status(200).json({
            message: "Raison de l'absence mise à jour avec succès.",
            updatedAbsence
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erreur lors de la mise à jour de la raison de l'absence." });
    }
};









module.exports = {
    listeEtudiantsByClass,
    AjoutAbsence,
    getStudentAbsences,
    getClassCourses,
    updateAbsenceReason,


    

  
};