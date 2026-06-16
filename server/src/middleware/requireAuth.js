import jwtPkg from 'jsonwebtoken';
import { TblUser } from '../models/TblUser.js';

const jwt = jwtPkg?.default ?? jwtPkg;
const JWT_SECRET = process.env.JWT_SECRET || 'change-me-in-production';

/** Bearer JWT; sets req.authUser (TblUser). Any authenticated role. */
export async function requireAuth(req, res, next) {
  const h = req.headers.authorization || '';
  const [type, token] = h.split(' ');
  if (type !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Sign in required' });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = await TblUser.findById(payload.sub);
    if (!user) {
      return res.status(401).json({ message: 'Invalid session' });
    }
    req.authUser = user;
    return next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}
