# Meta Ads MCP Server

Connect **all your Meta Ad accounts** to Claude via the Model Context Protocol (MCP).

Once configured, Claude can list accounts, manage campaigns/ad sets/ads, pull performance insights, manage audiences, and more — all through natural language.

---

## What Claude can do

| Category | Tools |
|---|---|
| **Accounts** | List all ad accounts, get account details, spending summary |
| **Campaigns** | List, create, update, delete campaigns |
| **Ad Sets** | List, create, update, delete ad sets with targeting |
| **Ads & Creatives** | List, create, update, delete ads and ad creatives |
| **Insights** | Get metrics (impressions, clicks, spend, CPC, CTR, ROAS) at any level with breakdowns |
| **Audiences** | List custom audiences, search interests, estimate reach |
| **Pages & Pixels** | List Facebook Pages, Pixels, Business accounts |

---

## Step-by-Step Setup

### Step 1 — Create a Meta Developer App

1. Go to [developers.facebook.com](https://developers.facebook.com/) and log in.
2. Click **My Apps → Create App**.
3. Choose **"Other"** → **"Business"** as the app type.
4. Give your app a name (e.g. `Claude Meta Ads`) and click **Create App**.
5. From the app dashboard, note down:
   - **App ID** (`META_APP_ID`)
   - **App Secret** → Settings → Basic → Show (`META_APP_SECRET`)

---

### Step 2 — Get a User Access Token

You need a token with **`ads_management`** and **`ads_read`** permissions.

#### Option A — Graph API Explorer (quickest for testing)

1. Open [developers.facebook.com/tools/explorer](https://developers.facebook.com/tools/explorer/).
2. Select your app in the top-right dropdown.
3. Click **"Generate Access Token"** → grant the permissions:
   - `ads_management`
   - `ads_read`
   - `pages_show_list` (to list your Facebook Pages)
   - `business_management` (for Business Manager access)
4. Copy the short-lived token.

#### Option B — Exchange for a Long-Lived Token (60-day expiry — recommended)

```bash
curl "https://graph.facebook.com/oauth/access_token\
?grant_type=fb_exchange_token\
&client_id=YOUR_APP_ID\
&client_secret=YOUR_APP_SECRET\
&fb_exchange_token=SHORT_LIVED_TOKEN"
```

Copy the `access_token` from the response.

#### Option C — System User Token (never expires — best for production)

1. In [Business Manager](https://business.facebook.com/) → **Settings → Users → System Users**.
2. Create a System User with **Admin** or **Employee** role.
3. Click **Generate New Token** → select your app → grant `ads_management` and `ads_read`.
4. Copy the token (store it safely — it's shown only once).

---

### Step 3 — Find Your Ad Account ID(s)

1. Go to [business.facebook.com/adsmanager](https://business.facebook.com/adsmanager).
2. Your Ad Account ID is shown in the URL or in **Business Settings → Ad Accounts**.
3. It looks like `act_123456789012345`.

If you manage multiple accounts, you can omit the default and always pass `ad_account_id` per tool call.

---

### Step 4 — Install the MCP Server

```bash
# Clone or navigate to this directory
cd mcp-meta-ads

# Install dependencies
npm install

# Build
npm run build
```

---

### Step 5 — Configure Environment Variables

```bash
cp .env.example .env
```

Edit `.env`:

```env
META_APP_ID=your_app_id
META_APP_SECRET=your_app_secret
META_ACCESS_TOKEN=your_long_lived_token
META_DEFAULT_AD_ACCOUNT_ID=act_your_account_id   # optional but recommended
META_API_VERSION=v21.0
```

---

### Step 6 — Register with Claude Code (CLI)

Add the server to your Claude Code MCP config.

**For Claude Code CLI** (`~/.claude/settings.json`):

```json
{
  "mcpServers": {
    "meta-ads": {
      "command": "node",
      "args": ["/absolute/path/to/mcp-meta-ads/dist/index.js"],
      "env": {
        "META_ACCESS_TOKEN": "your_token_here",
        "META_APP_ID": "your_app_id",
        "META_APP_SECRET": "your_app_secret",
        "META_DEFAULT_AD_ACCOUNT_ID": "act_your_account_id",
        "META_API_VERSION": "v21.0"
      }
    }
  }
}
```

Or use the CLI shortcut:

```bash
claude mcp add meta-ads node /absolute/path/to/mcp-meta-ads/dist/index.js \
  -e META_ACCESS_TOKEN=your_token \
  -e META_APP_ID=your_app_id \
  -e META_APP_SECRET=your_app_secret \
  -e META_DEFAULT_AD_ACCOUNT_ID=act_your_account_id
```

**For Claude Desktop** (`~/Library/Application Support/Claude/claude_desktop_config.json` on Mac):

```json
{
  "mcpServers": {
    "meta-ads": {
      "command": "node",
      "args": ["/absolute/path/to/mcp-meta-ads/dist/index.js"],
      "env": {
        "META_ACCESS_TOKEN": "your_token_here",
        "META_DEFAULT_AD_ACCOUNT_ID": "act_your_account_id"
      }
    }
  }
}
```

Then restart Claude Desktop.

---

### Step 7 — Multiple Ad Accounts

You don't need to do anything special to use **multiple accounts**. Each tool accepts an `ad_account_id` parameter. Just pass the account you want:

```
Claude, list campaigns for ad_account_id act_111111111
Claude, get insights for ad_account_id act_222222222 for the last 30 days
```

You can also call `list_ad_accounts` first to see every account the token can access.

---

## Example Conversations with Claude

```
"Show me all my Meta ad accounts"

"List all active campaigns for my default account"

"Get spend and CTR for last 7 days broken down by country"

"Create a new OUTCOME_TRAFFIC campaign called 'Summer Sale' with a $50/day budget, paused"

"Pause all campaigns that have a CTR below 1% this month"

"What's my total spend this month vs last month?"

"List all custom audiences and their sizes"

"Search for fitness-related interests I can use for targeting"

"Create an ad set targeting US women aged 25-45 interested in yoga"
```

---

## Permissions Reference

| Permission | Required for |
|---|---|
| `ads_read` | Reading campaigns, ad sets, ads, insights |
| `ads_management` | Creating/updating/deleting campaigns, ad sets, ads |
| `pages_show_list` | Listing your Facebook Pages |
| `business_management` | Accessing Business Manager accounts |
| `instagram_basic` | Accessing linked Instagram accounts |

---

## Token Refresh

Long-lived tokens last **60 days**. To avoid expiry:

1. Re-run the exchange curl command from Step 2B before expiry.
2. Or use a System User token (never expires) for production.

---

## Troubleshooting

| Error | Fix |
|---|---|
| `META_ACCESS_TOKEN is required` | Check your `.env` or MCP config `env` block |
| `No ad_account_id provided` | Set `META_DEFAULT_AD_ACCOUNT_ID` or pass it per call |
| `Meta API error 190: Invalid OAuth Token` | Token expired — generate a new one |
| `Meta API error 200: Permission error` | Grant `ads_management` and `ads_read` to your token |
| `Meta API error 100: Invalid parameter` | Check field names and values in the tool call |

---

## Available Tools (28 total)

### Account Tools
- `list_ad_accounts` — All accounts the token can access
- `get_ad_account` — Single account details
- `get_account_spending_summary` — Quick spend/balance view

### Campaign Tools
- `list_campaigns` — List with status filters
- `get_campaign` — Single campaign details
- `create_campaign` — Create with objective, budget, bid strategy
- `update_campaign` — Name, status, budget changes
- `delete_campaign` — Archive a campaign

### Ad Set Tools
- `list_adsets` — By campaign or account
- `get_adset` — Single ad set details
- `create_adset` — With targeting, budget, optimization goal
- `update_adset` — Status, budget, targeting changes
- `delete_adset` — Archive an ad set

### Ad & Creative Tools
- `list_ads` — By ad set, campaign, or account
- `get_ad` — Single ad details
- `create_ad` — Link ad to creative
- `update_ad` — Status/name changes
- `delete_ad` — Archive an ad
- `create_ad_creative` — Image/link creative with CTA
- `list_ad_creatives` — All creatives for account

### Insights Tools
- `get_insights` — Flexible metrics at any level
- `get_campaign_insights` — Campaign-level with breakdown
- `get_account_insights_summary` — Account totals
- `get_insights_by_breakdown` — Age, gender, country, placement, device
- `get_daily_spend` — Day-by-day trend data

### Audience Tools
- `list_custom_audiences` — Custom audiences list
- `get_saved_audiences` — Saved interest-based audiences
- `search_interests` — Interest keyword search
- `get_reach_estimate` — Audience size estimate
- `create_custom_audience` — New custom audience

### Page & Utility Tools
- `list_pages` — Facebook Pages for ad running
- `list_pixel_ids` — Pixels for conversion tracking
- `get_business_info` — Business Manager accounts
- `check_token_info` — Validate token identity
