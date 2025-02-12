const Formation = require('../models/formation');
const Course= require('../models/course');
const Class =require('../models/class')
// Add a new formation
const addFormation = async (req, res) => {
    try {
        const formation = new Formation(req.body);
        await formation.save();
        res.status(201).send(formation);
    } catch (error) {
        res.status(400).send(error);
    }
};

// Get all formations
const getAllFormations = async (req, res) => {
    try {
        const formations = await Formation.find({});
        res.status(200).send(formations);
    } catch (error) {
        res.status(500).send(error);
    }
};

// Update a formation by id
const updateFormationById = async (req, res) => {
    const id = req.params.id;
    const updates = req.body;
  
    try {
      // Vérifier que courses est correctement formaté avant mise à jour
      if (updates.courses) {
        updates.courses = updates.courses.map(course => ({
          courseId: course.courseId,
          courseName: course.courseName,
          coefficient: course.coefficient,
        }));
      }
  
      const formation = await Formation.findByIdAndUpdate(
        id,
        { $set: updates },
        { new: true, runValidators: true } // Options pour valider et renvoyer les données mises à jour
      );
  
      if (!formation) {
        return res.status(404).send({ error: "Formation not found" });
      }
  
      res.status(200).send(formation);
    } catch (error) {
      console.error(error);
      res.status(400).send({ error: "Failed to update formation", details: error });
    }
  };
  
// Get a formation by id
const getFormationById = async (req, res) => {
    const id = req.params.id;

    try {
        const formation = await Formation.findById(id);

        if (!formation) {
            return res.status(404).send();
        }

        res.status(200).send(formation);
    } catch (error) {
        res.status(500).send(error);
    }
};

// Delete a formation by id
const deleteFormationById = async (req, res) => {
    const id = req.params.id;

    try {
        const formation = await Formation.findByIdAndDelete(id);

        if (!formation) {
            return res.status(404).send();
        }

        res.status(200).send(formation);
    } catch (error) {
        res.status(500).send(error);
    }
};

// add formation with courseId 
const addFormationwithId = async (req, res) => {
    try {
       
        const { 
            name, 
            type, 
            description, 
            level, 
            registrationFee, 
            tuitionFee, 
            courses, 
            startDate, 
            endDate, 
            duration, 
            maxStudents, 
            prerequisites, 
            certificationProvided 
        } = req.body;

       

        // Utiliser les valeurs par défaut si elles ne sont pas envoyées
        const formationData = {
            name,
            type,
            description,
            level,
            registrationFee,
            tuitionFee,
            startDate,  
            endDate,    
            courses
        };

        // Ajouter les champs supplémentaires seulement s'ils sont envoyés
        if (duration !== undefined) formationData.duration = duration;
        if (maxStudents !== undefined) formationData.maxStudents = maxStudents;
        if (prerequisites !== undefined) formationData.prerequisites = prerequisites;
        if (certificationProvided !== undefined) formationData.certificationProvided = certificationProvided;

        // Trouver chaque cours par nom et récupérer son ID
        const courseIds = await Promise.all(courses.map(async course => {
            const existingCourse = await Course.findOne({ name: course.courseName });
            if (!existingCourse) {
                throw new Error(`Le cours avec le nom ${course.courseName} n'a pas été trouvé`);
            }
            return { courseId: existingCourse._id, courseName: course.courseName, coefficient: course.coefficient };
        }));

        // Créer la formation avec les données
        const formation = new Formation({
            ...formationData,
            courses: courseIds
        });

        await formation.save();
        res.status(201).send(formation);
    } catch (error) {
        res.status(400).send({ error: error.message });
    }
};

const getcourses =async(req,res)=>{
    try {
        const classId = req.params.id;
        const classData = await Class.findById(classId).select('formationId');
        if (!classData) {
            return res.status(404).json({ message: 'Classe non trouvée' });
        }

        const formation = await Formation.findById(classData.formationId).select('courses');
        if (!formation) {
            return res.status(404).json({ message: 'Formation non trouvée' });
        }

        res.json(formation.courses);
    } catch (error) {
        console.error('Erreur lors de la récupération des cours:', error);
        res.status(500).json({ message: 'Erreur serveur' });
    }
}

const deleteFormationsByIds = async (req, res) => {
    const { ids } = req.body; 

    if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).send({ error: "Un tableau d'IDs valide est requis" });
    }

    try {
        const result = await Formation.deleteMany({ _id: { $in: ids } });

        if (result.deletedCount === 0) {
            return res.status(404).send({ error: "Aucune formation trouvée pour les IDs donnés" });
        }

        res.status(200).send({ message: "Formations supprimées avec succès", result });
    } catch (error) {
        res.status(500).send({ error: "Erreur lors de la suppression des formations", details: error });
    }
};


module.exports = {
    addFormation,
    getAllFormations,
    updateFormationById,
    getFormationById,
    deleteFormationById,
    addFormationwithId,
    getcourses,
    deleteFormationsByIds,
};
