import express from 'express';
import bcryptPkg from 'bcryptjs';
import jwtPkg from 'jsonwebtoken';
import { RestaurantProfile } from '../models/RestaurantProfile.js';
import { RestaurantOwner } from '../models/RestaurantOwner.js';

/** Node ESM often wraps CJS modules — unwrap so .hash / .sign exist */
const bcrypt = bcryptPkg?.default ?? bcryptPkg;
const jwt = jwtPkg?.default ?? jwtPkg;

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'change-me-in-production';
const JWT_EXPIRES = '7d';

function signToken(profile) {
  if (typeof jwt?.sign !== 'function') {
    throw new Error('JWT library failed to load (check jsonwebtoken install)');
  }
  return jwt.sign(
    {
      sub: String(profile._id),
      email: profile.email,
      username: profile.username || ''
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES }
  );
}

function authHeader(req) {
  const h = req.headers.authorization || '';
  const [type, token] = h.split(' ');
  if (type !== 'Bearer' || !token) return null;
  return token;
}

function normalizeUsername(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '');
}

function normalizeEmail(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase();
}

/** Email vs username: do not strip characters inside emails (sign-in). */
function normalizeIdentifier(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (s.includes('@')) return normalizeEmail(s);
  return normalizeUsername(s);
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// POST /api/auth/signup — restaurant_profile_table
router.post('/auth/signup', async (req, res) => {
  const username = normalizeUsername(req.body.username);
  const email = normalizeEmail(req.body.email);
  const password = String(req.body.password || '');
  const ownerName = String(req.body.ownerName || '').trim();

  if (!username || !email || !password) {
    return res.status(400).json({
      message: 'Username, email, and password are required'
    });
  }
  if (username.length < 3) {
    return res.status(400).json({ message: 'Username must be at least 3 characters' });
  }
  if (!/^[a-z0-9][a-z0-9_-]*$/.test(username)) {
    return res.status(400).json({
      message:
        'Username must start with a letter or number and may only contain letters, numbers, underscore, and hyphen'
    });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ message: 'Please enter a valid email address' });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters' });
  }
  if (!ownerName) {
    return res.status(400).json({ message: 'Your name (owner) is required' });
  }

  try {
    const [byUser, byEmail] = await Promise.all([
      RestaurantProfile.findOne({ username }),
      RestaurantProfile.findOne({ email })
    ]);
    if (byUser) {
      return res.status(409).json({ message: 'That username is already taken' });
    }
    if (byEmail) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    if (typeof bcrypt?.hash !== 'function') {
      throw new Error('bcrypt is not loaded correctly (install: npm install bcryptjs in server folder)');
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const profile = await RestaurantProfile.create({
      username,
      email,
      passwordHash,
      ownerName
    });

    try {
      await RestaurantOwner.updateOne(
        { profileId: profile._id },
        {
          $set: {
            username: profile.username,
            email: profile.email,
            ownerName: profile.ownerName || ''
          }
        },
        { upsert: true }
      );
    } catch (ownerErr) {
      await RestaurantProfile.findByIdAndDelete(profile._id);
      // eslint-disable-next-line no-console
      console.error(ownerErr);
      return res.status(500).json({
        message: 'Could not complete owner registration',
        reason: ownerErr.message || String(ownerErr)
      });
    }

    const ownerRow = await RestaurantOwner.findOne({ profileId: profile._id });
    if (!ownerRow) {
      await RestaurantProfile.findByIdAndDelete(profile._id);
      return res.status(500).json({
        message: 'Could not complete owner registration',
        reason: 'Owner document was not found after save'
      });
    }

    let token;
    try {
      token = signToken(profile);
    } catch (jwtErr) {
      await RestaurantProfile.findByIdAndDelete(profile._id);
      await RestaurantOwner.deleteOne({ _id: ownerRow._id });
      // eslint-disable-next-line no-console
      console.error(jwtErr);
      return res.status(500).json({
        message: 'Could not create session',
        reason: jwtErr.message || String(jwtErr)
      });
    }
    return res.status(201).json({
      message: 'Account created',
      token,
      profile: {
        id: profile._id,
        username: profile.username,
        email: profile.email,
        ownerName: profile.ownerName
      },
      /** Matches MongoDB Atlas: database Restaurant_Menu → collection Restaurant_Owner */
      ownerRegistry: {
        collection: 'Restaurant_Owner',
        id: ownerRow._id
      }
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err);
    if (err.name === 'ValidationError') {
      const details = Object.values(err.errors || {}).map((e) => e.message);
      return res.status(400).json({
        message: 'Invalid profile data',
        details,
        reason: details.join(' ')
      });
    }
    if (err.code === 11000 || err.codeName === 'DuplicateKey') {
      const key = err.keyPattern ? Object.keys(err.keyPattern)[0] : '';
      const msg =
        key === 'email'
          ? 'An account with this email already exists'
          : key === 'username'
            ? 'That username is already taken'
            : 'This username or email is already registered';
      return res.status(409).json({ message: msg });
    }
    return res.status(500).json({
      message: 'Could not create account',
      reason: err.message || String(err)
    });
  }
});

// POST /api/auth/signin — email OR username + password
router.post('/auth/signin', async (req, res) => {
  const identifier = normalizeIdentifier(
    req.body.identifier ?? req.body.email ?? req.body.username ?? ''
  );
  const password = String(req.body.password || '');

  if (!identifier || !password) {
    return res.status(400).json({
      message: 'Enter your email or username and password'
    });
  }

  try {
    let profile;
    if (identifier.includes('@')) {
      const email = normalizeEmail(identifier);
      profile = await RestaurantProfile.findOne({ email }).select('+passwordHash');
    } else {
      profile = await RestaurantProfile.findOne({ username: identifier }).select('+passwordHash');
    }

    if (!profile) {
      return res.status(401).json({ message: 'Invalid email/username or password' });
    }

    const ok = await bcrypt.compare(password, profile.passwordHash);
    if (!ok) {
      return res.status(401).json({ message: 'Invalid email/username or password' });
    }

    const token = signToken(profile);
    return res.json({
      message: 'Signed in',
      token,
      profile: {
        id: profile._id,
        username: profile.username,
        email: profile.email,
        ownerName: profile.ownerName
      }
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({
      message: 'Could not sign in',
      reason: err.message || String(err)
    });
  }
});

// GET /api/auth/me
router.get('/auth/me', async (req, res) => {
  const token = authHeader(req);
  if (!token) {
    return res.status(401).json({ message: 'Not authenticated' });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const profile = await RestaurantProfile.findById(payload.sub);
    if (!profile) {
      return res.status(401).json({ message: 'Invalid session' });
    }
    return res.json({
      profile: {
        id: profile._id,
        username: profile.username,
        email: profile.email,
        ownerName: profile.ownerName
      }
    });
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
});

export default router;
