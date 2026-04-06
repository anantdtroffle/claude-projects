const express = require('express');
const router = express.Router();
const { createJob, getJob, listJobs } = require('../services/researchJob');
const logger = require('../utils/logger');

// ─────────────────────────────────────────────
// POST /api/research
// Start a new ad research job
// Body: { query, type: 'page'|'keyword', opts? }
// ─────────────────────────────────────────────
router.post('/research', (req, res) => {
  const { query, type, opts } = req.body;

  if (!query || typeof query !== 'string' || query.trim().length === 0) {
    return res.status(400).json({ error: 'query is required and must be a non-empty string' });
  }

  if (!['page', 'keyword'].includes(type)) {
    return res.status(400).json({ error: 'type must be "page" or "keyword"' });
  }

  const job = createJob({ query: query.trim(), type, opts: opts || {} });

  logger.info(`[API] Job created: ${job.id} for ${type} "${query}"`);

  return res.status(202).json({
    jobId: job.id,
    status: job.status,
    message: 'Research job started. Poll /api/jobs/:id for status.',
    pollUrl: `/api/jobs/${job.id}`,
  });
});

// ─────────────────────────────────────────────
// GET /api/jobs/:id
// Get job status and result
// ─────────────────────────────────────────────
router.get('/jobs/:id', (req, res) => {
  const job = getJob(req.params.id);
  if (!job) {
    return res.status(404).json({ error: `Job not found: ${req.params.id}` });
  }
  return res.json(job.toJSON());
});

// ─────────────────────────────────────────────
// GET /api/jobs
// List recent jobs
// ─────────────────────────────────────────────
router.get('/jobs', (req, res) => {
  const jobs = listJobs();
  return res.json({ count: jobs.length, jobs: jobs.map((j) => j.toJSON()) });
});

// ─────────────────────────────────────────────
// GET /api/health
// Health check
// ─────────────────────────────────────────────
router.get('/health', (req, res) => {
  return res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    env: {
      hasMetaToken: !!process.env.META_ACCESS_TOKEN,
      hasApifyToken: !!process.env.APIFY_API_TOKEN,
      hasGoogleSheets: !!(
        process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && process.env.GOOGLE_SPREADSHEET_ID
      ),
    },
  });
});

module.exports = router;
