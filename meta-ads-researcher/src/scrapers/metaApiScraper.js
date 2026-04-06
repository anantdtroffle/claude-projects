/**
 * Meta Ads Library API Scraper
 * Official API: https://www.facebook.com/ads/library/api/
 * Docs: https://developers.facebook.com/docs/marketing-api/reference/ads_archive
 */

const axios = require('axios');
const logger = require('../utils/logger');

const META_ADS_BASE_URL = 'https://graph.facebook.com/v18.0/ads_archive';
const DEFAULT_FIELDS = [
  'id',
  'page_name',
  'ad_creative_bodies',
  'ad_creative_link_titles',
  'ad_creative_link_captions',
  'ad_creative_images',
  'ad_creative_videos',
  'ad_snapshot_url',
  'ad_delivery_start_time',
  'publisher_platforms',
  'ad_active_status',
].join(',');

class MetaApiScraper {
  constructor() {
    this.accessToken = process.env.META_ACCESS_TOKEN;
    this.maxAdsPerPage = parseInt(process.env.MAX_ADS_PER_PAGE) || 50;
  }

  /**
   * Search ads by page name
   * @param {string} pageName
   * @param {object} opts
   */
  async searchByPage(pageName, opts = {}) {
    logger.info(`[MetaAPI] Searching ads for page: "${pageName}"`);
    return this._fetchAds({
      search_page_ids: pageName,
      ad_active_status: opts.status || 'ACTIVE',
      ad_reached_countries: opts.countries || ['US'],
    });
  }

  /**
   * Search ads by keyword
   * @param {string} keyword
   * @param {object} opts
   */
  async searchByKeyword(keyword, opts = {}) {
    logger.info(`[MetaAPI] Searching ads for keyword: "${keyword}"`);
    return this._fetchAds({
      search_terms: keyword,
      ad_active_status: opts.status || 'ACTIVE',
      ad_reached_countries: opts.countries || ['US'],
      ad_type: opts.adType || 'ALL',
    });
  }

  /**
   * Internal paginated fetch
   */
  async _fetchAds(params, jobId) {
    if (!this.accessToken) {
      throw new Error('META_ACCESS_TOKEN is not set in environment variables');
    }

    const allAds = [];
    let cursor = null;
    let page = 1;

    do {
      try {
        const queryParams = {
          access_token: this.accessToken,
          fields: DEFAULT_FIELDS,
          limit: this.maxAdsPerPage,
          ...params,
        };

        if (cursor) queryParams.after = cursor;

        logger.debug(`[MetaAPI] Fetching page ${page}...`, { jobId });

        const response = await axios.get(META_ADS_BASE_URL, {
          params: queryParams,
          timeout: parseInt(process.env.SCRAPER_TIMEOUT) || 30000,
        });

        const { data, paging } = response.data;

        if (!data || data.length === 0) {
          logger.info(`[MetaAPI] No more ads found at page ${page}`);
          break;
        }

        allAds.push(...data);
        logger.info(`[MetaAPI] Page ${page}: fetched ${data.length} ads (total: ${allAds.length})`);

        cursor = paging?.cursors?.after || null;
        const hasNext = paging?.next;
        page++;

        if (!hasNext) break;

        // Polite delay between pages
        await sleep(1000);
      } catch (err) {
        if (err.response?.data?.error) {
          const apiErr = err.response.data.error;
          logger.error(`[MetaAPI] API error: ${apiErr.message} (code: ${apiErr.code})`);
          throw new Error(`Meta API error: ${apiErr.message}`);
        }
        throw err;
      }
    } while (cursor);

    logger.info(`[MetaAPI] Total ads fetched: ${allAds.length}`);
    return allAds;
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

module.exports = MetaApiScraper;
