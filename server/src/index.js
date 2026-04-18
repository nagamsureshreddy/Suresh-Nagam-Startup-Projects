import './loadEnv.js';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { connectDB } from './config/db.js';
import './models/ProfileRestaurant.js';
import './models/RestaurantOwner.js';
import menuRoutes from './routes/menuRoutes.js';
import surveyRoutes from './routes/surveyRoutes.js';
import ownerRoutes from './routes/ownerRoutes.js';
import authRoutes from './routes/authRoutes.js';

const app = express();

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.use('/api', menuRoutes);
app.use('/api', surveyRoutes);
app.use('/api', ownerRoutes);
app.use('/api', authRoutes);

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await connectDB(process.env.MONGODB_URI);
    app.listen(PORT, '0.0.0.0', () => {
      // eslint-disable-next-line no-console
      console.log(`Server listening on http://127.0.0.1:${PORT} (and localhost)`);
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

start();
