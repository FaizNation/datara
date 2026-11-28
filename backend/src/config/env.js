require('dotenv').config();

const rawApiKeys = process.env.API_KEYS || process.env.API_KEY || 'reza-catering-api-key-dev-2026';

module.exports = {
  port: parseInt(process.env.PORT, 10) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  apiKeys: rawApiKeys
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean),
  jwt: {
    secret: process.env.JWT_SECRET || 'reza-catering-dev-secret',
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'reza-catering-dev-refresh-secret',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },
  corsOrigin: process.env.CORS_ORIGIN || '*',
  businessRules: {
    minInvitations: 100,
    maxConfirmedBookingsPerDate: 3,
    minDpAmount: 1000000,
    calendarRollingDays: 365,
  },
};
