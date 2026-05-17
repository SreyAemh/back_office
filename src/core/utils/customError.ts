import { HttpStatusCode } from "../http/httpStatus";

// src/utils/CustomError.ts
export class AppError extends Error {
  public readonly statusCode: HttpStatusCode;
  public readonly isOperational: boolean;
  public readonly errors: any;
  public readonly data: any;

  constructor(
    message: string,
    statusCode: HttpStatusCode,
    errors: any = null,
    data: any = null,
    isOperational = true,
  ) {
    super(message);

    Object.setPrototypeOf(this, new.target.prototype);

    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.errors = errors || message;
    this.data = data;

    Error.captureStackTrace(this);
  }
}
