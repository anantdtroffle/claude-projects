import type { MetaClient } from "../meta-client.js";

export const pageTools = [
  {
    name: "list_pages",
    description:
      "List Facebook Pages managed by the authenticated user. You need a Page ID to run ads from a specific page.",
    inputSchema: {
      type: "object" as const,
      properties: {
        limit: { type: "number", description: "Max results (default 25)" },
      },
    },
    async run(client: MetaClient, args: { limit?: number }) {
      return client.get("/me/accounts", {
        fields: "id,name,category,fan_count,followers_count,instagram_business_account,link",
        limit: args.limit ?? 25,
      });
    },
  },

  {
    name: "list_pixel_ids",
    description:
      "List Meta Pixels (Facebook Pixels) associated with an ad account. You need the pixel ID to track website conversions.",
    inputSchema: {
      type: "object" as const,
      properties: {
        ad_account_id: { type: "string", description: "Ad account ID (optional if default is set)" },
      },
    },
    async run(client: MetaClient, args: { ad_account_id?: string }) {
      const accountId = client.resolveAccountId(args.ad_account_id);
      return client.get(`/${accountId}/adspixels`, {
        fields: "id,name,code,last_fired_time,is_unavailable,creation_time",
      });
    },
  },

  {
    name: "get_business_info",
    description: "Get information about the Business Manager accounts associated with the token.",
    inputSchema: {
      type: "object" as const,
      properties: {
        limit: { type: "number", description: "Max results (default 10)" },
      },
    },
    async run(client: MetaClient, args: { limit?: number }) {
      return client.get("/me/businesses", {
        fields: "id,name,primary_page,timezone_id,created_time",
        limit: args.limit ?? 10,
      });
    },
  },

  {
    name: "check_token_info",
    description:
      "Check the current access token: permissions granted, token expiry, and which app it belongs to.",
    inputSchema: {
      type: "object" as const,
      properties: {},
    },
    async run(client: MetaClient) {
      return client.get("/me", {
        fields: "id,name,email",
      });
    },
  },
];
