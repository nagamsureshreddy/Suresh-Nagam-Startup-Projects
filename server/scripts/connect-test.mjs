/**
 * Test MongoDB connection using server/.env — run: cd server && node scripts/connect-test.mjs
 */
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const uri = process.env.MONGODB_URI?.trim();
if (!uri) {
  // eslint-disable-next-line no-console
  console.error('MONGODB_URI is not set in server/.env');
  process.exit(1);
}

const redacted = uri.replace(/\/\/([^:]+):([^@]+)@/, '//$1:***@');
// eslint-disable-next-line no-console
console.log('Connecting to', redacted);

try {
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 20000,
    family: 4
  });
  // eslint-disable-next-line no-console
  console.log('OK — connected to database:', mongoose.connection.name);
  await mongoose.disconnect();
  // eslint-disable-next-line no-console
  console.log('Disconnected cleanly.');
  process.exit(0);
} catch (e) {
  // eslint-disable-next-line no-console
  console.error('FAILED:', e.name, e.message);
  process.exit(1);
}
