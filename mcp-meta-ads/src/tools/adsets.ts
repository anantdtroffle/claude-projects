import type { MetaClient } from "../meta-client.js";

const ADSET_FIELDS =
  "id,name,status,campaign_id,daily_budget,lifetime_budget,budget_remaining,bid_amount,bid_strategy,billing_event,optimization_goal,targeting,start_time,end_time,created_time,updated_time,pacing_type,destination_type";

export const adsetTools = [
  {
    name: "list_adsets",
    description: "List ad sets for a campaign or ad account.",
    inputSchema: {
      type: "object" as const,
      properties: {
        campaign_id: {
          type: "string",
          description: "Filter by campaign ID. Omit to list all ad sets for the account.",
        },
        ad_account_id: { type: "string", description: "Ad account ID (used when no campaign_id)" },
        status: {
          type: "array",
          items: { type: "string", enum: ["ACTIVE", "PAUSED", "DELETED", "ARCHIVED"] },
          description: "Filter by status",
        },
        limit: { type: "number", description: "Max results (default 25)" },
      },
    },
    async run(
      client: MetaClient,
      args: { campaign_id?: string; ad_account_id?: string; status?: string[]; limit?: number }
    ) {
      const params: Record<string, unknown> = {
        fields: ADSET_FIELDS,
        limit: args.limit ?? 25,
      };
      if (args.status?.length) params.effective_status = JSON.stringify(args.status);

      if (args.campaign_id) {
        return client.get(`/${args.campaign_id}/adsets`, params);
      }
      const accountId = client.resolveAccountId(args.ad_account_id);
      return client.get(`/${accountId}/adsets`, params);
    },
  },

  {
    name: "get_adset",
    description: "Get full details of a specific ad set.",
    inputSchema: {
      type: "object" as const,
      required: ["adset_id"],
      properties: {
        adset_id: { type: "string", description: "The ad set ID" },
      },
    },
    async run(client: MetaClient, args: { adset_id: string }) {
      return client.get(`/${args.adset_id}`, { fields: ADSET_FIELDS });
    },
  },

  {
    name: "create_adset",
    description:
      "Create a new ad set within a campaign. An ad set controls budget, schedule, audience targeting, and placement.",
    inputSchema: {
      type: "object" as const,
      required: ["campaign_id", "name", "billing_event", "optimization_goal", "targeting"],
      properties: {
        ad_account_id: { type: "string", description: "Ad account ID (optional if default is set)" },
        campaign_id: { type: "string", description: "Parent campaign ID" },
        name: { type: "string", description: "Ad set name" },
        status: { type: "string", enum: ["ACTIVE", "PAUSED"], description: "Initial status (default PAUSED)" },
        daily_budget: { type: "number", description: "Daily budget in minor currency units" },
        lifetime_budget: { type: "number", description: "Lifetime budget in minor currency units" },
        billing_event: {
          type: "string",
          enum: ["IMPRESSIONS", "LINK_CLICKS", "POST_ENGAGEMENT", "PAGE_LIKES", "APP_INSTALLS", "VIDEO_VIEWS"],
          description: "What you pay for",
        },
        optimization_goal: {
          type: "string",
          enum: [
            "REACH", "IMPRESSIONS", "LINK_CLICKS", "LANDING_PAGE_VIEWS",
            "POST_ENGAGEMENT", "PAGE_LIKES", "LEAD_GENERATION", "CONVERSIONS",
            "APP_INSTALLS", "VIDEO_VIEWS", "THRUPLAY",
          ],
          description: "What Meta optimises delivery for",
        },
        bid_amount: { type: "number", description: "Max bid in minor currency units (for manual bidding)" },
        start_time: { type: "string", description: "ISO 8601 start datetime" },
        end_time: { type: "string", description: "ISO 8601 end datetime" },
        targeting: {
          type: "object",
          description:
            "Targeting spec object. Example: { geo_locations: { countries: ['US'] }, age_min: 18, age_max: 65 }",
        },
      },
    },
    async run(
      client: MetaClient,
      args: {
        ad_account_id?: string;
        campaign_id: string;
        name: string;
        status?: string;
        daily_budget?: number;
        lifetime_budget?: number;
        billing_event: string;
        optimization_goal: string;
        bid_amount?: number;
        start_time?: string;
        end_time?: string;
        targeting: Record<string, unknown>;
      }
    ) {
      const accountId = client.resolveAccountId(args.ad_account_id);
      const body: Record<string, unknown> = {
        campaign_id: args.campaign_id,
        name: args.name,
        status: args.status ?? "PAUSED",
        billing_event: args.billing_event,
        optimization_goal: args.optimization_goal,
        targeting: JSON.stringify(args.targeting),
      };
      if (args.daily_budget != null) body.daily_budget = args.daily_budget;
      if (args.lifetime_budget != null) body.lifetime_budget = args.lifetime_budget;
      if (args.bid_amount != null) body.bid_amount = args.bid_amount;
      if (args.start_time) body.start_time = args.start_time;
      if (args.end_time) body.end_time = args.end_time;
      return client.post(`/${accountId}/adsets`, body);
    },
  },

  {
    name: "update_adset",
    description: "Update an ad set's name, status, budget, schedule, or targeting.",
    inputSchema: {
      type: "object" as const,
      required: ["adset_id"],
      properties: {
        adset_id: { type: "string" },
        name: { type: "string" },
        status: { type: "string", enum: ["ACTIVE", "PAUSED", "DELETED", "ARCHIVED"] },
        daily_budget: { type: "number" },
        lifetime_budget: { type: "number" },
        bid_amount: { type: "number" },
        end_time: { type: "string" },
        targeting: { type: "object" },
      },
    },
    async run(
      client: MetaClient,
      args: {
        adset_id: string;
        name?: string;
        status?: string;
        daily_budget?: number;
        lifetime_budget?: number;
        bid_amount?: number;
        end_time?: string;
        targeting?: Record<string, unknown>;
      }
    ) {
      const { adset_id, ...updates } = args;
      const body: Record<string, unknown> = {};
      if (updates.name) body.name = updates.name;
      if (updates.status) body.status = updates.status;
      if (updates.daily_budget != null) body.daily_budget = updates.daily_budget;
      if (updates.lifetime_budget != null) body.lifetime_budget = updates.lifetime_budget;
      if (updates.bid_amount != null) body.bid_amount = updates.bid_amount;
      if (updates.end_time) body.end_time = updates.end_time;
      if (updates.targeting) body.targeting = JSON.stringify(updates.targeting);
      return client.post(`/${adset_id}`, body);
    },
  },

  {
    name: "delete_adset",
    description: "Delete an ad set by ID.",
    inputSchema: {
      type: "object" as const,
      required: ["adset_id"],
      properties: {
        adset_id: { type: "string", description: "Ad set ID to delete" },
      },
    },
    async run(client: MetaClient, args: { adset_id: string }) {
      return client.delete(`/${args.adset_id}`);
    },
  },
];
