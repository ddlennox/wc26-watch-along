import { getStore } from "@netlify/blobs";
import { json } from "../lib/shared.mjs";
import { ratings, oddsFor } from "../lib/odds.mjs";

// Live, upcoming and recent Premier League games from football-data.org, cached
// for 45s so a crowd of friends stays inside the free 10-calls-a-minute limit.
// It also saves what the other functions need:
//   results - finished games, used to settle bets
//   book    - games open for betting, with kick-off and the only odds accepted
//   form    - last five results per club, for the table

const TOKEN = process.env.FOOTBALL_DATA_TOKEN || "";
const API = "https://api.football-data.org/v4/competitions/PL/matches";
const CACHE_MS = 45 * 1000;
const HOUR = 3600000;

const OURS = ["MUN", "CHE", "TOT", "CRY"];
const SHORT = {
  MUN: "Man Utd", TOT: "Spurs", BHA: "Brighton", NOT: "Forest", LEE: "Leeds",
  COV: "Coventry", IPS: "Ipswich", HUL: "Hull",
};

const store = () => getStore({ name: "pl-scores", consistency: "strong" });
const nameOf = (t) => SHORT[t?.tla] || t?.shortName || t?.name || "TBC";
const at = (m) => new Date(m.utc).getTime();
const WINNER = { HOME_TEAM: "HOME", AWAY_TEAM: "AWAY", DRAW: "DRAW" };

export function build(matches, now = Date.now()) {
  const live = [], upcoming = [], recent = [], results = {}, book = {}, form = {};
  const done = matches.filter((m) => m.status === "FINISHED" || m.status === "AWARDED");
  const strengths = ratings(done);

  for (const m of matches) {
    const ft = m.score?.fullTime || {};
    const g = {
      id: m.id, utc: m.utcDate, status: m.status, md: m.matchday || null,
      home: nameOf(m.homeTeam), away: nameOf(m.awayTeam),
      homeTla: m.homeTeam?.tla || "", awayTla: m.awayTeam?.tla || "",
      hScore: ft.home ?? null, aScore: ft.away ?? null,
    };
    if (m.status === "IN_PLAY" || m.status === "PAUSED") {
      live.push({ ...g, label: m.status === "PAUSED" ? "HT" : m.minute ? m.minute + "'" : "LIVE" });
    } else if (done.includes(m)) {
      recent.push(g);
      results[m.id] = { finished: true, winner: WINNER[m.score?.winner] || null, h: g.hScore, a: g.aScore };
    } else if (m.status === "CANCELLED") {
      results[m.id] = { finished: true, winner: null, h: null, a: null };
    } else if ((m.status === "SCHEDULED" || m.status === "TIMED") && at(g) > now - 2 * HOUR) {
      g.odds = oddsFor(strengths, m.homeTeam?.id, m.awayTeam?.id);
      upcoming.push(g);
      if (at(g) > now) book[m.id] = { utc: g.utc, home: g.home, away: g.away, odds: g.odds };
    }
  }

  const soonest = (a, b) => at(a) - at(b);
  live.sort(soonest); upcoming.sort(soonest); recent.sort((a, b) => at(b) - at(a));

  for (const g of [...recent].reverse()) {
    const w = results[g.id].winner;
    if (!w) continue;
    (form[g.homeTla] ||= []).push(w === "DRAW" ? "D" : w === "HOME" ? "W" : "L");
    (form[g.awayTla] ||= []).push(w === "DRAW" ? "D" : w === "AWAY" ? "W" : "L");
  }
  for (const k in form) form[k] = form[k].slice(-5).join(",");

  // One card per club we follow: the game they're playing now, or their next one.
  const plays = (g, c) => g.homeTla === c || g.awayTla === c;
  const ours = [...new Set(OURS.map((c) => [...live, ...upcoming].find((g) => plays(g, c))).filter(Boolean))].sort(soonest);
  const featured = upcoming.filter((g) => OURS.some((c) => plays(g, c))).slice(0, 8);

  const next = live[0] || upcoming[0];
  let round = null;
  if (next) {
    // Rearranged games would stretch the dates, so stay within five days of the next one.
    const days = matches.filter((m) => m.matchday === next.md)
      .map((m) => m.utcDate).filter((u) => Math.abs(new Date(u) - at(next)) < 5 * 24 * HOUR).sort();
    round = { md: next.md, from: days[0], to: days[days.length - 1] };
  }

  return {
    feed: { live, upcoming: upcoming.slice(0, 20), recent: recent.slice(0, 10), ours, featured, round },
    results, book, form,
  };
}

export default async () => {
  if (!TOKEN) return json({ configured: false, updated: new Date().toISOString() });
  const s = store();
  const cached = await s.get("feed", { type: "json" }).catch(() => null);
  // A copy saved by an older version of this function has no "ours", so rebuild it.
  if (cached?.body?.ours && Date.now() - cached.ts < CACHE_MS) return json(cached.body);

  try {
    const res = await fetch(API, { headers: { "X-Auth-Token": TOKEN } });
    if (!res.ok) throw new Error("upstream " + res.status);
    const { feed, results, book, form } = build((await res.json()).matches || []);
    const ts = Date.now();
    const body = { configured: true, updated: new Date(ts).toISOString(), ...feed };
    await Promise.all([
      s.setJSON("results", { ts, results }), s.setJSON("book", { ts, book }),
      s.setJSON("form", { ts, form }), s.setJSON("feed", { ts, body }),
    ]);
    return json(body);
  } catch (err) {
    console.error("scores", err);
    if (cached) return json({ ...cached.body, stale: true });
    return json({ configured: true, error: "The live feed isn't answering.", live: [], upcoming: [], recent: [], ours: [], featured: [] });
  }
};

export const config = { path: "/api/scores" };
