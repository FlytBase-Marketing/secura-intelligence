import "server-only";
import { requireUser } from "@/shared/auth/session";
import { createAdminClient } from "@/shared/supabase/admin";
import { serverEnv } from "@/shared/server-env";
import { GMAIL_SCOPES, gmailConfigured, googleToken } from "./client";
import { connectState, encryptToken, readConnectState } from "./crypto";

/**
 * Connect Gmail (owner decision 32): the person is sent to Google with a signed state naming them; Google sends them
 * back to /api/outreach/gmail/callback on the same address, where the code becomes a refresh token, encrypted and
 * stored for that person only (gmail_save_connection, service role). Scopes: read and send.
 */
const back = (origin: string, status: string, msg?: string) => Response.redirect(`${origin}/settings/email?gmail=${status}${msg ? `&msg=${encodeURIComponent(msg)}` : ""}`, 302);
const redirectUri = (origin: string) => `${origin}/api/outreach/gmail/callback`;

export async function gmailConnect(request: Request): Promise<Response> {
  const origin = new URL(request.url).origin;
  const user = await requireUser();
  if (!gmailConfigured()) return back(origin, "error", "Gmail is not set up yet: the Google OAuth client is missing.");
  const q = new URLSearchParams({
    client_id: serverEnv.GOOGLE_GMAIL_CLIENT_ID ?? "",
    redirect_uri: redirectUri(origin),
    response_type: "code",
    scope: GMAIL_SCOPES,
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    login_hint: user.email ?? "",
    state: connectState(user.id),
  });
  return Response.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${q}`, 302);
}

export async function gmailCallback(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const origin = url.origin;
  const user = await requireUser();
  if (url.searchParams.get("error")) return back(origin, "error", "Gmail access was not granted.");
  const forUser = readConnectState(url.searchParams.get("state") ?? "");
  if (!forUser || forUser !== user.id) return back(origin, "error", "The connect link expired or was for someone else. Try again.");
  const code = url.searchParams.get("code");
  if (!code) return back(origin, "error", "Google sent no code. Try again.");
  try {
    const t = await googleToken({ grant_type: "authorization_code", code, redirect_uri: redirectUri(origin) });
    if (!t.refresh_token) return back(origin, "error", "Google returned no refresh token. Remove the app at myaccount.google.com/permissions and connect again.");
    const p = (await (await fetch("https://gmail.googleapis.com/gmail/v1/users/me/profile", { headers: { Authorization: `Bearer ${t.access_token}` } })).json()) as { emailAddress?: string };
    if (!p.emailAddress) return back(origin, "error", "Could not read the Gmail address.");
    const { error } = await createAdminClient().rpc("gmail_save_connection", { p_user_id: user.id, p_email: p.emailAddress, p_refresh_token_enc: encryptToken(t.refresh_token) });
    if (error) return back(origin, "error", `Could not save the connection: ${error.message}`);
    return back(origin, "connected");
  } catch (err) {
    return back(origin, "error", err instanceof Error ? err.message : "Could not connect Gmail.");
  }
}
