/* Pub Kickoff main page: name box, fixtures, countdown, title odds and the watch
   board. Uses WEEK (week.js) and PUBS/TOWNS (pubs.js). matchcentre.js fetches
   /api/scores and hands each result over through the "pk:scores" event. */

const $id = (id) => document.getElementById(id);
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function mapsLink(p){ return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(p.name + " " + p.addr); }

// ---------- STORAGE AND SERVER CALLS ----------
const Saved = {
  get(k){ try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } },
  set(k, v){ try { localStorage.setItem(k, v); } catch (e) {} }
};
let deviceKey = Saved.get("wcwa::key");
if (!deviceKey) {
  deviceKey = [...crypto.getRandomValues(new Uint8Array(20))].map((b) => b.toString(16).padStart(2, "0")).join("");
  Saved.set("wcwa::key", deviceKey);
}

// Every read and write of plans and bets goes through here. If a group code has
// been switched on, it asks once and remembers it. Throws with a readable message.
async function pkFetch(url, opts = {}, retried){
  const headers = { "x-device-key": deviceKey, "x-group-code": encodeURIComponent(Saved.get("wcwa::code")) };
  if (opts.body) headers["content-type"] = "application/json";
  let r, j;
  try { r = await fetch(url, { cache: "no-store", method: opts.method || "GET", headers, body: opts.body ? JSON.stringify(opts.body) : undefined }); j = await r.json(); }
  catch (e) { throw new Error("Can't reach the server. Check your signal and try again."); }
  if (r.status === 401 && j.needCode && !retried && !opts.quiet) {
    const code = prompt("What's the group code? Ask in the group chat if you don't know it.");
    if (code) { Saved.set("wcwa::code", code.trim()); return pkFetch(url, opts, true); }
  }
  if (!r.ok || j.error) throw Object.assign(new Error(j.error || "Something went wrong."), { data: j });
  return j;
}
window.pkFetch = pkFetch;

// ---------- DATES (always UK time, wherever the phone is) ----------
const UK = "Europe/London";
const ukParts = (utc, o) => Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: UK, ...o }).formatToParts(new Date(utc)).map((p) => [p.type, p.value]));
const ukDay = (utc) => { const p = ukParts(utc, { weekday: "short", day: "numeric", month: "short" }); return `${p.weekday} ${p.day} ${p.month}`; };
const ukTime = (utc) => { const p = ukParts(utc, { hour: "numeric", minute: "2-digit", hour12: true }); return `${p.hour}:${p.minute}${p.dayPeriod.toLowerCase().replace(/[^apm]/g, "")}`; };

// ---------- FIXTURES ----------
const GROUNDS = {
  ARS:"Emirates Stadium", AVL:"Villa Park", BOU:"Vitality Stadium", BRE:"Gtech Community Stadium", BHA:"Amex Stadium",
  CHE:"Stamford Bridge", COV:"Coventry Building Society Arena", CRY:"Selhurst Park", EVE:"Hill Dickinson Stadium", FUL:"Craven Cottage",
  HUL:"MKM Stadium", IPS:"Portman Road", LEE:"Elland Road", LIV:"Anfield", MCI:"Etihad Stadium", MUN:"Old Trafford",
  NEW:"St James' Park", NOT:"City Ground", SUN:"Stadium of Light", TOT:"Tottenham Hotspur Stadium"
};
const MATCH_LENGTH = 2 * 3600000;
const label = (g) => g.home + " v " + g.away;
let FEED = {};
try { FEED = JSON.parse(Saved.get("pk::scores")) || {}; } catch (e) {}

function tvFor(match, utc){
  if (WEEK.tv[match]) return WEEK.tv[match];
  const p = ukParts(utc, { weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false });
  return p.weekday === "Sat" && p.hour === "15" && p.minute === "00" ? "Not on UK TV" : "Check TV listings";
}
window.tvFor = tvFor;

const stillOn = (utc) => new Date(utc).getTime() + MATCH_LENGTH > Date.now();
const charltonGames = () => WEEK.charlton.filter((g) => stillOn(g.utc)).sort((a, b) => new Date(a.utc) - new Date(b.utc));

