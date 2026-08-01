import type { MetaClient } from "../meta-client.js";

const AD_FIELDS =
  "id,name,status,adset_id,campaign_id,creative,bid_amount,created_time,updated_time,tracking_specs,conversion_specs";

export const adTools = [
  {
    name: "list_ads",
    description: "List ads for a campaign, ad set, or account.",
    inputSchema: {
      type: "object" as const,
      properties: {
        adset_id: { type: "string", description: "Filter by ad set ID" },
        campaign_id: { type: "string", description: "Filter by campaign ID" },
        ad_account_id: { type: "string", description: "Ad account ID (if no campaign/adset filter)" },
        status: {
          type: "array",
          items: { type: "string", enum: ["ACTIVE", "PAUSED", "DELETED", "ARCHIVED"] },
        },
        limit: { type: "number", description: "Max results (default 25)" },
      },
    },
    async run(
      client: MetaClient,
      args: { adset_id?: string; campaign_id?: string; ad_account_id?: string; status?: string[]; limit?: number }
    ) {
      const params: Record<string, unknown> = {
        fields: AD_FIELDS,
        limit: args.limit ?? 25,
      };
      if (args.status?.length) params.effective_status = JSON.stringify(args.status);

      if (args.adset_id) return client.get(`/${args.adset_id}/ads`, params);
      if (args.campaign_id) return client.get(`/${args.campaign_id}/ads`, params);
      const accountId = client.resolveAccountId(args.ad_account_id);
      return client.get(`/${accountId}/ads`, params);
    },
  },

  {
    name: "get_ad",
    description: "Get details of a specific ad including its creative and tracking specs.",
    inputSchema: {
      type: "object" as const,
      required: ["ad_id"],
      properties: {
        ad_id: { type: "string", description: "The ad ID" },
      },
    },
    async run(client: MetaClient, args: { ad_id: string }) {
      return client.get(`/${args.ad_id}`, { fields: AD_FIELDS });
    },
  },

  {
    name: "update_ad",
    description: "Update an ad's status or name.",
    inputSchema: {
      type: "object" as const,
      required: ["ad_id"],
      properties: {
        ad_id: { type: "string" },
        name: { type: "string" },
        status: { type: "string", enum: ["ACTIVE", "PAUSED", "DELETED", "ARCHIVED"] },
      },
    },
    async run(client: MetaClient, args: { ad_id: string; name?: string; status?: string }) {
      const body: Record<string, unknown> = {};
      if (args.name) body.name = args.name;
      if (args.status) body.status = args.status;
      return client.post(`/${args.ad_id}`, body);
    },
  },

  {
    name: "create_ad",
    description:
      "Create a new ad within an ad set. Requires a pre-created ad creative ID. To create the creative first, use create_ad_creative.",
    inputSchema: {
      type: "object" as const,
      required: ["adset_id", "name", "creative_id"],
      properties: {
        ad_account_id: { type: "string", description: "Ad account ID (optional if default is set)" },
        adset_id: { type: "string", description: "Parent ad set ID" },
        name: { type: "string", description: "Ad name" },
        creative_id: { type: "string", description: "ID of an existing ad creative" },
        status: { type: "string", enum: ["ACTIVE", "PAUSED"], description: "Initial status (default PAUSED)" },
        tracking_specs: {
          type: "array",
          description: "Optional tracking specs array (e.g. pixel events)",
        },
      },
    },
    async run(
      client: MetaClient,
      args: {
        ad_account_id?: string;
        adset_id: string;
        name: string;
        creative_id: string;
        status?: string;
        tracking_specs?: unknown[];
      }
    ) {
      const accountId = client.resolveAccountId(args.ad_account_id);
      const body: Record<string, unknown> = {
        adset_id: args.adset_id,
        name: args.name,
        creative: JSON.stringify({ creative_id: args.creative_id }),
        status: args.status ?? "PAUSED",
      };
      if (args.tracking_specs) body.tracking_specs = JSON.stringify(args.tracking_specs);
      return client.post(`/${accountId}/ads`, body);
    },
  },

  {
    name: "create_ad_creative",
    description:
      "Create an ad creative (the visual content of an ad). Supports link ads with an image or video.",
    inputSchema: {
      type: "object" as const,
      required: ["name", "page_id", "link"],
      properties: {
        ad_account_id: { type: "string" },
        name: { type: "string", description: "Creative name" },
        page_id: { type: "string", description: "Facebook Page ID to run the ad from" },
        link: { type: "string", description: "Destination URL" },
        message: { type: "string", description: "Primary ad text / caption" },
        headline: { type: "string", description: "Headline text (shown below image)" },
        description: { type: "string", description: "Link description" },
        image_url: { type: "string", description: "Public image URL (mutually exclusive with image_hash)" },
        image_hash: { type: "string", description: "Hash of an image pre-uploaded to Meta" },
        call_to_action_type: {
          type: "string",
          enum: [
            "SHOP_NOW", "LEARN_MORE", "SIGN_UP", "BOOK_TRAVEL",
            "DOWNLOAD", "GET_OFFER", "GET_QUOTE", "CONTACT_US",
            "SUBSCRIBE", "WATCH_MORE", "APPLY_NOW", "BUY_NOW",
          ],
          description: "Call-to-action button label",
        },
        instagram_actor_id: {
          type: "string",
          description: "Instagram account ID if running on Instagram",
        },
      },
    },
    async run(
      client: MetaClient,
      args: {
        ad_account_id?: string;
        name: string;
        page_id: string;
        link: string;
        message?: string;
        headline?: string;
        description?: string;
        image_url?: string;
        image_hash?: string;
        call_to_action_type?: string;
        instagram_actor_id?: string;
      }
    ) {
      const accountId = client.resolveAccountId(args.ad_account_id);
      const objectStorySpec: Record<string, unknown> = {
        page_id: args.page_id,
        link_data: {
          link: args.link,
          message: args.message,
          name: args.headline,
          description: args.description,
          ...(args.image_url ? { picture: args.image_url } : {}),
          ...(args.image_hash ? { image_hash: args.image_hash } : {}),
          ...(args.call_to_action_type
            ? { call_to_action: { type: args.call_to_action_type, value: { link: args.link } } }
            : {}),
        },
      };
      if (args.instagram_actor_id) objectStorySpec.instagram_actor_id = args.instagram_actor_id;

      const body: Record<string, unknown> = {
        name: args.name,
        object_story_spec: JSON.stringify(objectStorySpec),
      };
      return client.post(`/${accountId}/adcreatives`, body);
    },
  },

  {
    name: "list_ad_creatives",
    description: "List ad creatives for an ad account.",
    inputSchema: {
      type: "object" as const,
      properties: {
        ad_account_id: { type: "string" },
        limit: { type: "number", description: "Max results (default 25)" },
      },
    },
    async run(client: MetaClient, args: { ad_account_id?: string; limit?: number }) {
      const accountId = client.resolveAccountId(args.ad_account_id);
      return client.get(`/${accountId}/adcreatives`, {
        fields: "id,name,status,object_story_spec,thumbnail_url,created_time",
        limit: args.limit ?? 25,
      });
    },
  },

  {
    name: "delete_ad",
    description: "Delete an ad by ID.",
    inputSchema: {
      type: "object" as const,
      required: ["ad_id"],
      properties: {
        ad_id: { type: "string" },
      },
    },
    async run(client: MetaClient, args: { ad_id: string }) {
      return client.delete(`/${args.ad_id}`);
    },
  },
];
