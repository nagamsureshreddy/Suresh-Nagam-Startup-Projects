import './loadEnv.js';
import http from 'http';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { Server } from 'socket.io';
import { connectDB } from './config/db.js';
import './models/ProfileRestaurant.js';
import './models/TblUser.js';
import './models/RestaurantOwner.js';
import menuRoutes from './routes/menuRoutes.js';
import surveyRoutes from './routes/surveyRoutes.js';
import ownerRoutes from './routes/ownerRoutes.js';
import authRoutes from './routes/authRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import cartRoutes from './routes/cartRoutes.js';
import guestSessionRoutes from './routes/guestSessionRoutes.js';
import './models/CustomerCart.js';
import './models/CustomerSession.js';
import './models/Order.js';
import { initOrderSocket } from './lib/orderSocket.js';

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(morgan('dev'));

app.use('/api', menuRoutes);
app.use('/api', surveyRoutes);
app.use('/api', ownerRoutes);
app.use('/api', authRoutes);
app.use('/api', orderRoutes);
app.use('/api', cartRoutes);
app.use('/api', guestSessionRoutes);

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ message: 'Invalid JSON body', reason: err.message });
  }
  return next(err);
});

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await connectDB(process.env.MONGODB_URI);

    const server = http.createServer(app);
    const io = new Server(server, {
      cors: { origin: true, credentials: true }
    });
    initOrderSocket(io);

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        // eslint-disable-next-line no-console
        console.error(
          `Port ${PORT} is already in use. Stop the other server or run: npm run kill-dev`
        );
      } else {
        // eslint-disable-next-line no-console
        console.error('Server error:', err.message);
      }
      process.exit(1);
    });

    server.listen(PORT, '0.0.0.0', () => {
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
