const Salle = require('../models/salle');

const addSalle = async (req, res) => {
    try {
        const salle = new Salle(req.body);
        await salle.save();
        res.status(201).json(salle);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
};

const getAllSalle = async (req, res) => {
    try {
        const salles = await Salle.find({});
        res.status(200).json(salles);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const updateSalleeById = async (req, res) => {
  try {
      const { id } = req.params; // Expecting ID in req.params
      const updates = req.body;

      const salle = await Salle.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
      if (!salle) {
          return res.status(404).json({ error: "Salle not found" });
      }

      res.status(200).json(salle);
  } catch (error) {
      res.status(400).json({ error: error.message });
  }
};

const deleteSalleById = async (req, res) => {
    try {
        const { id } = req.params;
        const salle = await Salle.findByIdAndDelete(id);
        if (!salle) {
            return res.status(404).json({ error: "Salle not found" });
        }
        res.status(200).json(salle);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

module.exports = {
    addSalle,
    getAllSalle,
    updateSalleeById,
    deleteSalleById,
};
