# Citizens: playing as people, not just nations

*Design for the second layer of Iron Meridian. The tasks that build it are Phases 8–15 of
ROADMAP.md. Written 2026-12-06 from the player's brief.*

## The idea

The world never ends, so it needs more than one way to live in it. Today you play a
government. With Citizens you can instead play a person inside a country: a chip-making
industrialist, a real-estate developer, a banker, a politician, an intelligence officer, a
journalist or a lawyer. Several people can live in the same country at once. Three players
might all run chip companies in the United States and compete for the same fabs, engineers
and government contracts. One of them might secretly work for Beijing. If they are caught,
they are investigated, charged and tried under that country's real legal system, and they
can lose everything.

The two layers feed each other.
- **Nations shape people.** Taxes, subsidies, sanctions, wars, interest rates, disasters and
  the rule of law decide which businesses can thrive, and where.
- **People shape nations.** Companies make the chips that modern armies need and pay the taxes
  that fund the budget. Spies move technology across borders. Citizens can run for office and
  become the head of state.

## 1. Seats and roles

A world has two kinds of seat.

| Seat | How many | What you control |
|---|---|---|
| **Head of state** | At most one human per nation. The AI governs when it is empty. | Everything the game has today: budget, army, diplomacy, research, laws. |
| **Citizen** | Any number per nation. | Your own character: wealth, companies, property, career, relationships and secrets. |

**Archetypes** (starting packages, not cages; a character can change course later):

| Archetype | Starts with | Ambition |
|---|---|---|
| Industrialist | Capital and a sector licence (semiconductors, energy, steel, defence, pharma, aerospace, shipping, agriculture, mining, software) | Dominate a strategic industry |
| Real-estate developer | Capital and a land bank | Build cities, ride and survive property cycles |
| Financier | A bank or fund | Lend, invest, trade, take companies over |
| Politician | A party seat and a constituency | Reach high office, perhaps head of state |
| Officer | A military rank | Command, procurement influence, perhaps a coup |
| Intelligence officer | Clearance and a desk | Run agents and catch traitors |
| Journalist | A newsroom | Investigate, expose and shape opinion |
| Lawyer | A practice | Defend, prosecute, and pick up the trials of other players |

**One character or many?**
- **Solo:** you may run several characters (the brief's "multiple players"), switching between
  them like slots.
- **Shared worlds:** each person gets one character by default, so nobody can be their own spy
  and their own victim. The host can relax this rule.

**Lifespan:**
- Characters age with game time. A 40-year-old has decades of game time ahead.
- They can fall ill, retire or die (from illness, war, or a death sentence where the world
  rules allow it).
- An heir or chosen successor inherits what the law allows, so a family can last as long as
  the world.

## 2. Where citizens fit the existing economy

Nothing is counted twice. Today a nation's GDP is the sum of its provinces' GDP. Citizens
split that into sectors:

- **Sectors:** each nation's GDP divides into about 14 sectors, using real shares from World
  Bank sector data plus estimates for the strategic ones: semiconductors, energy, steel and
  heavy industry, real estate and construction, finance, defence, shipping and logistics,
  pharma, software, media, agriculture, mining and rare earths, aerospace and space.
- **Companies:** each sector in each nation is served by companies. At first these are
  computer-run incumbents, which are fictional firms modelled on the real market structure
  (for example "a national champion holding 60% of Taiwan's chip output"). Real brands and
  real executives are not used.
- **Revenue:** a company earns its market share × the sector's output, plus exports.
  Corporate and income taxes flow into the national treasury, so a thriving private sector
  funds the head of state's budget.
- **New world goods:** semiconductors, rare earths and specialist equipment join steel, oil
  and uranium on the world market.
  - Advanced units (drones, fighters, missiles, satellites) and late technologies need chips.
  - A chip shortage slows military production and growth.
  - A head of state can impose chip export controls, and a blockade of a chip-making nation
    shakes the whole world.

## 3. Companies

- **Founding:** choose a sector, a headquarters nation and capital. Registration takes time
  and money that scale with each country's ease of doing business. Some sectors (defence,
  banking, nuclear, media in some states) need a licence that the government can refuse.
