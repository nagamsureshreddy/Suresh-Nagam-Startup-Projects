import express from 'express';
import bcryptPkg from 'bcryptjs';
import jwtPkg from 'jsonwebtoken';
import { TblUser } from '../models/TblUser.js';
import { RestaurantOwner } from '../models/RestaurantOwner.js';
import { requireAuth } from '../middleware/requireAuth.js';

/** Node ESM often wraps CJS modules — unwrap so .hash / .sign exist */
const bcrypt = bcryptPkg?.default ?? bcryptPkg;
const jwt = jwtPkg?.default ?? jwtPkg;

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'change-me-in-production';
const JWT_EXPIRES = '7d';

function signToken(user) {
  if (typeof jwt?.sign !== 'function') {
    throw new Error('JWT library failed to load (check jsonwebtoken install)');
  }
  return jwt.sign(
    {
      sub: String(user._id),
      email: user.email,
      username: user.username || '',
      role: user.role || 'owner'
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

const ALLOWED_ROLES = ['owner', 'customer'];

// POST /api/auth/signup — persists to tbl_users; Restaurant_Owner only for role owner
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
    return res.status(400).json({ message: 'Your name is required' });
  }
  const roleInput = String(req.body.role || '')
    .trim()
    .toLowerCase();
  if (roleInput && !ALLOWED_ROLES.includes(roleInput)) {
    return res.status(400).json({
      message: `Role must be one of: ${ALLOWED_ROLES.join(', ')}`
    });
  }
  const role = roleInput && ALLOWED_ROLES.includes(roleInput) ? roleInput : 'owner';

  try {
    const [byUser, byEmail] = await Promise.all([TblUser.findOne({ username }), TblUser.findOne({ email })]);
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
    const user = await TblUser.create({
      username,
      email,
      passwordHash,
      ownerName,
      role
    });

    let ownerRow = null;
    if (role === 'owner') {
      try {
        ownerRow = await RestaurantOwner.create({
          profileId: user._id,
          username: user.username,
          email: user.email,
          ownerName: user.ownerName || '',
          role: 'owner'
        });
      } catch (ownerErr) {
        const dup = ownerErr.code === 11000 || ownerErr.codeName === 'DuplicateKey';
        if (dup) {
          ownerRow = await RestaurantOwner.findOneAndUpdate(
            { profileId: user._id },
            {
              $set: {
                username: user.username,
                email: user.email,
                ownerName: user.ownerName || '',
                role: 'owner'
              }
            },
            { new: true }
          );
        }
        if (!ownerRow) {
          await TblUser.findByIdAndDelete(user._id);
          // eslint-disable-next-line no-console
          console.error(ownerErr);
          return res.status(500).json({
            message: 'Could not complete owner registration',
            reason: ownerErr.message || String(ownerErr)
          });
        }
      }
    }

    let token;
    try {
      token = signToken(user);
    } catch (jwtErr) {
      await TblUser.findByIdAndDelete(user._id);
      if (ownerRow) {
        await RestaurantOwner.deleteOne({ _id: ownerRow._id });
      }
      // eslint-disable-next-line no-console
      console.error(jwtErr);
      return res.status(500).json({
        message: 'Could not create session',
        reason: jwtErr.message || String(jwtErr)
      });
    }

    const body = {
      message: 'Account created',
      token,
      profile: {
        id: user._id,
        username: user.username,
        email: user.email,
        ownerName: user.ownerName,
        role: user.role || 'owner'
      }
    };
    if (ownerRow) {
      body.ownerRegistry = {
        collection: 'Restaurant_Owner',
        id: ownerRow._id
      };
    }
    return res.status(201).json(body);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err);
    if (err.name === 'ValidationError') {
      const details = Object.values(err.errors || {}).map((e) => e.message);
      return res.status(400).json({
        message: 'Invalid user data',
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
    let user;
    if (identifier.includes('@')) {
      const em = normalizeEmail(identifier);
      user = await TblUser.findOne({ email: em }).select('+passwordHash');
    } else {
      user = await TblUser.findOne({ username: identifier }).select('+passwordHash');
    }

    if (!user) {
      return res.status(401).json({ message: 'Invalid email/username or password' });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ message: 'Invalid email/username or password' });
    }

    const token = signToken(user);
    return res.json({
      message: 'Signed in',
      token,
      profile: {
        id: user._id,
        username: user.username,
        email: user.email,
        ownerName: user.ownerName,
        role: user.role || 'owner'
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

// PATCH /api/auth/profile — display name, username, email; optional password change
router.patch('/auth/profile', requireAuth, async (req, res) => {
  const user = req.authUser;
  const { ownerName, username, email, currentPassword, newPassword } = req.body;

  let emailChanged = false;
  let usernameChanged = false;

  try {
    if (ownerName !== undefined) {
      user.ownerName = String(ownerName || '').trim();
    }

    if (username !== undefined) {
      const u = normalizeUsername(username);
      if (!u || u.length < 3) {
        return res.status(400).json({ message: 'Username must be at least 3 characters' });
      }
      if (!/^[a-z0-9][a-z0-9_-]*$/.test(u)) {
        return res.status(400).json({
          message:
            'Username must start with a letter or number and may only contain letters, numbers, underscore, and hyphen'
        });
      }
      const taken = await TblUser.findOne({ username: u, _id: { $ne: user._id } });
      if (taken) {
        return res.status(409).json({ message: 'That username is already taken' });
      }
      if (user.username !== u) usernameChanged = true;
      user.username = u;
    }

    if (email !== undefined) {
      const em = normalizeEmail(email);
      if (!isValidEmail(em)) {
        return res.status(400).json({ message: 'Please enter a valid email address' });
      }
      const taken = await TblUser.findOne({ email: em, _id: { $ne: user._id } });
      if (taken) {
        return res.status(409).json({ message: 'An account with this email already exists' });
      }
      if (user.email !== em) emailChanged = true;
      user.email = em;
    }

    if (newPassword != null && String(newPassword).length > 0) {
      const pwd = String(newPassword);
      if (pwd.length < 6) {
        return res.status(400).json({ message: 'New password must be at least 6 characters' });
      }
      const withHash = await TblUser.findById(user._id).select('+passwordHash');
      if (!withHash) {
        return res.status(401).json({ message: 'Invalid session' });
      }
      const cur = String(currentPassword || '');
      if (!cur) {
        return res.status(400).json({ message: 'Enter your current password to set a new password' });
      }
      const ok = await bcrypt.compare(cur, withHash.passwordHash);
      if (!ok) {
        return res.status(401).json({ message: 'Current password is incorrect' });
      }
      user.passwordHash = await bcrypt.hash(pwd, 10);
    }

    await user.save();

    if (user.role === 'owner') {
      await RestaurantOwner.findOneAndUpdate(
        { profileId: user._id },
        {
          $set: {
            username: user.username,
            email: user.email,
            ownerName: user.ownerName || ''
          }
        }
      );
    }

    const profile = {
      id: user._id,
      username: user.username,
      email: user.email,
      ownerName: user.ownerName,
      role: user.role || 'owner'
    };

    const body = { profile };
    if (emailChanged || usernameChanged) {
      body.token = signToken(user);
    }

    return res.json(body);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err);
    if (err.code === 11000 || err.codeName === 'DuplicateKey') {
      return res.status(409).json({ message: 'Username or email already in use' });
    }
    return res.status(500).json({ message: 'Could not update profile', reason: err.message || String(err) });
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
    const user = await TblUser.findById(payload.sub);
    if (!user) {
      return res.status(401).json({ message: 'Invalid session' });
    }
    return res.json({
      profile: {
        id: user._id,
        username: user.username,
        email: user.email,
        ownerName: user.ownerName,
        role: user.role || 'owner'
      }
    });
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
});

export default router;
