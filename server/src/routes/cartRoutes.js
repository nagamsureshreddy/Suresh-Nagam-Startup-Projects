import express from 'express';
import mongoose from 'mongoose';
import { CustomerCart, CART_SPICE_LEVELS } from '../models/CustomerCart.js';
import { requireAuth } from '../middleware/requireAuth.js';

const router = express.Router();

function requireCustomer(req, res, next) {
  if (!req.authUser || req.authUser.role !== 'customer') {
    return res.status(403).json({ message: 'Sign in with a customer account to use the cart' });
  }
  return next();
}

function normalizeItems(rawItems) {
  if (!Array.isArray(rawItems)) return [];
  const out = [];
  for (let i = 0; i < rawItems.length; i += 1) {
    const raw = rawItems[i];
    const menuItemId = raw.menuItemId;
    if (!mongoose.isValidObjectId(menuItemId)) continue;
    const quantity = Math.floor(Number(raw.quantity));
    if (!Number.isFinite(quantity) || quantity < 1) continue;
    const spiceLevel = CART_SPICE_LEVELS.includes(raw.spiceLevel) ? raw.spiceLevel : 'none';
    const unitPrice = Number(raw.unitPrice);
    if (Number.isNaN(unitPrice) || unitPrice < 0) continue;
    const name = String(raw.name || 'Item').trim();
    const cartKey = String(raw.cartKey || `${menuItemId}-${spiceLevel}`);
    out.push({
      menuItemId: new mongoose.Types.ObjectId(String(menuItemId)),
      name,
      quantity,
      spiceLevel,
      unitPrice,
      cartKey
    });
  }
  return out;
}

function cartPayload(doc) {
  if (!doc) {
    return { tableNumber: '', visitorName: '', visitorEmail: '', visitorPhone: '', adultsCount: 0, kidsCount: 0, items: [] };
  }
  const o = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    tableNumber: o.tableNumber || '',
    visitorName: o.visitorName || '',
    visitorEmail: o.visitorEmail || '',
    visitorPhone: o.visitorPhone || '',
    adultsCount: o.adultsCount ?? 0,
    kidsCount: o.kidsCount ?? 0,
    items: (o.items || []).map((line) => ({
      cartKey: line.cartKey,
      menuItemId: String(line.menuItemId),
      name: line.name,
      quantity: line.quantity,
      spiceLevel: line.spiceLevel,
      unitPrice: line.unitPrice
    }))
  };
}

// GET /api/cart/restaurant/:restaurantId
router.get('/cart/restaurant/:restaurantId', requireAuth, requireCustomer, async (req, res) => {
  const { restaurantId } = req.params;
  if (!mongoose.isValidObjectId(restaurantId)) {
    return res.status(400).json({ message: 'Invalid restaurant id' });
  }

  try {
    const cart = await CustomerCart.findOne({
      customerProfileId: req.authUser._id,
      restaurantId
    });
    return res.json({ cart: cartPayload(cart) });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Failed to load cart' });
  }
});

// PUT /api/cart/restaurant/:restaurantId — save full cart for this customer + restaurant
router.put('/cart/restaurant/:restaurantId', requireAuth, requireCustomer, async (req, res) => {
  const { restaurantId } = req.params;
  const { tableNumber, items, visitorName, visitorEmail, visitorPhone, adultsCount, kidsCount } = req.body;

  if (!mongoose.isValidObjectId(restaurantId)) {
    return res.status(400).json({ message: 'Invalid restaurant id' });
  }

  try {
    const normalizedItems = normalizeItems(items);
    const table = String(tableNumber || '').trim();

    const $set = {
      tableNumber: table,
      items: normalizedItems
    };

    if (visitorName !== undefined) $set.visitorName = String(visitorName || '').trim();
    if (visitorEmail !== undefined) $set.visitorEmail = String(visitorEmail || '').trim().toLowerCase();
    if (visitorPhone !== undefined) $set.visitorPhone = String(visitorPhone || '').trim();
    if (adultsCount !== undefined) $set.adultsCount = Math.max(0, Math.floor(Number(adultsCount) || 0));
    if (kidsCount !== undefined) $set.kidsCount = Math.max(0, Math.floor(Number(kidsCount) || 0));

    const cart = await CustomerCart.findOneAndUpdate(
      {
        customerProfileId: req.authUser._id,
        restaurantId: new mongoose.Types.ObjectId(restaurantId)
      },
      { $set },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return res.json({ message: 'Cart saved', cart: cartPayload(cart) });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Failed to save cart' });
  }
});

// DELETE /api/cart/restaurant/:restaurantId — clear after order submitted
router.delete('/cart/restaurant/:restaurantId', requireAuth, requireCustomer, async (req, res) => {
  const { restaurantId } = req.params;
  if (!mongoose.isValidObjectId(restaurantId)) {
    return res.status(400).json({ message: 'Invalid restaurant id' });
  }

  try {
    await CustomerCart.deleteOne({
      customerProfileId: req.authUser._id,
      restaurantId
    });
    return res.json({ message: 'Cart cleared' });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Failed to clear cart' });
  }
});

export default router;
