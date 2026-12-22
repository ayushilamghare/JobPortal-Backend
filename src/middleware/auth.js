import jwt from 'jsonwebtoken';

export const requireAuth = (req, res, next) => {
  try {
    req.user = jwt.verify(req.headers.authorization?.split(' ')[1], process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: 'Please log in again' });
  }
  next();
};

export const requireRole = (role) => (req, res, next) => {
  requireAuth(req, res, () => {
    if (req.user.role !== role) return res.status(403).json({ message: `Only ${role}s can do this` });
    next();
  });
};
