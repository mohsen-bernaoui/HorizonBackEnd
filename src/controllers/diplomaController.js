// Importation des modules nécessaires
const Diploma = require('../models/diploma');
const Class = require('../models/class');
const Formation = require('../models/formation');
const Student = require('../models/student');
//telechargement PDF
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');

// Names are typed by staff and rendered by a real browser.
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);


// Fonction pour ajouter un diplôme
const addDiploma = async (req, res) => {
    try {
        const { studentIds, classId, dateIssued } = req.body;

        // Validation des données
        if (!studentIds || !classId || !dateIssued || studentIds.length === 0) {
            return res.status(400).json({ message: "Tous les champs sont obligatoires, y compris les étudiants" });
        }

        // Rechercher la classe pour obtenir la formation correspondante
        const classData = await Class.findById(classId).populate('formationId');
        if (!classData) {
            return res.status(404).json({ message: "Classe introuvable" });
        }

        const formationId = classData.formationId;  // Extraire l'ID de la formation
        let savedDiplomas = [];  // Stocker les diplômes créés

        // Parcourir les étudiants
        for (const studentId of studentIds) {
            // Rechercher l'étudiant par son ID
            const student = await Student.findById(studentId);

            if (!student) {
                // Si l'étudiant n'est pas trouvé, continuer à l'étudiant suivant
                console.error(`Étudiant non trouvé avec ID : ${studentId}`);
                continue;
            }

            // Créer un nouveau diplôme
            const newDiploma = new Diploma({
                studentId,
                classId,
                formationId,
                dateIssued
            });

            // Sauvegarder le diplôme
            const savedDiploma = await newDiploma.save();

            // Ajouter l'ID du diplôme dans le tableau des diplômes de l'étudiant
            student.academicRecords.diplomas.push({ diplomaId: savedDiploma._id });

            // Sauvegarder les modifications dans le modèle `Student`
            await student.save();

            // Ajouter le diplôme sauvegardé au tableau des diplômes créés
            savedDiplomas.push(savedDiploma);
        }

        // Retourner les diplômes créés
        return res.status(201).json({
            message: "Diplômes ajoutés avec succès pour les étudiants trouvés",
            diplomas: savedDiplomas
        });
    } catch (error) {
        console.error("Erreur lors de l'ajout des diplômes :", error);
        return res.status(500).json({ message: "Erreur serveur lors de l'ajout des diplômes" });
    }
};


// Fonction pour récupérer les détails du diplôme, de la classe et de la formation
const getDiplomaDetailsByStudentId = async (req, res) => {
    try {
        const { studentId } = req.params;

        // 1. Trouver tous les diplômes liés à l'étudiant
        const diplomas = await Diploma.find({ studentId })
            .populate('classId')   // Récupérer les informations de la classe
            .populate('formationId') // Récupérer les informations de la formation
            .populate('studentId');  // Optionnel : Récupérer les informations de l'étudiant si nécessaire

        if (diplomas.length === 0) {
            return res.status(404).json({ message: 'Aucun diplôme trouvé pour cet étudiant.' });
        }

        // 2. Récupérer les détails de chaque diplôme, classe et formation
        const diplomaDetails = await Promise.all(diplomas.map(async (diploma) => {
            // Récupérer les informations de la classe pour chaque diplôme
            const classInfo = await Class.findById(diploma.classId).populate('formationId');
            const formationInfo = await Formation.findById(diploma.formationId || classInfo.formationId);

            return {
                diplomaId: diploma._id, // ID du diplôme
                student: diploma.studentId,  // Informations de l'étudiant
                diploma: {
                    dateIssued: diploma.dateIssued,
                    dateCreated: diploma.dateCreated
                },
                classInfo: {
                    level: classInfo?.level || null,
                    formationId: classInfo?.formationId || null,
                    dateCreated: classInfo?.dateCreated || null
                },
                formationInfo: {
                    name: formationInfo?.name || null,
                    type: formationInfo?.type || null,
                    description: formationInfo?.description || null,
                    level: formationInfo?.level || null,
                    registrationFee: formationInfo?.registrationFee || null,
                    tuitionFee: formationInfo?.tuitionFee || null
                }
            };
        }));

        // 3. Répondre avec tous les détails des diplômes de l'étudiant
        return res.status(200).json({
            studentId,
            diplomas: diplomaDetails
        });
    } catch (error) {
        // console.error('Erreur lors de la récupération des informations:', error);
        return res.status(500).json({ message: 'Erreur serveur interne.' });
    }
};

//get Diplomaq by ClassId
const getDiplomasByClassId = async (req, res) => {
    try {
        const { classId } = req.params; // Récupérer l'ID de la classe à partir des paramètres de la requête

        // 1. Trouver tous les diplômes associés à la classe donnée
        const diplomas = await Diploma.find({ classId })
            .populate('studentId') // Récupérer les informations des étudiants
            .populate('formationId'); // Récupérer les informations des formations

        if (diplomas.length === 0) {
            return res.status(404).json({ message: 'Aucun diplôme trouvé pour cette classe.' });
        }

        // 2. Construire les détails pour chaque diplôme
        const diplomaDetails = diplomas.map((diploma) => {
            return {
                diplomaId: diploma._id,
                student: {
                    id: diploma.studentId._id,
                    firstName: diploma.studentId.personalInfo.firstName, 
                    lastName: diploma.studentId.personalInfo.lastName, 
                },
                diploma: {
                    dateIssued: diploma.dateIssued,
                    dateCreated: diploma.dateCreated
                },
                formation: {
                    id: diploma.formationId?._id || null,
                    name: diploma.formationId?.name || null, // Supposant que le modèle Formation a un champ "name"
                    description: diploma.formationId?.description || null
                }
            };
        });

        // 3. Répondre avec les détails des diplômes
        return res.status(200).json({
            classId,
            diplomas: diplomaDetails
        });
    } catch (error) {
        console.error('Erreur lors de la récupération des diplômes:', error);
        return res.status(500).json({ message: 'Erreur serveur interne.' });
    }
};



