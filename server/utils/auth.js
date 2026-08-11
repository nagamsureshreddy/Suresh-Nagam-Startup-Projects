import jwt from 'jsonwebtoken';
import { ObjectId } from 'mongodb';
import { usersCollection } from './db.js';

export function signToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET || 'dev-secret', {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });
}

export function toPublicUser(user) {
  if (!user) return null;
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    profile_type: user.profile_type,
    role: user.role || 'user',
    created_at: user.created_at,
  };
}

export function toPublicProfile(profile) {
  if (!profile) return null;
  const { user_id, password, passwordHash, _id, ...rest } = profile;
  return {
    ...rest,
    id: _id.toString(),
    photos: (profile.photos || []).map(formatPhoto),
  };
}

export function formatPhoto(photo) {
  return {
    id: photo.id,
    photo_url: photo.photo_url,
    is_primary: photo.is_primary,
    display_order: photo.display_order,
  };
}

export function parseObjectId(id) {
  if (!ObjectId.isValid(id)) return null;
  return new ObjectId(id);
}
