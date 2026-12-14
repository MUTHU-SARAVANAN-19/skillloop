const mongoose = require('mongoose');
const { POST_TYPES } = require('../constants/enums');

const { ObjectId } = mongoose.Schema.Types;

const postSchema = new mongoose.Schema(
  {
    userId: { type: ObjectId, ref: 'User', required: true },
    content: { type: String, required: true, trim: true, maxlength: 2000 },
    type: { type: String, enum: POST_TYPES, default: 'GENERAL' },
    image: { type: String, trim: true, default: '' },
    likes: [{ type: ObjectId, ref: 'User' }], // ids of users who liked the post
    commentCount: { type: Number, default: 0 },
    isRemoved: { type: Boolean, default: false }, // hidden by its author or an admin
  },
  { timestamps: true },
);

postSchema.index({ isRemoved: 1, createdAt: -1 });

module.exports = mongoose.model('Post', postSchema);
