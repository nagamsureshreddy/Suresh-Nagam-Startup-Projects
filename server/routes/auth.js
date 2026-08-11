import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { usersCollection, isMongoConfigured } from '../utils/db.js';
import { signToken, toPublicUser } from '../utils/auth.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/signup', async (req, res) => {
  if (!isMongoConfigured()) {
    return res.status(503).json({ error: 'Server not configured. Please set MONGODB_URI.' });
  }

  const { name, email, password, profile_type } = req.body;

  if (!name?.trim() || !email?.trim() || !password || !profile_type) {
    return res.status(400).json({ error: 'Name, email, password, and profile type are required' });
  }

  if (!['bride', 'groom'].includes(profile_type)) {
    return res.status(400).json({ error: 'Profile type must be bride or groom' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  try {
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await usersCollection().findOne({ email: normalizedEmail });

    if (existing) {
      return res.status(400).json({ error: 'An account with this email already exists' });
    }

    const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS) || 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    const now = new Date();
    const result = await usersCollection().insertOne({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      profile_type,
      role: 'user',
      created_at: now,
    });

    const user = {
      _id: result.insertedId,
      name: name.trim(),
      email: normalizedEmail,
      profile_type,
      created_at: now,
    };

    const accessToken = signToken(result.insertedId.toString());

    res.status(201).json({
      message: 'Account created successfully',
      user: toPublicUser(user),
      session: { access_token: accessToken, refresh_token: '' },
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Signup failed' });
  }
});

router.post('/login', async (req, res) => {
  if (!isMongoConfigured()) {
    return res.status(503).json({ error: 'Server not configured. Please set MONGODB_URI.' });
  }

  const { email, password } = req.body;

  if (!email?.trim() || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const user = await usersCollection().findOne({ email: email.trim().toLowerCase() });

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);

    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const accessToken = signToken(user._id.toString());

    res.json({
      message: 'Logged in successfully',
      user: toPublicUser(user),
      session: { access_token: accessToken, refresh_token: '' },
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Login failed' });
  }
});

router.post('/logout', requireAuth, (_req, res) => {
  res.json({ message: 'Logged out successfully' });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: toPublicUser(req.user) });
});

export default router;
