# Swayamvar MVP

A simple, modern matrimony website for brides and grooms built with **Node.js (Express)**, **React**, and **MongoDB Atlas**.

## Features

- Signup & login (bride or groom profile type)
- Create, view, and edit matrimony profile
- Upload up to 5 photos with primary photo selection
- Browse profiles with basic filters
- Simple user dashboard with profile completion
- **Admin panel:** search all profiles, view full details, create profiles for any user
- Responsive design with cream, burgundy, and gold theme

## Tech Stack

- **Frontend:** React 19, Vite, React Router
- **Backend:** Node.js, Express, JWT, bcrypt
- **Database:** MongoDB Atlas (database: `Matrimony`, collection: `Matrimony`)

## Prerequisites

- Node.js 18+
- MongoDB Atlas cluster with network access configured

## MongoDB Setup

### Database structure

| Collection | Purpose |
|------------|---------|
| `users` | Account credentials (name, email, hashed password, profile type) |
| `Matrimony` | Bride/groom profiles with embedded photos array |

### Connection

1. In MongoDB Atlas, go to **Database → Connect → Drivers**
2. Copy your connection string
3. Replace `<password>` with your URL-encoded password
4. Set the database name to `Matrimony`

## Environment Variables

### Server (`server/.env`)

```env
NODE_ENV=development
PORT=5001
MONGODB_URI=mongodb+srv://<username>:<password>@cluster....mongodb.net/Matrimony?retryWrites=true&w=majority
MONGODB_DB_NAME=Matrimony
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRE=7d
CLIENT_URL=http://localhost:5173
BCRYPT_SALT_ROUNDS=10
```

### Client (`client/.env`)

```env
VITE_API_PORT=5001
```

## Installation

```bash
npm install
npm install --prefix server
npm install --prefix client
```

## Running Locally

```bash
npm run dev
```

- Frontend: http://localhost:5173
- API: http://localhost:5001

## Seed Sample Profiles

```bash
curl -X POST http://localhost:5001/api/profiles/seed
```

Sample login (password: `sample123`):
- `priya.sample@example.com` (Bride)
- `rahul.sample@example.com` (Groom)

## Admin Access

On server startup, an admin account is seeded automatically in the `users` collection:

| Field | Value |
|-------|-------|
| User ID / Email | `admin` |
| Password | `admin123` |

After logging in as admin, you are redirected to `/admin` where you can:

- **Browse & search** all profiles by name at `/admin/profiles`
- **View full details** including account email and custom fields
- **Create new profiles** (user account + matrimony profile) at `/admin/create-profile`

Admin API routes (require admin JWT):

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/profiles?search=` | Search all profiles by name |
| GET | `/api/admin/profiles/:id` | Full profile + account details |
| POST | `/api/admin/profiles` | Create user account and profile |

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| POST | `/api/auth/signup` | Register |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/auth/me` | Current user |
| GET | `/api/profiles/me` | Own profile |
| POST | `/api/profiles` | Create profile |
| PUT | `/api/profiles/me` | Update profile |
| GET | `/api/profiles/browse` | Browse with filters |
| GET | `/api/profiles/:id` | Public profile details |
| POST | `/api/profiles/photos` | Upload photo |
| DELETE | `/api/profiles/photos/:id` | Delete photo |
| PUT | `/api/profiles/photos/:id/primary` | Set primary photo |
| POST | `/api/profiles/seed` | Seed sample data (dev only) |

## Production Build

```bash
npm run build
NODE_ENV=production npm start
```

Uploaded photos are stored in `server/uploads/` and served at `/uploads/`.
