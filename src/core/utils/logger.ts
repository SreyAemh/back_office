// src/utils/logger.ts
import winston from "winston";
import util from 'util';

const { combine, timestamp, colorize, printf } = winston.format;

// Get the Symbol Winston uses for extra arguments
const SPLAT = Symbol.for('splat');

const logFormat = printf(({ level, message, timestamp, ...metadata }) => {
  let msg = message;
  
  const splatArgs = metadata[SPLAT] as any[]; 

  if (splatArgs && splatArgs.length > 0) {
    const statsObject = splatArgs; 
    
    // Configure util.inspect for multi-line output:
    const objectString = util.inspect(statsObject, { 
        depth: 4, 
        colors: true, 
        compact: false, // Set to false to force multi-line objects
        breakLength: 80 // Optional: Set a width before wrapping starts
    });
    
    // Append a newline character BEFORE the object string starts
    msg += `\n${objectString}`; 
  }
  
  return `[ ${timestamp} ] ${level}:  ${msg}`;
});

export const logger = winston.createLogger({
  level: "info",
  format: combine(
    colorize({ all: true }),
    timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
    winston.format.splat(),
    logFormat
  ),
  transports: [
    new winston.transports.Console()
  ],
});

export const httpLogger = winston.createLogger({
  level: "http",
  format: combine(
    colorize({ all: true }),
    timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
    winston.format.splat(),
    logFormat
  ),
  transports: [
    new winston.transports.Console()
  ],
});
