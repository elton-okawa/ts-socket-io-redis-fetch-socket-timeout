import { io } from 'socket.io-client';

const port = process.env.TARGET_PORT ?? 3000;

// URL of your NestJS Socket.IO server
const SOCKET_URL = 'http://localhost:' + port;

// Connect client
const socket = io(SOCKET_URL, {
  reconnectionAttempts: 5,
  timeout: 5000,
});

const roomName = 'redis-health-test:test';
socket.emit('joinRoom', roomName);

socket.on('connect', () => {
  console.log(`⚡ Connected to server. Socket ID: ${socket.id}`);
});

socket.on('disconnect', (reason) => {
  console.log(`💨 Disconnected from server. Reason: ${reason}`);
});

socket.on('connect_error', (err) => {
  console.error(`❌ Connection error: ${err.message}`);
});

// Example: listen for a custom event from server
socket.on('message', (data) => {
  console.log('[Server message]', data);
});

// Example: send a message every 10 seconds
setInterval(() => {
  if (socket.connected) {
    socket.emit('message', { text: 'Hello server!' });
    console.log('Sent: Hello server!');
  }
}, 10000);
