import { getStore } from "@netlify/blobs";
import { json, text, needsCode, readAll } from "../lib/shared.mjs";

// Shared fun-coin betting. NO REAL MONEY. Everyone starts with the same pot and
// bets win/draw/win. Bets settle from the results saved by scores.mjs.
//
// A balance is never stored, it's added up from the bets each time. That way two
// phones settling the same bet at the same moment can't pay it out twice.

const START = 1000;
const MAX_PLAYERS = 100;

const bets = () => getStore({ name: "wc-bets", consistency: "strong" });
const scores = () => getStore({ name: "pl-scores", consistency: "strong" });
const saved = (key) => scores().get(key, { type: "json" }).catch(() => null);

export function settleBet(bet, r) {
  if (bet.status !== "open" || !r?.finished) return false;
  bet.status = !r.winner ? "void" : bet.selection === r.winner ? "won" : "lost";
  bet.returned = bet.status === "won" ? Math.round(bet.stake * bet.odds) : bet.status === "void" ? bet.stake : 0;
  bet.result = { h: r.h, a: r.a, winner: r.winner };
  bet.settledAt = Date.now();
  return true;
}

export const balanceOf = (name, all) =>
  all.filter((b) => (b.who || "").toLowerCase() === name.toLowerCase())
    .reduce((sum, b) => sum - b.stake + (b.returned || 0), START);

async function load(s) {
  const [players, all, res] = await Promise.all([readAll(s, "player:"), readAll(s, "bet:"), saved("results")]);
  for (const bet of all) {
    if (settleBet(bet, res?.results?.[bet.matchId])) await s.setJSON("bet:" + bet.id, bet);
  }
  return { players, all };
}

export default async (req) => {
  try {
    const s = bets();

    if (req.method === "GET") {
      const { players, all } = await load(s);
      all.sort((a, b) => (b.placed || 0) - (a.placed || 0));
      const table = players.map((p) => ({ name: p.name, balance: balanceOf(p.name, all) }))
        .sort((a, b) => b.balance - a.balance);
      return json({ players: table, bets: all, start: START });
    }
    if (req.method !== "POST") return json({ error: "method not allowed" }, 405);

    const blocked = needsCode(req);
    if (blocked) return blocked;
    const body = await req.json().catch(() => ({}));
    const name = text(body?.name, 24);
    if (!name) return json({ error: "Pop your name in first." }, 400);
    const key = "player:" + name.toLowerCase();

    const { players, all } = await load(s);
    const known = players.some((p) => p.name.toLowerCase() === name.toLowerCase());
    if (!known && players.length >= MAX_PLAYERS) return json({ error: "The leaderboard's full." }, 400);

    if (body.action === "ensure") {
      if (!known) await s.setJSON(key, { name, created: Date.now() });
      return json({ ok: true });
    }

    if (body.action === "place") {
      const want = body.bet || {};
      const matchId = String(want.matchId || "");
      const book = (await saved("book"))?.book || {};
      const game = Object.hasOwn(book, matchId) ? book[matchId] : null;
      if (!game) return json({ error: "That game isn't open for bets." }, 400);
      if (new Date(game.utc).getTime() <= Date.now()) return json({ error: "Too late, it's kicked off." }, 400);
      if (!["HOME", "DRAW", "AWAY"].includes(want.selection)) return json({ error: "Pick a result first." }, 400);
      const odds = game.odds[want.selection];
      if (Math.abs(Number(want.odds) - odds) > 0.001)
        return json({ error: "The odds have changed to " + odds.toFixed(2) + ". Close this and tap again.", oddsChanged: true }, 409);
      const stake = Number(want.stake);
      if (!Number.isInteger(stake) || stake < 1) return json({ error: "Stake at least 1 coin, in whole coins." }, 400);
      const balance = balanceOf(name, all);
      if (stake > balance) return json({ error: "You only have " + balance + " fun-coins." }, 400);

      const bet = {
        id: "b_" + Date.now() + "_" + crypto.randomUUID().slice(0, 8),
        who: name, matchId, matchLabel: game.home + " v " + game.away, selection: want.selection,
        selLabel: want.selection === "DRAW" ? "Draw" : (want.selection === "HOME" ? game.home : game.away) + " win",
        odds, stake, status: "open", placed: Date.now(),
      };
      if (!known) await s.setJSON(key, { name, created: Date.now() });
      await s.setJSON("bet:" + bet.id, bet);
      return json({ ok: true, balance: balance - stake, bet });
    }
    return json({ error: "unknown action" }, 400);
  } catch (err) {
    console.error("bets", err);
    return json({ error: "Something went wrong. Try again in a sec." }, 500);
  }
};

export const config = { path: "/api/bets" };
