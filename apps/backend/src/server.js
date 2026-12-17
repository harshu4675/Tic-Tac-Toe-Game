import http from 'node:http';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './db/connection.js';
import { createApp } from './app.js';
import { attachSocketServer } from './realtime/socket.js';

async function bootstrap() {
  const dbInfo = await connectDatabase();
  const app = createApp();
  const server = http.createServer(app);
  attachSocketServer(server);

  server.listen(env.port, env.host, () => {
    console.log(
      `ScrollBlock AI backend listening on http://${env.host}:${env.port} (storage: ${dbInfo.mode})`
    );
  });

  const shutdown = async () => {
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((err) => {
  console.error('Failed to start ScrollBlock AI backend:', err);
  process.exit(1);
});
