import { getStore } from "@netlify/blobs";
import { json, text, needsCode, ownerOf, readAll } from "../lib/shared.mjs";

// The shared "who's watching where" board. Old plans are hidden, not deleted.

const TOWNS = ["Barnstaple", "Brighton", "Crawley", "London", "Hale", "Malta"];
const HOUR = 3600000, DAY = 24 * HOUR;
const MAX_LIVE = 200, MAX_GOING = 50;
const store = () => getStore({ name: "wc-plans", consistency: "strong" });

// Hidden six hours after kick-off, or two weeks after posting if we don't know it.
export const isCurrent = (p, now = Date.now()) =>
  now < (p.utc ? new Date(p.utc).getTime() + 6 * HOUR : (p.created || 0) + 14 * DAY);

const validId = (id) => typeof id === "string" && /^p_[\w-]{5,55}$/.test(id);

export default async (req) => {
  try {
    const s = store();
    const me = ownerOf(req);

    if (req.method === "GET") {
      const plans = (await readAll(s, "plan:")).filter((p) => isCurrent(p));
      plans.sort((a, b) => new Date(a.utc || a.created) - new Date(b.utc || b.created));
      return json({ plans: plans.map(({ owner, ...p }) => ({ ...p, mine: !!owner && owner === me })) });
    }

    const blocked = needsCode(req);
    if (blocked) return blocked;

    if (req.method === "POST") {
      const body = await req.json().catch(() => ({}));

      if (body?.action === "create") {
        const p = body.plan || {};
        const plan = {
          id: "p_" + crypto.randomUUID(), who: text(p.who, 24), match: text(p.match, 50),
          town: TOWNS.includes(p.town) ? p.town : null, venue: text(p.venue, 50),
          time: text(p.time, 24), note: text(p.note, 160), open: p.open !== false,
          joining: [], created: Date.now(), owner: me,
        };
        if (!plan.who || !plan.match || !plan.venue || !plan.town)
          return json({ error: "Needs your name, a game, a town and a venue." }, 400);
        const ko = typeof p.utc === "string" ? new Date(p.utc).getTime() : NaN;
        if (ko > Date.now() - 6 * HOUR && ko < Date.now() + 200 * DAY) plan.utc = new Date(ko).toISOString();
        if ((await readAll(s, "plan:")).filter((x) => isCurrent(x)).length >= MAX_LIVE)
          return json({ error: "The board's full." }, 400);
        await s.setJSON("plan:" + plan.id, plan);
        return json({ ok: true, id: plan.id });
      }

      if (body?.action === "join") {
        const name = text(body.name, 24);
        const plan = validId(body.id) ? await s.get("plan:" + body.id, { type: "json" }) : null;
        if (!plan || !isCurrent(plan)) return json({ error: "That plan's gone." }, 404);
        if (!name) return json({ error: "Pop your name in first." }, 400);
        const rest = (plan.joining || []).filter((n) => n.toLowerCase() !== name.toLowerCase());
        if (body.going) {
          if (!plan.open) return json({ error: "That plan's closed." }, 403);
          if (rest.length >= MAX_GOING) return json({ error: "That one's full." }, 400);
          rest.push(name);
        }
        plan.joining = rest;
        await s.setJSON("plan:" + plan.id, plan);
        return json({ ok: true });
      }
      return json({ error: "Refresh the page and try again." }, 400);
    }

    if (req.method === "DELETE") {
      const id = new URL(req.url).searchParams.get("id");
      const plan = validId(id) ? await s.get("plan:" + id, { type: "json" }) : null;
      if (!plan) return json({ error: "That plan's gone." }, 404);
      if (!me || plan.owner !== me) return json({ error: "Only the phone or browser that posted it can delete it." }, 403);
      await s.delete("plan:" + id);
      return json({ ok: true });
    }
    return json({ error: "method not allowed" }, 405);
  } catch (err) {
    console.error("plans", err);
    return json({ error: "Something went wrong. Try again in a sec." }, 500);
  }
};

export const config = { path: "/api/plans" };
