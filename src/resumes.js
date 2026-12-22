import { randomUUID } from 'node:crypto';
import { access, mkdir, open, unlink } from 'node:fs/promises';
import multer from 'multer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const resumeDirectory = fileURLToPath(new URL('../uploads/resumes/', import.meta.url));
await mkdir(resumeDirectory, { recursive: true });

const storage = multer.diskStorage({
  destination: resumeDirectory,
  filename: (_req, _file, callback) => callback(null, `${randomUUID()}.pdf`),
});

export const uploadResume = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const isPdf = path.extname(file.originalname).toLowerCase() === '.pdf'
      && file.mimetype === 'application/pdf';
    if (!isPdf) {
      const error = new Error('Resume must be a PDF file.');
      error.status = 400;
      callback(error);
      return;
    }
    callback(null, true);
  },
}).single('resume');

export function getResumePath(storageName) {
  if (typeof storageName !== 'string' || !/^[\da-f-]{36}\.pdf$/i.test(storageName)) return null;
  return path.join(resumeDirectory, storageName);
}

export function safeResumeName(name) {
  const normalized = name.replaceAll('\\', '/');
  return path.basename(normalized).replace(/[\r\n"]/g, '_').slice(0, 180) || 'resume.pdf';
}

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

export async function removeResume(storageName) {
  const filePath = getResumePath(storageName);
  if (!filePath) throw new Error('Invalid stored resume filename');
  try {
    await unlink(filePath);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

export async function resumeExists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}
