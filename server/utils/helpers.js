export function calculateAge(dateOfBirth) {
  if (!dateOfBirth) return null;
  const dob = new Date(dateOfBirth);
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age;
}

export function getFirstName(fullName) {
  if (!fullName) return '';
  return fullName.trim().split(/\s+/)[0];
}

export function calculateProfileCompletion(profile, photoCount = 0) {
  const fields = [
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

  let completed = fields.filter((field) => {
    const value = profile?.[field];
    return value !== null && value !== undefined && String(value).trim() !== '';
  }).length;

  if (photoCount > 0) completed += 1;

  const total = fields.length + 1;
  return Math.round((completed / total) * 100);
}

export function sanitizePublicProfile(profile) {
  if (!profile) return null;
  const { user_id, _id, passwordHash, ...publicProfile } = profile;
  if (_id && !publicProfile.id) publicProfile.id = _id.toString();
  return publicProfile;
}

export function sanitizePublicUser(user) {
  if (!user) return null;
  const { email, ...publicUser } = user;
  return publicUser;
}
