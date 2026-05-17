import dotenv from "dotenv";
import http from "http";
import { initializeSocketIO, initializeSocketListeners } from "./core/middlewares/websockets/sockets";
import { logger } from "./core/utils/logger";
import initializeApp from "./app";

dotenv.config();

const PORT = Number(process.env.PORT);

// Initialize Socket.IO
const server = http.createServer();

// Main application startup function
const main = async () => {
  const { io, redis } = await initializeSocketIO(server);

  // Initialize listeners and the rest of the app
  initializeSocketListeners(io, redis);
  const app = initializeApp(io);

  // Attach the configured Express app handler to the HTTP server
  server.on('request', (req, res) => {
      // Check if the request URL starts with the Socket.IO path (though handled by Socket.IO library)
      if (req.url && req.url.startsWith('/socket.io')) {
        // Socket.io handles this internally via the engine.io handler
      } else {
          app(req, res);
      }
  });

  server.listen(PORT, '0.0.0.0', () => {
    logger.info(`🗄️ Server running on port ${PORT}`);
  });

  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;
  
};

main();
