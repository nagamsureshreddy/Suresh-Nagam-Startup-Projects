import jwtPkg from 'jsonwebtoken';
import { TblUser } from '../models/TblUser.js';

const jwt = jwtPkg?.default ?? jwtPkg;
const JWT_SECRET = process.env.JWT_SECRET || 'change-me-in-production';

/** Sets req.authUser when a valid Bearer token is present; otherwise continues without error. */
export async function optionalAuth(req, res, next) {
  const h = req.headers.authorization || '';
  const [type, token] = h.split(' ');
  if (type !== 'Bearer' || !token) {
    return next();
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = await TblUser.findById(payload.sub);
    if (user) {
      req.authUser = user;
    }
  } catch {
    /* guest order */
  }
  return next();
}
