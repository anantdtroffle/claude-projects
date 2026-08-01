import { z } from "zod";
import type { MetaClient } from "../meta-client.js";

const ACCOUNT_FIELDS =
  "id,name,account_id,account_status,currency,timezone_name,amount_spent,balance,spend_cap,business,age";

export const accountTools = [
  {
    name: "list_ad_accounts",
    description:
      "List all Meta Ad accounts accessible with the current token. Returns account IDs, names, status, currency, and spend info.",
    inputSchema: {
      type: "object" as const,
      properties: {
        limit: { type: "number", description: "Max accounts to return (default 25)" },
      },
    },
    async run(client: MetaClient, args: { limit?: number }) {
      const limit = args.limit ?? 25;
      const data = await client.get<{ data: unknown[] }>("/me/adaccounts", {
        fields: ACCOUNT_FIELDS,
        limit,
      });
      return data;
    },
  },

  {
    name: "get_ad_account",
    description: "Get details for a specific Meta Ad account including spend, balance, currency, and status.",
    inputSchema: {
      type: "object" as const,
      properties: {
        ad_account_id: {
          type: "string",
          description: "Ad account ID (e.g. act_123456789). Omit to use the default account.",
        },
      },
    },
    async run(client: MetaClient, args: { ad_account_id?: string }) {
      const accountId = client.resolveAccountId(args.ad_account_id);
      return client.get(`/${accountId}`, { fields: ACCOUNT_FIELDS });
    },
  },

  {
    name: "get_account_spending_summary",
    description:
      "Get a quick spending summary for an ad account: total amount spent, balance, and spend cap.",
    inputSchema: {
      type: "object" as const,
      properties: {
        ad_account_id: { type: "string", description: "Ad account ID (optional if default is set)" },
      },
    },
    async run(client: MetaClient, args: { ad_account_id?: string }) {
      const accountId = client.resolveAccountId(args.ad_account_id);
      return client.get(`/${accountId}`, {
        fields: "id,name,currency,amount_spent,balance,spend_cap,account_status",
      });
    },
  },
];
