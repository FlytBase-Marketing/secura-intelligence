import "server-only";
import { serverEnv } from "@/shared/server-env";
import { createAdminClient } from "@/shared/supabase/admin";
import { dueAtUtc, mapBufferStatus, type BufferStatus } from "../rules/buffer";
import { SOCIAL_BUCKET } from "./queries";

/**
 * Buffer for the Social Calendar (owner, 15 Dec 2026; S-local-126). Drafts only: every post is created with
 * `saveToDraft: true` and is never scheduled or published from the app; a person posts it from Buffer. Only the
 * Secura by FlytBase LinkedIn page is used (BUFFER_LINKEDIN_CHANNEL_ID, else the channel found by that name); any
 * other channel is refused. Creatives are read from our private bucket and uploaded to Buffer when the draft is made.
 * API: https://api.buffer.com (GraphQL), uploads https://uploads.buffer.com/uploads (tus, one request ≤ 100 MB).
 */
const API = "https://api.buffer.com";
const UPLOADS = "https://uploads.buffer.com/uploads";
export const SECURA_LINKEDIN_PAGE = "Secura by FlytBase";

export function bufferConfigured(): boolean {
  return !!serverEnv.BUFFER_ACCESS_TOKEN;
}

function key(): string {
  const k = serverEnv.BUFFER_ACCESS_TOKEN;
  if (!k) throw new Error("Buffer is not set up: BUFFER_ACCESS_TOKEN is missing.");
  return k;
}

async function gql<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const r = await fetch(API, { method: "POST", headers: { Authorization: `Bearer ${key()}`, "Content-Type": "application/json" }, body: JSON.stringify({ query, variables }) });
  if (r.status === 429) throw new Error(`Buffer's rate limit was reached; try again in ${r.headers.get("retry-after") ?? "a few"} seconds.`);
  const j = (await r.json().catch(() => ({}))) as { data?: T; errors?: Array<{ message: string }> };
  if (!r.ok || j.errors?.length) throw new Error(`Buffer: ${j.errors?.map((e) => e.message).join("; ") ?? r.status}`);
  return j.data as T;
}

type Target = { organizationId: string; channelId: string; timezone: string };
let cachedTarget: { at: number; t: Target } | null = null;

/** The organisation and the Secura by FlytBase LinkedIn channel. Refuses anything else. */
export async function bufferTarget(): Promise<Target> {
  if (cachedTarget && Date.now() - cachedTarget.at < 10 * 60_000) return cachedTarget.t;
  const acc = await gql<{ account: { organizations: Array<{ id: string }> } }>(`{ account { organizations { id } } }`);
  for (const org of acc.account.organizations) {
    const ch = await gql<{ channels: Array<{ id: string; name: string; displayName: string | null; service: string; isDisconnected: boolean; timezone: string }> }>(
      `query($o: OrganizationId!) { channels(input: { organizationId: $o }) { id name displayName service isDisconnected timezone } }`,
      { o: org.id },
    );
    const wanted = serverEnv.BUFFER_LINKEDIN_CHANNEL_ID;
    const hit = ch.channels.find((c) => c.service === "linkedin" && (wanted ? c.id === wanted : (c.displayName ?? c.name) === SECURA_LINKEDIN_PAGE));
    if (hit) {
      if (hit.isDisconnected) throw new Error(`The ${SECURA_LINKEDIN_PAGE} LinkedIn page is disconnected in Buffer. Reconnect it there.`);
      const t = { organizationId: org.id, channelId: hit.id, timezone: hit.timezone };
      cachedTarget = { at: Date.now(), t };
      return t;
    }
  }
  throw new Error(`The ${SECURA_LINKEDIN_PAGE} LinkedIn page was not found in Buffer.`);
}