- **Facilities on the map:** fabs, factories, refineries, mines, towers, ports and data
  centres. Each one depends on what the game already models:
  - terrain and land cover;
  - infrastructure level;
  - the power grid (renewables vs oil);
  - water (fabs need lots);
  - the local workforce and education;
  - distance to ports.

  Building takes months of game time.
- **Supply chains:** every sector has inputs and outputs. A fab needs power, water, specialist
  equipment and rare earths, so an embargo or a war far away can starve it.
- **Competition:** prices, quality and capacity move market share between companies, human
  and computer alike. Three players in the same sector really compete.
- **Research ladders:** each industry has its own technology ladder. Chips go from 28nm to
  2nm, with yields that start poor. Pharma has a drug pipeline with trial risk, and software
  has its own ladder. Rival companies' research can be stolen.
- **Finance:**
  - profit-and-loss and a balance sheet;
  - bank loans, bonds and dividends;
  - listing on the stock exchange;
  - mergers, acquisitions and hostile takeovers;
  - bankruptcy.
- **People:** hire executives, who are computer-run or other players, with salaries and
  loyalty. Insiders with access are how secrets leak.
- **The state:**
  - subsidies (a "Chips Act" from the head of state);
  - government procurement (the army buys from domestic defence firms);
  - export controls and sanctions;
  - in some regimes, nationalization or pressure to pay bribes.
- **War and disaster:** facilities in bombed or occupied provinces are damaged or seized.
  Earthquakes, floods and pandemics hit operations, and insurance pays out in part.

## 3a. The office: a place, not an open world

Running a company should feel like owning one, so every company has a headquarters you can
see and move around in. It is deliberately limited: one building, viewed floor by floor,
with no streets to walk and no open world.

- **The view:**
  - A side-on cutaway of your building, drawn in the game's own style.
  - A lift panel moves you between the floors you control. The rest of the building is
    shown but closed to you (other tenants, or empty floors to let).
  - Behind the windows is your real headquarters city: its name, local time of day, and the
    season and weather the simulation already tracks.
  - You switch between the world map and the office with one button. On a phone, the
    building fits naturally in portrait.
- **Starting small, growing upward:**
  - You begin in a small rented suite on a low floor. The building fits the city:
    - a four-storey office block in Port-au-Prince;
    - a mid-rise in Warsaw;
    - a glass tower in New York, Shanghai or Dubai.
  - As headcount grows, you have to take more space. The steps are:
    1. a suite;
    2. a whole floor;
    3. several floors;
    4. buying the building;
    5. one day, building your own tower. That is a real-estate project, so a
       real-estate player could build it, or own the building you rent in and be your
       landlord.
  - Rent comes from the city's economy, and later from land prices.
- **Floors and rooms do real work.** You choose what each floor is for, and at what quality
  (bare, standard or premium). Possible uses:

  | Room | Effect |
  |---|---|
  | Open-plan desks | Space for staff |
  | Engineering lab | Faster company research |
  | Clean-room pilot line | Small-scale chip research, before you own a full fab |
  | Trading floor | Needed for a financier's trading business |
  | Server room | Runs the company's systems; a target for cyber attacks |
  | Legal department | Fewer fines, stronger defence in court |
  | Security office and secure room | Fewer leaks and traces; badge logs give counter-intelligence evidence |
  | Cafeteria | Better staff morale |
  | Boardroom | Where meetings and deals happen |
  | Your executive office | Your desk, the hub of the screen |

  Better space improves morale and recruiting, and impresses investors and clients.
- **A living office:**
  - Staff figures fill the desks, one figure for a group of employees, so a growing
    company visibly fills up.
  - They work the city's local hours: lights come on in the morning and the floors empty at
    night.
  - World events show up in the building:
    - desks go empty for remote work during a pandemic;
    - an earthquake cracks walls;
    - blackout curtains go up in wartime;
    - a strike leaves picket signs in the lobby;
    - reporters wait at the door during a scandal;
    - police carry out evidence boxes in a raid;
    - a stranger waits in reception: perhaps a buyer, perhaps a foreign handler.
