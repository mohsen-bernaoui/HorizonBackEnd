const mongoose = require('mongoose');
const Schema = mongoose.Schema;

// Schéma pour les créneaux horaires
const timeSlotSchema = new Schema({
    timeStart: { type: String, required: true },
    timeEnd: { type: String, required: true }
});

// Schéma pour les jours
const daySchema = new Schema({
    day: { type: Date, required: true },
    times: [timeSlotSchema]
});

// Schéma pour les absences
const AbsenceSchema = new Schema({
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    classId: { type: Schema.Types.ObjectId, ref: 'Class', required: true },
    reason: { type: String },
    courseName: { type: String, required: true },
    dayScheme: [daySchema] ,
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Absence', AbsenceSchema);
