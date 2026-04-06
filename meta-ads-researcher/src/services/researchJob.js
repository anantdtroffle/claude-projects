/**
 * Research Job Orchestrator
 * Coordinates: scraping → processing → deduplication → storage
 */

const { v4: uuidv4 } = require('uuid');
const { runSearch } = require('../scrapers/scraperFactory');
const { processAds, enrichWithPageTotals } = require('./dataProcessor');
const { deduplicateAds, mergeWithExisting } = require('../utils/deduplicator');
const GoogleSheetsService = require('./googleSheets');
const logger = require('../utils/logger');

// In-memory job store (replace with Redis for production)
const jobs = new Map();

const JOB_STATUS = {
  PENDING: 'pending',
  RUNNING: 'running',
  DONE: 'done',
  FAILED: 'failed',
};

class ResearchJob {
  constructor({ query, type, opts = {} }) {
    this.id = uuidv4().split('-')[0];
    this.query = query;
    this.type = type; // 'page' | 'keyword'
    this.opts = opts;
    this.status = JOB_STATUS.PENDING;
    this.createdAt = new Date().toISOString();
    this.result = null;
    this.error = null;
  }

  toJSON() {
    return {
      id: this.id,
      query: this.query,
      type: this.type,
      status: this.status,
      createdAt: this.createdAt,
      completedAt: this.completedAt || null,
      result: this.result,
      error: this.error,
    };
  }
}

/**
 * Create and run a research job asynchronously
 * @param {object} params
 * @returns {ResearchJob}
 */
function createJob(params) {
  const job = new ResearchJob(params);
  jobs.set(job.id, job);

  // Run async without blocking
  runJob(job).catch((err) => {
    logger.error(`[Job:${job.id}] Unhandled error: ${err.message}`);
    job.status = JOB_STATUS.FAILED;
    job.error = err.message;
  });

  return job;
}

async function runJob(job) {
  job.status = JOB_STATUS.RUNNING;
  logger.info(`[Job:${job.id}] Started — ${job.type}: "${job.query}"`);

  try {
    // 1. Scrape
    logger.info(`[Job:${job.id}] Step 1: Scraping...`);
    const rawAds = await runSearch(job.query, job.type, {
      ...job.opts,
      jobId: job.id,
    });

    if (!rawAds || rawAds.length === 0) {
      logger.warn(`[Job:${job.id}] No ads found for "${job.query}"`);
      job.status = JOB_STATUS.DONE;
      job.result = { adsFound: 0, rowsAdded: 0, message: 'No ads found' };
      job.completedAt = new Date().toISOString();
      return;
    }

    // 2. Process & normalize
    logger.info(`[Job:${job.id}] Step 2: Processing ${rawAds.length} raw ads...`);
    const processedAds = processAds(rawAds);
    const enrichedAds = enrichWithPageTotals(processedAds);

    // 3. Deduplicate
    logger.info(`[Job:${job.id}] Step 3: Deduplicating...`);
    const { unique, duplicatesRemoved } = deduplicateAds(enrichedAds);
    logger.info(`[Job:${job.id}] Removed ${duplicatesRemoved} duplicates, ${unique.length} unique ads`);

    // 4. Push to Google Sheets (with cross-sheet dedup)
    logger.info(`[Job:${job.id}] Step 4: Pushing to Google Sheets...`);
    const sheetsService = new GoogleSheetsService();
    let rowsAdded = 0;
    let sheetUrl = null;

    try {
      const existing = await sheetsService.getExistingRows();
      const { merged: toInsert, newCount } = mergeWithExisting(existing, unique);
      const freshAds = toInsert.slice(existing.length);

      if (freshAds.length > 0) {
        const result = await sheetsService.appendAds(freshAds);
        rowsAdded = result.rowsAdded;
      } else {
        logger.info(`[Job:${job.id}] All ads already exist in sheet`);
      }
      sheetUrl = sheetsService.getSheetUrl();
      logger.info(`[Job:${job.id}] ${newCount} new ads added to sheet`);
    } catch (sheetsErr) {
      logger.error(`[Job:${job.id}] Google Sheets error: ${sheetsErr.message}`);
      // Don't fail the job; return data anyway
    }

    job.status = JOB_STATUS.DONE;
    job.completedAt = new Date().toISOString();
    job.result = {
      adsFound: rawAds.length,
      processedAds: processedAds.length,
      duplicatesRemoved,
      uniqueAds: unique.length,
      rowsAdded,
      sheetUrl,
      preview: unique.slice(0, 5), // First 5 ads as preview
    };

    logger.info(`[Job:${job.id}] Completed successfully ✓`);
  } catch (err) {
    job.status = JOB_STATUS.FAILED;
    job.error = err.message;
    job.completedAt = new Date().toISOString();
    logger.error(`[Job:${job.id}] Failed: ${err.message}`);
    throw err;
  }
}

function getJob(id) {
  return jobs.get(id) || null;
}

function listJobs() {
  return Array.from(jobs.values())
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 50);
}

module.exports = { createJob, getJob, listJobs, JOB_STATUS };
