const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const DiplomaSchema = new Schema({
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true }, // ID unique pour chaque étudiant
    classId: { type: Schema.Types.ObjectId, ref: 'Class', required: true },
    formationId: { type: Schema.Types.ObjectId, ref: 'Formation' }, // Automatiquement rempli
    dateIssued: { type: Date, required: true },
    dateCreated: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Diploma', DiplomaSchema);
