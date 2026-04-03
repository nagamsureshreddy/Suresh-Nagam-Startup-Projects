import mongoose from 'mongoose';

const RestImageSchema = new mongoose.Schema(
  {
    restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
    image: { type: String, required: true }, // base64 data URL
    fileName: { type: String },
    mimeType: { type: String }
  },
  { timestamps: true, collection: 'rest_images' }
);

export const RestImage = mongoose.model('RestImage', RestImageSchema);

