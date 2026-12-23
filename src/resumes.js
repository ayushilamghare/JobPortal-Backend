import { randomUUID } from 'node:crypto';
import { access, mkdir, open, unlink } from 'node:fs/promises';
import multer from 'multer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const resumeDirectory = fileURLToPath(
  new URL('../uploads/resumes/', import.meta.url)
);

/**
 * Ensure the resume upload directory exists.
 * Call this once at app startup instead of at module load time,
 * because top-level await is not supported in all Node versions/bundlers.
 */
export async function ensureResumeDirectory() {
  await mkdir(resumeDirectory, { recursive: true });
}

const storage = multer.diskStorage({
  destination: resumeDirectory,
  filename: (_req, _file, callback) => {
    callback(null, `${randomUUID()}.pdf`);
  },
});

/**
 * Multer middleware for single resume uploads.
 * - Accepts only PDF files
 * - Limits to 5 MB per file
 * - Stores as <uuid>.pdf in the uploads directory
 *
 * Usage in a route:
 *   router.post('/upload', requireAuth, uploadResume, controller.uploadResume);
 */
export const uploadResume = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const isPdf =
      path.extname(file.originalname).toLowerCase() === '.pdf' &&
      file.mimetype === 'application/pdf';

    if (!isPdf) {
      const error = new Error('Resume must be a PDF file.');
      error.status = 400;
      callback(error);
      return;
    }
    //null if dor no errors 
    //true is for accepting files
    callback(null, true);
  },
}).single('resume');

/**
 * Resolve the full filesystem path for a stored resume filename.
 * Validates that the storage name matches a UUID.pdf pattern to prevent
 * path-traversal attacks.
 *
 * @param {string} storageName – e.g. "30c258dd-a689-466f-bfe2-602b75178106.pdf"
 * @returns {string | null} full path, or null if the name is invalid
 */
export function getResumePath(storageName) {
  if (typeof storageName !== 'string') return null;
  if (!/^[\da-f-]{36}\.pdf$/i.test(storageName)) return null;
  return path.join(resumeDirectory, storageName);
}

/**
 * Sanitize a user-supplied filename for safe display/storage naming.
 * Strips path separators, removes dangerous characters, truncates length,
 * and falls back to 'resume.pdf' if empty.
 *
 * @param {string} name – original filename
 * @returns {string} sanitized filename
 */
export function safeResumeName(name) {
  const normalized = String(name).replaceAll('\\', '/');
  const basename = path.basename(normalized);
  const sanitized = basename.replace(/[\r\n"]/g, '_').slice(0, 180);
  return sanitized || 'resume.pdf';
}

/**
 * Verify that a file on disk actually begins with the PDF magic bytes.
 *
 * @param {string} filePath – absolute path to the file
 * @returns {Promise<boolean>} true if the file is a PDF, false otherwise
 */
export async function isPdfFile(filePath) {
  const file = await open(filePath, 'r');
  try {
    const header = Buffer.alloc(1024);
    const { bytesRead } = await file.read(header, 0, header.length, 0);
    return header.subarray(0, bytesRead).includes(Buffer.from('%PDF-'));
  } finally {
    await file.close();
  }
}

/**
 * Delete a stored resume by its storage filename.
 * Silently ignores missing files (ENOENT); throws on other errors.
 *
 * @param {string} storageName – e.g. "30c258dd-a689-466f-bfe2-602b75178106.pdf"
 * @returns {Promise<void>}
 */
export async function removeResume(storageName) {
  const filePath = getResumePath(storageName);
  if (!filePath) throw new Error('Invalid stored resume filename');

  try {
    await unlink(filePath);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

/**
 * Check whether a resume file exists on disk.
 *
 * @param {string} filePath – absolute path to the file
 * @returns {Promise<boolean>} true if the file exists, false otherwise
 */
export async function resumeExists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}
