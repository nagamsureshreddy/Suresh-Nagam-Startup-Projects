import mongoose from 'mongoose';

const TblUserSchema = new mongoose.Schema(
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
      enum: ['owner', 'customer'],
      default: 'owner'
    }
  },
  { timestamps: true, collection: 'tbl_users' }
);

export const TblUser = mongoose.model('TblUser', TblUserSchema);
