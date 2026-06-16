import jwtPkg from 'jsonwebtoken';
import { TblUser } from '../models/TblUser.js';

const jwt = jwtPkg?.default ?? jwtPkg;
const JWT_SECRET = process.env.JWT_SECRET || 'change-me-in-production';

let ioInstance = null;

/**
 * Socket.io for owner order alerts. Owners join room `owner:<tbl_users id>`.
 */
export function initOrderSocket(io) {
  ioInstance = io;

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) {
        return next(new Error('Sign in required'));
      }
      const payload = jwt.verify(token, JWT_SECRET);
      const user = await TblUser.findById(payload.sub);
      if (!user || user.role !== 'owner') {
        return next(new Error('Owner account required'));
      }
      socket.data.userId = String(user._id);
      socket.data.role = user.role;
      return next();
    } catch {
      return next(new Error('Invalid session'));
    }
  });

  io.on('connection', (socket) => {
    const room = `owner:${socket.data.userId}`;
    socket.join(room);
    socket.emit('order-socket-ready', { ok: true });
  });
}

export function emitNewOrderToOwner(ownerProfileId, payload) {
  if (!ioInstance || !ownerProfileId) return;
  ioInstance.to(`owner:${String(ownerProfileId)}`).emit('new-order', payload);
}
