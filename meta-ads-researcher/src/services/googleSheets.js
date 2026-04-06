/**
 * Google Sheets Integration
 * Uses Google Sheets API v4 with Service Account authentication
 *
 * Setup:
 *  1. https://console.cloud.google.com/ → Create project
 *  2. Enable Google Sheets API
 *  3. IAM & Admin → Service Accounts → Create → Download JSON key
 *  4. Share your Google Sheet with the service account email (Editor)
 *  5. Set GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_PRIVATE_KEY in .env
 */

const { google } = require('googleapis');
const logger = require('../utils/logger');

const SHEET_HEADERS = [
  'Page Name',
  'Ad Copy',
  'Headline',
  'CTA',
  'Creative Link',
  'Platform',
  'Start Date',
  'Total Ads Count',
  'Ad ID',
  'Status',
  'Scraped At',
];

class GoogleSheetsService {
  constructor() {
    this.spreadsheetId = process.env.GOOGLE_SPREADSHEET_ID;
    this.sheetName = process.env.GOOGLE_SHEET_NAME || 'Meta Ads Research';
    this.sheets = null;
  }

  async _getClient() {
    if (this.sheets) return this.sheets;

    if (!process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || !process.env.GOOGLE_PRIVATE_KEY) {
      throw new Error(
        'Google Sheets credentials not configured. Set GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_PRIVATE_KEY in .env'
      );
    }

    const auth = new google.auth.GoogleAuth({
      credentials: {
        client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
        private_key: process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      },
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });

    const authClient = await auth.getClient();
    this.sheets = google.sheets({ version: 'v4', auth: authClient });
    return this.sheets;
  }

  /**
   * Initialize sheet with headers if it doesn't exist
   */
  async ensureSheetExists() {
    const sheets = await this._getClient();

    try {
      // Try to read the sheet
      await sheets.spreadsheets.values.get({
        spreadsheetId: this.spreadsheetId,
        range: `${this.sheetName}!A1`,
      });
    } catch (err) {
      if (err.code === 400) {
        // Sheet doesn't exist, create it
        logger.info(`[Sheets] Creating sheet: ${this.sheetName}`);
        await sheets.spreadsheets.batchUpdate({
          spreadsheetId: this.spreadsheetId,
          requestBody: {
            requests: [
              {
                addSheet: {
                  properties: { title: this.sheetName },
                },
              },
            ],
          },
        });
      } else {
        throw err;
      }
    }

    // Check/write headers
    const headerRes = await sheets.spreadsheets.values.get({
      spreadsheetId: this.spreadsheetId,
      range: `${this.sheetName}!A1:Z1`,
    });

    const existingHeaders = headerRes.data.values?.[0] || [];
    if (existingHeaders.length === 0) {
      logger.info('[Sheets] Writing headers...');
      await sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range: `${this.sheetName}!A1`,
        valueInputOption: 'RAW',
        requestBody: { values: [SHEET_HEADERS] },
      });

      // Format header row: bold + freeze
      const sheetId = await this._getSheetId(sheets);
      await sheets.spreadsheets.batchUpdate({
        spreadsheetId: this.spreadsheetId,
        requestBody: {
          requests: [
            {
              repeatCell: {
                range: { sheetId, startRowIndex: 0, endRowIndex: 1 },
                cell: {
                  userEnteredFormat: {
                    backgroundColor: { red: 0.23, green: 0.47, blue: 0.85 },
                    textFormat: { bold: true, foregroundColor: { red: 1, green: 1, blue: 1 } },
                  },
                },
                fields: 'userEnteredFormat(backgroundColor,textFormat)',
              },
            },
            {
              updateSheetProperties: {
                properties: { sheetId, gridProperties: { frozenRowCount: 1 } },
                fields: 'gridProperties.frozenRowCount',
              },
            },
          ],
        },
      });
    }
  }

  /**
   * Get all existing rows (for deduplication)
   * @returns {Promise<Array>}
   */
  async getExistingRows() {
    const sheets = await this._getClient();
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: this.spreadsheetId,
      range: `${this.sheetName}!A2:Z`,
    });

    const rows = res.data.values || [];
    return rows.map((row) => ({
      pageName: row[0] || '',
      adCopy: row[1] || '',
      headline: row[2] || '',
      cta: row[3] || '',
      creativeUrl: row[4] || '',
      platform: row[5] || '',
      startDate: row[6] || '',
      totalAdsCount: row[7] || '',
      adId: row[8] || '',
      status: row[9] || '',
    }));
  }

  /**
   * Append ads to the sheet
   * @param {Array} ads - Normalized ad objects
   * @returns {Promise<{ rowsAdded: number }>}
   */
  async appendAds(ads) {
    if (!ads || ads.length === 0) {
      logger.warn('[Sheets] No ads to append');
      return { rowsAdded: 0 };
    }

    const sheets = await this._getClient();
    await this.ensureSheetExists();

    const now = new Date().toISOString();
    const rows = ads.map((ad) => [
      ad.pageName,
      ad.adCopy,
      ad.headline,
      ad.cta,
      ad.creativeUrl,
      ad.platform,
      ad.startDate,
      ad.totalAdsCount,
      ad.adId,
      ad.status,
      now,
    ]);

    const response = await sheets.spreadsheets.values.append({
      spreadsheetId: this.spreadsheetId,
      range: `${this.sheetName}!A:K`,
      valueInputOption: 'RAW',
      insertDataOption: 'INSERT_ROWS',
      requestBody: { values: rows },
    });

    const rowsAdded = response.data.updates?.updatedRows || rows.length;
    logger.info(`[Sheets] Appended ${rowsAdded} rows to "${this.sheetName}"`);
    return { rowsAdded };
  }

  async _getSheetId(sheets) {
    const meta = await sheets.spreadsheets.get({
      spreadsheetId: this.spreadsheetId,
    });
    const sheet = meta.data.sheets?.find((s) => s.properties.title === this.sheetName);
    return sheet?.properties?.sheetId || 0;
  }

  /**
   * Get sheet URL for display
   */
  getSheetUrl() {
    return `https://docs.google.com/spreadsheets/d/${this.spreadsheetId}`;
  }
}

module.exports = GoogleSheetsService;
