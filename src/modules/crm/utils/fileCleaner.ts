import fs from "fs";
import path from "path";
import { logger } from "../../../core/utils/logger";

/**
 * Deletes files older than `maxAgeDays` in a given folder.
 * @param folderPath - Absolute or relative path to folder.
 * @param maxAgeDays - Delete files older than this number of days.
 * @param logFn - Optional logging function, default is logger.info.
 */
export function deleteOldFiles(
  folderPath: string,
  maxAgeDays = 30,
  logFn: (message: string) => void = logger.info
): void {
  try {
    const absolutePath = path.resolve(folderPath);

    if (!fs.existsSync(absolutePath)) {
      logFn(`⚠️ Folder not found: ${absolutePath}`);
      return;
    }

    const now = Date.now();
    const files = fs.readdirSync(absolutePath);

    files.forEach((file) => {
      const filePath = path.join(absolutePath, file);
      const stats = fs.statSync(filePath);

      // Skip directories
      if (!stats.isFile()) return;

      const ageDays = (now - stats.mtimeMs) / (1000 * 60 * 60 * 24);

      if (ageDays > maxAgeDays) {
        fs.unlinkSync(filePath);
        logFn(`🗑️ Deleted old file: ${filePath}`);
      }
    });
  } catch (error) {
    logFn(`❌ Failed to delete old files in ${folderPath}: ${(error as Error).message}`);
    throw error;
  }
}
