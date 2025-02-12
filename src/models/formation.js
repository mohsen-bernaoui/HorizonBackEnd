const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const FormationSchema = new Schema({
    name: { type: String, required: true },
    type: {type: String, 
        enum: ['En ligne', 'Présentiel', 'Hybride'], 
        required: true  },
    description: { type: String ,required: false},
    level: { type: String, required: true }, // e.g., 'BTP', 'BTS', 'CAP'
    duration: { type: Number,default: null},
    maxStudents: { type: Number ,default: null },
    prerequisites: { type: String, default: ""  },
    certificationProvided: { type: Boolean, default: false },
    status: { 
        type: String, 
        enum: ['active', 'suspended', 'archived'], 
        default: 'active' ,
    },
    startDate: { type: Date},
    endDate: { type: Date },
    registrationFee: { type: Number, required: true },
    tuitionFee: { type: Number, required: true },
    language: {
        type: String,
        enum: ['Français', 'Anglais', 'Espagnol', 'Arabe'],
        default: 'Français',
    },
    courses: [{
        courseId: { type: Schema.Types.ObjectId, ref: 'Course'},
        courseName: { type: String },
        coefficient: { type: Number},
      
    }],
    // Administrative Metadata
    dateCreated: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Formation', FormationSchema);
