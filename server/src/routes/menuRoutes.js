import express from 'express';
import { Restaurant } from '../models/Restaurant.js';
import { MenuItem } from '../models/MenuItem.js';
import { RestImage } from '../models/RestImage.js';

const router = express.Router();

// GET /api/health
router.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// GET /api/menu/restaurants/search?q=restaurantName
router.get('/menu/restaurants/search', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) {
    return res.json({ restaurants: [] });
  }

  try {
    const restaurants = await Restaurant.find({
      name: { $regex: q, $options: 'i' },
      isActive: true
    })
      .select('_id name slug location')
      .sort({ name: 1 })
      .limit(10);

    return res.json({ restaurants });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Failed to search restaurants' });
  }
});

// GET /api/menu/restaurant/:restaurantId
router.get('/menu/restaurant/:restaurantId', async (req, res) => {
  const { restaurantId } = req.params;

  try {
    const restaurant =
      (await Restaurant.findById(restaurantId)) ||
      (await Restaurant.findOne({ slug: restaurantId }));

    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found' });
    }

    let items = [];
    if (Array.isArray(restaurant.menuItems) && restaurant.menuItems.length > 0) {
      const menuItems = restaurant.menuItems.map((item) => item.toObject());
      const imageIds = menuItems
        .flatMap((item) => (Array.isArray(item.images) ? item.images : []))
        .map((id) => String(id));

      if (imageIds.length > 0) {
        const imageDocs = await RestImage.find({ _id: { $in: imageIds } }).select('_id image');
        const imageMap = new Map(imageDocs.map((img) => [String(img._id), img.image]));

        items = menuItems.map((item) => ({
          ...item,
          images: (Array.isArray(item.images) ? item.images : [])
            .map((id) => imageMap.get(String(id)))
            .filter(Boolean)
        }));
      } else {
        items = menuItems;
      }
    } else {
      items = await MenuItem.find({ restaurant: restaurant._id }).sort({ createdAt: 1 });
    }

    res.json({ restaurant, items });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err);
    res.status(500).json({ message: 'Failed to load restaurant menu' });
  }
});

// PATCH /api/menu/items/:itemId/rate
router.patch('/menu/items/:itemId/rate', async (req, res) => {
  const { itemId } = req.params;
  const { rating } = req.body;

  if (typeof rating !== 'number' || rating < 1 || rating > 5) {
    return res.status(400).json({ message: 'Rating must be a number between 1 and 5' });
  }

  try {
    const item = await MenuItem.findById(itemId);
    if (!item) {
      return res.status(404).json({ message: 'Menu item not found' });
    }

    const totalScore = item.avgRating * item.ratingsCount + rating;
    const newCount = item.ratingsCount + 1;

    item.avgRating = totalScore / newCount;
    item.ratingsCount = newCount;
    await item.save();

    res.json({ item });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err);
    res.status(500).json({ message: 'Failed to submit rating' });
  }
});

export default router;

