import mongoose from 'mongoose';

/**
 * Public / extended restaurant profile row, stored in DB Restaurant_Menu
 * as collection profile_restaurant_table.
 */
const ProfileRestaurantSchema = new mongoose.Schema(
  {
    ownerProfileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RestaurantProfile',
      index: true,
      sparse: true
    },
    restaurantMenuId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ResturantMenu',
      index: true,
      sparse: true
    },
    displayName: { type: String, trim: true, default: '' },
    tagline: { type: String, trim: true, default: '' },
    about: { type: String, trim: true, default: '' }
  },
  { timestamps: true, collection: 'profile_restaurant_table' }
);

export const ProfileRestaurant = mongoose.model('ProfileRestaurant', ProfileRestaurantSchema);
