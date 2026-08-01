import axios, { AxiosInstance } from "axios";

export interface MetaConfig {
  accessToken: string;
  appId?: string;
  appSecret?: string;
  apiVersion?: string;
  defaultAdAccountId?: string;
}

export class MetaClient {
  private http: AxiosInstance;
  public readonly defaultAdAccountId?: string;

  constructor(config: MetaConfig) {
    const version = config.apiVersion ?? "v21.0";
    this.defaultAdAccountId = config.defaultAdAccountId;

    this.http = axios.create({
      baseURL: `https://graph.facebook.com/${version}`,
      params: { access_token: config.accessToken },
      timeout: 30_000,
    });
  }

  async get<T = unknown>(path: string, params: Record<string, unknown> = {}): Promise<T> {
    const res = await this.http.get<T>(path, { params });
    return res.data;
  }

  async post<T = unknown>(path: string, data: Record<string, unknown> = {}): Promise<T> {
    const res = await this.http.post<T>(path, data);
    return res.data;
  }

  async delete<T = unknown>(path: string): Promise<T> {
    const res = await this.http.delete<T>(path);
    return res.data;
  }

  resolveAccountId(provided?: string): string {
    const id = provided ?? this.defaultAdAccountId;
    if (!id) throw new Error("No ad_account_id provided and META_DEFAULT_AD_ACCOUNT_ID is not set.");
    return id.startsWith("act_") ? id : `act_${id}`;
  }
}

export function buildClient(): MetaClient {
  const token = process.env.META_ACCESS_TOKEN;
  if (!token) throw new Error("META_ACCESS_TOKEN environment variable is required.");
  return new MetaClient({
    accessToken: token,
    appId: process.env.META_APP_ID,
    appSecret: process.env.META_APP_SECRET,
    apiVersion: process.env.META_API_VERSION ?? "v21.0",
    defaultAdAccountId: process.env.META_DEFAULT_AD_ACCOUNT_ID,
  });
}
