import mongoose from 'mongoose';

const RestaurantOwnerSchema = new mongoose.Schema(
  {
    profileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TblUser',
      required: true,
      unique: true,
      index: true
    },
    username: { type: String, lowercase: true, trim: true },
    email: { type: String, lowercase: true, trim: true },
    ownerName: { type: String, trim: true, default: '' },
    role: {
      type: String,
      enum: ['owner', 'customer'],
      default: 'owner',
      trim: true
    }
  },
  { timestamps: true, collection: 'Restaurant_Owner' }
);

export const RestaurantOwner = mongoose.model('RestaurantOwner', RestaurantOwnerSchema);
