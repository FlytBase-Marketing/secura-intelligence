import "server-only";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { serverEnv } from "@/shared/server-env";

/**
 * Gmail secrets (decision 32): refresh tokens are encrypted with AES-256-GCM before they are stored
 * (gmail_connection.refresh_token_enc, never readable by a client), and the connect link's state is signed (HMAC,
 * 10 minutes) and names the person, so a callback can only connect the person who started it.
 */
function key(): Buffer {
  const k = serverEnv.GMAIL_TOKEN_KEY;
  if (!k) throw new Error("Gmail is not set up: GMAIL_TOKEN_KEY is missing.");
  return createHash("sha256").update(k).digest();
}

export function encryptToken(plain: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return `v1.${iv.toString("base64url")}.${c.getAuthTag().toString("base64url")}.${enc.toString("base64url")}`;
}

export function decryptToken(stored: string): string {
  const [v, iv, tag, data] = stored.split(".");
  if (v !== "v1" || !iv || !tag || !data) throw new Error("Unreadable Gmail token; connect Gmail again.");
  const d = createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64url"));
  d.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([d.update(Buffer.from(data, "base64url")), d.final()]).toString("utf8");
}

const sign = (msg: string) => createHmac("sha256", key()).update(msg).digest("base64url");

/** `<userId>.<ms>.<sig>` */
export function connectState(userId: string, now = Date.now()): string {
  const body = `${userId}.${now}`;
  return `${body}.${sign(body)}`;
}

/** The user id the state was made for, or null when it is forged or older than 10 minutes. */
export function readConnectState(state: string, now = Date.now()): string | null {
  const [userId, ts, sig] = state.split(".");
  if (!userId || !ts || !sig) return null;
  const want = Buffer.from(sign(`${userId}.${ts}`));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  if (now - Number(ts) > 10 * 60_000 || now < Number(ts)) return null;
  return userId;
}
