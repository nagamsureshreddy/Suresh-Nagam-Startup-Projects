import mongoose from 'mongoose';

const RestaurantProfileSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
      minlength: 3,
      maxlength: 32
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true
    },
    passwordHash: { type: String, required: true, select: false },
    ownerName: { type: String, default: '', trim: true },
    role: {
      type: String,
      enum: ['owner', 'manager', 'staff'],
      default: 'owner',
      trim: true
    }
  },
  { timestamps: true, collection: 'restaurant_profile_table' }
);

export const RestaurantProfile = mongoose.model('RestaurantProfile', RestaurantProfileSchema);
