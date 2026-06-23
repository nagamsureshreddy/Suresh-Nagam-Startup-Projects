import mongoose from 'mongoose';

const SPICE_LEVELS = ['none', 'mild', 'medium', 'hot'];

const OrderLineSchema = new mongoose.Schema(
  {
    menuItemId: { type: mongoose.Schema.Types.ObjectId, required: true },
    name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    spiceLevel: { type: String, enum: SPICE_LEVELS, default: 'none' },
    unitPrice: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 }
  },
  { _id: true }
);

const OrderSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true
    },
    /** tbl_users customer who placed the order (role customer) */
    customerProfileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TblUser',
      index: true,
      default: null
    },
    /** Verified guest session (email-verified, no account) */
    guestSessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CustomerSession',
      index: true,
      default: null
    },
    adultsCount: { type: Number, default: 0, min: 0 },
    kidsCount: { type: Number, default: 0, min: 0 },
    tableNumber: { type: String, required: true, trim: true },
    customerName: { type: String, required: true, trim: true },
    customerEmail: { type: String, trim: true, lowercase: true, default: '' },
    customerPhone: { type: String, trim: true, default: '' },
    items: { type: [OrderLineSchema], required: true },
    subtotalAmount: { type: Number, required: true, min: 0 },
    taxRatePercent: { type: Number, default: 0, min: 0 },
    taxAmount: { type: Number, default: 0, min: 0 },
    taxState: { type: String, trim: true, default: '' },
    totalAmount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'cancelled'],
      default: 'pending'
    }
  },
  { timestamps: true, collection: 'customer_order_table' }
);

export const Order = mongoose.model('Order', OrderSchema);
export const ORDER_SPICE_LEVELS = SPICE_LEVELS;
