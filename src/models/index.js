import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const text = { type: String, required: true, trim: true };
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name, required: true });

export const User = model('User', new Schema({
  name: text,
  email: { ...text, unique: true, lowercase: true, match: [/^\S+@\S+\.\S+$/, 'Enter a valid email'] },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['seeker', 'employer'], required: true },
}, { timestamps: true }));

export const Job = model('Job', new Schema({
  title: text, company: text, location: text, description: text,
  salary: { type: String, trim: true },
  postedBy: ref('User'),
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },
}, { timestamps: true }));

const applicationSchema = new Schema({
  job: ref('Job'), applicant: ref('User'),
  coverNote: { ...text, maxlength: 1000 },
  resume: {
    storageName: String,
    originalName: String,
    size: Number,
    contentType: { type: String, enum: ['application/pdf'] },
  },
  status: { type: String, enum: ['applied', 'shortlisted', 'rejected'], default: 'applied' },
}, { timestamps: true });
applicationSchema.index({ job: 1, applicant: 1 }, { unique: true });
export const Application = model('Application', applicationSchema);
