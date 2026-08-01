import type { MetaClient } from "../meta-client.js";

const CAMPAIGN_FIELDS =
  "id,name,status,objective,buying_type,daily_budget,lifetime_budget,budget_remaining,start_time,stop_time,created_time,updated_time,spend_cap,bid_strategy";

export const campaignTools = [
  {
    name: "list_campaigns",
    description:
      "List campaigns for a Meta Ad account. Filter by status (ACTIVE, PAUSED, DELETED, ARCHIVED).",
    inputSchema: {
      type: "object" as const,
      properties: {
        ad_account_id: { type: "string", description: "Ad account ID (optional if default is set)" },
        status: {
          type: "array",
          items: { type: "string", enum: ["ACTIVE", "PAUSED", "DELETED", "ARCHIVED"] },
          description: "Filter by status list. Omit to return all.",
        },
        limit: { type: "number", description: "Max results (default 25)" },
      },
    },
    async run(
      client: MetaClient,
      args: { ad_account_id?: string; status?: string[]; limit?: number }
    ) {
      const accountId = client.resolveAccountId(args.ad_account_id);
      const params: Record<string, unknown> = {
        fields: CAMPAIGN_FIELDS,
        limit: args.limit ?? 25,
      };
      if (args.status?.length) {
        params.effective_status = JSON.stringify(args.status);
      }
      return client.get(`/${accountId}/campaigns`, params);
    },
  },

  {
    name: "get_campaign",
    description: "Get full details of a specific campaign by its ID.",
    inputSchema: {
      type: "object" as const,
      required: ["campaign_id"],
      properties: {
        campaign_id: { type: "string", description: "The campaign ID" },
      },
    },
    async run(client: MetaClient, args: { campaign_id: string }) {
      return client.get(`/${args.campaign_id}`, { fields: CAMPAIGN_FIELDS });
    },
  },

  {
    name: "create_campaign",
    description:
      "Create a new Meta Ads campaign. Objective values: OUTCOME_AWARENESS, OUTCOME_TRAFFIC, OUTCOME_ENGAGEMENT, OUTCOME_LEADS, OUTCOME_APP_PROMOTION, OUTCOME_SALES.",
    inputSchema: {
      type: "object" as const,
      required: ["name", "objective"],
      properties: {
        ad_account_id: { type: "string", description: "Ad account ID (optional if default is set)" },
        name: { type: "string", description: "Campaign name" },
        objective: {
          type: "string",
          enum: [
            "OUTCOME_AWARENESS",
            "OUTCOME_TRAFFIC",
            "OUTCOME_ENGAGEMENT",
            "OUTCOME_LEADS",
            "OUTCOME_APP_PROMOTION",
            "OUTCOME_SALES",
          ],
          description: "Campaign objective",
        },
        status: {
          type: "string",
          enum: ["ACTIVE", "PAUSED"],
          description: "Initial status (default PAUSED — recommended to review before activating)",
        },
        daily_budget: {
          type: "number",
          description: "Daily budget in the account currency's minor unit (e.g. cents for USD). Mutually exclusive with lifetime_budget.",
        },
        lifetime_budget: {
          type: "number",
          description: "Lifetime budget in minor currency units. Requires stop_time. Mutually exclusive with daily_budget.",
        },
        stop_time: {
          type: "string",
          description: "ISO 8601 end date (required when using lifetime_budget)",
        },
        bid_strategy: {
          type: "string",
          enum: ["LOWEST_COST_WITHOUT_CAP", "LOWEST_COST_WITH_BID_CAP", "COST_CAP"],
          description: "Bid strategy (default LOWEST_COST_WITHOUT_CAP)",
        },
        spend_cap: {
          type: "number",
          description: "Maximum total spend cap in minor currency units",
        },
        special_ad_categories: {
          type: "array",
          items: { type: "string" },
          description: "Required for ads in special categories (HOUSING, EMPLOYMENT, CREDIT, ISSUES_ELECTIONS_POLITICS). Pass empty array [] if none.",
        },
      },
    },
    async run(
      client: MetaClient,
      args: {
        ad_account_id?: string;
        name: string;
        objective: string;
        status?: string;
        daily_budget?: number;
        lifetime_budget?: number;
        stop_time?: string;
        bid_strategy?: string;
        spend_cap?: number;
        special_ad_categories?: string[];
      }
    ) {
      const accountId = client.resolveAccountId(args.ad_account_id);
      const body: Record<string, unknown> = {
        name: args.name,
        objective: args.objective,
        status: args.status ?? "PAUSED",
        special_ad_categories: args.special_ad_categories ?? [],
      };
      if (args.daily_budget != null) body.daily_budget = args.daily_budget;
      if (args.lifetime_budget != null) body.lifetime_budget = args.lifetime_budget;
      if (args.stop_time) body.stop_time = args.stop_time;
      if (args.bid_strategy) body.bid_strategy = args.bid_strategy;
      if (args.spend_cap != null) body.spend_cap = args.spend_cap;
      return client.post(`/${accountId}/campaigns`, body);
    },
  },

  {
    name: "update_campaign",
    description: "Update a campaign's name, status, budget, or bid strategy.",
    inputSchema: {
      type: "object" as const,
      required: ["campaign_id"],
      properties: {
        campaign_id: { type: "string", description: "Campaign ID to update" },
        name: { type: "string", description: "New campaign name" },
        status: {
          type: "string",
          enum: ["ACTIVE", "PAUSED", "DELETED", "ARCHIVED"],
          description: "New campaign status",
        },
        daily_budget: { type: "number", description: "New daily budget (minor currency units)" },
        lifetime_budget: { type: "number", description: "New lifetime budget (minor currency units)" },
        spend_cap: { type: "number", description: "New spend cap" },
        bid_strategy: {
          type: "string",
          enum: ["LOWEST_COST_WITHOUT_CAP", "LOWEST_COST_WITH_BID_CAP", "COST_CAP"],
        },
      },
    },
    async run(
      client: MetaClient,
      args: {
        campaign_id: string;
        name?: string;
        status?: string;
        daily_budget?: number;
        lifetime_budget?: number;
        spend_cap?: number;
        bid_strategy?: string;
      }
    ) {
      const { campaign_id, ...updates } = args;
      const body: Record<string, unknown> = {};
      if (updates.name) body.name = updates.name;
      if (updates.status) body.status = updates.status;
      if (updates.daily_budget != null) body.daily_budget = updates.daily_budget;
      if (updates.lifetime_budget != null) body.lifetime_budget = updates.lifetime_budget;
      if (updates.spend_cap != null) body.spend_cap = updates.spend_cap;
      if (updates.bid_strategy) body.bid_strategy = updates.bid_strategy;
      return client.post(`/${campaign_id}`, body);
    },
  },

  {
    name: "delete_campaign",
    description: "Delete (archive) a Meta Ads campaign by ID.",
    inputSchema: {
      type: "object" as const,
      required: ["campaign_id"],
      properties: {
        campaign_id: { type: "string", description: "Campaign ID to delete" },
      },
    },
    async run(client: MetaClient, args: { campaign_id: string }) {
      return client.delete(`/${args.campaign_id}`);
    },
  },
];
