const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const config = require('./config/env');
const apiRoutes = require('./routes');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');

const app = express();

// Samakan format origin: buang spasi/quote/trailing slash dan case, supaya
// CORS_ORIGIN=https://fe.vercel.app/ tetap cocok dengan origin browser.
function normalizeOrigin(origin) {
  return origin
    .trim()
    .replace(/^["']|["']$/g, '')
    .replace(/\/+$/, '')
    .toLowerCase();
}

const corsOrigins = config.corsOrigin
  .split(',')
  .map(normalizeOrigin)
  .filter(Boolean);

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow same-origin/non-browser requests and explicitly whitelisted origins.
      const requestOrigin = origin ? normalizeOrigin(origin) : '';
      if (!origin || corsOrigins.includes('*') || corsOrigins.includes(requestOrigin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

if (config.nodeEnv !== 'test') {
  app.use(morgan('dev'));
  app.use(
    '/api',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 300,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );
}

app.use('/api', apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
