import bcrypt from 'bcryptjs';
import { usersCollection } from './db.js';

export async function seedAdminUser() {
  const adminEmail = 'admin';
  const existing = await usersCollection().findOne({ email: adminEmail });

  if (existing) {
    if (existing.role !== 'admin') {
      await usersCollection().updateOne(
        { email: adminEmail },
        { $set: { role: 'admin', name: 'Admin' } },
      );
    }
    return;
  }

  const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS) || 10;
  const passwordHash = await bcrypt.hash('admin123', saltRounds);

  await usersCollection().insertOne({
    name: 'Admin',
    email: adminEmail,
    passwordHash,
    role: 'admin',
    profile_type: 'admin',
    created_at: new Date(),
  });

  console.log('Admin user seeded (login: admin / admin123)');
}
