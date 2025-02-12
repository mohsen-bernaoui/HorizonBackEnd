const Course = require('../models/course');
const Teacher = require('../models/teacher');

// Add a new course
const addCourse = async (req, res) => {
    try {
        // Create and save the new course
        const course = new Course(req.body);
        await course.save();

        // Check if teacherIds are provided in the request body
        if (req.body.teacherIds && Array.isArray(req.body.teacherIds)) {
            for (const teacherId of req.body.teacherIds) {
                const teacher = await Teacher.findById(teacherId);
                
                // If teacher is found, update the teacher's courses array
                if (teacher) {
                    teacher.academicRecords.courses.push({ courseId: course._id });
                    await teacher.save();
                    console.log(`Teacher with ID ${teacherId} updated with new course`);
                } else {
                    console.log(`Teacher with ID ${teacherId} not found`);
                }
            }
        }

        // Return the course with the status 201 (Created)
        res.status(201).send(course);
    } catch (error) {
        // If there's an error, send a status 400 with the error message
        res.status(400).send(error);
    }
};
// Get all courses
const getAllCourses = async (req, res) => {
    try {
        const courses = await Course.find({})
            .populate({
                path: 'teacherIds', 
                model: 'Teacher',  
            }) 
            .exec(); 
        res.status(200).send(courses);
    } catch (error) {
        res.status(500).send(error);
    }
};

// Update a course by id
const updateCourseById = async (req, res) => {
    const id = req.params.id; // ID du cours à mettre à jour
    const updates = req.body; // Champs à mettre à jour, incluant teacherIds

    try {
        // Récupérer le cours actuel pour comparer les enseignants
        const existingCourse = await Course.findById(id);
        if (!existingCourse) {
            return res.status(404).send({ message: "Cours non trouvé." });
        }

        // Extraire les IDs des enseignants actuels et ceux mis à jour
        const currentTeacherIds = existingCourse.teacherIds || [];
        const updatedTeacherIds = updates.teacherIds || [];

        // Ajouter le cours aux enseignants nouvellement affectés
        const newTeacherIds = updatedTeacherIds.filter((teacherId) => !currentTeacherIds.includes(teacherId));
        await Promise.all(
            newTeacherIds.map(async (teacherId) => {
                const teacher = await Teacher.findById(teacherId);
                if (teacher) {
                    // Ajouter l'ID du cours à academicRecords.courses si non présent
                    const alreadyAssigned = teacher.academicRecords.courses.some((course) => course.courseId.equals(id));
                    if (!alreadyAssigned) {
                        teacher.academicRecords.courses.push({ courseId: id });
                        await teacher.save();
                    }
                }
            })
        );

        // Retirer le cours des enseignants qui ne sont plus affectés
        const removedTeacherIds = currentTeacherIds.filter((teacherId) => !updatedTeacherIds.includes(teacherId));
        await Promise.all(
            removedTeacherIds.map(async (teacherId) => {
                const teacher = await Teacher.findById(teacherId);
                if (teacher) {
                    teacher.academicRecords.courses = teacher.academicRecords.courses.filter(
                        (course) => !course.courseId.equals(id)
                    );
                    await teacher.save();
                }
            })
        );

        // Mettre à jour le cours
        const course = await Course.findByIdAndUpdate(id, updates, { new: true, runValidators: true });

        res.status(200).send({ message: "Cours mis à jour avec succès.", course });
    } catch (error) {
        res.status(400).send({ message: "Erreur lors de la mise à jour du cours.", error: error.message });
    }
};

// Get a course by id
const getCourseById = async (req, res) => {
    const id = req.params.id;

    try {
        // Récupérer le cours par son ID avec les enseignants peuplés
        const course = await Course.findById(id).populate('teacherIds');

        if (!course) {
            return res.status(404).send({ message: 'Course not found' });
        }

        // Renvoyer le cours avec les enseignants
        res.status(200).send(course);
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
};

// Delete a course by id 
const deleteCourseById = async (req, res) => {
    const id = req.params.id;

    try {
        const course = await Course.findByIdAndDelete(id);

        if (!course) {
            return res.status(404).send();
        }

        res.status(200).send(course);
    } catch (error) {
        res.status(500).send(error);
    }
};

//Delete list de courses
const deleteCoursesByIds = async (req, res) => {
    const { ids } = req.body;

    // Vérification des données d'entrée
    if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).send({ message: "Veuillez fournir un tableau d'ID valide." });
    }

    try {
        // Suppression des cours par leurs IDs
        const result = await Course.deleteMany({ _id: { $in: ids } });

        if (result.deletedCount === 0) {
            return res.status(404).send({ message: "Aucun cours trouvé pour supprimer." });
        }

        // Supprimer les références des cours supprimés chez les enseignants
        const updateTeachers = await Teacher.updateMany(
            { "academicRecords.courses.courseId": { $in: ids } }, 
            { $pull: { "academicRecords.courses": { courseId: { $in: ids } } } } 
        );

        res.status(200).send({
            message: `${result.deletedCount} cours supprimés. Références supprimées pour ${updateTeachers.modifiedCount} enseignants.`,
        });
    } catch (error) {
        res.status(500).send({
            message: "Erreur lors de la suppression des cours ou des références.",
            error: error.message,
        });
    }
};



module.exports = {
    addCourse,
    getAllCourses,
    updateCourseById,
    getCourseById,
    deleteCourseById,
    deleteCoursesByIds,
};
