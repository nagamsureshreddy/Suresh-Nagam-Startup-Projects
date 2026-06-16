import express from 'express';
import mongoose from 'mongoose';
import { Restaurant } from '../models/Restaurant.js';
import { RestImage } from '../models/RestImage.js';
import { requireOwner } from '../middleware/requireOwner.js';
import { hydrateMenuItemsForRestaurant } from '../lib/hydrateRestaurantMenu.js';
import { normalizeYoutubeUrl } from '../lib/youtubeUrl.js';

const router = express.Router();

// GET /api/resturant-menu/my — signed-in owner's registered restaurant(s) and hydrated menus
router.get('/resturant-menu/my', requireOwner, async (req, res) => {
  try {
    const ownerId = req.ownerUser._id;
    const restaurants = await Restaurant.find({ ownerProfileId: ownerId })
      .sort({ updatedAt: -1 })
      .exec();

    const payload = await Promise.all(
      restaurants.map(async (r) => ({
        restaurant: r,
        items: await hydrateMenuItemsForRestaurant(r, { includeImageIds: true })
      }))
    );

    return res.json({ restaurants: payload });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Failed to load your restaurants' });
  }
});

function makeSlug(name) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function clampRating(n) {
  return Math.min(5, Math.max(0, Number(n) || 0));
}

// PATCH /api/resturant-menu/restaurant/:restaurantId — update restaurant + menu (owner only)
router.patch('/resturant-menu/restaurant/:restaurantId', requireOwner, async (req, res) => {
  const { restaurantId } = req.params;
  const ownerId = req.ownerUser._id;
  const {
    ownerName,
    restaurantName,
    location,
    phone,
    hours,
    description,
    address,
    menuItems
  } = req.body;

  if (
    !ownerName ||
    !restaurantName ||
    !location ||
    !phone ||
    !hours ||
    !address ||
    !Array.isArray(menuItems) ||
    menuItems.length === 0
  ) {
    return res.status(400).json({
      message:
        'Missing required fields: ownerName, restaurantName, location, phone, hours, address, and at least one menu item'
    });
  }

  if (!address.street || !address.city || !address.state || !address.postalCode) {
    return res.status(400).json({ message: 'Address must include street, city, state, and postalCode' });
  }

  try {
    const restaurant =
      (await Restaurant.findById(restaurantId)) ||
      (await Restaurant.findOne({ slug: restaurantId }));

    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found' });
    }
    if (!restaurant.ownerProfileId || String(restaurant.ownerProfileId) !== String(ownerId)) {
      return res.status(403).json({ message: 'You can only edit your own restaurants' });
    }

    const prevById = new Map(
      (restaurant.menuItems || []).map((sub) => {
        const o = typeof sub.toObject === 'function' ? sub.toObject() : { ...sub };
        return [String(o._id), o];
      })
    );

    const builtItems = [];

    for (let i = 0; i < menuItems.length; i += 1) {
      const raw = menuItems[i];
      const name = String(raw.name || '').trim();
      const desc = String(raw.description || '').trim();
      if (!name || !desc) {
        return res.status(400).json({ message: `Menu item ${i + 1}: name and description are required` });
      }

      const prev = raw._id && prevById.get(String(raw._id)) ? prevById.get(String(raw._id)) : null;

      const rawNewImages = (Array.isArray(raw.images) ? raw.images : []).filter(
        (img) => img && (String(img.data || img.image || '').length > 0)
      );
      const createdImages = await Promise.all(
        rawNewImages.map((img) =>
          RestImage.create({
            restaurantId: restaurant._id,
            image: img.data || img.image || '',
            fileName: img.fileName || '',
            mimeType: img.mimeType || ''
          })
        )
      );

      const requestedKeepIds = (Array.isArray(raw.imageIds) ? raw.imageIds : [])
        .filter((id) => mongoose.isValidObjectId(id))
        .map((id) => new mongoose.Types.ObjectId(id));

      let keptRefs = [];
      if (requestedKeepIds.length > 0) {
        keptRefs = await RestImage.find({
          restaurantId: restaurant._id,
          _id: { $in: requestedKeepIds }
        }).select('_id');
      }

      const imageObjectIds = [...keptRefs.map((d) => d._id), ...createdImages.map((d) => d._id)];

      const ingredients = Array.isArray(raw.ingredients)
        ? raw.ingredients.map((x) => String(x).trim()).filter(Boolean)
        : String(raw.ingredients || '')
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean);

      const allergies = Array.isArray(raw.allergies)
        ? raw.allergies.map((x) => String(x).trim()).filter(Boolean)
        : String(raw.allergies || '')
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean);

      const calories = Number(raw.calories);
      const price = Number(raw.price);
      if (Number.isNaN(calories) || Number.isNaN(price)) {
        return res.status(400).json({ message: `Menu item ${i + 1}: calories and price must be numbers` });
      }

      const spiceLevel = ['none', 'mild', 'medium', 'hot'].includes(raw.spiceLevel)
        ? raw.spiceLevel
        : 'none';

      const subdoc = {
        ownerProfileId: ownerId,
        name,
        description: desc,
        ingredients,
        calories,
        price,
        allergies,
        avgRating: prev ? clampRating(prev.avgRating) : clampRating(raw.avgRating),
        ratingsCount:
          typeof prev?.ratingsCount === 'number'
            ? prev.ratingsCount
            : Number(raw.avgRating) > 0
              ? 1
              : 0,
        spiceLevel,
        isTrending: Boolean(raw.isTrending),
        images: imageObjectIds
      };

      if (prev && mongoose.isValidObjectId(String(raw._id))) {
        subdoc._id = prev._id;
      }

      builtItems.push(subdoc);
    }

    restaurant.name = String(restaurantName).trim();
    restaurant.ownerName = String(ownerName).trim();
    restaurant.location = String(location).trim();
    restaurant.phone = String(phone).trim();
    restaurant.hours = String(hours).trim();
    restaurant.description = description != null ? String(description) : '';
    restaurant.address = {
      street: String(address.street).trim(),
      city: String(address.city).trim(),
      state: String(address.state).trim(),
      postalCode: String(address.postalCode).trim()
    };
    restaurant.menuItems = builtItems;

    const referencedImageIds = builtItems.flatMap((m) =>
      (Array.isArray(m.images) ? m.images : []).map((id) => new mongoose.Types.ObjectId(String(id)))
    );

    await RestImage.deleteMany({
      restaurantId: restaurant._id,
      ...(referencedImageIds.length > 0
        ? { _id: { $nin: referencedImageIds } }
        : {})
    });

    await restaurant.save();

    const fresh = await Restaurant.findById(restaurant._id);
    const items = await hydrateMenuItemsForRestaurant(fresh, { includeImageIds: true });

    return res.json({
      message: 'Restaurant updated',
      restaurant: fresh,
      items
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ message: 'Failed to update restaurant' });
  }
});

