import { Router } from 'express';
import { Job, Application } from '../models/index.js';
import { requireRole } from '../middleware/auth.js';
import { isPdfFile, removeResume, safeResumeName, uploadResume } from '../resumes.js';

const router = Router();
const employer = requireRole('employer');
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/', async (req, res) => {
  const search = new RegExp(escapeRegex(String(req.query.q ?? '')), 'i');
  const jobs = await Job.find({
    status: { $ne: 'inactive' },
    $or: [{ title: search }, { company: search }, { location: search }],
  })
    .sort('-createdAt');
  res.json(jobs);
});

router.get('/mine', employer, async (req, res) => {
  res.json(await Job.find({ postedBy: req.user.id }).sort('-createdAt'));
});

router.post('/', employer, async (req, res) => {
  const { title, company, location, salary, description } = req.body ?? {};
  const job = await Job.create({ title, company, location, salary, description, postedBy: req.user.id, status: 'active' });
  res.status(201).json(job);
});

router.patch('/:id/status', employer, async (req, res) => {
  if (!['active', 'inactive'].includes(req.body?.status)) {
    return res.status(400).json({ message: 'Status must be active or inactive.' });
  }
  const job = await Job.findOneAndUpdate(
    { _id: req.params.id, postedBy: req.user.id },
    { status: req.body.status },
    { new: true, runValidators: true },
  );
  if (!job) return res.status(404).json({ message: 'Job not found' });
  res.json(job);
});

router.delete('/:id', employer, async (req, res) => {
  const job = await Job.findOne({ _id: req.params.id, postedBy: req.user.id });
  if (!job) return res.status(404).json({ message: 'Job not found' });
  const applications = await Application.find({ job: job._id }).select('resume.storageName');
  await Promise.all(applications
    .map((application) => application.resume?.storageName)
    .filter(Boolean)
    .map(removeResume));
  await Application.deleteMany({ job: job._id });
  await job.deleteOne();
  res.json({ message: 'Job deleted' });
});

router.post('/:id/apply', requireRole('seeker'), async (req, res, next) => {
  if (!(await Job.exists({ _id: req.params.id, status: { $ne: 'inactive' } }))) {
    return res.status(404).json({ message: 'Job not found or inactive' });
  }
  next();
}, uploadResume, async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Upload a PDF resume (up to 5 MB).' });
  if (req.file.size === 0) {
    await removeResume(req.file.filename);
    return res.status(400).json({ message: 'Your resume file cannot be empty.' });
  }
  const coverNote = typeof req.body?.coverNote === 'string' ? req.body.coverNote.trim() : '';
  if (!coverNote || coverNote.length > 1000) {
    await removeResume(req.file.filename);
    return res.status(400).json({ message: 'Add a cover note of 1–1000 characters.' });
  }
  if (!(await isPdfFile(req.file.path))) {
    await removeResume(req.file.filename);
    return res.status(400).json({ message: 'The selected file is not a valid PDF.' });
  }
  let application;
  try {
    application = await Application.create({
      job: req.params.id,
      applicant: req.user.id,
      coverNote,
      resume: {
        storageName: req.file.filename,
        originalName: safeResumeName(req.file.originalname),
        size: req.file.size,
        contentType: 'application/pdf',
      },
    });
  } catch (error) {
    await removeResume(req.file.filename);
    throw error;
  }
  res.status(201).json(application);
});

router.get('/:id/applications', employer, async (req, res) => {
  if (!(await Job.exists({ _id: req.params.id, postedBy: req.user.id }))) {
    return res.status(404).json({ message: 'Job not found' });
  }
  res.json(await Application.find({ job: req.params.id }).populate('applicant', 'name email'));
});

export default router;
