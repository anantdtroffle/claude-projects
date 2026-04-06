/**
 * Apify-based scraper for Meta Ads Library
 * Uses the managed Apify actor: apify/facebook-ads-scraper
 * Docs: https://apify.com/apify/facebook-ads-scraper
 *
 * Use this when:
 *  - Puppeteer is blocked by Meta's bot detection
 *  - You need high-volume, reliable scraping
 *  - You want proxy rotation out of the box
 */

const { ApifyClient } = require('apify-client');
const logger = require('../utils/logger');

class ApifyScraper {
  constructor() {
    this.client = new ApifyClient({ token: process.env.APIFY_API_TOKEN });
    this.actorId = process.env.APIFY_ACTOR_ID || 'apify/facebook-ads-scraper';
  }

  /**
   * Search Meta Ads Library via Apify actor
   * @param {string} query - Page name or keyword
   * @param {'page'|'keyword'} type
   * @param {object} opts
   */
  async search(query, type = 'keyword', opts = {}) {
    if (!process.env.APIFY_API_TOKEN) {
      throw new Error('APIFY_API_TOKEN is not set in environment variables');
    }

    logger.info(`[Apify] Starting actor run for ${type}: "${query}"`);

    const input = this._buildActorInput(query, type, opts);

    const run = await this.client.actor(this.actorId).call(input, {
      waitSecs: 300, // 5 min max wait
    });

    logger.info(`[Apify] Actor run finished: ${run.id} (status: ${run.status})`);

    if (run.status !== 'SUCCEEDED') {
      throw new Error(`Apify actor run failed with status: ${run.status}`);
    }

    const { items } = await this.client.dataset(run.defaultDatasetId).listItems();
    logger.info(`[Apify] Retrieved ${items.length} ads from dataset`);

    return this._normalizeApifyOutput(items);
  }

  _buildActorInput(query, type, opts) {
    const base = {
      activeStatus: 'ACTIVE',
      adType: 'ALL',
      country: opts.country || 'US',
      maxItems: parseInt(process.env.MAX_ADS_PER_PAGE) || 50,
      proxyConfiguration: { useApifyProxy: true },
    };

    if (type === 'page') {
      return { ...base, searchPageId: query };
    }
    return { ...base, searchTerms: [query] };
  }

  _normalizeApifyOutput(items) {
    return items.map((item) => ({
      id: item.id || '',
      page_name: item.pageName || item.page_name || '',
      ad_creative_bodies: [item.body || item.adText || item.primaryText || ''],
      ad_creative_link_titles: [item.title || item.headline || ''],
      ad_creative_link_captions: [item.caption || item.cta || ''],
      ad_snapshot_url: item.snapshotUrl || item.imageUrl || item.videoUrl || '',
      ad_delivery_start_time: item.startDate || item.deliveryStartDate || '',
      publisher_platforms: item.platforms || ['Facebook'],
      ad_active_status: item.status || 'ACTIVE',
    }));
  }
}

module.exports = ApifyScraper;
