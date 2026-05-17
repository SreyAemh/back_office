import * as fs from 'fs';
import { logger } from './logger';

export function deleteFileCallback(filePath: string): void {
    fs.unlink(filePath, (err) => {
        if (err) {
            logger.error(`Error deleting file ${filePath}:`, err);
            return;
        }
    });
}
