import mongoose from 'mongoose';

const MenuItemSchema = new mongoose.Schema(
  {
    restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true }, // restaurant id (reference)
    name: { type: String, required: true }, // menu item name
    description: { type: String },
    imageUrl: { type: String }, // menu image
    calories: { type: Number },
    cost: { type: Number },
    videoUrl: { type: String },
    avgRating: { type: Number, default: 0 },
    ratingsCount: { type: Number, default: 0 }
  },
  { timestamps: true }
);

export const MenuItem = mongoose.model('MenuItem', MenuItemSchema);

