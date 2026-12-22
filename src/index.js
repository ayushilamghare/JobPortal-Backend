import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import auth from './routes/auth.js';
import jobs from './routes/jobs.js';
import applications from './routes/applications.js';
import { notFound, errorHandler } from './middleware/errors.js';

const { MONGO_URI, JWT_SECRET, PORT = 5000 } = process.env;
if (!MONGO_URI || !JWT_SECRET) throw new Error('Set MONGO_URI and JWT_SECRET in server/.env');

const app = express();
app.use(cors(), express.json());
app.use('/api/auth', auth);
app.use('/api/jobs', jobs);
app.use('/api/applications', applications);
app.use(notFound, errorHandler);

await mongoose.connect(MONGO_URI);
app.listen(PORT, () => console.log(`API running on port ${PORT}`));
