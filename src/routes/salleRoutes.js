const express = require("express");
const router = express.Router();
const salleController = require("../controllers/salleController");
const { checkToken } = require("../middlewares/authentication");
const logApiUsage = require("../middlewares/logApiUsage");

// Ajouter une salle
router.post("/addSalle", salleController.addSalle);

// Récupérer toutes les salles
router.get("/getAllSalle", salleController.getAllSalle);

// Supprimer une salle par ID
router.delete("/deletesalles/:id", salleController.deleteSalleById);

// Mettre à jour une salle par ID
router.put("/updateSalle/:id", salleController.updateSalleeById);

module.exports = router;
