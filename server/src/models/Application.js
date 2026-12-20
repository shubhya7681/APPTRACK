import mongoose from 'mongoose';
import { STATUSES, JOB_TYPES, WORK_MODES } from '../utils/constants.js';

const statusChangeSchema = new mongoose.Schema(
  {
    status: { type: String, enum: STATUSES, required: true },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    company: { type: String, required: true, trim: true, maxlength: 100 },
    role: { type: String, required: true, trim: true, maxlength: 100 },
    status: { type: String, enum: STATUSES, default: 'applied' },
    jobType: { type: String, enum: JOB_TYPES, default: 'internship' },
    workMode: { type: String, enum: WORK_MODES, default: 'onsite' },
    location: { type: String, trim: true, maxlength: 100, default: '' },
    jobUrl: { type: String, trim: true, default: '' },
    stipend: { type: String, trim: true, maxlength: 50, default: '' },
    appliedDate: { type: Date },
    deadline: { type: Date },
    notes: { type: String, maxlength: 2000, default: '' },
    statusHistory: { type: [statusChangeSchema], default: [] },
  },
  { timestamps: true }
);

// Most list queries filter by user and status and sort by date.
applicationSchema.index({ user: 1, status: 1, createdAt: -1 });

// Record every status change so the user can see how an application moved.
applicationSchema.pre('save', function trackStatus() {
  if (this.isNew || this.isModified('status')) {
    this.statusHistory.push({ status: this.status, changedAt: new Date() });
  }
});

applicationSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export const Application = mongoose.model('Application', applicationSchema);
