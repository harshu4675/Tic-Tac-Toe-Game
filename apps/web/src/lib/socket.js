import { io } from 'socket.io-client';

let socketInstance = null;

export function connectRealtimeSocket(token, { onConnected, onDashboardEvent, onThresholdAlert }) {
  if (!token) return null;
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }

  socketInstance = io('/', {
    path: '/socket.io',
    auth: { token },
    transports: ['websocket', 'polling']
  });

  socketInstance.on('realtime:connected', () => {
    onConnected?.(true);
  });

  socketInstance.on('disconnect', () => {
    onConnected?.(false);
  });

  const refreshEvents = ['focus:updated', 'usage:updated', 'target:updated', 'dashboard:updated'];
  refreshEvents.forEach((evt) => {
    socketInstance.on(evt, (payload) => onDashboardEvent?.(evt, payload));
  });

  socketInstance.on('usage:threshold', (payload) => {
    onThresholdAlert?.(payload);
  });

  return socketInstance;
}

export function disconnectRealtimeSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
