import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';
import { ObjectId } from 'mongodb';
import { profilesCollection, usersCollection } from '../utils/db.js';
import { requireAuth } from '../middleware/auth.js';
import { toPublicProfile, formatPhoto } from '../utils/auth.js';
import {
  calculateAge,
  calculateProfileCompletion,
  getFirstName,
  sanitizePublicProfile,
} from '../utils/helpers.js';
import { sanitizeCustomFields, validateCustomFields } from '../utils/customFields.js';

const router = Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.join(__dirname, '../uploads');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `${Date.now()}-${randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are allowed'));
  },
});

const PROFILE_FIELDS = [
  'profile_type',
  'full_name',
  'date_of_birth',
  'height',
  'city',
  'state',
  'country',
  'religion',
  'community',
  'mother_tongue',
  'education',
  'occupation',
  'marital_status',
  'about_me',
  'family_details',
  'partner_expectations',
];

async function getUserProfile(userId) {
  const profile = await profilesCollection().findOne({ user_id: new ObjectId(userId) });
  if (!profile) return null;
  return toPublicProfile(profile);
}

function formatBrowseCard(profile) {
  const photos = profile.photos || [];
  const primaryPhoto = photos.find((p) => p.is_primary) || photos[0];
  return {
    id: profile._id.toString(),
    profile_type: profile.profile_type,
    first_name: getFirstName(profile.full_name),
    age: calculateAge(profile.date_of_birth),
    city: profile.city,
    state: profile.state,
    religion: profile.religion,
    community: profile.community,
    education: profile.education,
    occupation: profile.occupation,
    primary_photo: primaryPhoto?.photo_url || null,
  };
}

function buildProfileQuery(filters) {
  const query = {};
  const { profile_type, location, religion, community } = filters;

  if (profile_type && ['bride', 'groom'].includes(profile_type)) {
    query.profile_type = profile_type;
  }
  if (religion) query.religion = { $regex: religion, $options: 'i' };
  if (community) query.community = { $regex: community, $options: 'i' };
  if (location) {
    query.$or = [
      { city: { $regex: location, $options: 'i' } },
      { state: { $regex: location, $options: 'i' } },
      { country: { $regex: location, $options: 'i' } },
    ];
  }

  return query;
}

router.get('/me', requireAuth, async (req, res) => {
  try {
    const profile = await getUserProfile(req.userId);
    if (!profile) {
      return res.json({ profile: null, completion: 0 });
    }

    const completion = calculateProfileCompletion(profile, profile.photos?.length || 0);
    res.json({ profile, completion });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to fetch profile' });
  }
});

router.post('/', requireAuth, async (req, res) => {
  try {
    const existing = await profilesCollection().findOne({ user_id: new ObjectId(req.userId) });
    if (existing) {
      return res.status(400).json({ error: 'You already have a profile. Use edit to update it.' });
    }

    const payload = {};
    for (const field of PROFILE_FIELDS) {
      if (req.body[field] !== undefined) payload[field] = req.body[field];
    }

    if (!payload.full_name?.trim() || !payload.date_of_birth) {
      return res.status(400).json({ error: 'Full name and date of birth are required' });
    }

    if (!['bride', 'groom'].includes(payload.profile_type)) {
      payload.profile_type = req.user.profile_type || 'bride';
    }

    const customFieldsError = validateCustomFields(req.body.custom_fields);
    if (customFieldsError) {
      return res.status(400).json({ error: customFieldsError });
    }

    const now = new Date();
    const doc = {
      ...payload,
      custom_fields: sanitizeCustomFields(req.body.custom_fields),
      user_id: new ObjectId(req.userId),
      photos: [],
      created_at: now,
      updated_at: now,
    };

    const result = await profilesCollection().insertOne(doc);
    const profile = toPublicProfile({ _id: result.insertedId, ...doc });

    res.status(201).json({ profile });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to create profile' });
  }
});

router.put('/me', requireAuth, async (req, res) => {
  try {
    const existing = await profilesCollection().findOne({ user_id: new ObjectId(req.userId) });
    if (!existing) {
      return res.status(404).json({ error: 'Profile not found. Create one first.' });
    }

    const payload = {};
    for (const field of PROFILE_FIELDS) {
      if (req.body[field] !== undefined) payload[field] = req.body[field];
    }

    if (req.body.custom_fields !== undefined) {
      const customFieldsError = validateCustomFields(req.body.custom_fields);
      if (customFieldsError) {
        return res.status(400).json({ error: customFieldsError });
      }
      payload.custom_fields = sanitizeCustomFields(req.body.custom_fields);
    }

    payload.updated_at = new Date();

    await profilesCollection().updateOne(
      { user_id: new ObjectId(req.userId) },
      { $set: payload },
    );

    const profile = await getUserProfile(req.userId);
    res.json({ profile });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to update profile' });
  }
});

router.get('/browse', async (req, res) => {
  try {
    const { min_age, max_age } = req.query;
    const query = buildProfileQuery(req.query);

    let profiles = await profilesCollection().find(query).sort({ created_at: -1 }).toArray();

    if (min_age || max_age) {
      profiles = profiles.filter((p) => {
        const age = calculateAge(p.date_of_birth);
        if (min_age && age < Number(min_age)) return false;
        if (max_age && age > Number(max_age)) return false;
        return true;
      });
    }

    const cards = profiles.map(formatBrowseCard);
    res.json({ profiles: cards });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to browse profiles' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    const profile = await profilesCollection().findOne({ _id: new ObjectId(req.params.id) });

    if (!profile) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    const publicProfile = sanitizePublicProfile({
      ...profile,
      id: profile._id.toString(),
    });

    res.json({
      profile: {
        ...publicProfile,
        age: calculateAge(profile.date_of_birth),
        first_name: getFirstName(profile.full_name),
        photos: (profile.photos || []).map(formatPhoto),
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to fetch profile' });
  }
});

router.post('/photos', requireAuth, upload.single('photo'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Photo file is required' });
    }

    const profile = await profilesCollection().findOne({ user_id: new ObjectId(req.userId) });
    if (!profile) {
      fs.unlinkSync(req.file.path);
      return res.status(404).json({ error: 'Create a profile before uploading photos' });
    }

    const photos = profile.photos || [];
    if (photos.length >= 5) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'Maximum 5 photos allowed' });
    }

    const photoUrl = `/uploads/${req.file.filename}`;
    const photo = {
      id: randomUUID(),
      photo_url: photoUrl,
      is_primary: photos.length === 0,
      display_order: photos.length,
    };

    await profilesCollection().updateOne(
      { _id: profile._id },
      { $push: { photos: photo }, $set: { updated_at: new Date() } },
    );

    res.status(201).json({ photo: formatPhoto(photo) });
  } catch (err) {
    if (req.file?.path) fs.unlinkSync(req.file.path);
    res.status(500).json({ error: err.message || 'Failed to upload photo' });
  }
});

router.delete('/photos/:photoId', requireAuth, async (req, res) => {
  try {
    const profile = await profilesCollection().findOne({ user_id: new ObjectId(req.userId) });
    if (!profile) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    const photo = (profile.photos || []).find((p) => p.id === req.params.photoId);
    if (!photo) {
      return res.status(404).json({ error: 'Photo not found' });
    }

    if (photo.photo_url.startsWith('/uploads/')) {
      const filePath = path.join(uploadsDir, path.basename(photo.photo_url));
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }

    let updatedPhotos = (profile.photos || []).filter((p) => p.id !== req.params.photoId);

    if (photo.is_primary && updatedPhotos.length > 0) {
      updatedPhotos = updatedPhotos.map((p, i) => ({
        ...p,
        is_primary: i === 0,
        display_order: i,
      }));
    } else {
      updatedPhotos = updatedPhotos.map((p, i) => ({ ...p, display_order: i }));
    }

    await profilesCollection().updateOne(
      { _id: profile._id },
      { $set: { photos: updatedPhotos, updated_at: new Date() } },
    );

    res.json({ message: 'Photo deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to delete photo' });
  }
});

router.put('/photos/:photoId/primary', requireAuth, async (req, res) => {
  try {
    const profile = await profilesCollection().findOne({ user_id: new ObjectId(req.userId) });
    if (!profile) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    const photos = profile.photos || [];
    const photoExists = photos.some((p) => p.id === req.params.photoId);
    if (!photoExists) {
      return res.status(404).json({ error: 'Photo not found' });
    }

    const updatedPhotos = photos.map((p) => ({
      ...p,
      is_primary: p.id === req.params.photoId,
    }));

    await profilesCollection().updateOne(
      { _id: profile._id },
      { $set: { photos: updatedPhotos, updated_at: new Date() } },
    );

    res.json({ message: 'Primary photo updated' });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to set primary photo' });
  }
});

router.post('/seed', async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({ error: 'Seed not available in production' });
  }

  const samples = [
    {
      email: 'priya.sample@example.com',
      password: 'sample123',
      name: 'Priya Sharma',
      profile_type: 'bride',
      profile: {
        full_name: 'Priya Sharma',
        date_of_birth: '1997-03-15',
        height: '5\'4"',
        city: 'Mumbai',
        state: 'Maharashtra',
        country: 'India',
        religion: 'Hindu',
        community: 'Brahmin',
        mother_tongue: 'Hindi',
        education: 'MBA',
        occupation: 'Marketing Manager',
        marital_status: 'Never Married',
        about_me: 'Family-oriented professional who values tradition and modern outlook.',
        family_details: 'Close-knit family based in Mumbai. Father retired, mother homemaker.',
        partner_expectations: 'Looking for a well-educated, respectful partner with strong family values.',
      },
      photo: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&h=500&fit=crop',
    },
    {
      email: 'rahul.sample@example.com',
      password: 'sample123',
      name: 'Rahul Mehta',
      profile_type: 'groom',
      profile: {
        full_name: 'Rahul Mehta',
        date_of_birth: '1994-08-22',
        height: '5\'10"',
        city: 'Bangalore',
        state: 'Karnataka',
        country: 'India',
        religion: 'Hindu',
        community: 'Patel',
        mother_tongue: 'Gujarati',
        education: 'B.Tech Computer Science',
        occupation: 'Software Engineer',
        marital_status: 'Never Married',
        about_me: 'Software professional with a passion for travel and community service.',
        family_details: 'Business family with strong cultural roots.',
        partner_expectations: 'Seeking an educated, caring partner who values family harmony.',
      },
      photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=500&fit=crop',
    },
    {
      email: 'ananya.sample@example.com',
      password: 'sample123',
      name: 'Ananya Iyer',
      profile_type: 'bride',
      profile: {
        full_name: 'Ananya Iyer',
        date_of_birth: '1998-11-08',
        height: '5\'3"',
        city: 'Chennai',
        state: 'Tamil Nadu',
        country: 'India',
        religion: 'Hindu',
        community: 'Iyer',
        mother_tongue: 'Tamil',
        education: 'M.Sc Biotechnology',
        occupation: 'Research Analyst',
        marital_status: 'Never Married',
        about_me: 'Passionate about science and maintaining cultural traditions.',
        family_details: 'Traditional South Indian family.',
        partner_expectations: 'Looking for a compatible partner with shared values and ambitions.',
      },
      photo: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&h=500&fit=crop',
    },
    {
      email: 'vikram.sample@example.com',
      password: 'sample123',
      name: 'Vikram Singh',
      profile_type: 'groom',
      profile: {
        full_name: 'Vikram Singh',
        date_of_birth: '1995-06-30',
        height: '5\'11"',
        city: 'Delhi',
        state: 'Delhi',
        country: 'India',
        religion: 'Sikh',
        community: 'Jat',
        mother_tongue: 'Punjabi',
        education: 'CA',
        occupation: 'Chartered Accountant',
        marital_status: 'Never Married',
        about_me: 'Finance professional who enjoys fitness and family gatherings.',
        family_details: 'Respected family in Delhi with agricultural background.',
        partner_expectations: 'Seeking a grounded partner with good family values.',
      },
      photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&h=500&fit=crop',
    },
    {
      email: 'meera.sample@example.com',
      password: 'sample123',
      name: 'Meera Nair',
      profile_type: 'bride',
      profile: {
        full_name: 'Meera Nair',
        date_of_birth: '1997-01-20',
        height: '5\'5"',
        city: 'Kochi',
        state: 'Kerala',
        country: 'India',
        religion: 'Hindu',
        community: 'Nair',
        mother_tongue: 'Malayalam',
        education: 'B.Ed',
        occupation: 'School Teacher',
        marital_status: 'Never Married',
        about_me: 'Dedicated educator who loves reading and classical dance.',
        family_details: 'Warm Kerala family with emphasis on education.',
        partner_expectations: 'Looking for a supportive partner who respects traditions.',
      },
      photo: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&h=500&fit=crop',
    },
    {
      email: 'arjun.sample@example.com',
      password: 'sample123',
      name: 'Arjun Reddy',
      profile_type: 'groom',
      profile: {
        full_name: 'Arjun Reddy',
        date_of_birth: '1994-12-05',
        height: '5\'9"',
        city: 'Hyderabad',
        state: 'Telangana',
        country: 'India',
        religion: 'Hindu',
        community: 'Reddy',
        mother_tongue: 'Telugu',
        education: 'MBBS',
        occupation: 'Doctor',
        marital_status: 'Never Married',
        about_me: 'Medical professional committed to service and balanced living.',
        family_details: 'Well-established family in Hyderabad.',
        partner_expectations: 'Seeking an understanding partner with compatible lifestyle.',
      },
      photo: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=500&fit=crop',
    },
  ];

  const bcrypt = await import('bcryptjs');
  const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS) || 10;
  const results = [];

  for (const sample of samples) {
    const existing = await usersCollection().findOne({ email: sample.email });

    if (existing) {
      results.push({ email: sample.email, status: 'already exists' });
      continue;
    }

    const passwordHash = await bcrypt.default.hash(sample.password, saltRounds);
    const now = new Date();

    const userResult = await usersCollection().insertOne({
      name: sample.name,
      email: sample.email,
      passwordHash,
      profile_type: sample.profile_type,
      created_at: now,
    });

    const photos = sample.photo
      ? [{ id: randomUUID(), photo_url: sample.photo, is_primary: true, display_order: 0 }]
      : [];

    await profilesCollection().insertOne({
      user_id: userResult.insertedId,
      profile_type: sample.profile_type,
      ...sample.profile,
      photos,
      created_at: now,
      updated_at: now,
    });

    results.push({ email: sample.email, status: 'created' });
  }

  res.json({ message: 'Sample profiles seeded', results });
});

export default router;
