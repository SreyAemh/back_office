import cors from "cors";
import dotenv from "dotenv";
import { AppError } from "../utils/customError";
import { HttpStatus } from "../http/httpStatus";

dotenv.config();
// Load and normalize allowed origins from .env
const allowedOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map(o => o.trim().replace(/\/$/, "").toLowerCase())
  .filter(o => o.length > 0);

export const corsConfig = cors({
  origin: (origin, callback) => {

    if (!origin) return callback(null, true); // allow Postman/curl

    const normalizedOrigin = origin.trim().replace(/\/$/, "").toLowerCase();

    if (allowedOrigins.includes(normalizedOrigin)) {
      return callback(null, true);
    }

    // 👇 Pass a custom error with statusCode
    const err: any = new AppError(`Forbidden CORS origin`, HttpStatus.FORBIDDEN, `CORS policy: origin ${origin} not allowed`);
    err.statusCode = 403; // change from 500 → 403 Forbidden
    return callback(err);
  },
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
  credentials: true,
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Requested-With",
    "Accept",
    "Origin",
    "Access-Control-Request-Method",
    "Access-Control-Request-Headers",
  ],
  exposedHeaders: ["Content-Range", "X-Content-Range"],
  maxAge: 600,
});