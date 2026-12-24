import { createHash } from "node:crypto";

export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

export const text = (v, max) =>
  (typeof v === "string" ? v : "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);

// Optional group code. Set GROUP_CODE in Netlify and anyone posting a plan or a
// bet has to know it. Leave it unset and the site stays open to anyone.
export function needsCode(req) {
  const code = (process.env.GROUP_CODE || "").trim().toLowerCase();
  if (!code) return null;
  let given = "";
  try { given = decodeURIComponent(req.headers.get("x-group-code") || ""); } catch { /* badly formed, so wrong */ }
  if (given.trim().toLowerCase() === code) return null;
  return json({ error: "That needs the group code.", needCode: true }, 401);
}

// Each browser holds a random key. Only its hash is stored, and never sent out,
// so a plan can only be deleted from the browser that posted it.
export function ownerOf(req) {
  const key = req.headers.get("x-device-key") || "";
  return /^[\w-]{16,64}$/.test(key) ? createHash("sha256").update(key).digest("hex") : null;
}

export async function readAll(store, prefix) {
  const { blobs } = await store.list({ prefix });
  const items = await Promise.all(blobs.map((b) => store.get(b.key, { type: "json" })));
  return items.filter(Boolean);
}
