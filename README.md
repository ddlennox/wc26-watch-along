# Pub Kickoff

Where the lads are watching the Premier League, from Barnstaple to Malta.
Live at [pubkickoff.com](https://pubkickoff.com).

## What it does

- **Fixtures**: the next game for Man Utd, Chelsea, Spurs and Palace, straight from
  the live feed, plus Charlton's next game from `week.js`.
- **Match Centre**: live scores, results and fun-coin bets. No real money.
- **Table and title odds**: the live table, and the latest title prices from `week.js`.
- **Pubs**: ten football pubs in each of six towns.
- **Who's Watching Where**: post a plan, join someone else's, share it on WhatsApp.

## Keeping it fresh

Only `week.js` needs updating by hand: TV picks, Charlton's games and title prices.
Past games drop off by themselves, so if nobody touches it the site still shows the
right Premier League fixtures.

## Files

| File | What it is |
| --- | --- |
| `index.html`, `styles.css` | The page and its look |
| `week.js` | The hand-updated bits |
| `pubs.js` | The pubs and towns |
| `app.js` | Fixtures, countdown, title odds, watch board |
| `matchcentre.js`, `matchcentre.css` | Scores and bets panel |
| `extras.js`, `tables.js` | Town filter, weather, league table |
| `netlify/functions/` | `scores`, `standings`, `plans` and `bets`, each at `/api/<name>` |
| `netlify/lib/` | Code the functions share, including how odds are worked out |

## Settings (in Netlify)

- `FOOTBALL_DATA_TOKEN`: key for football-data.org. Needed for live data.
- `GROUP_CODE`: optional. Set it and people must enter that code once before they can
  post, join or bet. Looking around stays open to everyone.

## Good to know

- Bets only count at the odds the server set, and only before kick-off.
- Plans can only be deleted from the phone or browser that posted them. They hide
  themselves six hours after kick-off.
- Names aren't passwords. A mate could still bet as you.

## Deploying

Pushing to `main` deploys to Netlify. Run `npm install` then `npm test` first.
