// src/middleware/errorHandler.ts
import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { AppError } from "../utils/customError";
import { HttpStatus } from "../http/httpStatus";
import { httpLogger } from "../utils/logger";

// --- 1. Type Guard Helper Function ---
// This is essential for safe property access
function isObject(error: unknown): error is Record<string, any> {
  return typeof error === 'object' && error !== null;
}

export const errorHandler = (
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction
) => {

  let statusCode: number = HttpStatus.INTERNAL_SERVER_ERROR;
  let clientMessage = "Something went wrong (Internal Server Error)";
  let errorsDetails: any = isObject(err) && err.message ? err.message : String(err); // Default error payload

   // --- Handle Database and System/Network Errors (via 'code' or 'name') ---
  if (isObject(err) && ('code' in err || 'name' in err)) {
    switch (err.code || err.name) {

      // --- Authentication/Authorization Errors (HTTP 401/403) ---

      case 'ER_ACCESS_DENIED_ERROR': // MySQL Code 1045: Access denied
      case 1045:
        statusCode = HttpStatus.UNAUTHORIZED; // 401
        clientMessage = "Authentication failed: Invalid username or password.";
        break;

      // Authentication & Authorization Errors (via 'name' property)
      case 'JsonWebTokenError':
      case 'TokenExpiredError':
      case 'NotBeforeError':
      case 'UnauthorizedError':
        statusCode = HttpStatus.UNAUTHORIZED;
        clientMessage = `Unauthorized: ${err.message}`;
        break;

      case 'ER_DBACCESS_DENIED_ERROR': // MySQL Code 1044: Access denied to database
      case 1044:
      case 'ER_TABLEACCESS_DENIED_ERROR': // MySQL Code 1142: Command denied to user for table
      case 1142:
        statusCode = HttpStatus.FORBIDDEN; // 403
        clientMessage = "Forbidden: User does not have permission to perform this action.";
        break;

      case 'EACCES': // Permission denied (system level)
      case 'EPERM':
        statusCode = HttpStatus.FORBIDDEN;
        clientMessage = "Permission denied for resource access.";
        break;
      
      
      // --- Bad Request Errors (HTTP 400 Bad Request) ---

      case 'ER_TRUNCATED_WRONG_VALUE': // MySQL Code 1292
      case 1292: 
        statusCode = HttpStatus.BAD_REQUEST;
        clientMessage = "Validation failed: Wrong values input";
        break;
      
      case 'ER_BAD_NULL_ERROR': // MySQL Code 1048
      case 1048:
        statusCode = HttpStatus.BAD_REQUEST;
        clientMessage = "Validation failed: A required field is missing.";
        break;

      case 'ER_DATA_TOO_LONG': // MySQL Code 1406
      case 1406:
        statusCode = HttpStatus.BAD_REQUEST;
        clientMessage = "Validation failed: Data too long";
        break;

      case 'ER_BAD_FIELD_ERROR': // MySQL Code 1054: Unknown column '%s' in '%s'
      case 1054:
        statusCode = HttpStatus.BAD_REQUEST;
        clientMessage = "Invalid request: Unknown column specified.";
        break;

      case 'ER_PARSE_ERROR': // MySQL Code 1064: SQL syntax error
      case 1064:
      case 'ER_SYNTAX_ERROR': // Alias for 1064
        statusCode = HttpStatus.BAD_REQUEST;
        clientMessage = "Invalid request: SQL syntax error.";
        break;
        
      case 'ER_WRONG_VALUE_COUNT': // MySQL Code 1058: Column count doesn't match value count
      case 1058:
      case 'ER_WRONG_VALUE_COUNT_ON_ROW': // MySQL Code 1136
      case 1136:
        statusCode = HttpStatus.BAD_REQUEST;
        clientMessage = "Validation failed: Number of provided values does not match column count.";
        break;

      case 'ER_INVALID_USE_OF_NULL': // MySQL Code 1138: Invalid use of NULL value
      case 1138:
        statusCode = HttpStatus.BAD_REQUEST;
        clientMessage = "Validation failed: Invalid use of NULL value.";
        break;

      case 'ER_INVALID_DEFAULT': // MySQL Code 1067: Invalid default value
      case 1067:
      case 'ER_DATA_TRUNCATED': // MySQL Code 1265: Data truncated for column
      case 1265:
      case 'ER_BAD_FIELD_FOR_TABLE': // MySQL Code 1054: Unknown column (often a client typo)
      case 1054:
        statusCode = HttpStatus.BAD_REQUEST; // 400
        clientMessage = "Invalid input or SQL syntax error.";
        break;
      case 'ER_WARN_DATA_OUT_OF_RANGE': // MySQL Code 1264: Out of range value for column
      case 1264:
        statusCode = HttpStatus.BAD_REQUEST; // 400
        clientMessage = "Invalid input: Data type or value out of range.";
        break;
      case 'WARN_DATA_TRUNCATED': // MySQL Code 1265: Data truncated for column (warning)
      case 1265:
        statusCode = HttpStatus.BAD_REQUEST; // 400
        clientMessage = "Invalid input: Data truncated for column.";
        break;

      // --- Not Found Errors (HTTP 404 Not Found) ---

      case 'ER_NO_SUCH_TABLE': // MySQL Code 1146: Table doesn't exist
      case 1146:
        statusCode = HttpStatus.NOT_FOUND; // 404
        clientMessage = "Resource not found: Target table/resource does not exist.";
        break;

      case 'ER_BAD_DB_ERROR': // MySQL Code 1049: Unknown database
      case 1049:
        // While technically not a 'client input' error, if the client requests a specific non-existent resource/table, this fits the 404 pattern
        statusCode = HttpStatus.NOT_FOUND; // 404
        clientMessage = "Resource not found: The requested database does not exist.";
        break;
      
      // System Errors that indicate file/resource issues:
      case 'ENOENT': // No such file or directory
        statusCode = HttpStatus.NOT_FOUND;
        clientMessage = "Requested resource not found.";
        break;

      
      // --- Conflict Errors (HTTP 409 Conflict) ---

      // MySQL & System Errors that indicate client input errors:
      case 'ER_DUP_ENTRY': // MySQL Code 1062
      case 1062: 
        statusCode = HttpStatus.CONFLICT;
        clientMessage = "Resource conflict: A duplicate entry exists.";
        break;

      case 'ER_NO_REFERENCED_ROW': // MySQL Code 1216 (or 1452 in some versions): Foreign key constraint fails (child row)
      case 1216:
      case 'ER_CANNOT_ADD_FOREIGN': // MySQL Code 1215: Cannot add foreign key constraint
      case 1215:
        statusCode = HttpStatus.CONFLICT;
        clientMessage = "Conflict: Cannot create or update resource due to a missing referenced item (foreign key constraint).";
        break;

      case 'ER_ROW_IS_REFERENCED': // MySQL Code 1217 (or 1451 in some versions): Cannot delete or update a parent row
      case 1217:
        statusCode = HttpStatus.CONFLICT;
        clientMessage = "Conflict: Cannot delete resource as it is still referenced by other data.";
        break;
        
      case 'ER_DUP_UNIQUE': // MySQL Code 1169: Can't write, because of unique constraint
      case 1169:
        statusCode = HttpStatus.CONFLICT;
        clientMessage = "Resource conflict: A unique constraint violation occurred.";
        break;

      case 'ER_NO_REFERENCED_ROW_2': // MySQL Code 1216: Foreign key constraint fails (child row error)
      case 1216:
      case 'ER_ROW_IS_REFERENCED_2': // MySQL Code 1217: Cannot delete or update a parent row
      case 1217:
        statusCode = HttpStatus.CONFLICT; // 409
        clientMessage = "Conflict: Action violates a foreign key constraint.";
        break;
      
      
      // --- Server/Resource Errors (These typically remain 5xx, but included for completeness) ---
      
      case 'ER_CON_COUNT_ERROR': // MySQL Code 1040: Too many connections
      case 1040:
      case 'ER_OUT_OF_RESOURCES': // MySQL Code 1041: Out of memory/resources
      case 1041:
      case 'ER_RECORD_FILE_FULL': // MySQL Code 1114: The table is full (e.g., disk full)
      case 1114:
        statusCode = HttpStatus.SERVICE_UNAVAILABLE; // 503
        clientMessage = "Service temporarily unavailable due to resource limits.";
        break;

      // System Errors that indicate server/network issues (Service Unavailable):
      case 'ECONNREFUSED': 
      case 'ETIMEDOUT': 
      case 'ESOCKETTIMEDOUT':
      case 'ENOTFOUND': // DNS lookup failed
      case 'EBUSY': // Resource busy
        statusCode = HttpStatus.SERVICE_UNAVAILABLE;
        clientMessage = "Service temporarily unavailable.";
        break;
      
      // All other database/system errors likely indicate a server issue (default to 500)
    };
  };

  // --- Handle Validation/Syntax Errors (via instanceof checks) ---

  // Handle error from Zod
  if (err instanceof ZodError) {
    statusCode = HttpStatus.BAD_REQUEST;
    clientMessage = "Validation failed";
    errorsDetails = err.issues.map(issue => ({
      path: issue.path.join(", "),
      message: issue.message,
    }));
  };
  
  // Handle invalid JSON body syntax errors
  if (err instanceof SyntaxError) {
    statusCode = HttpStatus.BAD_REQUEST;
    clientMessage = "Bad Request: Malformed JSON body.";
  };
  
  // --- Handle known application errors (from AppError) ---
  if (err instanceof AppError) {
    statusCode = err.statusCode || statusCode; // Use AppError status if defined
    clientMessage = err.message || clientMessage;
    errorsDetails = err.errors || err.message;
  };

  if (statusCode === HttpStatus.INTERNAL_SERVER_ERROR) httpLogger.error(clientMessage, errorsDetails);

  // --- Send the final response ---
  // Ensure the response status matches the determined statusCode
  return res.status(statusCode as number).json({
    success: false,
    message: clientMessage,
    errors: errorsDetails,
    data: null
  });
};

// Custom error class example
export class CustomError extends Error {
  constructor(
    public message: string,
    public statusCode: number = 400
  ) {
    super(message);
  };
};

export const notFoundHandler = (req: Request, res: Response, next: NextFunction) => {
  res.status(HttpStatus.NOT_FOUND).json({
    success: false,
    message: `API not found - ${req.originalUrl}`,
  });
};

export { AppError };
