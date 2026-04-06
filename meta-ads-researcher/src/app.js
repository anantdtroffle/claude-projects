require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const logger = require('./utils/logger');
const apiRoutes = require('./routes/api');

const app = express();
const PORT = process.env.PORT || 3000;

// ─────────────────────────────────────────────
// Middleware
// ─────────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false })); // CSP off for inline scripts in HTML
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
app.use(
  '/api',
  rateLimit({
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      logger.warn(`[RateLimit] IP ${req.ip} exceeded limit`);
      res.status(429).json({ error: 'Too many requests, please try again later.' });
    },
  })
);

// Request logging
app.use((req, res, next) => {
  logger.debug(`${req.method} ${req.path}`);
  next();
});

// ─────────────────────────────────────────────
// Routes
// ─────────────────────────────────────────────
app.use('/api', apiRoutes);

// Serve frontend
app.use(express.static(path.join(__dirname, '../frontend')));
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  logger.error(`Unhandled error: ${err.message}`, { stack: err.stack });
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

// ─────────────────────────────────────────────
// Start
// ─────────────────────────────────────────────
app.listen(PORT, () => {
  logger.info(`
  ╔══════════════════════════════════════════╗
  ║     Meta Ads Researcher — Running        ║
  ║  http://localhost:${PORT}                    ║
  ╚══════════════════════════════════════════╝

  Scraper mode : ${resolveScraperMode()}
  Google Sheets: ${process.env.GOOGLE_SPREADSHEET_ID ? '✓ Configured' : '✗ Not configured'}
  `);
});

function resolveScraperMode() {
  if (process.env.META_ACCESS_TOKEN) return 'Meta Ads API (Official)';
  if (process.env.APIFY_API_TOKEN) return 'Apify Actor';
  return 'Puppeteer (Headless)';
}

module.exports = app;
