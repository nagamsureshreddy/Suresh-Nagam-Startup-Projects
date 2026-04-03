# Restaurant Barcode – Menu, Videos, Ratings & Surveys

Scan a barcode to view the restaurant menu, food videos, pictures, ratings, and complete surveys.

## Tech Stack

- **Frontend:** React (Vite)
- **Backend:** Node.js (Express)
- **Database:** MongoDB

## Prerequisites

- [Node.js](https://nodejs.org/) (v18+)
- [MongoDB](https://www.mongodb.com/try/download/community) running locally, or a [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) connection string

## Setup

### 1. Install dependencies

From the project root:

```bash
npm run install:all
```

Or install manually:

```bash
npm install
cd client && npm install
cd ../server && npm install
```

### 2. Configure environment

Copy the server env example and set your MongoDB URL:

```bash
cd server
copy .env.example .env
```

Edit `server/.env`:

```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/restaurant-barcode
```

For MongoDB Atlas, use your connection string:

```
MONGODB_URI=mongodb+srv://user:password@cluster.mongodb.net/restaurant-barcode
```

### 3. Run the app

**Option A – Run everything from root (recommended):**

```bash
npm run dev
```

This starts:

- **Backend:** http://localhost:5000  
- **Frontend:** http://localhost:3000  

**Option B – Run separately:**

Terminal 1 (backend):

```bash
npm run server
```

Terminal 2 (frontend):

```bash
npm run client
```

## Project Structure

```
Restuarant/
├── client/                 # React (Vite) frontend
│   ├── src/
│   │   ├── pages/          # Home, Menu, etc.
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── vite.config.js
├── server/                 # Node.js + Express backend
│   ├── config/
│   │   └── db.js           # MongoDB connection
│   ├── models/             # Mongoose models (Restaurant, MenuItem, Survey)
│   ├── routes/             # API routes (menu, surveys)
│   └── index.js
├── package.json
└── README.md
```

## API Overview

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/menu/restaurant/:restaurantId` | Restaurant + menu by ID/barcode |
| GET | `/api/menu/:restaurantId/items` | Menu items for restaurant |
| PATCH | `/api/menu/items/:itemId/rate` | Submit rating for item |
| GET | `/api/surveys/:restaurantId` | Get survey for restaurant |
| POST | `/api/surveys/:restaurantId/submit` | Submit survey response |

## Barcode flow

1. Customer scans barcode (e.g. QR or barcode that encodes a URL).
2. URL points to your app with a restaurant ID, e.g. `https://yoursite.com/menu/RESTAURANT_ID`.
3. Frontend calls `/api/menu/restaurant/RESTAURANT_ID` to load menu, then `/api/surveys/RESTAURANT_ID` for surveys.

## Next steps

- Add menu items and restaurants via API or seed script.
- Build menu UI with images/videos and ratings.
- Add survey form and submission from the menu page.
- Generate QR/barcode URLs per table or restaurant for scanning.
