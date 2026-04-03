import express from 'express';
import { Restaurant } from '../models/Restaurant.js';
import { RestImage } from '../models/RestImage.js';

const router = express.Router();

function makeSlug(name) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// POST /api/resturant-menu/register
router.post('/resturant-menu/register', async (req, res) => {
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

    const normalizedMenuItems = menuItems.map((item) => ({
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
      images: []
    }));

    const doc = await Restaurant.create({
      name: restaurantName,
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

