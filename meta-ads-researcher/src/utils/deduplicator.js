/**
 * Deduplication utility for Meta Ads data
 * Uses composite key: pageName + adCopy + headline + startDate
 */

function buildCompositeKey(ad) {
  const pageName = (ad.pageName || '').toLowerCase().trim();
  const adCopy = (ad.adCopy || '').substring(0, 100).toLowerCase().trim();
  const headline = (ad.headline || '').toLowerCase().trim();
  const startDate = (ad.startDate || '').trim();
  return `${pageName}|${adCopy}|${headline}|${startDate}`;
}

/**
 * Remove duplicate ads from an array
 * @param {Array} ads - Raw array of ad objects
 * @returns {{ unique: Array, duplicatesRemoved: number }}
 */
function deduplicateAds(ads) {
  const seen = new Set();
  const unique = [];
  let duplicatesRemoved = 0;

  for (const ad of ads) {
    const key = buildCompositeKey(ad);
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(ad);
    } else {
      duplicatesRemoved++;
    }
  }

  return { unique, duplicatesRemoved };
}

/**
 * Merge new ads with existing ads (e.g., from Google Sheets)
 * @param {Array} existingAds - Ads already stored
 * @param {Array} newAds - Newly scraped ads
 * @returns {{ merged: Array, newCount: number }}
 */
function mergeWithExisting(existingAds, newAds) {
  const existingKeys = new Set(existingAds.map(buildCompositeKey));
  const fresh = newAds.filter((ad) => !existingKeys.has(buildCompositeKey(ad)));
  return {
    merged: [...existingAds, ...fresh],
    newCount: fresh.length,
  };
}

module.exports = { deduplicateAds, mergeWithExisting };
