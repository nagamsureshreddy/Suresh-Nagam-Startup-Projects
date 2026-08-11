import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';

dotenv.config();

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB_NAME || 'Matrimony';

let client;
let db;

export async function connectDB() {
  if (db) return db;

  if (!uri) {
    throw new Error('MONGODB_URI is not set in environment variables');
  }

  client = new MongoClient(uri);
  await client.connect();
  db = client.db(dbName);
  console.log(`Connected to MongoDB database: ${dbName}`);

  await db.collection('users').createIndex({ email: 1 }, { unique: true });
  await db.collection('Matrimony').createIndex({ user_id: 1 }, { unique: true });
  await db.collection('Matrimony').createIndex({ profile_type: 1 });
  await db.collection('Matrimony').createIndex({ religion: 1 });
  await db.collection('Matrimony').createIndex({ community: 1 });

  return db;
}

export function getDB() {
  if (!db) throw new Error('Database not connected. Call connectDB() first.');
  return db;
}

export function usersCollection() {
  return getDB().collection('users');
}

export function profilesCollection() {
  return getDB().collection('Matrimony');
}

export async function closeDB() {
  if (client) {
    await client.close();
    client = null;
    db = null;
  }
}

export function isMongoConfigured() {
  return Boolean(uri);
}
