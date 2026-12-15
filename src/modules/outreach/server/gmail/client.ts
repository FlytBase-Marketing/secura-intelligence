import "server-only";
import { serverEnv } from "@/shared/server-env";

/** Gmail API over fetch (decision 32). One access token per refresh token, cached until a minute before it ends. */
export const GMAIL_SCOPES = "https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send";

export function gmailConfigured(): boolean {
  return !!(serverEnv.GOOGLE_GMAIL_CLIENT_ID && serverEnv.GOOGLE_GMAIL_CLIENT_SECRET && serverEnv.GMAIL_TOKEN_KEY);
}

export async function googleToken(body: Record<string, string>): Promise<{ access_token: string; expires_in: number; refresh_token?: string }> {
  const id = serverEnv.GOOGLE_GMAIL_CLIENT_ID;
  const secret = serverEnv.GOOGLE_GMAIL_CLIENT_SECRET;
  if (!id || !secret) throw new Error("Gmail is not set up: the Google OAuth client is missing.");
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: id, client_secret: secret, ...body }),
  });
  const j = (await r.json()) as { access_token?: string; expires_in?: number; refresh_token?: string; error?: string; error_description?: string };
  if (!r.ok || !j.access_token) throw new Error(j.error_description ?? j.error ?? `Google token error ${r.status}`);
  return { access_token: j.access_token, expires_in: j.expires_in ?? 3600, ...(j.refresh_token ? { refresh_token: j.refresh_token } : {}) };
}

const cache = new Map<string, { token: string; until: number }>();

/** A Gmail client for one refresh token. */
export function gmailFor(refreshToken: string) {
  const access = async () => {
    const hit = cache.get(refreshToken);
    if (hit && hit.until > Date.now() + 60_000) return hit.token;
    const t = await googleToken({ grant_type: "refresh_token", refresh_token: refreshToken });
    cache.set(refreshToken, { token: t.access_token, until: Date.now() + t.expires_in * 1000 });
    return t.access_token;
  };
  async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
    const r = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${await access()}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
    });
    const j = (await r.json().catch(() => ({}))) as T & { error?: { message?: string } };
    if (!r.ok) throw new Error(j.error?.message ?? `Gmail ${r.status}`);
    return j;
  }
  return { call };
}

export type GmailHeader = { name: string; value: string };
export type GmailMessage = { id: string; threadId: string; internalDate: string; snippet?: string; payload?: { headers?: GmailHeader[]; mimeType?: string; parts?: unknown[]; body?: { data?: string } } };
export type GmailThread = { id: string; snippet?: string; messages?: GmailMessage[] };

export const header = (m: GmailMessage | undefined, name: string) => (m?.payload?.headers ?? []).find((h) => h.name.toLowerCase() === name.toLowerCase())?.value ?? "";
