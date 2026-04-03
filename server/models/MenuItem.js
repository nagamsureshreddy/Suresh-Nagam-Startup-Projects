import mongoose from 'mongoose'

const menuItemSchema = new mongoose.Schema({
  restaurantId: { type: String, required: true, index: true },
  name: { type: String, required: true },
  description: { type: String },
  price: { type: Number, required: true },
  category: { type: String },
  imageUrl: { type: String },
  videoUrl: { type: String },
  rating: { type: Number, default: 0 },
  ratingCount: { type: Number, default: 0 },
}, { timestamps: true })

export default mongoose.model('MenuItem', menuItemSchema)