// One card per club: the four Prem clubs from the live feed, Charlton from week.js.
function nextGames(){
  const prem = (FEED.ours || []).filter((g) => stillOn(g.utc) || g.label).map((g) => ({
    match: label(g), utc: g.utc, venue: GROUNDS[g.homeTla] || "", ch: tvFor(label(g), g.utc), odds: g.odds, home: g.home, away: g.away,
    live: g.label && g.hScore != null ? `${g.label} · ${g.hScore}–${g.aScore}` : ""
  }));
  const c = charltonGames()[0];
  if (c) prem.push({ match: c.match, utc: c.utc, venue: `${c.venue} · ${c.comp || "Championship"}`, ch: c.tv || tvFor(c.match, c.utc) });
  return prem.sort((a, b) => new Date(a.utc) - new Date(b.utc));
}

// Every game we know a kick-off for, so typing or tapping one brings its date along.
function knownGames(){
  const m = new Map();
  [...(FEED.live || []), ...(FEED.upcoming || []), ...(FEED.featured || [])].forEach((g) => m.set(label(g), g.utc));
  charltonGames().forEach((g) => m.set(g.match, g.utc));
  return m;
}
window.matchUtc = (match) => knownGames().get(match) || null;

function renderFixtures(){
  const games = nextGames();
  $id("engFixtures").innerHTML = games.map((f) => {
    const p = ukParts(f.utc, { weekday: "short", day: "2-digit", month: "short" });
    const o = f.odds ? [[f.home, f.odds.HOME], ["Draw", f.odds.DRAW], [f.away, f.odds.AWAY]] : [];
    return `<div class="eng ${f.live ? "live" : ""}">
      <div class="date">${p.weekday.toUpperCase()}<span>${p.day}</span>${p.month.toUpperCase()}</div>
      <div>
        <div class="match">${esc(f.match)}</div>
        <div class="meta"><b>${f.live ? esc(f.live) : ukTime(f.utc)}</b> · ${esc(f.venue)}</div>
        ${o.length ? `<div class="odds1x2">${o.map(([t, d]) => `<span class="o"><i>${esc(t)}</i> ${d.toFixed(2)}</span>`).join("")}</div>` : ""}
      </div>
      <div class="ch">${esc(f.ch)}</div>
    </div>`;
  }).join("") + (FEED.ours ? "" : '<div class="empty">Waiting for the live fixtures…</div>');
  $id("weekNote").textContent = WEEK.note;
  $id("matchOptions").innerHTML = [...knownGames().keys(), "Another game"].map((o) => `<option value="${esc(o)}">`).join("");

  const cards = [];
  const r = FEED.round;
  if (r && r.from) cards.push(["This Matchweek", (ukDay(r.from) === ukDay(r.to) ? ukDay(r.from) : `${ukDay(r.from)} – ${ukDay(r.to)}`) + ` · matchweek ${r.md}`]);
  const after = charltonGames()[1];
  if (after) cards.push(["Charlton After That", `${ukDay(after.utc)} · ${after.match} · ${ukTime(after.utc)}`]);
  cards.push(["Final Day", "Sun 30 May 2027 · all kick off together"]);
  $id("keyDates").innerHTML = cards.map(([t, d]) => `<div class="kd"><div class="t">${esc(t)}</div><div class="d">${esc(d)}</div></div>`).join("");
}

function renderCountdown(){
  const el = $id("countdown"), now = Date.now(), games = nextGames();
  const next = games.find((g) => new Date(g.utc).getTime() > now);
  const on = games.find((g) => g.live || (new Date(g.utc).getTime() <= now && stillOn(g.utc)));
  if (on) { el.innerHTML = `<div class="what" style="color:var(--lime);font-weight:700;max-width:none">⚽ ${esc(on.match)} is on now. Get to the pub!</div>`; return; }
  if (!next) { el.innerHTML = '<div class="what">Next fixtures on their way.</div>'; return; }
  const s = Math.floor((new Date(next.utc) - now) / 1000);
  const cell = (n, l) => `<div class="cell"><div class="num">${String(n).padStart(2, "0")}</div><div class="lab">${l}</div></div>`;
  el.innerHTML = cell(Math.floor(s / 86400), "Days") + cell(Math.floor(s / 3600) % 24, "Hrs") + cell(Math.floor(s / 60) % 60, "Min") + cell(s % 60, "Sec") +
    `<div class="what">until ${esc(next.match)} · ${ukDay(next.utc)}</div>`;
}

