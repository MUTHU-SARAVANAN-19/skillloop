const mongoose = require('mongoose');
const { AVAILABILITY_SLOTS } = require('../constants/enums');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    // select: false -> never loaded unless a query asks for it (only login does).
    passwordHash: { type: String, required: true, select: false },
    bio: { type: String, trim: true, maxlength: 300, default: '' },
    profileImage: { type: String, trim: true, default: '' },
    location: { type: String, trim: true, maxlength: 80, default: '' },
    interests: [{ type: String, trim: true, lowercase: true, maxlength: 30 }],
    availability: [{ type: String, enum: AVAILABILITY_SLOTS }],
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    status: { type: String, enum: ['ACTIVE', 'SUSPENDED'], default: 'ACTIVE' },
  },
  { timestamps: true },
);

// Never send the password hash in a response, even by accident.
userSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);
