import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import auth from './routes/auth.js';
import jobs from './routes/jobs.js';
import applications from './routes/applications.js';
import resumes from './routes/resumes.js';
import { notFound, errorHandler } from './middleware/errors.js';

/**
 * Entry point for the job portal backend.
 *
 * Flow on server start:
 * 1. Load environment variables from .env (dotenv/config)
 * 2. Validate required env vars: MONGO_URI, JWT_SECRET (PORT defaults to 5000)
 * 3. Create Express app instance
 * 4. Apply global middleware: CORS + JSON body parsing
 * 5. Mount route modules:
 *    - /api/auth      → register, login, /me (JWT verification)
 *    - /api/jobs      → job search, CRUD (employer only for writes)
 *    - /api/applications → apply, list my apps, download resume, update status
 *    - /api/resumes   → resume upload utilities (multer, validation, file helpers)
 * 6. Attach error-handling middleware (notFound, errorHandler)
 * 6. Connect to MongoDB via Mongoose
 * 7. Start HTTP server on configured PORT
 */
const { MONGO_URI, JWT_SECRET, PORT = 5000 } = process.env;
if (!MONGO_URI || !JWT_SECRET) throw new Error('Set MONGO_URI and JWT_SECRET in server/.env');

const app = express();
app.use(cors(), express.json());
app.use('/api/auth', auth);
app.use('/api/jobs', jobs);
app.use('/api/applications', applications);
app.use('/api/resumes', resumes);
app.use(notFound, errorHandler);

await mongoose.connect(MONGO_URI);
app.listen(PORT, () => console.log(`API running on port ${PORT}`));