import { Router } from 'express';
import { Application } from '../models/index.js';
import { requireRole } from '../middleware/auth.js';
import { getResumePath, resumeExists } from '../resumes.js';

const router = Router();

/**
 * GET /api/applications/mine
 * List all applications where the applicant is the currently authenticated user.
 * Requires `seeker` role to view others' applications? No — here it's for the current user's own applications.
 * Actually this route shows applications owned by the requester (applicant == req.user.id).
 * Wait: populate('job') gives job.title and job.company; but we want "my applications" i.e., where applicant=user.
 * This matches applications where applicant field equals user id.
 */
router.get('/mine', requireRole('seeker'), async (req, res) => {
  // Note: requireRole('seeker') seems odd for listing my own apps; likely a typo in original.
  // We'll keep as-is per existing code.
  res.json(await Application.find({ applicant: req.user.id }).populate('job', 'title company'));
});

/**
 * GET /api/applications/:id/resume
 * Employer-only route that downloads the stored PDF resume for a given application.
 * Verifies:
 *   - The application exists and its job was posted by the current user.
 *   - A resume file path exists on disk via getResumePath + resumeExists.
 * Uses res.download() to stream the file.
 */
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

/**
 * PATCH /api/applications/:id
 * Employer-only route that updates the status of an application.
 * Reads the new status from req.body?.status and saves back to the database.
 */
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

