import crypto from 'crypto';
import express from 'express';
import mongoose from 'mongoose';
import { CustomerSession } from '../models/CustomerSession.js';
import { Restaurant } from '../models/Restaurant.js';
import { sendOtpEmail } from '../lib/emailService.js';

const router = express.Router();

const OTP_TTL_MS = 10 * 60 * 1000;       // 10 minutes
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const MAX_OTP_ATTEMPTS = 5;

function generateOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function generateSessionToken() {
  return crypto.randomBytes(32).toString('hex');
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/** Middleware: resolve a guest session from x-guest-token header */
export async function requireGuestSession(req, res, next) {
  const token = req.headers['x-guest-token'];
  if (!token) return res.status(401).json({ message: 'Guest session token required' });

  const session = await CustomerSession.findOne({
    sessionToken: token,
    verified: true,
    sessionTokenExpiry: { $gt: new Date() }
  });

  if (!session) {
    return res.status(401).json({ message: 'Session expired or invalid. Please verify your email again.' });
  }

  req.guestSession = session;
  return next();
}

// ── POST /api/guest/checkin ────────────────────────────────────────────────
// Direct check-in: create/update a verified session without OTP.
router.post('/guest/checkin', async (req, res) => {
  const { email, restaurantId, visitorName, visitorPhone, adultsCount, kidsCount } = req.body;

  if (!email || !isValidEmail(email)) {
    return res.status(400).json({ message: 'A valid email address is required.' });
  }
  if (!restaurantId || !mongoose.isValidObjectId(restaurantId)) {
    return res.status(400).json({ message: 'Invalid restaurant.' });
  }

  const normalEmail = email.trim().toLowerCase();

  try {
    const restaurant = await Restaurant.findById(restaurantId).select('name').lean();
    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found.' });
    }

    const sessionToken = generateSessionToken();
    const sessionTokenExpiry = new Date(Date.now() + SESSION_TTL_MS);

    const session = await CustomerSession.findOneAndUpdate(
      { email: normalEmail, restaurantId },
      {
        $set: {
          visitorName: String(visitorName || '').trim(),
          visitorPhone: String(visitorPhone || '').trim(),
          adultsCount: Math.max(1, Number(adultsCount) || 1),
          kidsCount: Math.max(0, Number(kidsCount) || 0),
          verified: true,
          otpCode: '',
          otpExpiry: null,
          otpAttempts: 0,
          sessionToken,
          sessionTokenExpiry
        }
      },
      { upsert: true, new: true }
    );

    return res.json({
      sessionToken: session.sessionToken,
      visitorName: session.visitorName,
      visitorEmail: session.email,
      visitorPhone: session.visitorPhone,
      adultsCount: session.adultsCount,
      kidsCount: session.kidsCount
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('checkin error:', err);
    return res.status(500).json({ message: 'Failed to start session. Please try again.' });
  }
});

// ── POST /api/guest/send-code ──────────────────────────────────────────────
// Start or refresh an OTP for a guest checking in at a restaurant.
router.post('/guest/send-code', async (req, res) => {
  const { email, restaurantId, visitorName, visitorPhone, adultsCount, kidsCount } = req.body;

  if (!email || !isValidEmail(email)) {
    return res.status(400).json({ message: 'A valid email address is required.' });
  }
  if (!restaurantId || !mongoose.isValidObjectId(restaurantId)) {
    return res.status(400).json({ message: 'Invalid restaurant.' });
  }

  const normalEmail = email.trim().toLowerCase();

  try {
    const restaurant = await Restaurant.findById(restaurantId).select('name').lean();
    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found.' });
    }

    const otp = generateOtp();
    const otpExpiry = new Date(Date.now() + OTP_TTL_MS);

    // Upsert: one session record per email + restaurant
    await CustomerSession.findOneAndUpdate(
      { email: normalEmail, restaurantId },
      {
        $set: {
          visitorName: String(visitorName || '').trim(),
          visitorPhone: String(visitorPhone || '').trim(),
          adultsCount: Math.max(1, Number(adultsCount) || 1),
          kidsCount: Math.max(0, Number(kidsCount) || 0),
          otpCode: otp,
          otpExpiry,
          otpAttempts: 0,
          verified: false,
          sessionToken: '',
          sessionTokenExpiry: null
        }
      },
      { upsert: true, new: true }
    );

    await sendOtpEmail({
      toEmail: normalEmail,
      otp,
      restaurantName: restaurant.name || 'the restaurant'
    });

    return res.json({ message: 'Verification code sent. Check your inbox.' });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('send-code error:', err);
    return res.status(500).json({ message: 'Failed to send verification code. Please try again.' });
  }
});

// ── POST /api/guest/verify-code ────────────────────────────────────────────
// Verify the OTP; on success return a sessionToken.
router.post('/guest/verify-code', async (req, res) => {
  const { email, restaurantId, code } = req.body;

  if (!email || !code || !restaurantId) {
    return res.status(400).json({ message: 'Email, restaurant, and code are required.' });
  }

  const normalEmail = email.trim().toLowerCase();

  try {
    const session = await CustomerSession.findOne({ email: normalEmail, restaurantId });

    if (!session) {
      return res.status(400).json({ message: 'No pending code found. Please request a new one.' });
    }
    if (session.otpAttempts >= MAX_OTP_ATTEMPTS) {
      return res.status(429).json({ message: 'Too many attempts. Please request a new code.' });
    }
    if (!session.otpCode || !session.otpExpiry || session.otpExpiry < new Date()) {
      return res.status(400).json({ message: 'Code has expired. Please request a new one.' });
    }

    session.otpAttempts += 1;

    if (session.otpCode !== String(code).trim()) {
      await session.save();
      const remaining = MAX_OTP_ATTEMPTS - session.otpAttempts;
      return res.status(400).json({
        message: remaining > 0
          ? `Incorrect code. ${remaining} attempt${remaining > 1 ? 's' : ''} remaining.`
          : 'Too many failed attempts. Please request a new code.'
      });
    }

    // Code is correct
    const sessionToken = generateSessionToken();
    session.verified = true;
    session.otpCode = '';
    session.otpExpiry = null;
    session.otpAttempts = 0;
    session.sessionToken = sessionToken;
    session.sessionTokenExpiry = new Date(Date.now() + SESSION_TTL_MS);
    await session.save();

    return res.json({
      message: 'Email verified.',
      sessionToken,
      visitorName: session.visitorName,
      visitorEmail: session.email,
      visitorPhone: session.visitorPhone,
      adultsCount: session.adultsCount,
      kidsCount: session.kidsCount
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('verify-code error:', err);
    return res.status(500).json({ message: 'Verification failed. Please try again.' });
  }
});

// ── GET /api/guest/session ─────────────────────────────────────────────────
// Return session details + current cart (requires valid sessionToken header).
router.get('/guest/session', requireGuestSession, async (req, res) => {
  const s = req.guestSession;
  return res.json({
    session: {
      visitorName: s.visitorName,
      visitorEmail: s.email,
      visitorPhone: s.visitorPhone,
      adultsCount: s.adultsCount,
      kidsCount: s.kidsCount,
      restaurantId: s.restaurantId,
      tableNumber: s.tableNumber,
      cart: s.cart
    }
  });
});

// ── PUT /api/guest/cart ─────────────────────────────────────────────────────
// Save / replace the guest's cart and table number.
router.put('/guest/cart', requireGuestSession, async (req, res) => {
  const { tableNumber, items } = req.body;
  const s = req.guestSession;

  if (tableNumber !== undefined) {
    s.tableNumber = String(tableNumber).trim();
  }
  if (Array.isArray(items)) {
    s.cart = items.map((line) => ({
      menuItemId: String(line.menuItemId || ''),
      name: String(line.name || 'Item'),
      quantity: Math.max(1, Number(line.quantity) || 1),
      spiceLevel: ['none', 'mild', 'medium', 'hot'].includes(line.spiceLevel)
        ? line.spiceLevel
        : 'none',
      unitPrice: Number(line.unitPrice) || 0,
      cartKey: String(line.cartKey || line.menuItemId || '')
    }));
  }

  await s.save();

  return res.json({
    cart: {
      tableNumber: s.tableNumber,
      items: s.cart,
      visitorName: s.visitorName,
      visitorEmail: s.email,
      visitorPhone: s.visitorPhone,
      adultsCount: s.adultsCount,
      kidsCount: s.kidsCount
    }
  });
});

// ── DELETE /api/guest/cart ─────────────────────────────────────────────────
// Clear the guest's cart after a successful order.
router.delete('/guest/cart', requireGuestSession, async (req, res) => {
  req.guestSession.cart = [];
  req.guestSession.tableNumber = '';
  await req.guestSession.save();
  return res.json({ message: 'Cart cleared.' });
});

export default router;
