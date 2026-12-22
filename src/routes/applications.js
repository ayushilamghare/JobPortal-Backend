import { Router } from 'express';
import { Application } from '../models/index.js';
import { requireRole } from '../middleware/auth.js';
import { getResumePath, resumeExists } from '../resumes.js';

const router = Router();

router.get('/mine', requireRole('seeker'), async (req, res) => {
  res.json(await Application.find({ applicant: req.user.id }).populate('job', 'title company'));
});

router.get('/:id/resume', requireRole('employer'), async (req, res, next) => {
  const application = await Application.findById(req.params.id).populate('job');
  if (String(application?.job?.postedBy) !== req.user.id || !application.resume?.storageName) {
    return res.status(404).json({ message: 'Resume not found' });
  }
  const filePath = getResumePath(application.resume.storageName);
  if (!filePath || !(await resumeExists(filePath))) {
    return res.status(404).json({ message: 'Resume not found' });
  }
  res.download(filePath, application.resume.originalName, (error) => {
    if (error) next(error);
  });
});

router.patch('/:id', requireRole('employer'), async (req, res) => {
  const application = await Application.findById(req.params.id).populate('job');
  if (String(application?.job?.postedBy) !== req.user.id) {
    return res.status(404).json({ message: 'Application not found' });
  }
  application.status = req.body?.status;
  await application.save();
  res.json({ status: application.status });
});

export default router;
