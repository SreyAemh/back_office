import express, { urlencoded, Express } from "express";
import { Server as SocketIoServer } from "socket.io";
import { errorHandler, notFoundHandler } from "./core/middlewares/errorHandler";
import { requestLogger } from "./core/middlewares/requestLogger";
import { corsConfig } from "./core/middlewares/corsConfig";
import { rateLimiter } from "./core/middlewares/rateLimiter";
import { dailyRotationTask } from "./modules/crm/utils/caseDeposit/core.v1";
import { monthlyCreditsTask } from "./modules/seo/tasks/createUserCreditsTask";

import router from "./index"

export default (ioInstance: SocketIoServer): Express => {
  const app: Express = express();

  app.use(express.json());

  // middlewares
  app.use(corsConfig);
  app.use(rateLimiter);
  app.use(urlencoded({ limit: "200mb", extended:true}))

  // GLOBAL request logger
  app.use(requestLogger);

  app.set('trust proxy', 1);


  app.use((req, res, next) => {
    req.io = ioInstance; // Assign the initialized IO instance to the request
    next();
  });

  // Register API routes
  // 👇 apply global prefix ONCE
  const API_PREFIX = process.env.API_PREFIX || '/api/v1';
  app.use(API_PREFIX, router);

  // Auto check functions
  dailyRotationTask

  // Monthly create credit
  monthlyCreditsTask

  // Global error handler (must be last)
  app.use(errorHandler);
  app.use(notFoundHandler);

  return app;
};
