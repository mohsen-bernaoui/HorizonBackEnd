const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const GradeSchema = new Schema({
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    grade: { type: Number, required: true },
    classId: { type: Schema.Types.ObjectId, ref: 'Class', required: true },
    dateCreated: { type: Date, default: Date.now }, 
    updatedGrade: { type: Date }   
});

// Middleware pour mettre à jour `updatedGrade` lors de chaque modification de note
GradeSchema.pre('save', function (next) {
    if (this.isModified('grade')) {
        this.updatedGrade = new Date(); // Met à jour la date seulement si la note est modifiée
    }
    next();
});

module.exports = mongoose.model('Grade', GradeSchema);
