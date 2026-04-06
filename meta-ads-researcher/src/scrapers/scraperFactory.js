/**
 * Scraper Factory
 * Selects the appropriate scraper based on environment config
 * Priority: Meta API → Apify → Puppeteer
 */

const MetaApiScraper = require('./metaApiScraper');
const ApifyScraper = require('./apifyScraper');
const PuppeteerScraper = require('./puppeteerScraper');
const logger = require('../utils/logger');

const SCRAPERS = {
  api: 'meta-api',
  apify: 'apify',
  puppeteer: 'puppeteer',
};

function getScraperType() {
  if (process.env.META_ACCESS_TOKEN) return SCRAPERS.api;
  if (process.env.APIFY_API_TOKEN) return SCRAPERS.apify;
  return SCRAPERS.puppeteer;
}

/**
 * Run a search using the best available scraper
 * @param {string} query
 * @param {'page'|'keyword'} type
 * @param {object} opts
 * @returns {Promise<Array>} Raw ad objects
 */
async function runSearch(query, type, opts = {}) {
  const scraperType = opts.scraperOverride || getScraperType();
  logger.info(`[ScraperFactory] Using scraper: ${scraperType}`);

  switch (scraperType) {
    case SCRAPERS.api: {
      const scraper = new MetaApiScraper();
      if (type === 'page') return scraper.searchByPage(query, opts);
      return scraper.searchByKeyword(query, opts);
    }

    case SCRAPERS.apify: {
      const scraper = new ApifyScraper();
      return scraper.search(query, type, opts);
    }

    case SCRAPERS.puppeteer: {
      const scraper = new PuppeteerScraper();
      try {
        return await scraper.search(query, type, opts);
      } finally {
        await scraper.close();
      }
    }

    default:
      throw new Error(`Unknown scraper type: ${scraperType}`);
  }
}

module.exports = { runSearch, getScraperType };
