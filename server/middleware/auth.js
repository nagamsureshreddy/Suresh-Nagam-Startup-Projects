import jwt from 'jsonwebtoken';
import { ObjectId } from 'mongodb';
import { usersCollection } from '../utils/db.js';

export async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret');
    const user = await usersCollection().findOne({ _id: new ObjectId(payload.userId) });

    if (!user) {
      return res.status(401).json({ error: 'Invalid or expired session' });
    }

    req.user = user;
    req.userId = user._id.toString();
    req.accessToken = token;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }
}