- **Your desk is the main menu:**
  - the computer opens the company dashboards;
  - the phone takes and makes calls, with contacts voiced by Claude;
  - the inbox holds offers, summonses and secret messages;
  - the window looks out over the city.
- **The boardroom:**
  - Invite players or computer-run contacts to a meeting, where deals are negotiated and
    signed.
  - Visitors are a risk: a guest can plant a listening device, and only a security sweep
    finds it.
- **Other limited spaces** use the same idea of one place rather than a world:
  - a single room for archetypes without a company (a campaign office, a newsroom, a law
    office, an intelligence station);
  - the courtroom where trials are staged (Phase 14);
  - a prison cell if things go badly.

## 4. Real estate and finance

- **Land:**
  - Every province has land prices driven by GDP, population growth, infrastructure, distance
    to cities, and the risk of war or disaster.
  - A map mode shows prices.
  - Buy land, get permits (zoning can be slow, or bribable), and build homes, offices, malls,
    logistics parks or hotels.
  - Collect rents against vacancies.
- **Cycles:**
  - Mortgages and interest rates link to the national debt model.
  - Booms, bubbles and crashes are tied to financial-crisis events.
  - A refugee wave or a war on the border moves prices.
- **Exchanges:**
  - Each major economy gets a stock exchange, with indexes, market capitalizations, initial
    offerings, and trading in human and computer companies.
  - Players can own pieces of each other's firms.
  - Insider trading is possible, illegal, and detectable.

## 5. Espionage and treason

- **Becoming a spy:** a character can start with a secret allegiance to another nation, or be
  recruited later. A foreign intelligence service makes an offer: money, ideology, or
  coercion with kompromat. The handler is that nation's computer intelligence service, or its
  head of state if a human holds the seat.
- **What a spy does depends on access:**
  - steal a company's research and hand it to a foreign firm or state;
  - leak state secrets if their role carries clearance (army positions, nuclear status, war
    plans), which feeds the existing fog-of-war and intelligence systems;
  - sabotage a facility;
  - trade on stolen information;
  - run influence operations;
  - recruit others.
- **Traces:** every act may leave evidence, depending on tradecraft, the size of the act, and
  the target nation's counter-intelligence budget. Examples:
  - payments into offshore accounts;
  - wealth that can't be explained;
  - meetings with foreign contacts;
  - a leaked document traced back through a canary trap.
- **Being caught:**
  - Counter-intelligence (the existing spy system, extended to people) builds a suspicion score
    and opens investigations: surveillance warrants, informants, financial audits.
  - Other players can blow the whistle, and journalists can dig.
  - Endings: arrest; defection or exfiltration before arrest; being turned into a double
    agent; or a spy swap between governments, which is a diplomatic act.
- **Penalties:**
  - Treason is the most serious crime in the game. The consequences are prison, seizure of
    assets, ruin of your companies' reputations, loss of clearances, and in some countries
    execution.
  - The world rules decide whether player characters can be executed. An heir inherits
    whatever was not seized.

## 6. Courts: realistic proceedings

**Legal systems differ by country**, built from real indices: rule of law, judicial
independence, jury or bench trials, common or civil law, military tribunals, the death
penalty, and the likelihood of show trials. Being caught in a democracy with strong courts is
very different from being caught in an authoritarian state.

**Crimes:** treason, espionage, bribery and corruption, fraud, insider trading, tax evasion,
sanctions evasion, money laundering, antitrust, and war profiteering. Civil courts handle
lawsuits between companies, such as intellectual-property theft and breach of contract.

**The case pipeline**, in game time with real-time notifications:
1. Investigation.
2. Charges and arrest, with warrants.
3. Bail hearing: denied for flight risks and foreign agents.
4. Discovery.
5. Plea bargaining: cooperate, name your handler, take a lesser sentence.
6. Trial: openings, witnesses, experts, cross-examination, closing arguments.
7. Verdict.
8. Sentencing within the country's guidelines.
9. Appeals up to the supreme court.
10. A pardon or commutation by the head of state, who might be a player.

