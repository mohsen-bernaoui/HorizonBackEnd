const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const TeacherSchema = new Schema({
  personalInfo: {
    firstName: { type: String },
    lastName: { type: String },
    dateOfBirth: { type: Date },
    address: {
      city: { type: String },
      zip: { type: String },
      state: { type: String }
    },
    phoneNumber: { type: String },
    email: { type: String, unique: true }
  },
  employmentInfo: {
    hireDate: { type: Date, default: Date.now },
    formation: { type: Schema.Types.ObjectId, ref: 'Formation' },
    course: { type: Schema.Types.ObjectId, ref: 'Course' },
    employmentType: {
      type: String,
      enum: [
        'Temps Plein',
        'Temps Partiel',
        'Contractuel',
        'Saisonnier',
        'Stagiaire',
        'Freelance',
      ],
      required: true,
    },
  },
  salaryInfo: {
    hourlyRate: { type: Number},
    workHours: { type: Number },
  },
  academicRecords: {
    courses: [
      {
        courseId: { type: Schema.Types.ObjectId, ref: 'Course' }
      }
    ],
    evaluations: [
      {
        evaluationId: { type: Schema.Types.ObjectId, ref: 'Evaluation' }
      }
    ]
  },
  documents: [
    {
      documentId: { type: Schema.Types.ObjectId, ref: 'Document' }
    }
  ],
  // Administrative Metadata
  archive: {type: Boolean, default: false},
  dateCreated: { type: Date, default: Date.now },

});

module.exports = mongoose.model('Teacher', TeacherSchema);
