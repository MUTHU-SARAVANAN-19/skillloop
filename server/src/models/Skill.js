const mongoose = require('mongoose');
const { SKILL_CATEGORIES } = require('../constants/enums');

const skillSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    // Lowercase copy of the name, unique, so "React" and "react " can't both exist.
    normalizedName: { type: String, required: true, unique: true },
    category: { type: String, enum: SKILL_CATEGORIES, required: true },
    description: { type: String, trim: true, maxlength: 200, default: '' },
  },
  { timestamps: true },
);

// Fill normalizedName automatically before every save.
skillSchema.pre('validate', function () {
  if (this.name) this.normalizedName = this.name.trim().replace(/\s+/g, ' ').toLowerCase();
});

module.exports = mongoose.model('Skill', skillSchema);
