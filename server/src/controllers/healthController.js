import { getDbStatus } from '../config/db.js';

/**
 * GET /api/health
 * Returns API health status, uptime, and database connection state.
 */
export const getHealthStatus = (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Tryon API is running',
    environment: process.env.NODE_ENV || 'development',
    database: getDbStatus(),
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
};
