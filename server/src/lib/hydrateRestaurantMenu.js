import { MenuItem } from '../models/MenuItem.js';
import { RestImage } from '../models/RestImage.js';

/**
 * Resolves embedded menuItems image ObjectIds to data URLs; otherwise loads legacy MenuItem docs.
 * @param {import('mongoose').Document} restaurant
 * @param {{ includeImageIds?: boolean }} [opts] — if true, each item also has `imageIds` (strings) for owner edits
 * @returns {Promise<object[]>}
 */
export async function hydrateMenuItemsForRestaurant(restaurant, opts = {}) {
  const { includeImageIds } = opts;
  let items = [];
  if (Array.isArray(restaurant.menuItems) && restaurant.menuItems.length > 0) {
    const menuItems = restaurant.menuItems.map((item) =>
      typeof item.toObject === 'function' ? item.toObject() : { ...item }
    );
    const imageIds = menuItems
      .flatMap((item) => (Array.isArray(item.images) ? item.images : []))
      .map((id) => String(id));

    if (imageIds.length > 0) {
      const imageDocs = await RestImage.find({ _id: { $in: imageIds } }).select('_id image');
      const imageMap = new Map(imageDocs.map((img) => [String(img._id), img.image]));

      items = menuItems.map((item) => {
        const rawIds = Array.isArray(item.images) ? item.images : [];
        const urls = rawIds.map((id) => imageMap.get(String(id))).filter(Boolean);
        const base = {
          ...item,
          images: urls
        };
        if (includeImageIds) {
          base.imageIds = rawIds.map((id) => String(id));
        }
        return base;
      });
    } else {
      items = menuItems.map((item) =>
        includeImageIds
          ? { ...item, imageIds: (Array.isArray(item.images) ? item.images : []).map((id) => String(id)) }
          : item
      );
    }
  } else {
    items = await MenuItem.find({ restaurant: restaurant._id }).sort({ createdAt: 1 });
    if (includeImageIds) {
      items = items.map((item) => {
        const o = typeof item.toObject === 'function' ? item.toObject() : { ...item };
        return { ...o, imageIds: [] };
      });
    }
  }
  return items;
}
