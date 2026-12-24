import test from "node:test";
import assert from "node:assert/strict";
import { build } from "../netlify/functions/scores.mjs";
import { settleBet, balanceOf } from "../netlify/functions/bets.mjs";
import { isCurrent } from "../netlify/functions/plans.mjs";

const NOW = Date.parse("2026-12-26T14:00:00Z");
const team = (tla) => ({ id: tla, tla, shortName: tla });
const game = (id, h, a, utcDate, status = "TIMED", hs = null, as = null) => ({
  id, utcDate, status, matchday: 17, homeTeam: team(h), awayTeam: team(a),
  score: { winner: hs == null ? null : hs > as ? "HOME_TEAM" : hs < as ? "AWAY_TEAM" : "DRAW", fullTime: { home: hs, away: as } },
});
const season = [
  game(1, "CHE", "AVL", "2026-12-20T15:00:00Z", "FINISHED", 0, 2),
  game(2, "ARS", "MUN", "2026-12-20T16:30:00Z", "FINISHED", 3, 2),
  game(3, "COV", "CHE", "2026-12-26T12:30:00Z", "IN_PLAY", 1, 0),
  game(4, "TOT", "BOU", "2026-12-26T15:00:00Z"),
  game(5, "MUN", "CRY", "2026-12-27T16:30:00Z"),
  game(6, "CHE", "TOT", "2026-12-30T20:00:00Z"),
  game(7, "TOT", "ARS", "2026-12-26T13:30:00Z"),
];

test("one card per club, live games first, shared games shown once", () => {
  assert.deepEqual(build(season, NOW).feed.ours.map((g) => g.id), [3, 7, 5]);
});

test("only games that haven't kicked off can be bet on, at sane odds", () => {
  const { book } = build(season, NOW);
  assert.deepEqual(Object.keys(book), ["4", "5", "6"]);
  for (const g of Object.values(book)) {
    const total = Object.values(g.odds).reduce((s, o) => s + 1 / o, 0);
    assert.ok(total > 1.03 && total < 1.07, "implied chances add up to about 105%, got " + total);
  }
});

test("form and results come from finished games", () => {
  const { form, results } = build(season, NOW);
  assert.equal(form.CHE, "L"); assert.equal(form.AVL, "W");
  assert.deepEqual(results[1], { finished: true, winner: "AWAY", h: 0, a: 2 });
});

test("bets settle once and the balance adds up", () => {
  const bet = { who: "David", stake: 25, odds: 1.86, selection: "HOME", status: "open" };
  assert.equal(balanceOf("david", [bet]), 975);
  assert.equal(settleBet(bet, { finished: true, winner: "HOME", h: 2, a: 0 }), true);
  assert.equal(settleBet(bet, { finished: true, winner: "HOME", h: 2, a: 0 }), false);
  assert.equal(balanceOf("David", [bet]), 1022);
  const off = { who: "Joe", stake: 50, odds: 2, selection: "DRAW", status: "open" };
  settleBet(off, { finished: true, winner: null });
  assert.equal(off.status, "void"); assert.equal(balanceOf("Joe", [off]), 1000);
});

test("plans drop off after the game", () => {
  assert.equal(isCurrent({ utc: "2026-12-26T12:30:00Z", created: 0 }, NOW), true);
  assert.equal(isCurrent({ utc: "2026-12-25T12:30:00Z", created: NOW }, NOW), false);
  assert.equal(isCurrent({ created: NOW - 15 * 86400000 }, NOW), false);
});