// POST /api/resturant-menu/register — must be signed in as role owner (tbl_users)
router.post('/resturant-menu/register', requireOwner, async (req, res) => {
  const { ownerName, restaurantName, location, phone, hours, description, address, menuItems } =
    req.body;

  if (
    !ownerName ||
    !restaurantName ||
    !location ||
    !phone ||
    !hours ||
    !address ||
    !Array.isArray(menuItems)
  ) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  try {
    const baseSlug = makeSlug(restaurantName);
    const slug = `${baseSlug}-${Math.floor(Math.random() * 10000)}`;

    const ownerId = req.ownerUser._id;
    const normalizedMenuItems = menuItems.map((item) => ({
      ownerProfileId: ownerId,
      name: item.name,
      description: item.description,
      ingredients: Array.isArray(item.ingredients) ? item.ingredients : [],
      calories: Number(item.calories),
      price: Number(item.price),
      allergies: Array.isArray(item.allergies) ? item.allergies : [],
      avgRating:
        typeof item.avgRating === 'number'
          ? Math.min(5, Math.max(0, item.avgRating))
          : Math.min(5, Math.max(0, Number(item.avgRating) || 0)),
      ratingsCount: item.avgRating ? 1 : 0,
      spiceLevel: item.spiceLevel || 'none',
      isTrending: Boolean(item.isTrending),
      youtubeUrl: normalizeYoutubeUrl(item.youtubeUrl),
      images: []
    }));

    const doc = await Restaurant.create({
      name: restaurantName,
      ownerProfileId: ownerId,
      ownerName,
      location,
      phone,
      hours,
      description,
      address,
      slug,
      menuItems: normalizedMenuItems
    });

    const imageDocs = [];

    for (let i = 0; i < menuItems.length; i += 1) {
      const menuItem = menuItems[i];
      const rawImages = (Array.isArray(menuItem.images) ? menuItem.images : []).filter(
        (img) => (img?.data || img?.image || '').length > 0
      );
      const created = await Promise.all(
        rawImages.map((img) =>
          RestImage.create({
            restaurantId: doc._id,
            image: img.data || img.image || '',
            fileName: img.fileName || '',
            mimeType: img.mimeType || ''
          })
        )
      );
      imageDocs.push(created);
    }

    doc.menuItems = doc.menuItems.map((item, idx) => {
      const imageIds = (imageDocs[idx] || []).map((img) => img._id);
      return { ...item.toObject(), images: imageIds };
    });
    await doc.save();

    res.status(201).json({
      message: 'Restaurant registered successfully',
      restaurantId: doc._id,
      slug: doc.slug
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err);
    res.status(500).json({ message: 'Failed to register restaurant' });
  }
});

export default router;

