require('dotenv').config();

const rawApiKeys = process.env.API_KEYS || process.env.API_KEY || 'reza-catering-api-key-dev-2026';

module.exports = {
  port: parseInt(process.env.PORT, 10) || 5001,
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
  frontendUrl: (
    process.env.FRONTEND_URL ||
    (process.env.CORS_ORIGIN && process.env.CORS_ORIGIN !== '*'
      ? process.env.CORS_ORIGIN.split(',')[0]
      : 'http://localhost:5173')
  )
    .trim()
    .replace(/\/+$/, ''),
  resetPasswordExpiresMinutes: parseInt(process.env.RESET_PASSWORD_EXPIRES_MINUTES, 10) || 30,
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'Reza Catering <no-reply@rezacatering.local>',
  },
  aiServiceUrl: (process.env.AI_SERVICE_URL || 'http://localhost:5000').replace(/\/+$/, ''),
  aiTimeoutMs: parseInt(process.env.AI_SERVICE_TIMEOUT_MS, 10) || 60000,
  aiChatTimeoutMs: parseInt(process.env.AI_CHAT_TIMEOUT_MS, 10) || 60000,
  businessRules: {
    minInvitations: 100,
    maxConfirmedBookingsPerDate: 3,
    minDpAmount: 1000000,
    calendarRollingDays: 365,
  },
};
