const mongoose = require('mongoose');
const Schema = mongoose.Schema;
const salleSchema = new Schema({
    
    nameSalle :{ type: String, required: true },
    dateCreated: { type: Date, default: Date.now },
 
});

const Salle = mongoose.model('Salle', salleSchema);

module.exports = Salle; 