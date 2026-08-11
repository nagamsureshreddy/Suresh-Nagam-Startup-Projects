import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { ObjectId } from 'mongodb';
import { profilesCollection, usersCollection } from '../utils/db.js';
import { requireAuth } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/admin.js';
import { formatPhoto } from '../utils/auth.js';
import { calculateAge, getFirstName } from '../utils/helpers.js';
import { sanitizeCustomFields, validateCustomFields } from '../utils/customFields.js';

const router = Router();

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

router.use(requireAuth, requireAdmin);

async function formatAdminProfile(profile) {
  const user = await usersCollection().findOne({ _id: profile.user_id });
  return {
    id: profile._id.toString(),
    profile_type: profile.profile_type,
    full_name: profile.full_name,
    first_name: getFirstName(profile.full_name),
    age: calculateAge(profile.date_of_birth),
    date_of_birth: profile.date_of_birth,
    height: profile.height,
    city: profile.city,
    state: profile.state,
    country: profile.country,
    religion: profile.religion,
    community: profile.community,
    mother_tongue: profile.mother_tongue,
    education: profile.education,
    occupation: profile.occupation,
    marital_status: profile.marital_status,
    about_me: profile.about_me,
    family_details: profile.family_details,
    partner_expectations: profile.partner_expectations,
    custom_fields: profile.custom_fields || [],
    photos: (profile.photos || []).map(formatPhoto),
    created_at: profile.created_at,
    updated_at: profile.updated_at,
    account: user
      ? {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          profile_type: user.profile_type,
          role: user.role || 'user',
          created_at: user.created_at,
        }
      : null,
  };
}

router.get('/profiles', async (req, res) => {
  try {
    const { search } = req.query;
    const query = {};

    if (search?.trim()) {
      query.full_name = { $regex: search.trim(), $options: 'i' };
    }

    const profiles = await profilesCollection()
      .find(query)
      .sort({ created_at: -1 })
      .toArray();

    const results = await Promise.all(profiles.map(formatAdminProfile));
    res.json({ profiles: results, total: results.length });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to search profiles' });
  }
});

router.get('/profiles/:id', async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    const profile = await profilesCollection().findOne({ _id: new ObjectId(req.params.id) });
    if (!profile) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    res.json({ profile: await formatAdminProfile(profile) });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to fetch profile' });
  }
});

router.post('/profiles', async (req, res) => {
  try {
    const { name, email, password, profile_type } = req.body;

    if (!name?.trim() || !email?.trim() || !password || !profile_type) {
      return res.status(400).json({ error: 'Account name, email, password, and profile type are required' });
    }

    if (!['bride', 'groom'].includes(profile_type)) {
      return res.status(400).json({ error: 'Profile type must be bride or groom' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await usersCollection().findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ error: 'An account with this email already exists' });
    }

    const payload = {};
    for (const field of PROFILE_FIELDS) {
      if (req.body[field] !== undefined) payload[field] = req.body[field];
    }

    if (!payload.full_name?.trim() || !payload.date_of_birth) {
      return res.status(400).json({ error: 'Full name and date of birth are required' });
    }

    payload.profile_type = profile_type;

    const customFieldsError = validateCustomFields(req.body.custom_fields);
    if (customFieldsError) {
      return res.status(400).json({ error: customFieldsError });
    }

    const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS) || 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);
    const now = new Date();

    const userResult = await usersCollection().insertOne({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      profile_type,
      role: 'user',
      created_at: now,
    });

    const profileDoc = {
      ...payload,
      custom_fields: sanitizeCustomFields(req.body.custom_fields),
      user_id: userResult.insertedId,
      photos: [],
      created_at: now,
      updated_at: now,
    };

    const profileResult = await profilesCollection().insertOne(profileDoc);
    const profile = await formatAdminProfile({ _id: profileResult.insertedId, ...profileDoc });

    res.status(201).json({ message: 'Profile created successfully', profile });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to create profile' });
  }
});

export default router;
