import jwtPkg from 'jsonwebtoken';
import { TblUser } from '../models/TblUser.js';

const jwt = jwtPkg?.default ?? jwtPkg;
const JWT_SECRET = process.env.JWT_SECRET || 'change-me-in-production';

/**
 * Verifies Bearer JWT and ensures tbl_users.role === 'owner'.
 * Sets req.ownerUser to the TblUser document.
 */
export async function requireOwner(req, res, next) {
  const h = req.headers.authorization || '';
  const [type, token] = h.split(' ');
  if (type !== 'Bearer' || !token) {
    return res.status(401).json({
      message: 'Sign in required to register a restaurant',
      reason: 'Missing or invalid Authorization header'
    });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = await TblUser.findById(payload.sub);
    if (!user) {
      return res.status(401).json({ message: 'Invalid session' });
    }
    if (user.role !== 'owner') {
      return res.status(403).json({
        message: 'Only restaurant owners can register a restaurant',
        reason: 'Sign up or sign in with an account that has the owner role'
      });
    }
    req.ownerUser = user;
    return next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}
