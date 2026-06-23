import express from 'express';
import mongoose from 'mongoose';
import { Restaurant } from '../models/Restaurant.js';
import { Order, ORDER_SPICE_LEVELS } from '../models/Order.js';
import { CustomerSession } from '../models/CustomerSession.js';
import { optionalAuth } from '../middleware/optionalAuth.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { emitNewOrderToOwner } from '../lib/orderSocket.js';
import { formatOrderNotification } from '../lib/orderNotification.js';
import { calculateSalesTax } from '../lib/stateSalesTax.js';

const router = express.Router();

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function findEmbeddedMenuItem(restaurant, menuItemId) {
  if (!mongoose.isValidObjectId(menuItemId)) return null;
  const id = String(menuItemId);
  const items = restaurant.menuItems || [];
  return items.find((sub) => String(sub._id) === id);
}

// GET /api/orders/my — order history for signed-in customers
router.get('/orders/my', requireAuth, async (req, res) => {
  if (req.authUser.role !== 'customer') {
    return res.status(403).json({
      message: 'Only customer accounts can view order history here'
    });
  }

  try {
    const orders = await Order.find({ customerProfileId: req.authUser._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const restaurantIds = [...new Set(orders.map((o) => String(o.restaurantId)))];
    const restaurants = await Restaurant.find({ _id: { $in: restaurantIds } })
      .select('name slug')
      .lean();
    const restaurantMap = new Map(restaurants.map((r) => [String(r._id), r]));

    const payload = orders.map((o) => {
      const rest = restaurantMap.get(String(o.restaurantId));
      return {
        ...o,
        restaurantName: rest?.name || 'Restaurant',
        restaurantSlug: rest?.slug || ''
      };
    });

    return res.json({ orders: payload });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Failed to load your orders' });
  }
});

// GET /api/orders/incoming — pending orders for signed-in restaurant owners
router.get('/orders/incoming', requireAuth, async (req, res) => {
  if (req.authUser.role !== 'owner') {
    return res.status(403).json({ message: 'Only restaurant owners can view incoming orders' });
  }

  try {
    const restaurants = await Restaurant.find({ ownerProfileId: req.authUser._id })
      .select('_id name')
      .lean();
    const restaurantMap = new Map(restaurants.map((r) => [String(r._id), r]));

    if (restaurants.length === 0) {
      return res.json({ orders: [] });
    }

    const orders = await Order.find({
      restaurantId: { $in: restaurants.map((r) => r._id) },
      status: 'pending'
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const payload = orders.map((o) =>
      formatOrderNotification(o, restaurantMap.get(String(o.restaurantId)))
    );

    return res.json({ orders: payload });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Failed to load incoming orders' });
  }
});

// POST /api/orders — customers (signed in), verified guests (x-guest-token), or open guests
router.post('/orders', optionalAuth, async (req, res) => {
  const {
    restaurantId,
    tableNumber,
    customerName,
    customerEmail,
    customerPhone,
    adultsCount,
    kidsCount,
    items
  } = req.body;

  let table = String(tableNumber || '').trim();
  let name = String(customerName || '').trim();
  let email = String(customerEmail || '').trim().toLowerCase();
  let phone = String(customerPhone || '').trim();

  const authUser = req.authUser;

  // Resolve guest session if token provided
  let guestSession = null;
  const guestToken = req.headers['x-guest-token'];
  if (guestToken) {
    guestSession = await CustomerSession.findOne({
      sessionToken: guestToken,
      verified: true,
      sessionTokenExpiry: { $gt: new Date() }
    });
    if (guestSession) {
      if (!name) name = guestSession.visitorName;
      if (!email) email = guestSession.email;
      if (!phone) phone = guestSession.visitorPhone;
    }
  }

  if (authUser?.role === 'owner') {
    return res.status(403).json({
      message: 'Sign in with a customer account to place an order, or sign out to order as a guest'
    });
  }

  if (authUser?.role === 'customer') {
    if (!name) name = String(authUser.ownerName || '').trim();
    if (!email) email = String(authUser.email || '').trim().toLowerCase();
  }

  if (!restaurantId) {
    return res.status(400).json({ message: 'Restaurant is required' });
  }
  if (!table) {
    return res.status(400).json({ message: 'Table number is required' });
  }
  if (!name) {
    return res.status(400).json({ message: 'Customer name is required' });
  }
  if (!email && !phone) {
    return res.status(400).json({ message: 'Enter an email or phone number' });
  }
  if (email && !isValidEmail(email)) {
    return res.status(400).json({ message: 'Please enter a valid email address' });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'Add at least one item to your order' });
  }

  try {
    const restaurant =
      (await Restaurant.findById(restaurantId)) ||
      (await Restaurant.findOne({ slug: restaurantId }));

    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found' });
    }

    const orderLines = [];
    let subtotalAmount = 0;

    for (let i = 0; i < items.length; i += 1) {
      const raw = items[i];
      const menuItemId = raw.menuItemId;
      const menuItem = findEmbeddedMenuItem(restaurant, menuItemId);

      if (!menuItem) {
        return res.status(400).json({ message: `Line ${i + 1}: menu item not found on this menu` });
      }

      const quantity = Math.floor(Number(raw.quantity));
      if (!Number.isFinite(quantity) || quantity < 1) {
        return res.status(400).json({ message: `Line ${i + 1}: quantity must be at least 1` });
      }

      const spiceLevel = ORDER_SPICE_LEVELS.includes(raw.spiceLevel) ? raw.spiceLevel : 'none';
      const unitPrice = Number(menuItem.price);
      if (Number.isNaN(unitPrice) || unitPrice < 0) {
        return res.status(400).json({ message: `Line ${i + 1}: invalid menu price` });
      }

      const lineTotal = unitPrice * quantity;
      subtotalAmount += lineTotal;

      orderLines.push({
        menuItemId: menuItem._id,
        name: menuItem.name,
        quantity,
        spiceLevel,
        unitPrice,
        lineTotal
      });
    }

    const restaurantState = restaurant.address?.state || restaurant.location || '';
    const tax = calculateSalesTax(subtotalAmount, restaurantState);

    const orderPayload = {
      restaurantId: restaurant._id,
      tableNumber: table,
      customerName: name,
      customerEmail: email,
      customerPhone: phone,
      items: orderLines,
      subtotalAmount: tax.subtotalAmount,
      taxRatePercent: tax.taxRatePercent,
      taxAmount: tax.taxAmount,
      taxState: tax.taxState || String(restaurantState).trim(),
      totalAmount: tax.totalAmount,
      status: 'pending'
    };

    if (authUser?.role === 'customer') {
      orderPayload.customerProfileId = authUser._id;
    }
    if (guestSession) {
      orderPayload.guestSessionId = guestSession._id;
      orderPayload.adultsCount = Number(adultsCount) || guestSession.adultsCount || 0;
      orderPayload.kidsCount = Number(kidsCount) || guestSession.kidsCount || 0;
    }

    const order = await Order.create(orderPayload);

    const notification = formatOrderNotification(order, restaurant);
    if (restaurant.ownerProfileId) {
      emitNewOrderToOwner(restaurant.ownerProfileId, notification);
    }

    return res.status(201).json({
      message: 'Order submitted',
      orderId: order._id,
      orderNumber: notification.orderNumber,
      subtotalAmount: tax.subtotalAmount,
      taxRatePercent: tax.taxRatePercent,
      taxAmount: tax.taxAmount,
      totalAmount: tax.totalAmount,
      linkedToAccount: Boolean(orderPayload.customerProfileId)
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Failed to submit order' });
  }
});

export default router;
