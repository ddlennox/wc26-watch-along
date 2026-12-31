/* The only file that needs a human touch. Everything else on the page comes
   from the live feed. Past games drop off by themselves.
   Last checked: 31 Dec 2026. */
const WEEK = {
  // Optional one-liner under the fixtures heading. Leave "" for none.
  note: "",

  // UK TV picks, keyed "Home v Away" exactly as the fixture cards show them.
  // Anything missing shows "Not on UK TV" (Saturday 3pm) or "Check TV listings".
  tv: {
    "Leeds v Everton": "Sky", "Brighton v Man Utd": "TNT", "Bournemouth v Aston Villa": "Sky",
    "Chelsea v Newcastle": "Sky", "Man City v Spurs": "Sky",
    "Arsenal v Brentford": "Sky", "Brighton v Bournemouth": "Sky", "Everton v Aston Villa": "Sky",
    "Forest v Hull": "Sky", "Sunderland v Liverpool": "Sky", "Crystal Palace v Chelsea": "Sky",
    "Fulham v Spurs": "Sky", "Ipswich v Coventry": "Sky", "Leeds v Man City": "Sky",
    "Man Utd v Newcastle": "Sky",
    "Coventry v Everton": "TNT", "Aston Villa v Man Utd": "Sky", "Bournemouth v Ipswich": "Sky",
    "Spurs v Leeds": "Sky", "Brentford v Brighton": "Sky",
    "Arsenal v Newcastle": "Sky", "Brighton v Man City": "TNT", "Crystal Palace v Spurs": "Sky",
    "Everton v Brentford": "Sky", "Forest v Bournemouth": "Sky", "Sunderland v Coventry": "Sky",
    "Man Utd v Liverpool": "Sky", "Leeds v Chelsea": "Sky",
    "Liverpool v Everton": "TNT", "Chelsea v Forest": "Sky", "Bournemouth v Fulham": "Sky",
    "Coventry v Leeds": "Sky", "Hull v Crystal Palace": "Sky", "Spurs v Sunderland": "Sky",
    "Man City v Arsenal": "Sky", "Brentford v Man Utd": "Sky",
    "Leeds v Bournemouth": "Sky", "Ipswich v Spurs": "TNT", "Man Utd v Chelsea": "Sky",
    "Everton v Newcastle": "Sky", "Fulham v Man City": "Sky", "Arsenal v Liverpool": "Sky",
    "Aston Villa v Bournemouth": "TNT", "Crystal Palace v Brentford": "TNT", "Hull v Sunderland": "TNT",
    "Man Utd v Brighton": "TNT", "Coventry v Liverpool": "TNT", "Everton v Leeds": "TNT",
    "Fulham v Forest": "TNT", "Newcastle v Chelsea": "TNT", "Spurs v Man City": "TNT",
    "Ipswich v Arsenal": "TNT",
    "Arsenal v Fulham": "TNT", "Man City v Newcastle": "Sky", "Liverpool v Hull": "Sky",
    "Forest v Man Utd": "Sky", "Brighton v Spurs": "Sky",
    "Fulham v Leeds": "Sky", "Hull v Man City": "TNT", "Spurs v Liverpool": "Sky",
    "Aston Villa v Chelsea": "Sky", "Man Utd v Arsenal": "Sky"
  },

  // Charlton aren't in the free feed. Add games as they're confirmed.
  charlton: [
    { match: "Swansea v Charlton", utc: "2027-01-01T15:00:00Z", venue: "Swansea.com Stadium", tv: "Sky+" },
    { match: "Charlton v Rotherham", utc: "2027-01-09T15:00:00Z", venue: "The Valley", comp: "FA Cup" },
    { match: "Charlton v Watford", utc: "2027-01-17T12:00:00Z", venue: "The Valley", tv: "Sky" },
    { match: "Charlton v Middlesbrough", utc: "2027-01-23T15:00:00Z", venue: "The Valley" },
    { match: "Bolton v Charlton", utc: "2027-01-26T19:45:00Z", venue: "Toughsheet Stadium", tv: "Sky+" },
    { match: "Sheffield United v Charlton", utc: "2027-01-30T15:00:00Z", venue: "Bramall Lane" },
    { match: "Charlton v Wolves", utc: "2027-02-06T12:30:00Z", venue: "The Valley", tv: "Sky" },
    { match: "Portsmouth v Charlton", utc: "2027-02-13T12:30:00Z", venue: "Fratton Park", tv: "Sky" },
    { match: "Charlton v Burnley", utc: "2027-02-16T19:45:00Z", venue: "The Valley", tv: "Sky+" },
    { match: "Charlton v Cardiff", utc: "2027-02-20T15:00:00Z", venue: "The Valley" },
    { match: "Bristol City v Charlton", utc: "2027-02-27T12:30:00Z", venue: "Ashton Gate", tv: "Sky+" },
    { match: "Charlton v West Ham", utc: "2027-03-02T19:45:00Z", venue: "The Valley", tv: "Sky+" }
  ],

  // Premier League title prices. Real bookmaker prices only, with the date.
  outrightDate: "2026-12-30",
  outright: [
    { team: "Arsenal", p: "2/9" }, { team: "Liverpool", p: "9/1" }, { team: "Man City", p: "12/1" },
    { team: "Brighton", p: "14/1" }, { team: "Chelsea", p: "50/1" }
  ]
};
