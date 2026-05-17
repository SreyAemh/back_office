import mysql from "mysql2/promise";
import dotenv from "dotenv";
import { logger } from "../utils/logger";
import { HttpStatus } from "../http/httpStatus";
import { AppError } from "../middlewares/errorHandler";

dotenv.config();

interface DatabaseConfig {
    host: string;
    user: string;
    password: string;
    database: string;
    port: number;
    waitForConnections?: boolean;
    connectionLimit?: number;
    queueLimit?: number;
    enableKeepAlive?: boolean;
    keepAliveInitialDelay?: number;
    timezone?: string;
    charset?: string;
    dateStrings?: boolean | Array<'TIMESTAMP' | 'DATETIME' | 'DATE'>;
}

function getRequiredEnvVar(name: string): string {
    const value = process.env[name];
    if (!value) {
        throw new AppError(
            `Get required ENV variable failed: Missing required environment variable: ${name}`, 
            HttpStatus.BAD_REQUEST, 
            `Missing required environment variable: ${name}`
        );
    }
    return value;
}

// Helper function for different DB prefixes
function getDatabaseConfig(prefix: string): DatabaseConfig {
    return {
        host: getRequiredEnvVar(`${prefix}_HOST`),
        user: getRequiredEnvVar(`${prefix}_USER`),
        password: getRequiredEnvVar(`${prefix}_PASSWORD`),
        database: getRequiredEnvVar(`${prefix}_NAME`),
        port: parseInt(getRequiredEnvVar(`${prefix}_PORT`)),
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
        enableKeepAlive: true,
        keepAliveInitialDelay: 3600000, // 1 hour
        // timezone: "+07:00",
        charset: "utf8mb4",
        dateStrings: ['DATE'],
    };
}

// ✅ Create individual pools for each database
export const crmDb = mysql.createPool(getDatabaseConfig("DB"));
export const seoDb = mysql.createPool(getDatabaseConfig("DB_SEO"));
// export const accDb = mysql.createPool(getDatabaseConfig("DB_ACC"));
//export const scDB = mysql.createPool(getDatabaseConfig("DB_SC"));

// Utility: test a connection pool
async function testConnection(name: string, pool: mysql.Pool) {
    let connection;
    try {
        connection = await pool.getConnection();
        await connection.ping();
        logger.info(`🛢️ ${name} database connected successfully`);
    } catch (err) {
        logger.error(`❌ ${name} database connection failed:`, err instanceof Error ? err.message : err);
    } finally {
        if (connection) connection.release();
    }
}

// ✅ Test all connections on startup
(async () => {
    await Promise.all([
        testConnection("CRM", crmDb),
        testConnection("SEO", seoDb),
        // testConnection("ACC", accDb),
        // testConnection("SC", scDB),
    ]);
})();

// ✅ Graceful shutdown
process.on("SIGINT", async () => {
    try {
        await Promise.all([crmDb.end(), seoDb.end()]);
        logger.info("All database pools closed gracefully");
    } catch (err) {
        logger.error("Error closing database pools:", err instanceof Error ? err.message : err);
    } finally {
        process.exit(0);
    }
});
