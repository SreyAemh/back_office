import http from "http";
import { Server as SocketIoServer, Socket } from "socket.io";
import { createClient, RedisClientType } from "redis";
import { createAdapter } from "@socket.io/redis-adapter";
import { logger } from "../../utils/logger";
import { AppError } from "../../utils/customError";
import { HttpStatus } from "../../http/httpStatus";

const MAX_ATTEMPTS_PER_IP = 20;
const TRACK_WINDOW_MS = 60_000;

const BASE_BLOCK_MS = 30_000;
const MAX_BLOCK_MS = 60 * 60 * 1000;

const USE_REDIS = process.env.NODE_ENV === "production";

function getClientIp(socket: Socket): string {
  const xff = socket.handshake.headers["x-forwarded-for"];

  if (typeof xff === "string" && xff.length > 0) {
    // "client, proxy1, proxy2"
    return (xff.split(",")[0] ?? "").trim();
  }

  return socket.handshake.address;
}

// --------------------------------------------------
// Socket.IO initialization
// --------------------------------------------------
export const initializeSocketIO = async (
  server: http.Server
): Promise<{ io: SocketIoServer; redis?: any }> => {
  const allowedOrigins = (process.env.CORS_ORIGINS || "")
    .split(",")
    .map(o => o.trim().replace(/\/$/, "").toLowerCase())
    .filter(Boolean);

  if (USE_REDIS) {
    const pubClient = createClient({ url: process.env.REDIS_URL || 'redis://localhost:6379' }) as any;
    const subClient = pubClient.duplicate() as any;

    try {
      await Promise.all([pubClient.connect(), subClient.connect()]);
      logger.info("Connected to Redis successfully.");

      const io: SocketIoServer = new SocketIoServer(server, {
        cors: {
          origin: allowedOrigins,
          methods: ["GET", "POST"]
        },
        connectTimeout: 45_000
      });

      // Apply the Redis adapter
      io.adapter(createAdapter(pubClient, subClient));

      return { io, redis: pubClient };
    } catch (err) {
      logger.error("Failed to connect to Redis:", err);
      process.exit(1); // Exit if Redis is required but connection fails
    }
  }

  logger.info("Running without Redis Adapter (Local Dev).");
  const io = new SocketIoServer(server, {
    cors: {
      origin: allowedOrigins,
      methods: ["GET", "POST"]
    },
    connectTimeout: 45_000
  });

  return { io };
};

// ---------------------------------------------------------------------------
// Socket.IO listeners + Atomic Redis rate limiting with exponential backoff
// ---------------------------------------------------------------------------
export const initializeSocketListeners = (
  io: SocketIoServer,
  redis?: RedisClientType
) => {
  io.use(async (socket: Socket, next) => {
    try {
      if (!redis) return next(); // Local dev, skip rate limit

      const ip = getClientIp(socket);
      const now = Date.now();

      // Do not rate-limit proxy / localhost
      if (ip === "127.0.0.1" || ip === "::1") {
        return next();
      }

      const attemptsKey = `ws:conn:attempts:${ip}`;
      const blockedKey = `ws:conn:blocked:${ip}`;
      const violationsKey = `ws:conn:violations:${ip}`;

      // -----------------------------
      // Check if currently blocked
      // -----------------------------
      const blockedUntil = await redis.get(blockedKey);
      if (blockedUntil && Number(blockedUntil) > now) {
        return next(
          new AppError(
            "Too many connection attempts. Please try again later.",
            HttpStatus.TOO_MANY_REQUEST
          )
        );
      }

      // ------------------------------
      // Increment attempts atomically
      // ------------------------------
      const attempts = await redis.incr(attemptsKey);
      if (attempts === 1) {
        await redis.pExpire(attemptsKey, TRACK_WINDOW_MS);
      }

      // --------------------
      // Rate limit exceeded
      // --------------------
      if (attempts > MAX_ATTEMPTS_PER_IP) {
        const violations = await redis.incr(violationsKey);

        const blockDuration = Math.min(
          BASE_BLOCK_MS * 2 ** (violations - 1),
          MAX_BLOCK_MS
        );

        // Set blocked key with TTL
        await redis.set(blockedKey, String(now + blockDuration), { PX: blockDuration });

        // Reset attempts counter
        await redis.del(attemptsKey);

        logger.warn(
          `IP ${ip} exceeded WS rate limit. Blocked for ${blockDuration / 1000}s (violations=${violations})`
        );

        return next(
          new AppError(
            `Too many connection attempts. Blocked for ${Math.round(blockDuration / 1000)} seconds.`,
            HttpStatus.TOO_MANY_REQUEST
          )
        );
      }

      next();
    } catch (err) {
      logger.error("Socket rate limit error", err);
      next(); // fail open
    }
  });

  io.on("connection", (socket) => {
    socket.on("disconnect", () => {});
  });

  return io;
};
