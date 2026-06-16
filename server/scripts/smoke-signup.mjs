/**
 * Smoke test: POST /api/auth/signup (owner + customer).
 * Start the API first: npm run dev (from repo root) or npm run dev in server/.
 *
 * Run from server folder: npm run smoke:signup
 */
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const port = process.env.PORT || 5000;
const base = `http://127.0.0.1:${port}`;
const stamp = Date.now();

async function postSignup(body) {
  let res;
  try {
    res = await fetch(`${base}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body)
    });
  } catch (e) {
    const refused = (e.cause?.code || e.code) === 'ECONNREFUSED';
    return {
      status: 0,
      json: {
        message: 'Cannot connect to API',
        reason: e.cause?.message || e.message,
        hint: refused
          ? `Nothing is listening on port ${port}. In another terminal run: cd <project-root> && npm run dev — wait until you see "Server listening" and "MongoDB connected", then run this script again.`
          : 'Start the server (npm run dev from project root) and ensure MONGODB_URI in server/.env is valid so the process does not exit.',
        tried: base
      }
    };
  }
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: res.status, json };
}

const ownerBody = {
  ownerName: 'Smoke Owner',
  username: `smoke_owner_${stamp}`,
  email: `smoke_owner_${stamp}@example.com`,
  password: 'password1',
  role: 'owner'
};

const customerBody = {
  ownerName: 'Smoke Customer',
  username: `smoke_cust_${stamp}`,
  email: `smoke_cust_${stamp}@example.com`,
  password: 'password1',
  role: 'customer'
};

// eslint-disable-next-line no-console
console.log(`POST ${base}/api/auth/signup …`);

const r1 = await postSignup(ownerBody);
// eslint-disable-next-line no-console
console.log('Owner signup:', r1.status, r1.json);

const r2 = await postSignup(customerBody);
// eslint-disable-next-line no-console
console.log('Customer signup:', r2.status, r2.json);

const ok = r1.status === 201 && r2.status === 201;
process.exit(ok ? 0 : 1);
