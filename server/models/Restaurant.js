import mongoose from 'mongoose'

const restaurantSchema = new mongoose.Schema({
  barcodeId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  description: { type: String },
  logoUrl: { type: String },
}, { timestamps: true })

export default mongoose.model('Restaurant', restaurantSchema)
