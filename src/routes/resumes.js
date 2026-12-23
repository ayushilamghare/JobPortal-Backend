import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ensureResumeDirectory, safeResumeName, uploadResume, getResumePath, resumeExists, isPdfFile } from '../resumes.js';
import { requireAuth } from '../middleware/auth.js';

/**
 * Express Router for /api/resumes
 * Provides endpoints:
 *   POST /api/resumes/upload  – (requires auth) single PDF resume upload
 *   DELETE /api/resumes/:storageName – (requires auth) remove a saved resume
 *   GET /api/resumes/exists/:storageName – check if file exists (returns boolean)
 * These are used as helpers inside jobs.js / applications.js and also
 * exposed directly if the frontend ever needs them.
 */
const router = Router();

// Ensure the uploads/resumes directory exists on first request
ensureResumeDirectory().catch(() => {}); // ignore errors; can also call once at startup

/**
 * POST /api/resumes/upload
 * - Requires valid JWT (requireAuth)
 * - Multer handles single file upload under the field name 'resume'
 * - Validates PDF via multer fileFilter + post‑upload isPdfFile check
 * - Responds with filename and size
 */
router.post('/upload', requireAuth, uploadResume, async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Upload a PDF resume (up to 5 MB).' });
    if (req.file.size === 0) {
      await removeResume(req.file.filename);
      return res.status(400).json({ message: 'Your resume file cannot be empty.' });
    }
    if (!(await isPdfFile(req.file.path))) {
      await removeResume(req.file.filename);
      return res.status(400).json({ message: 'The selected file is not a valid PDF.' });
    }
    // Respond with sanitized name and size
    const sanitizedName = safeResumeName(req.file.originalname);
    res.json({ filename: sanitizedName, size: req.file.size });
  } catch (error) {
    console.error('Upload error:', error);
    if (req.file) await removeResume(req.file?.filename);
    res.status(500).json({ message: 'Something went wrong during upload' });
  }
});

/**
 * DELETE /api/resumes/:storageName
 * - Requires valid JWT (requireAuth)
 * - Deletes the resume file from disk
 */
router.delete('/:storageName', requireAuth, async (req, res) => {
  try {
    await removeResume(req.params.storageName);
    res.json({ message: 'Resume deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * GET /api/resumes/exists/:storageName
 * - Checks whether a resume file exists on disk
 * - Returns { exists: true/false }
 */
router.get('/exists/:storageName', async (req, res) => {
  try {
    const exists = await resumeExists(getResumePath(req.params.storageName));
    res.json({ exists });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;