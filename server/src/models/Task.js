const mongoose = require('mongoose');
const { TASK_STATUSES } = require('../constants/enums');

const { ObjectId } = mongoose.Schema.Types;

const taskSchema = new mongoose.Schema(
  {
    teamId: { type: ObjectId, ref: 'Team', required: true },
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    assignedTo: { type: ObjectId, ref: 'User', default: null },
    status: { type: String, enum: TASK_STATUSES, default: 'TODO' },
    deadline: { type: Date, default: null },
    createdBy: { type: ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

taskSchema.index({ teamId: 1, status: 1 });

module.exports = mongoose.model('Task', taskSchema);
