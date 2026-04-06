/**
 * Manual integration test runner
 * Run: node src/test.js
 *
 * Tests each layer in isolation:
 *  1. Data processor
 *  2. Deduplicator
 *  3. Google Sheets (if configured)
 *  4. Scraper factory (dry run)
 */

require('dotenv').config();
const { processAds, enrichWithPageTotals } = require('./services/dataProcessor');
const { deduplicateAds, mergeWithExisting } = require('./utils/deduplicator');
const logger = require('./utils/logger');

const MOCK_ADS = [
  {
    page_name: 'Nike',
    ad_creative_bodies: ['Just do it. Shop the latest collection.'],
    ad_creative_link_titles: ['Nike Air Max 2024'],
    ad_creative_link_captions: ['Shop Now'],
    ad_snapshot_url: 'https://example.com/img1.jpg',
    ad_delivery_start_time: '2024-01-15T00:00:00+0000',
    publisher_platforms: ['facebook', 'instagram'],
    ad_active_status: 'ACTIVE',
    id: 'ad_001',
  },
  {
    page_name: 'Adidas',
    ad_creative_bodies: ['Impossible is Nothing. New arrivals.'],
    ad_creative_link_titles: ['Adidas Ultraboost'],
    ad_creative_link_captions: ['Buy Now'],
    ad_snapshot_url: 'https://example.com/img2.jpg',
    ad_delivery_start_time: '2024-02-10T00:00:00+0000',
    publisher_platforms: ['facebook'],
    ad_active_status: 'ACTIVE',
    id: 'ad_002',
  },
  // Duplicate of first
  {
    page_name: 'Nike',
    ad_creative_bodies: ['Just do it. Shop the latest collection.'],
    ad_creative_link_titles: ['Nike Air Max 2024'],
    ad_creative_link_captions: ['Shop Now'],
    ad_snapshot_url: 'https://example.com/img1_copy.jpg',
    ad_delivery_start_time: '2024-01-15T00:00:00+0000',
    publisher_platforms: ['facebook', 'instagram'],
    ad_active_status: 'ACTIVE',
    id: 'ad_003',
  },
];

async function runTests() {
  console.log('\n════════════════════════════════════════');
  console.log('  Meta Ads Researcher — Integration Tests');
  console.log('════════════════════════════════════════\n');

  let passed = 0;
  let failed = 0;

  function test(name, fn) {
    try {
      fn();
      console.log(`  ✓ ${name}`);
      passed++;
    } catch (err) {
      console.log(`  ✗ ${name}: ${err.message}`);
      failed++;
    }
  }

  // ─── Test 1: Data Processor ───────────────────────────
  console.log('1. Data Processor');
  const processed = processAds(MOCK_ADS);

  test('processes correct number of ads', () => {
    if (processed.length !== 3) throw new Error(`Expected 3, got ${processed.length}`);
  });

  test('normalizes platform to string', () => {
    const p = processed[0].platform;
    if (typeof p !== 'string') throw new Error(`Expected string, got ${typeof p}`);
    if (!p.includes('Facebook')) throw new Error(`Expected Facebook in platform`);
  });

  test('normalizes date to YYYY-MM-DD', () => {
    if (processed[0].startDate !== '2024-01-15')
      throw new Error(`Expected 2024-01-15, got ${processed[0].startDate}`);
  });

  test('extracts page name', () => {
    if (processed[0].pageName !== 'Nike') throw new Error(`Expected Nike`);
  });

  // ─── Test 2: Enrichment ───────────────────────────────
  console.log('\n2. Page Totals Enrichment');
  const enriched = enrichWithPageTotals(processed);

  test('Nike gets total 2 (appears twice)', () => {
    const nikeAd = enriched.find((a) => a.pageName === 'Nike');
    if (nikeAd.totalAdsCount !== 2) throw new Error(`Expected 2, got ${nikeAd.totalAdsCount}`);
  });

  test('Adidas gets total 1', () => {
    const adidasAd = enriched.find((a) => a.pageName === 'Adidas');
    if (adidasAd.totalAdsCount !== 1) throw new Error(`Expected 1, got ${adidasAd.totalAdsCount}`);
  });

  // ─── Test 3: Deduplication ────────────────────────────
  console.log('\n3. Deduplication');
  const { unique, duplicatesRemoved } = deduplicateAds(enriched);

  test('removes 1 duplicate', () => {
    if (duplicatesRemoved !== 1) throw new Error(`Expected 1, got ${duplicatesRemoved}`);
  });

  test('keeps 2 unique ads', () => {
    if (unique.length !== 2) throw new Error(`Expected 2, got ${unique.length}`);
  });

  // ─── Test 4: Merge with existing ──────────────────────
  console.log('\n4. Merge with Existing');
  const existing = [
    {
      pageName: 'Nike',
      adCopy: 'just do it. shop the latest collection.',
      headline: 'nike air max 2024',
      startDate: '2024-01-15',
    },
  ];

  const { merged, newCount } = mergeWithExisting(existing, unique);

  test('only inserts 1 new ad (Adidas)', () => {
    if (newCount !== 1) throw new Error(`Expected 1, got ${newCount}`);
  });

  test('merged total is 2', () => {
    if (merged.length !== 2) throw new Error(`Expected 2, got ${merged.length}`);
  });

  // ─── Test 5: Empty input ──────────────────────────────
  console.log('\n5. Edge Cases');
  test('handles empty array gracefully', () => {
    const result = processAds([]);
    if (!Array.isArray(result)) throw new Error('Expected array');
  });

  test('handles missing fields gracefully', () => {
    const result = processAds([{}]);
    if (result[0].pageName !== '') throw new Error('Expected empty string');
  });

  // ─── Summary ──────────────────────────────────────────
  console.log('\n════════════════════════════════════════');
  console.log(`  Results: ${passed} passed, ${failed} failed`);
  console.log('════════════════════════════════════════\n');

  if (failed > 0) process.exit(1);
}

runTests().catch((err) => {
  console.error('Test runner error:', err);
  process.exit(1);
});
