const logger = require('../utils/logger');

/**
 * Normalize a raw ad object to the standard schema
 */
function normalizeAd(raw) {
  return {
    pageName: clean(raw.page_name || raw.pageName || raw.advertiser || ''),
    adCopy: clean(raw.ad_creative_bodies?.[0] || raw.adCopy || raw.body || raw.text || ''),
    headline: clean(raw.ad_creative_link_titles?.[0] || raw.headline || raw.title || ''),
    cta: clean(raw.ad_creative_link_captions?.[0] || raw.cta || raw.callToAction || ''),
    creativeUrl: extractCreativeUrl(raw),
    platform: normalizePlatform(raw.publisher_platforms || raw.platform || []),
    startDate: normalizeDate(raw.ad_delivery_start_time || raw.startDate || raw.start_date || ''),
    adId: raw.id || raw.adId || '',
    status: (raw.ad_active_status || raw.status || 'ACTIVE').toUpperCase(),
    totalAdsCount: raw.totalAdsCount || 1,
  };
}

function clean(str) {
  if (typeof str !== 'string') return String(str || '');
  return str.replace(/\s+/g, ' ').trim();
}

function extractCreativeUrl(raw) {
  if (raw.creativeUrl) return raw.creativeUrl;
  if (raw.ad_creative_images?.[0]?.url) return raw.ad_creative_images[0].url;
  if (raw.ad_creative_videos?.[0]?.video_hd_url) return raw.ad_creative_videos[0].video_hd_url;
  if (raw.ad_snapshot_url) return raw.ad_snapshot_url;
  return '';
}

function normalizePlatform(platforms) {
  if (typeof platforms === 'string') return platforms;
  if (Array.isArray(platforms)) {
    return platforms
      .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
      .join(', ');
  }
  return 'Facebook';
}

function normalizeDate(dateStr) {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toISOString().split('T')[0];
  } catch {
    return dateStr;
  }
}

/**
 * Process raw ads array into normalized, clean JSON
 * @param {Array} rawAds
 * @returns {Array}
 */
function processAds(rawAds) {
  if (!Array.isArray(rawAds) || rawAds.length === 0) {
    logger.warn('processAds received empty or invalid input');
    return [];
  }

  const processed = [];
  for (const raw of rawAds) {
    try {
      processed.push(normalizeAd(raw));
    } catch (err) {
      logger.error(`Failed to normalize ad: ${err.message}`, { raw });
    }
  }

  logger.info(`Processed ${processed.length}/${rawAds.length} ads successfully`);
  return processed;
}

/**
 * Enrich ads with aggregate totals per page
 * @param {Array} ads - Normalized ads
 * @returns {Array}
 */
function enrichWithPageTotals(ads) {
  const pageCounts = {};
  for (const ad of ads) {
    pageCounts[ad.pageName] = (pageCounts[ad.pageName] || 0) + 1;
  }
  return ads.map((ad) => ({
    ...ad,
    totalAdsCount: pageCounts[ad.pageName] || 1,
  }));
}

module.exports = { processAds, enrichWithPageTotals };
