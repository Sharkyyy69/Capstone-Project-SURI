import jwt from 'jsonwebtoken';
import prisma from '../config/prisma.js';

export function protect(req, res, next) {
  const token = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.split(' ')[1]
    : null;

  if (!token) {
    return res.status(401).json({ message: 'Authentication token missing.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'development-secret');
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token.' });
  }
}

// Use after protect. Reads the role from the database rather than the token,
// so removing someone's admin role takes effect straight away.
export async function requireAdmin(req, res, next) {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id }, select: { role: true } });
    if (user?.role !== 'admin') {
      return res.status(403).json({ message: 'This page is for administrators only.' });
    }
    return next();
  } catch (err) {
    return next(err);
  }
}
