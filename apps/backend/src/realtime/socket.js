import { Server } from 'socket.io';
import { verifyAccessToken } from '../utils/tokens.js';
import { env } from '../config/env.js';

let ioInstance = null;

export function attachSocketServer(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: env.corsOrigin === '*' ? true : env.corsOrigin.split(',').map((s) => s.trim()),
      credentials: true
    }
  });

  ioInstance.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token || '';
      if (!token) return next(new Error('Authentication required'));
      const payload = verifyAccessToken(token);
      socket.userId = String(payload.sub);
      return next();
    } catch {
      return next(new Error('Invalid authentication token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`);
    socket.emit('realtime:connected', { userId: socket.userId, timestamp: new Date().toISOString() });
  });

  return ioInstance;
}

export function emitToUser(userId, eventName, payload) {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${String(userId)}`).emit(eventName, payload);
}
