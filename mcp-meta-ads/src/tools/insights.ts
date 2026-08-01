import type { MetaClient } from "../meta-client.js";

const DEFAULT_METRICS =
  "impressions,clicks,spend,reach,cpm,cpc,ctr,cpp,frequency,unique_clicks,unique_ctr,actions,action_values,cost_per_action_type,video_p25_watched_actions,video_p50_watched_actions,video_p75_watched_actions,video_p100_watched_actions";

type InsightsLevel = "account" | "campaign" | "adset" | "ad";
type DatePreset =
  | "today"
  | "yesterday"
  | "this_week_mon_today"
  | "last_week_mon_sun"
  | "last_7d"
  | "last_14d"
  | "last_30d"
  | "last_90d"
  | "this_month"
  | "last_month"
  | "this_year";

export const insightTools = [
  {
    name: "get_insights",
    description:
      "Fetch performance metrics (impressions, clicks, spend, CPC, CTR, ROAS, conversions etc.) for an account, campaign, ad set, or ad. Use date_preset for common date ranges or time_range for custom.",
    inputSchema: {
      type: "object" as const,
      properties: {
        object_id: {
          type: "string",
          description:
            "The entity ID to pull insights for: ad account (act_xxx), campaign ID, adset ID, or ad ID. Omit to use the default ad account.",
        },
        level: {
          type: "string",
          enum: ["account", "campaign", "adset", "ad"],
          description: "Aggregation level. Default: matches object type.",
        },
        date_preset: {
          type: "string",
          enum: [
            "today", "yesterday", "this_week_mon_today", "last_week_mon_sun",
            "last_7d", "last_14d", "last_30d", "last_90d", "this_month",
            "last_month", "this_year",
          ],
          description: "Predefined date range. Default: last_30d",
        },
        time_range: {
          type: "object",
          description: "Custom date range: { since: 'YYYY-MM-DD', until: 'YYYY-MM-DD' }",
          properties: {
            since: { type: "string" },
            until: { type: "string" },
          },
        },
        time_increment: {
          type: "number",
          description: "Break down by day (1) or month (monthly). Omit for totals.",
        },
        fields: {
          type: "string",
          description: "Comma-separated insight fields. Defaults to all key metrics.",
        },
        limit: { type: "number", description: "Max rows (default 25)" },
      },
    },
    async run(
      client: MetaClient,
      args: {
        object_id?: string;
        level?: InsightsLevel;
        date_preset?: DatePreset;
        time_range?: { since: string; until: string };
        time_increment?: number;
        fields?: string;
        limit?: number;
      }
    ) {
      const id = args.object_id ?? client.resolveAccountId();
      const params: Record<string, unknown> = {
        fields: args.fields ?? DEFAULT_METRICS,
        limit: args.limit ?? 25,
        date_preset: args.date_preset ?? "last_30d",
      };
      if (args.level) params.level = args.level;
      if (args.time_range) {
        delete params.date_preset;
        params.time_range = JSON.stringify(args.time_range);
      }
      if (args.time_increment != null) params.time_increment = args.time_increment;
      return client.get(`/${id}/insights`, params);
    },
  },

  {
    name: "get_campaign_insights",
    description: "Quick shortcut: get performance metrics for a specific campaign.",
    inputSchema: {
      type: "object" as const,
      required: ["campaign_id"],
      properties: {
        campaign_id: { type: "string" },
        date_preset: {
          type: "string",
          enum: [
            "today", "yesterday", "last_7d", "last_14d", "last_30d",
            "last_90d", "this_month", "last_month", "this_year",
          ],
          description: "Date range (default last_30d)",
        },
        breakdown: {
          type: "string",
          enum: ["age", "gender", "country", "region", "placement", "device_platform", "publisher_platform"],
          description: "Optional breakdown dimension",
        },
      },
    },
    async run(
      client: MetaClient,
      args: { campaign_id: string; date_preset?: string; breakdown?: string }
    ) {
      const params: Record<string, unknown> = {
        fields: DEFAULT_METRICS,
        date_preset: args.date_preset ?? "last_30d",
      };
      if (args.breakdown) params.breakdowns = args.breakdown;
      return client.get(`/${args.campaign_id}/insights`, params);
    },
  },

  {
    name: "get_account_insights_summary",
    description:
      "Get a top-level summary of account performance: total spend, impressions, clicks, CTR, and CPC over a date range.",
    inputSchema: {
      type: "object" as const,
      properties: {
        ad_account_id: { type: "string", description: "Ad account ID (optional if default is set)" },
        date_preset: {
          type: "string",
          enum: [
            "today", "yesterday", "last_7d", "last_14d", "last_30d",
            "last_90d", "this_month", "last_month", "this_year",
          ],
          description: "Date range (default last_30d)",
        },
      },
    },
    async run(client: MetaClient, args: { ad_account_id?: string; date_preset?: string }) {
      const accountId = client.resolveAccountId(args.ad_account_id);
      return client.get(`/${accountId}/insights`, {
        fields: "impressions,clicks,spend,reach,cpm,cpc,ctr,actions,cost_per_action_type",
        date_preset: args.date_preset ?? "last_30d",
        level: "account",
      });
    },
  },

  {
    name: "get_insights_by_breakdown",
    description:
      "Get insights broken down by a dimension such as age, gender, country, placement, or device.",
    inputSchema: {
      type: "object" as const,
      required: ["breakdown"],
      properties: {
        object_id: {
          type: "string",
          description: "Account, campaign, adset, or ad ID. Omit for default account.",
        },
        breakdown: {
          type: "string",
          enum: ["age", "gender", "country", "region", "placement", "device_platform", "publisher_platform", "impression_device"],
          description: "Dimension to break down by",
        },
        date_preset: {
          type: "string",
          enum: [
            "today", "yesterday", "last_7d", "last_14d", "last_30d",
            "last_90d", "this_month", "last_month",
          ],
          description: "Date range (default last_30d)",
        },
        limit: { type: "number", description: "Max rows (default 50)" },
      },
    },
    async run(
      client: MetaClient,
      args: { object_id?: string; breakdown: string; date_preset?: string; limit?: number }
    ) {
      const id = args.object_id ?? client.resolveAccountId();
      return client.get(`/${id}/insights`, {
        fields: "impressions,clicks,spend,ctr,cpc,reach",
        breakdowns: args.breakdown,
        date_preset: args.date_preset ?? "last_30d",
        limit: args.limit ?? 50,
      });
    },
  },

  {
    name: "get_daily_spend",
    description: "Get day-by-day spend and performance breakdown for an account or campaign.",
    inputSchema: {
      type: "object" as const,
      properties: {
        object_id: {
          type: "string",
          description: "Account or campaign ID. Omit for default account.",
        },
        since: { type: "string", description: "Start date (YYYY-MM-DD)" },
        until: { type: "string", description: "End date (YYYY-MM-DD)" },
      },
    },
    async run(client: MetaClient, args: { object_id?: string; since?: string; until?: string }) {
      const id = args.object_id ?? client.resolveAccountId();
      const params: Record<string, unknown> = {
        fields: "spend,impressions,clicks,reach,ctr,cpc",
        time_increment: 1,
      };
      if (args.since && args.until) {
        params.time_range = JSON.stringify({ since: args.since, until: args.until });
      } else {
        params.date_preset = "last_30d";
      }
      return client.get(`/${id}/insights`, params);
    },
  },
];