document.addEventListener("pk:scores", (e) => {
  if (!e.detail.ours) return; // keep the last good copy if the feed is down
  FEED = e.detail;
  Saved.set("pk::scores", JSON.stringify(FEED));
  renderFixtures(); renderCountdown();
});

// ---------- TITLE ODDS ----------
const OUR_TLAS = { CHE:"Chelsea", TOT:"Spurs", CRY:"Palace", MUN:"Man Utd" };
const ordinal = (n) => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th","st","nd","rd"][n % 10] || "th");

function tableProse(t){
  t = t.map((r) => ({ ...r, team: r.team.replace(" Hove", "") })); // the feed says "Brighton Hove"
  const [a, b, c, d] = t, gap = a.pts - b.pts;
  const lead = gap ? `${a.team} top the table on ${a.pts} points after ${a.p} games, ${gap} clear of ${b.team}.` : `${a.team} and ${b.team} are level at the top on ${a.pts} points.`;
  const ours = t.filter((r) => OUR_TLAS[r.tla]).map((r) => `${OUR_TLAS[r.tla]} ${ordinal(r.pos)} on ${r.pts}`);
  return `${lead} ${c.team} are third on ${c.pts} and ${d.team} fourth on ${d.pts}. Our lot: ${ours.slice(0, -1).join(", ")} and ${ours[ours.length - 1]}.`;
}
function renderOutright(){
  $id("oddsTag").textContent = "title prices from " + ukDay(WEEK.outrightDate + "T12:00:00Z");
  $id("outrightList").innerHTML = WEEK.outright.map((t, i) => {
    const [n, d] = t.p.split("/").map(Number);
    const w = Math.max(4, Math.round(100 * d / (n + d))); // the chance the price implies
    const ours = Object.values(OUR_TLAS).includes(t.team);
    return `<div class="odds-row ${ours ? "eng-row" : ""}"><span class="rank">${i + 1}</span><span class="team">${esc(t.team)}${ours ? " ⭐" : ""}</span>
      <span class="track"><span class="fill" style="width:${w}%"></span></span><span class="price">${esc(t.p)}</span></div>`;
  }).join("");
}
async function loadProse(){
  try {
    const j = await (await fetch("/api/standings", { cache: "no-store" })).json();
    if (j.table && j.table.length > 3 && j.table[0].p) $id("oddsIntro").textContent = "Who's lifting the Prem in May? " + tableProse(j.table);
  } catch (e) {}
}

// ---------- NAME ----------
let myName = Saved.get("wcwa::me");
const meInput = $id("meName");
const sameName = (a, b) => !!a && !!b && a.toLowerCase() === b.toLowerCase();
function updateWho(){ $id("whoPill").textContent = myName ? "✓ " + myName : ""; renderPlans(); }
meInput.value = myName;
meInput.addEventListener("input", () => { myName = meInput.value.trim(); Saved.set("wcwa::me", myName); updateWho(); });

// ---------- WATCH BOARD ----------
let PLANS = null, boardDown = false;
const formMsg = (t, ok) => { const m = $id("planMsg"); m.textContent = t; m.classList.toggle("ok", !!ok); };

async function loadPlans(){
  try { PLANS = (await pkFetch("/api/plans")).plans; boardDown = false; }
  catch (e) { boardDown = true; }
  $id("syncNote").innerHTML = boardDown ? "<b>Can't reach the board right now.</b> It'll keep trying." : "";
  renderPlans();
}

function shareLink(p){
  const lines = [`⚽ ${p.match}${p.utc ? ` (${ukDay(p.utc)}, ${ukTime(p.utc)})` : ""}`, `📍 ${p.venue}, ${p.town}${p.time ? ` · ${p.time}` : ""}`,
    p.open ? `${p.who}'s going. Who's in?` : `${p.who} will be there.`, `${location.origin}/#${p.id}`];
  return "https://wa.me/?text=" + encodeURIComponent(lines.join("\n"));
}

