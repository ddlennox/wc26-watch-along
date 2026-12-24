// Fun-coin odds, worked out from this season's results. Each team gets an attack
// and a defence rating from goals scored and conceded, pulled towards average
// early in the season, then a simple goals model gives win/draw/win chances.

const PULL = 5; // how many "average" games to mix in
const MARGIN = 1.05;

export function ratings(finished) {
  const teams = {};
  const team = (id) => (teams[id] ||= { p: 0, gf: 0, ga: 0 });
  let hg = 1.5 * 20, ag = 1.25 * 20, n = 20; // sensible defaults before a ball is kicked
  for (const m of finished) {
    const h = m.score?.fullTime?.home, a = m.score?.fullTime?.away;
    if (h == null || a == null) continue;
    const H = team(m.homeTeam?.id), A = team(m.awayTeam?.id);
    H.p++; H.gf += h; H.ga += a;
    A.p++; A.gf += a; A.ga += h;
    hg += h; ag += a; n++;
  }
  const muH = hg / n, muA = ag / n, mu = (muH + muA) / 2;
  const rate = (id, k) => {
    const t = teams[id] || { p: 0, gf: 0, ga: 0 };
    return (t[k] + PULL * mu) / (t.p + PULL) / mu;
  };
  return { muH, muA, rate };
}

const poisson = (l) => {
  const out = [Math.exp(-l)];
  for (let i = 1; i <= 12; i++) out.push((out[i - 1] * l) / i);
  return out;
};

export function oddsFor(r, homeId, awayId) {
  const h = poisson(r.muH * r.rate(homeId, "gf") * r.rate(awayId, "ga"));
  const a = poisson(r.muA * r.rate(awayId, "gf") * r.rate(homeId, "ga"));
  let H = 0, D = 0, A = 0;
  h.forEach((x, i) => a.forEach((y, j) => { if (i > j) H += x * y; else if (i < j) A += x * y; else D += x * y; }));
  const price = (p) => Math.min(26, Math.max(1.05, Math.round(100 / (p * MARGIN)) / 100));
  return { HOME: price(H), DRAW: price(D), AWAY: price(A) };
}
