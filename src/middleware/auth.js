import jwt from 'jsonwebtoken';

/**
 * requireAuth – verifies the JWT from the Authorization header.
 * If valid, attaches the decoded payload to req.user and calls next().
 * If missing/invalid/expired, responds 401 Unauthorized.
 *
 * Flow:
 * 1. Extract "Bearer <token>" from Authorization header.
 * 2. Split on space and take the token part (index 1).
 * 3. jwt.verify(token, JWT_SECRET) validates signature & expiration.
 * 4. On success: req.user = { id, role, ... } (the JWT payload).
 * 5. On failure: catch block returns 401 with a generic message.
 */
export const requireAuth = (req, res, next) => {
  try {
    req.user = jwt.verify(req.headers.authorization?.split(' ')[1], process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: 'Please log in again' });
  }
  next();
};

/**
 * requireRole(role) – higher-order middleware that enforces a specific role.
 * Usage: router.post('/jobs', requireRole('employer'), handler)
 *
 * Flow:
 * 1. Calls requireAuth(req, res, () => { ... }) – first ensures the user is authenticated.
 * 2. Inside the callback, compares req.user.role with the required role.
 * 3. If mismatch → 403 Forbidden with a descriptive message.
 * 4. If match → calls next() to continue to the route handler.
 */
export const requireRole = (role) => (req, res, next) => {
  requireAuth(req, res, () => {
    if (req.user.role !== role) return res.status(403).json({ message: `Only ${role}s can do this` });
    next();
  });
};