/**
 * Puppeteer-based scraper for Meta Ads Library
 * Fallback when API is unavailable or rate-limited
 * Target: https://www.facebook.com/ads/library/
 */

const puppeteer = require('puppeteer');
const logger = require('../utils/logger');

const ADS_LIBRARY_URL = 'https://www.facebook.com/ads/library/';

class PuppeteerScraper {
  constructor() {
    this.headless = process.env.PUPPETEER_HEADLESS !== 'false';
    this.slowMo = parseInt(process.env.PUPPETEER_SLOW_MO) || 50;
    this.timeout = parseInt(process.env.SCRAPER_TIMEOUT) || 30000;
    this.maxAds = parseInt(process.env.MAX_ADS_PER_PAGE) || 50;
    this.browser = null;
  }

  async init() {
    logger.info('[Puppeteer] Launching browser...');
    this.browser = await puppeteer.launch({
      headless: this.headless ? 'new' : false,
      slowMo: this.slowMo,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--disable-gpu',
        '--window-size=1280,900',
        '--user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      ],
    });
    logger.info('[Puppeteer] Browser launched');
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      logger.info('[Puppeteer] Browser closed');
    }
  }

  /**
   * Search by page name or keyword
   * @param {string} query
   * @param {'page'|'keyword'} type
   * @param {object} opts
   */
  async search(query, type = 'keyword', opts = {}) {
    if (!this.browser) await this.init();

    const page = await this.browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });

    try {
      logger.info(`[Puppeteer] Navigating to Ads Library for ${type}: "${query}"`);

      // Build URL with query parameters
      const searchUrl = buildSearchUrl(query, type, opts);
      await page.goto(searchUrl, { waitUntil: 'networkidle2', timeout: this.timeout });

      // Handle cookie consent dialog
      await dismissCookieConsent(page);

      // Wait for ads to load
      await page.waitForSelector('[data-testid="ad-library-main-content"]', {
        timeout: this.timeout,
      }).catch(() => {
        logger.warn('[Puppeteer] Main content selector not found, trying fallback...');
      });

      // Scroll to load more ads
      const ads = await this._scrapeAdsFromPage(page, query);
      logger.info(`[Puppeteer] Scraped ${ads.length} ads for "${query}"`);
      return ads;
    } catch (err) {
      logger.error(`[Puppeteer] Error scraping "${query}": ${err.message}`);
      throw err;
    } finally {
      await page.close();
    }
  }

  async _scrapeAdsFromPage(page, query) {
    const ads = [];
    let previousHeight = 0;
    let scrollAttempts = 0;
    const maxScrolls = Math.ceil(this.maxAds / 10);

    while (ads.length < this.maxAds && scrollAttempts < maxScrolls) {
      // Extract ads currently in DOM
      const currentAds = await page.evaluate(() => {
        const adCards = document.querySelectorAll('[class*="x1dr75xp"]');
        const results = [];

        adCards.forEach((card) => {
          try {
            const pageName =
              card.querySelector('[class*="x1heor9g"]')?.textContent?.trim() ||
              card.querySelector('a[href*="facebook.com"]')?.textContent?.trim() ||
              '';

            const adCopyEl = card.querySelectorAll('[data-ad-preview="message"]');
            const adCopy = adCopyEl.length > 0
              ? Array.from(adCopyEl).map((el) => el.textContent.trim()).join(' ')
              : card.querySelector('[class*="x1iorvi4"]')?.textContent?.trim() || '';

            const headline =
              card.querySelector('h2')?.textContent?.trim() ||
              card.querySelector('[class*="x1lliihq"]')?.textContent?.trim() ||
              '';

            const cta =
              card.querySelector('a[role="button"]')?.textContent?.trim() ||
              card.querySelector('button')?.textContent?.trim() ||
              '';

            const img = card.querySelector('img[src*="fbcdn"]');
            const video = card.querySelector('video');
            const creativeUrl = video?.src || img?.src || '';

            const startDateEl = card.querySelector('[class*="x1n2onr6"]');
            const startDate = startDateEl?.textContent?.match(/\d{4}-\d{2}-\d{2}|\w+ \d+, \d{4}/)?.[0] || '';

            const snapshotLink = card.querySelector('a[href*="ads/library"]')?.href || '';

            results.push({
              page_name: pageName,
              ad_creative_bodies: [adCopy],
              ad_creative_link_titles: [headline],
              ad_creative_link_captions: [cta],
              ad_snapshot_url: snapshotLink || creativeUrl,
              ad_delivery_start_time: startDate,
              publisher_platforms: ['Facebook', 'Instagram'],
              ad_active_status: 'ACTIVE',
            });
          } catch (e) {
            // skip malformed card
          }
        });

        return results;
      });

      // Merge unique ads
      for (const ad of currentAds) {
        if (ads.length >= this.maxAds) break;
        const isDuplicate = ads.some(
          (a) => a.ad_creative_bodies?.[0] === ad.ad_creative_bodies?.[0] && a.page_name === ad.page_name
        );
        if (!isDuplicate && (ad.page_name || ad.ad_creative_bodies?.[0])) {
          ads.push(ad);
        }
      }

      // Scroll down
      const currentHeight = await page.evaluate(() => document.body.scrollHeight);
      if (currentHeight === previousHeight) {
        logger.debug('[Puppeteer] No new content after scroll, stopping');
        break;
      }

      previousHeight = currentHeight;
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await sleep(2000);
      scrollAttempts++;
    }

    return ads;
  }
}

function buildSearchUrl(query, type, opts) {
  const params = new URLSearchParams({
    active_status: 'active',
    ad_type: 'all',
    country: opts.country || 'US',
    media_type: 'all',
  });

  if (type === 'page') {
    params.set('view_all_page_id', query);
  } else {
    params.set('q', query);
  }

  return `${ADS_LIBRARY_URL}?${params.toString()}`;
}

async function dismissCookieConsent(page) {
  try {
    const cookieBtn = await page.$('button[data-cookiebanner="accept_button"]');
    if (cookieBtn) {
      await cookieBtn.click();
      await sleep(1000);
      logger.debug('[Puppeteer] Dismissed cookie consent');
    }
  } catch {
    // ignore
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

module.exports = PuppeteerScraper;