//telecharger le diplome en PDf
const downloadAttestationPDF = async (req, res) => {
    try {
        const { diplomaId } = req.params;
        const diploma = await Diploma.findById(diplomaId)
            .populate('studentId')
            .populate('formationId');

        if (!diploma) {
            return res.status(404).json({ message: 'Diplôme non trouvé.' });
        }

        const student = diploma.studentId;
        if (!student || !student.personalInfo) {
            return res.status(500).json({ message: 'Informations de l\'étudiant incomplètes.' });
        }

        const formation = diploma.formationId;
        if (!formation) {
            return res.status(404).json({ message: 'Formation non trouvée.' });
        }

        // Chemin vers l'image de bordure
        const borderPath = path.join(__dirname, '..', 'assets', 'Certificate.png');
        const borderBase64 = fs.readFileSync(borderPath, { encoding: 'base64' });

        const browser = await puppeteer.launch({
            headless: true,
            args: ['--no-sandbox', '--disable-setuid-sandbox'],
        });
        const page = await browser.newPage();
        const filename = `${student.personalInfo?.firstName || 'Etudiant'}_${student.personalInfo?.lastName || 'Inconnu'}_diplome.pdf`;
        const sanitizedFilename = filename.replace(/\s+/g, '_').replace(/[^\w.-]/g, '');
        



        const htmlContent = `
            <div class="diploma-container">
                <div class="diploma-body">
                    <h2 class="formation-name">${escapeHtml(formation.name || 'N/A')}</h2>
                    <p class="student-name"> ${escapeHtml(student.personalInfo.firstName || 'N/A')} ${escapeHtml(student.personalInfo.lastName || 'N/A')}</p>
                    <p class="diploma-date">${new Date(diploma.dateIssued).toLocaleDateString()}</p>
                </div>
            </div>

            <style>
            @import url('https://fonts.googleapis.com/css2?family=Dancing+Script:wght@700&display=swap');
                @page {
                    size: A4 landscape;
                    margin: 0;
                }
                body {
                    margin: 0;
                }
                .diploma-container {
                    width: 100%;
                    height: 100%;
                    position: relative;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    background: url('data:image/jpg;base64,${borderBase64}') no-repeat center;
                    background-size: cover;
                }
                .diploma-body {
                    width: 100%;
                    text-align: center;
                    font-family: 'Georgia', serif;
                    position: relative;
                }
                .formation-name {
                    font-size: 25px;
                    position: absolute;
                    top: 50%; /* Remonte la position verticale */
                    left: 470px;
                    width: 100%;
                    margin-top: 75px;
                    color: #334166; 
                }
                .student-name {
                    font-size: 80px;
                    margin-top:-32px;
                    position: absolute;
                    top: 52%; 
                    width: 100%;
                    font-family: 'Dancing Script', cursive;
                }
                .diploma-date {
                    font-size: 24px;
                    position: absolute;
                    top: 20%; /* Remonte la position verticale */
                    right: 320px;
                    margin-top: 330px;
                    width: 100%;
                    font-weight: bold;
                }
            </style>
        `;

        await page.setContent(htmlContent);

        const pdfBuffer = await page.pdf({
            format: 'A4',
            landscape: true,
            printBackground: true,
            margin: {
                top: '0mm',
                right: '0mm',
                bottom: '0mm',
                left: '0mm'
            }
        });
       
        await browser.close();

        res.set({
            'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename="${sanitizedFilename}"`,
            'Content-Length': pdfBuffer.length,
        });
        res.end(pdfBuffer, 'binary');
    } catch (error) {
        // console.error('Erreur lors de la génération du PDF:', error);
        return res.status(500).json({ message: 'Erreur serveur lors de la génération du PDF.' });
    }
};


//delete diploma

const deleteDiplomaById = async (req, res) => {
    try {
        const { diplomaId } = req.params;

        // Rechercher le diplôme
        const diploma = await Diploma.findById(diplomaId);
        if (!diploma) {
            return res.status(404).json({ message: "Diplôme non trouvé." });
        }

        // Supprimer le diplôme dans le modèle Student
        await Student.updateMany(
            { "academicRecords.diplomas.diplomaId": diplomaId },
            { $pull: { "academicRecords.diplomas": { diplomaId } } }
        );

        // Supprimer le diplôme dans le modèle Diploma
        await Diploma.findByIdAndDelete(diplomaId);

        res.status(200).json({ message: "Diplôme supprimé avec succès." });
    } catch (error) {
        console.error("Erreur lors de la suppression du diplôme:", error);
        res.status(500).json({ message: "Erreur serveur lors de la suppression du diplôme." });
    }
};








// Exportation de la fonction pour pouvoir l'utiliser ailleurs dans ton code
module.exports = { 
    addDiploma,
    getDiplomaDetailsByStudentId,
    downloadAttestationPDF,
    deleteDiplomaById,
    getDiplomasByClassId,
  

 };
