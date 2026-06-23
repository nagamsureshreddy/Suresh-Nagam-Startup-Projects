import mongoose from 'mongoose';

const SPICE_LEVELS = ['none', 'mild', 'medium', 'hot'];

const SessionCartLineSchema = new mongoose.Schema(
  {
    menuItemId: { type: String, required: true },
    name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    spiceLevel: { type: String, enum: SPICE_LEVELS, default: 'none' },
    unitPrice: { type: Number, required: true, min: 0 },
    cartKey: { type: String, required: true }
  },
  { _id: false }
);

const CustomerSessionSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true
    },
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true
    },
    /** Visitor details collected at check-in */
    visitorName: { type: String, trim: true, default: '' },
    visitorPhone: { type: String, trim: true, default: '' },
    adultsCount: { type: Number, default: 1, min: 1 },
    kidsCount: { type: Number, default: 0, min: 0 },

    /** One-time password (plain text stored; expires quickly) */
    otpCode: { type: String, default: '' },
    otpExpiry: { type: Date, default: null },
    otpAttempts: { type: Number, default: 0 },

    /** Set to true after customer enters the correct OTP */
    verified: { type: Boolean, default: false },

    /**
     * Opaque token returned to the client after verification.
     * Used as a bearer token for guest cart & order APIs.
     */
    sessionToken: { type: String, default: '', index: true },
    sessionTokenExpiry: { type: Date, default: null },

    /** Cart belonging to this session */
    tableNumber: { type: String, trim: true, default: '' },
    cart: { type: [SessionCartLineSchema], default: [] }
  },
  { timestamps: true, collection: 'customer_sessions_table' }
);

CustomerSessionSchema.index({ email: 1, restaurantId: 1 });
CustomerSessionSchema.index({ sessionToken: 1 }, { sparse: true });

export const CustomerSession = mongoose.model('CustomerSession', CustomerSessionSchema);