**How verdicts are decided:**
- The game decides outcomes from the facts. Each piece of evidence has a strength and an
  admissibility (illegally gathered evidence can be thrown out where courts are strong).
  Lawyer quality, judicial independence and political pressure set the odds.
- Claude writes the proceedings in a courtroom register: opening statements, testimony
  excerpts, the reading of the verdict. As with the monthly Chronicle, it uses only those
  facts and invents nothing that would change the outcome.
- Defendants choose how to plead and whether to testify. A player can be the defence lawyer
  and choose strategies; another can prosecute.
- A court docket and a live trial view let everyone watch.

**Prison and its aftermath:**
- Sentences run in game time.
- From prison a character can still appeal, cut deals and write memoirs, but most actions are
  locked.
- Release, exile and prisoner exchanges are all possible.

## 7. Citizen politics and society

- **Political influence:** parties, campaign donations, and lobbying. Lobbying moves the
  policies that heads of state set, such as tariffs, subsidies, taxes and export controls.
- **Running for office:** in democracies, elections (already in politics.js) can have player
  candidates, and the winner takes the head-of-state seat. In authoritarian states the route
  is patronage, loyalty, purges, or a coup by officers.
- **Media:** journalists publish investigations that move reputation, markets and court cases.
  Scandals happen.
- **Corruption:** bribes buy permits and contracts and leave traces like any other crime.
- **Ambitions instead of victory:**
  - a world rich list and market-cap rankings;
  - power and influence rankings;
  - citizen achievements;
  - business and court pages in the Meridian Chronicle.

## 8. Shared worlds (multiplayer)

- **Who can join:** the host creates a world and shares the game with friends. Because of how
  Claude artifacts work, players must be people the game can be shared with: members of your
  organization, or guests you invite. Strangers can't join.
- **One clock, many hands:**
  - Exactly one open browser runs the simulation at a time. It holds a lease in the
    database, renewed every few seconds, and if that player leaves, another open browser
    takes over.
  - Everyone else sends their orders through a command queue that the clock-holder applies.
  - The world is saved as chunked snapshots, as today, and live updates travel over the
    room channel, which keeps nothing itself.
- **When nobody is online:** the world waits, then catches up (within limits) when the next
  player arrives, as solo saves do today. Each player gets a personal briefing of what
  happened while they were away, including arrests.
- **Speed and pausing:** in shared worlds, speed is set by the host or by a vote. Nobody can
  pause the world for everyone.
- **Secrets:**
  - A player's secret allegiance, offshore account and private messages live in their
    private storage, where other players' screens never show them.
  - Honest disclosure: this is a game among friends, not a vault. Whoever controls the game's
    code (the artifact's owner or editors) could in principle change it to read secrets. The
    game says so in the lobby.
- **Between players:**
  - presence, chat and private messages;
  - binding contracts the game enforces: share sales, loans, supply deals, and payments for
    services, including illicit ones that leave traces.
- **World rules** chosen at creation:
  - whether player characters can be executed;
  - one character per person or several;
  - whether purges are allowed;
  - how much catch-up is allowed;
  - the economy's difficulty.

## 9. Computer-run people

The world needs people even when only one human is playing.

- Every nation gets computer-run citizens: business leaders who own the incumbent firms,
  politicians, intelligence officers, judges and journalists.
- Their names come from name lists that fit each country.
- They act on the same rules as players, including spying, corruption and being prosecuted.
- Claude can voice them in conversations, as it already does for foreign leaders.

## 10. Risks and decisions for the player

1. **Scope.** This roughly doubles the game, at about 60 sessions. The plan builds and
   playtests solo first (Phases 8–11, with the office in Phase 9b), then multiplayer (Phase
   12), then espionage and courts (Phases 13–14), so each part is playable before the next
   starts.
2. **Pace.** The real-time pace that suits a head of state may feel slow for a trader.
   Citizens may need "standing orders", meaning rules their character follows while the
   player is away.
3. **Fictional companies.** Real-world brands and executives stay out. Market structure is
   real; the names are invented.
4. **Executions of player characters** are off by default, and the host can enable them.
5. **Trust in shared worlds** is honest-client, as described in section 8.
