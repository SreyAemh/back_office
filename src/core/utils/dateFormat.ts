import { HttpStatus } from "../http/httpStatus";
import { AppError } from "../middlewares/errorHandler";
import { logger } from "./logger";

export const formatDateHour = (date: Date | string): string => {
  // const yyyy = date.getFullYear();
  // const mm = String(date.getMonth() + 1).padStart(2, "0"); // months are 0-based
  // const dd = String(date.getDate()).padStart(2, "0");

  // const hh = String(date.getHours()).padStart(2, "0"); // 24-hour format
  // const min = String(date.getMinutes()).padStart(2, "0");

  // return `${yyyy}-${mm}-${dd} ${hh}:${min}`;

  date = new Date(date + 'Z');

  return date.toISOString().substring(0, 19).replace('T', ' ');
};

// Function to get start date and end date of the month
// Default current month
export function getStartAndEndOfMonths(
    specificDate?: Date | string | number
) {
    const date = specificDate ? new Date(specificDate) : new Date();

    // Define the start date (1st of the month, midnight local time)
    const startDate = new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0);

    // Define the end date (last day of the month, end of the day local time)
    const endDate = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999); // Day 0 of next month is last day of this month

    return { start: startDate.toISOString().substring(0, 19).replace('T', ' '), end: endDate.toISOString().substring(0, 19).replace('T', ' ')}
};

/**
 * Checks if a string contains common time delimiters.
 */
export function containsTime(inputString: string): boolean {
  // Check for ISO 'T' separator, or common ':' time delimiter
  return inputString.includes("T") || inputString.includes(":");
}

/**
 * Converts a string or Date input to an ISO 8601 date-time string (UTC).
 * If defaultEndDate is true AND the original input was a date-only string,
 * the time is set to the end of that day (23:59:59.999 local time before UTC conversion).
 *
 * @param input The input date as a string or Date object.
 * @param defaultEndDate If true, apply end-of-day logic only for date-only inputs.
 * @returns The formatted ISO date-time string (YYYY-MM-DDTHH:mm:ss.sssZ) or null if invalid input.
 */
export function convertToIsoDateTime(
  input: string | Date | undefined,
  defaultDate?: {
    defaultStart?: boolean | undefined,
    defaultEnd?: boolean | undefined
  }
): string | null {
  if (!input) return null;
   
  const isStringInput = typeof input === 'string';
  const inputHadNoTime = isStringInput && !containsTime(input);

  // 1. Create a working Date object copy
  const dateObject = new Date(input);

  // 2. Validate the Date object
  if (isNaN(dateObject.getTime())) {
    logger.error("Invalid date input provided.");
    return null;
  }

  // 3. Apply start/end logic ONLY if the input was a date-only string
  if (inputHadNoTime) {
    if (defaultDate?.defaultEnd) {
      // Set time to end of day in the LOCAL timezone
      dateObject.setHours(23, 59, 59, 999);
    } else if (defaultDate?.defaultStart) {
      // Set time to start of day in the LOCAL timezone (this is usually the default for date-only strings anyway)
      dateObject.setHours(0, 0, 0, 0);
    }
  }
  // Note: If the input was a string WITH time, or a Date object, the time component provided in the input is preserved.

  // 4. Format the final Date object into a standard UTC ISO 8601 string.
  return dateObject.toISOString().substring(0, 19).replace('T', ' ');
}

export function isValidDateParams(startDate: string | Date = '', endDate: string | Date = '', failedMessage: string = 'Invalid date format') {
  if (startDate || endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isNaN(start.getTime())) 
        throw new AppError(`${failedMessage}: Invalid start date`, HttpStatus.BAD_REQUEST, "Invalid date format for startDate");

    if (isNaN(end.getTime())) 
        throw new AppError(`${failedMessage}: Invalid end date`, HttpStatus.BAD_REQUEST, "Invalid date format for endDate");

    if ((startDate && endDate) && (startDate > endDate)) 
        throw new AppError(`${failedMessage}: Start date cannot be after end date.`, HttpStatus.BAD_REQUEST, "startDate cannot be after endDate.");
  };

  return !startDate && !endDate ? false : true
};

export function addTimeToDate(dateStr: string, durationInSecond: number): Date {
    const date = new Date(dateStr) || new Date();
    date.setSeconds(date.getSeconds() + durationInSecond);
    return date;
};
