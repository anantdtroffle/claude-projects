import type { MetaClient } from "../meta-client.js";

export const audienceTools = [
  {
    name: "list_custom_audiences",
    description: "List custom audiences for an ad account (website visitors, customer lists, etc.).",
    inputSchema: {
      type: "object" as const,
      properties: {
        ad_account_id: { type: "string", description: "Ad account ID (optional if default is set)" },
        limit: { type: "number", description: "Max results (default 25)" },
      },
    },
    async run(client: MetaClient, args: { ad_account_id?: string; limit?: number }) {
      const accountId = client.resolveAccountId(args.ad_account_id);
      return client.get(`/${accountId}/customaudiences`, {
        fields:
          "id,name,description,approximate_count_lower_bound,approximate_count_upper_bound,subtype,data_source,delivery_status,time_created,time_updated",
        limit: args.limit ?? 25,
      });
    },
  },

  {
    name: "get_saved_audiences",
    description: "List saved audiences (interests, demographics-based) for targeting.",
    inputSchema: {
      type: "object" as const,
      properties: {
        ad_account_id: { type: "string" },
        limit: { type: "number", description: "Max results (default 25)" },
      },
    },
    async run(client: MetaClient, args: { ad_account_id?: string; limit?: number }) {
      const accountId = client.resolveAccountId(args.ad_account_id);
      return client.get(`/${accountId}/saved_audiences`, {
        fields: "id,name,targeting,approximate_count",
        limit: args.limit ?? 25,
      });
    },
  },

  {
    name: "search_interests",
    description: "Search for interest targeting options by keyword (for use in ad set targeting).",
    inputSchema: {
      type: "object" as const,
      required: ["query"],
      properties: {
        query: { type: "string", description: "Interest keyword to search (e.g. 'yoga', 'fitness')" },
        limit: { type: "number", description: "Max results (default 20)" },
      },
    },
    async run(client: MetaClient, args: { query: string; limit?: number }) {
      return client.get("/search", {
        type: "adinterest",
        q: args.query,
        limit: args.limit ?? 20,
      });
    },
  },

  {
    name: "get_reach_estimate",
    description:
      "Estimate the potential reach (audience size) for a given targeting spec before creating an ad set.",
    inputSchema: {
      type: "object" as const,
      required: ["targeting"],
      properties: {
        ad_account_id: { type: "string" },
        targeting: {
          type: "object",
          description:
            "Targeting spec. Example: { geo_locations: { countries: ['US'] }, age_min: 25, age_max: 45, genders: [1] }",
        },
        optimization_goal: {
          type: "string",
          description: "Optimization goal for the reach estimate (e.g. REACH, LINK_CLICKS)",
        },
      },
    },
    async run(
      client: MetaClient,
      args: { ad_account_id?: string; targeting: Record<string, unknown>; optimization_goal?: string }
    ) {
      const accountId = client.resolveAccountId(args.ad_account_id);
      const params: Record<string, unknown> = {
        targeting_spec: JSON.stringify(args.targeting),
      };
      if (args.optimization_goal) params.optimize_for = args.optimization_goal;
      return client.get(`/${accountId}/reachestimate`, params);
    },
  },

  {
    name: "create_custom_audience",
    description: "Create a new empty custom audience (customer list or website traffic type).",
    inputSchema: {
      type: "object" as const,
      required: ["name", "subtype"],
      properties: {
        ad_account_id: { type: "string" },
        name: { type: "string", description: "Audience name" },
        description: { type: "string" },
        subtype: {
          type: "string",
          enum: ["CUSTOM", "WEBSITE", "APP", "LOOKALIKE", "ENGAGEMENT", "DATA_SET"],
          description: "Audience type: CUSTOM=customer list, WEBSITE=pixel-based",
        },
        customer_file_source: {
          type: "string",
          enum: ["USER_PROVIDED_ONLY", "PARTNER_PROVIDED_ONLY", "BOTH_USER_AND_PARTNER_PROVIDED"],
          description: "Required for CUSTOM subtype",
        },
      },
    },
    async run(
      client: MetaClient,
      args: {
        ad_account_id?: string;
        name: string;
        description?: string;
        subtype: string;
        customer_file_source?: string;
      }
    ) {
      const accountId = client.resolveAccountId(args.ad_account_id);
      const body: Record<string, unknown> = {
        name: args.name,
        subtype: args.subtype,
      };
      if (args.description) body.description = args.description;
      if (args.customer_file_source) body.customer_file_source = args.customer_file_source;
      return client.post(`/${accountId}/customaudiences`, body);
    },
  },
];
