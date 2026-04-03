import mongoose from 'mongoose';

const ResturantMenuSchema = new mongoose.Schema(
  {
    restaurantName: { type: String, required: true },
    ownerName: { type: String, required: true },
    phone: { type: String, required: true },
    hours: { type: String, required: true },
    address: {
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      postalCode: { type: String, required: true }
    },
    slug: { type: String, index: true, unique: true },
    menuItems: [
      {
        itemName: { type: String, required: true },
        description: { type: String },
        menuImage: { type: String },
        calories: { type: Number },
        cost: { type: Number }
      }
    ]
  },
  { timestamps: true, collection: 'Resturant_Menu' }
);

export const ResturantMenu = mongoose.model('ResturantMenu', ResturantMenuSchema);

