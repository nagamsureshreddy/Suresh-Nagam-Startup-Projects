import mongoose from 'mongoose';

const SPICE_LEVELS = ['none', 'mild', 'medium', 'hot'];

const CustomerCartLineSchema = new mongoose.Schema(
  {
    menuItemId: { type: mongoose.Schema.Types.ObjectId, required: true },
    name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    spiceLevel: { type: String, enum: SPICE_LEVELS, default: 'none' },
    unitPrice: { type: Number, required: true, min: 0 },
    cartKey: { type: String, required: true }
  },
  { _id: false }
);

const CustomerCartSchema = new mongoose.Schema(
  {
    /** Links to tbl_users (role customer) */
    customerProfileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TblUser',
      required: true,
      index: true
    },
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true
    },
    tableNumber: { type: String, trim: true, default: '' },
    /** Visitor info collected when customer first adds an item */
    visitorName: { type: String, trim: true, default: '' },
    visitorEmail: { type: String, trim: true, lowercase: true, default: '' },
    visitorPhone: { type: String, trim: true, default: '' },
    adultsCount: { type: Number, default: 0, min: 0 },
    kidsCount: { type: Number, default: 0, min: 0 },
    items: { type: [CustomerCartLineSchema], default: [] }
  },
  { timestamps: true, collection: 'customer_cart_table' }
);

CustomerCartSchema.index({ customerProfileId: 1, restaurantId: 1 }, { unique: true });

export const CustomerCart = mongoose.model('CustomerCart', CustomerCartSchema);
export const CART_SPICE_LEVELS = SPICE_LEVELS;