/** Upload one file from our bucket to Buffer; returns the Buffer asset id. */
async function uploadFromBucket(path: string, fileName: string, organizationId: string): Promise<string> {
  const { data, error } = await createAdminClient().storage.from(SOCIAL_BUCKET).download(path);
  if (error || !data) throw new Error(`Could not read ${fileName} from storage: ${error?.message ?? "missing"}`);
  const bytes = new Uint8Array(await data.arrayBuffer());
  const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");
  const r = await fetch(UPLOADS, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key()}`,
      "Tus-Resumable": "1.0.0",
      "Content-Type": "application/offset+octet-stream",
      "Upload-Length": String(bytes.byteLength),
      "Upload-Metadata": `filename ${b64(fileName)},organizationId ${b64(organizationId)}`,
    },
    body: bytes,
  });
  if (r.status === 429) throw new Error("Buffer's upload limit was reached (30 a minute); try again shortly.");
  const j = (await r.json().catch(() => ({}))) as { id?: string; status?: string; message?: string };
  if (!r.ok || !j.id) throw new Error(`Buffer refused ${fileName}: ${j.message ?? r.status}`);
  return j.id;
}

export type DraftInput = {
  bufferPostId: string | null;
  postText: string;
  firstComment: string | null;
  postDate: string | null;
  postTime: string | null;
  media: Array<{ path: string; fileName: string; fileType: string; altText: string | null }>;
};

type PostPayload = { __typename: string; post?: { id: string; status: string }; message?: string };

/** Create the Buffer draft, or update it while it is still a draft. Returns the Buffer post id. */
export async function saveBufferDraft(d: DraftInput): Promise<string> {
  const t = await bufferTarget();
  const assets = [] as Array<Record<string, unknown>>;
  for (const m of d.media) {
    const id = await uploadFromBucket(m.path, m.fileName, t.organizationId);
    assets.push(m.fileType.startsWith("video/") ? { video: { id } } : { image: { id, metadata: { altText: (m.altText ?? "").trim() } } });
  }
  const dueAt = dueAtUtc(d.postDate, d.postTime, t.timezone);
  const common = {
    text: d.postText,
    assets,
    ...(d.firstComment ? { metadata: { linkedin: { firstComment: d.firstComment } } } : {}),
    schedulingType: "automatic",
    saveToDraft: true,
    ...(dueAt ? { mode: "customScheduled", dueAt } : { mode: "addToQueue" }),
  };
  const sel = `__typename ... on PostActionSuccess { post { id status } } ... on MutationError { message }`;
  let res: PostPayload;
  if (d.bufferPostId) {
    const current = await bufferPostStatus(d.bufferPostId);
    if (current.status !== "draft") throw new Error("This post is no longer a draft in Buffer (it was scheduled, sent or removed there), so the app leaves it alone.");
    res = (await gql<{ editPost: PostPayload }>(`mutation($i: EditPostInput!) { editPost(input: $i) { ${sel} } }`, { i: { id: d.bufferPostId, ...common } })).editPost;
  } else {
    res = (await gql<{ createPost: PostPayload }>(`mutation($i: CreatePostInput!) { createPost(input: $i) { ${sel} } }`, { i: { channelId: t.channelId, needsApproval: false, ...common } })).createPost;
  }
  if (!res.post) throw new Error(`Buffer: ${res.message ?? res.__typename}`);
  if (res.post.status !== "draft") throw new Error(`Buffer saved the post as "${res.post.status}", not a draft. Check it in Buffer now.`);
  return res.post.id;
}

/** What Buffer says about one post now (our words), its LinkedIn link and any error. */
export async function bufferPostStatus(bufferPostId: string): Promise<{ status: BufferStatus; error: string | null; link: string | null }> {
  const d = await gql<{ post: { status: string; externalLink: string | null; error: { message: string } | null } | null }>(
    `query($i: PostId!) { post(input: { id: $i }) { status externalLink error { message } } }`,
    { i: bufferPostId },
  ).catch((err: unknown) => {
    if (err instanceof Error && /not found/i.test(err.message)) return { post: null };
    throw err;
  });
  if (!d.post) return { status: "removed", error: null, link: null };
  return { status: mapBufferStatus(d.post.status), error: d.post.error?.message ?? null, link: d.post.externalLink };
}

/** Delete a Buffer post (used only to clean up a test draft). */
export async function deleteBufferPost(bufferPostId: string): Promise<void> {
  await gql(`mutation($i: DeletePostInput!) { deletePost(input: $i) { __typename } }`, { i: { id: bufferPostId } });
}