function renderPlans(){
  const el = $id("planList");
  if (!PLANS) { el.innerHTML = `<div class="empty">${boardDown ? "The board isn't loading. Try again in a minute." : "Loading the board…"}</div>`; return; }
  if (!PLANS.length) { el.innerHTML = '<div class="empty">No plans posted yet. Be the first: pick a game above and say where you\'ll be. ⚽</div>'; return; }
  const linked = location.hash.slice(1);
  el.innerHTML = PLANS.map((p) => {
    const goers = p.joining || [], iAmIn = goers.some((n) => sameName(n, myName));
    return `<div class="plan ${p.id === linked ? "hit" : ""}" id="${esc(p.id)}">
      <div><div class="match">${esc(p.match)}</div>
        <div class="badges"><span class="badge town">${esc(p.town)}</span>${p.open ? '<span class="badge open">Join welcome</span>' : '<span class="badge closed">Closed plan</span>'}
        ${p.utc ? `<span class="badge">${ukDay(p.utc)} · ${ukTime(p.utc)}</span>` : ""}</div></div>
      <div class="venue">📍 <b>${esc(p.venue)}</b>${p.time ? " · " + esc(p.time) : ""}</div>
      <div class="host">Posted by <b>${esc(p.who)}</b></div>
      ${p.note ? `<div class="note">${esc(p.note)}</div>` : ""}
      <div class="goers">${goers.length ? `Also going: <b>${goers.map(esc).join(", ")}</b>` : "No one's joined yet"}</div>
      <div class="actions">
        ${(p.open && !p.mine) || iAmIn ? `<button class="join ${iAmIn ? "in" : ""}" data-act="join">${iAmIn ? "✓ You're in. Tap to drop out" : "Count me in"}</button>` : ""}
        <a class="share" href="${esc(shareLink(p))}" target="_blank" rel="noopener">Share on WhatsApp</a>
        ${p.mine ? '<button class="del" data-act="del">Delete</button>' : ""}
      </div></div>`;
  }).join("");
}
$id("planList").addEventListener("click", async (e) => {
  const b = e.target.closest("button[data-act]"); if (!b) return;
  const p = PLANS.find((x) => x.id === b.closest(".plan").id); if (!p) return;
  if (b.dataset.act === "del" && !confirm("Delete this plan?")) return;
  if (b.dataset.act === "join" && !myName) { alert("Add your name at the top first."); meInput.focus(); return; }
  b.disabled = true;
  try {
    if (b.dataset.act === "del") await pkFetch("/api/plans?id=" + encodeURIComponent(p.id), { method: "DELETE" });
    else await pkFetch("/api/plans", { method: "POST", body: { action: "join", id: p.id, name: myName, going: !(p.joining || []).some((n) => sameName(n, myName)) } });
  } catch (err) { alert(err.message); }
  loadPlans();
});

$id("addPlan").addEventListener("click", async () => {
  const val = (id) => $id(id).value.trim();
  const plan = { who: myName, match: val("pMatch"), town: val("pTown"), venue: val("pVenue"), time: val("pTime"), note: val("pNote"), open: $id("pJoin").checked };
  plan.utc = window.matchUtc(plan.match);
  if (!myName) { formMsg("Pop your name in at the top first so the lads know it's you."); meInput.focus(); return; }
  if (!plan.match) { formMsg("Which game are you watching?"); return; }
  if (!plan.venue) { formMsg("Where are you watching it?"); return; }
  const btn = $id("addPlan"); btn.disabled = true; btn.textContent = "Posting…"; formMsg("");
  try {
    const { id } = await pkFetch("/api/plans", { method: "POST", body: { action: "create", plan } });
    ["pMatch", "pVenue", "pTime", "pNote"].forEach((f) => { $id(f).value = ""; });
    formMsg("Posted. Hit Share to tell the group.", true);
    history.replaceState(null, "", "#" + id);
    await loadPlans();
  } catch (e) { formMsg(e.message); }
  btn.disabled = false; btn.textContent = "Post my plan";
});

function refreshVenues(){
  const names = PUBS.filter((p) => p.town === $id("pTown").value).map((p) => `<option value="${p.name}">`); // names in pubs.js are already HTML-safe
  $id("venueOptions").innerHTML = names.join("") + '<option value="Mine (watching at home)">';
}
$id("pTown").innerHTML = TOWNS.map((t) => `<option>${t}</option>`).join("");
$id("pTown").addEventListener("change", refreshVenues);

// ---------- START ----------
renderFixtures(); renderCountdown(); setInterval(renderCountdown, 1000);
renderOutright(); loadProse(); setInterval(loadProse, 600000);
refreshVenues(); updateWho();
loadPlans().then(() => { const t = /^#p_/.test(location.hash) && $id(location.hash.slice(1)); if (t) t.scrollIntoView({ block: "center" }); });
setInterval(() => { if (!document.hidden) loadPlans(); }, 20000);
