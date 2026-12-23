import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

/**
 * session() builds the login/register response object.
 * Signs a JWT valid for 1 day with the user's id and role as the payload.
 * Returns { token, user } to send back to the client.
 */
const session = ({ _id, name, email, role }) => ({
  token: jwt.sign({ id: _id, role }, process.env.JWT_SECRET, { expiresIn: '1d' }),
  user: { id: _id, name, email, role },
});

/**
 * GET /api/auth/me
 * Protected route: verifies JWT via requireAuth middleware.
 * Then looks up the logged-in user by ID (excluding password) and returns profile.
 * Requirement: valid JWT in Authorization: Bearer <token>
 */
router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.user.id).select('name email role');
  if (!user) return res.status(404).json({ message: 'Account not found' });
  res.json({ id: user._id, name: user.name, email: user.email, role: user.role });
});

/**
 * POST /api/auth/register
 * Open route (no auth required).
 * Validates password length, hashes it with bcrypt, creates User in MongoDB,
 * then returns a session (JWT + user info).
 */
router.post('/register', async (req, res) => {
  const { name, email, password, role } = req.body ?? {};
  if (typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ message: 'Password needs at least 6 characters' });
  }
  const user = await User.create({ name, email, role, password: await bcrypt.hash(password, 10) });
  res.status(201).json(session(user));
});

/**
 * POST /api/auth/login
 * Open route (no auth required).
 * Finds user by email (case-insensitive), compares plaintext password with stored bcrypt hash.
 * On match, returns a session (JWT + user info). On mismatch, returns 401.
 */
router.post('/login', async (req, res) => {
  const { email, password } = req.body ?? {};
  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  if (!user || !(await bcrypt.compare(String(password), user.password))) {
    return res.status(401).json({ message: 'Wrong email or password' });
  }
  res.json(session(user));
});

export default router;
