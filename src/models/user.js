const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const UserSchema = new Schema({
    username: {type: String, required: true, unique: true},
    password: {type: String, required: true},
    email: {type: String, required: true, unique: true},
    role: {type: String, enum: ['admin', 'sub-admin'], default:'sub-admin', required: true},
    permissions: [{type: String}],

    firstName: { type: String},
    lastName: { type: String },
    dob: { type: Date },
    gender: { type: String, enum: ['Mâle', 'Femelle'] },

    phone: { type: String },
    address: {
        city: { type: String },
        state: { type: String },
        zip: { type: String },
    },

    status: { type: String, enum: ['actif', 'inactif'], default: 'actif' },

    // Administrative Metadata
    dateCreated: { type: Date, default: Date.now },
    archived: { type: Boolean, default: false },
});

module.exports = mongoose.model('User', UserSchema);