# Statecraft roadmap: running a country, not just fighting

**Goal.** Make War a simulator of governing a nation, where war is one tool among many rather than the whole game. Each country also has a home front: crime, drugs, borders, laws, culture, media, religion, loyalty and public trust. The leader governs all of it, and does so while threats of war keep rising, partly because of events at home and partly because of what the leader is told is happening abroad, true or not.

**Pace.** The game keeps real pace: laws take months to bite, culture shifts over years, and investigations reveal the truth slowly. The design target from the pacing plan still holds:

- about an hour of check-ins a day;
- a cabinet that runs things on standing orders while you're away (up to 7 days);
- nothing that forces you to wait idle.

**Tone.** It should feel like the real world, a little more dangerous. Systems model real tradeoffs and real constituencies. Every social or religious stance is a policy lever that different societies reward or punish differently, by their own values. The game takes no side on them.

These phases are numbered 16 to 25, after the Citizens phases (8 to 15). They belong to the nation game, so both editions get them.

---

## Phase 16: Government, cabinet and loyalty

The foundation that every later phase uses.

- [x] **Power blocs** inside each country, each with approval and influence that change with your decisions:
  - military;
  - security services;
  - business;
  - labour;
  - clergy;
  - media;
  - youth;
  - regional elites.
- [x] **Cabinet** with named ministers (defence, interior, foreign, finance, intelligence, health, justice). Each has competence, ideology and personal loyalty. Ministers execute standing orders while you're away, can resign in protest, and can leak.
- [x] **Regime type and its rules:**
  - democracy: elections, term limits, a legislature that must authorise wars and pass laws;
  - hybrid: managed elections;
  - autocracy: no vote, but coup risk;
  - theocracy;
  - junta.

  Changing regime type is itself a crisis.
- [x] **Approval and legitimacy,** separate from stability. Approval comes from voters; legitimacy is whether the blocs accept your right to rule. Losing either brings protests, impeachment, a lost election, or a coup.
- [x] **Daily brief** (the "President's Daily Brief"). Five to ten items each real day, mixing intelligence, domestic and world news. Each item carries a confidence level (high, moderate, low) and its source. This is the main daily check-in screen.
- [x] **Agency loyalty.** Each agency has a loyalty score and internal factions:
  - foreign intelligence, domestic intelligence, military intelligence, police;
  - officers can be loyal, careerist or rogue;
  - purges cost competence;
  - neglect breeds rogue cells.
- [x] **CHECKPOINT:** play two real weeks as the USA and as Iran. Does the daily brief carry the session? (playtest suggested, see FEEDBACK.md)

## Phase 17: Crime, drugs and cartels

- [x] **Organised crime** per province: strength, revenue, violence, and corruption of local officials. Real starting values for known hotspots:
  - Mexico;
  - Colombia;
  - the Golden Triangle;
  - the Balkans;
  - West Africa transit;
  - Central America.
- [x] **The drug trade** as a flow network:
  - production regions (coca, opium, synthetic labs) feed transit routes, which feed consumer markets;
  - prices and purity respond to seizures, so pressure in one place displaces the trade elsewhere;
  - consumer countries suffer overdoses, addiction, crime and lost productivity;
  - the money launders through banks, real estate and casinos.
- [x] **Cross-border effects.** A strong Mexican cartel raises US overdose deaths, US border crime and US political pressure. Guns flow back the other way. Remittances and trade tie the two economies together.
- [x] **Responses,** each with real costs and side effects:
  - policing, border security, financial tracking (anti-money-laundering), extradition treaties;
  - joint operations with the producer state;
  - designating cartels as terrorist organisations;
  - military strikes on labs, with or without the host's consent, which brings a sovereignty crisis;
  - decriminalisation or legalisation.
- [x] **Crime and policing at home.** Crime rate, prison population, police funding and trust, gun laws, gang violence and its spillover into stability.
- [x] **CHECKPOINT:** a US run where Mexico's cartels grow unchecked for a year, then one where the US strikes them. (playtest suggested, see FEEDBACK.md)

## Phase 18: Borders and immigration

- [x] **Immigration policy:**
  - open, managed (quotas by skill and family) or closed;
  - asylum rules;
  - border enforcement level;
  - an amnesty or deportation programme.
- [x] **Who moves and why.** Migration flows come from wars, collapse, crime, climate, wages and repression. They follow real corridors (Central America to the US, North Africa and the Middle East to Europe, Venezuela to Colombia, Ukraine to the EU).
- [x] **Effects that cut both ways:**
  - labour supply and wages;
  - demographics (ageing societies need workers);
  - fiscal cost versus tax take;
  - remittances to home countries;
  - integration over time;
  - the receiving society's mood, depending on its values and how fast the change comes.
- [x] **Emigration and brain drain.** Repression, war or collapse sends doctors, engineers and the young abroad. Openness and opportunity bring them in.
- [x] **Diplomacy of migration:** deals to hold migrants in transit countries (money for enforcement), refugee quotas, and using migrants as pressure (opening a border on purpose).
- [x] **CHECKPOINT:** a Germany run through a large refugee wave. (playtest suggested, see FEEDBACK.md)

## Phase 19: Laws and domestic policy (done, v0.69)

- [x] **A law book** per country: laws you propose, which pass through whatever your regime type requires. Each law has supporters and opponents among the blocs and the public, an implementation delay, and enforcement costs. Areas:
  - taxes;
  - healthcare;
  - education;
  - pensions;
  - minimum wage;
  - housing;
  - energy;
  - drugs;
  - guns;
  - speech;
  - protest;
  - surveillance;
  - emergency powers.
- [x] **Social and family law** as policy levers:
  - marriage;
  - sexuality;
  - abortion;
  - divorce;
  - religion in schools;
  - dress codes;
  - censorship of content.

  Each setting is scored against the society's current values. Moving far ahead of or behind your people costs approval with the blocs that disagree. Abroad, it changes how like-minded and opposed nations see you (opinion, aid, sanctions, tourism and talent flows). The game rewards matching or shaping your society, not any particular stance.
- [x] **Courts and constitution.** Laws can be struck down by courts unless you pack them, ignore them or change the constitution. Each of those is a legitimacy cost.
- [x] **Emergency powers and martial law:** suspend laws during war or unrest, with a legitimacy cost that grows the longer they last.
- [x] **CHECKPOINT:** pass a contested law in a democracy and an autocracy and compare.

## Phase 20: Society, culture and religion (done, v0.69)

- [x] **A society model** per country, as a set of slow-moving value axes:
  - religiosity;
  - traditional to progressive;
  - individualist to collectivist;
  - trust in institutions;
  - nationalism;
  - tolerance of outsiders.

  Start from real survey-style data per country. Values differ by region and generation.
- [x] **Generational drift.** Values move a little each year through education, media, prosperity, urbanisation, migration and events (wars, scandals, terror attacks).
- [x] **Religion:**
  - state religion, official secularism, or neutrality;
  - funding religious institutions;
  - clergy as a power bloc;
  - religious minorities and tension between them;
  - cross-border religious solidarity (for example, intervening for co-religionists abroad).
- [x] **Shaping culture deliberately** through:
  - the education curriculum;
  - national holidays and symbols;
  - funding the arts;
  - state religion;
  - and the media (Phase 21).

  Change is slow. Pushing too hard causes backlash, protest movements and emigration.
- [x] **Social movements** that arise on their own (labour, religious revival, youth protest, nationalist, separatist). Each wants something you can grant, co-opt or suppress.
- [x] **CHECKPOINT:** a 6-month real-time test that a determined media and education policy measurably moves one value axis, with the expected backlash.

## Phase 21: Media, propaganda and information war (done, v0.69)

- [x] **The media landscape** per country:
  - state broadcasters;
  - private outlets with owners and slants;
  - social media platforms (domestic or foreign);
  - press freedom and trust in media.
- [x] **Your levers:**
  - fund state media;
  - license, regulate or close outlets;
  - pressure owners;
  - censor topics;
  - throttle or ban platforms;
  - run campaigns.
- [x] **Entertainment as messaging.** Commission or favour TV series, films and influencers that carry chosen themes (patriotism, faith, family, tolerance, an enemy image), and pick the society you want projected. It works slowly and through Phase 20's value drift, and heavy-handed propaganda erodes trust.
- [x] **Information operations abroad:**
  - foreign-language broadcasting;
  - covert influence campaigns on other nations' social media;
  - election interference with exposure risk;
  - and the same done to you, countered by your own counter-disinformation agency.
- [x] **War support.** Public support for a war rises or falls with how it's framed, casualties, coverage and leaks. In a democracy a war that loses support must end or costs you the next election.
- [x] **CHECKPOINT:** build up support for a war with Iran from 30% to 60% through media alone, and see what it costs.

## Phase 22: Intelligence you can't fully trust (done, v0.70)

- [x] **Uncertain intelligence.** Reports about other nations' actions (a chemical attack, a missile test, troop massing, a nuclear programme) arrive with a confidence level and sometimes they are wrong. The truth is stored and comes out later through investigations, leaks, inspections or history.
- [x] **False flags, deliberate.** You can order a false-flag attack to create a reason for war, through your agencies. Its chance of exposure depends on agency competence, loyalty and how many people know. Exposure is catastrophic: legitimacy collapses, allies leave, and there may be a tribunal or regime change.
- [x] **False flags, rogue.** Disloyal factions inside your own agencies, or inside foreign ones, can stage or fake incidents without orders to push you toward a war they want. This includes fabricated evidence of a chemical attack, staged border clashes, and doctored intercepts. You decide whether to act on it, investigate, or purge.
- [x] **False flags by mistake.** Misidentification and errors: a shoot-down blamed on the wrong country, a missile misattributed, a source that lied. These come with a real chance that you start the wrong war.
- [x] **Investigations and inquiries.** You can order an investigation into any incident, before or after acting. It takes real days, costs political capital, and can be obstructed by the very faction that staged it.
- [x] **Leaks and whistleblowers.** Officers who disagree can leak to the press. That can save you from a bad war or sink you for a hidden one.
- [x] **CHECKPOINT:** a staged chemical-weapons report pushes the player toward war, and both acting and investigating lead to believable outcomes.

## Phase 23: Ways to break a country without annexing it (done, v0.70)

- [x] **Regime change by invasion,** as the US did in Iraq in 2003:
  - defeat the army;
  - take the capital;
  - dissolve the government;
  - run an occupation authority;
  - install or hold elections for a friendly government;
  - then leave, or stay.

  The country stays independent on the map but becomes a client state.
- [x] **Occupation and its aftermath:**
  - de-baathification-style purges that throw officials and soldiers out of work;
  - insurgency that grows from them and from foreign fighters;
  - sectarian conflict;
  - reconstruction contracts;
  - casualties at home;
  - a war that can drag on for years at real pace.
- [x] **Decapitation and disarmament without occupation:**
  - strike leadership, nuclear or chemical sites, the air force or the navy;
  - impose no-fly zones and blockades;
  - destroy capability while leaving the state standing (and angry).
- [x] **Strangling a state:** sanctions, blockades, cutting it off from banks and markets (SWIFT-style), and seizing its central bank reserves, until the regime collapses or digs in.
- [x] **Proxy and covert war:** arm and train rebels, fund opposition parties, support a coup, back a separatist movement. Proxies have their own goals and may turn on you.
- [x] **Failed states and blowback.** Collapsed states breed refugees (Phase 18), terrorism (Phase 24), drug production (Phase 17) and warlords, and the world remembers who broke them.
- [x] **CHECKPOINT:** a US-led regime change in a mid-sized country, played for 3 real months.

## Phase 24: Internal security and terrorism (done, v0.70)

- [x] **Terror groups** with cells across borders, motives (religious, nationalist, ideological) and state sponsors. Blowback from wars and occupations feeds them.
- [x] **Domestic extremism** from polarisation, economic pain and cultural backlash (Phase 20).
- [x] **Counter-terrorism:**
  - surveillance powers;
  - watch lists;
  - border screening;
  - special forces raids;
  - drone strikes abroad.

  It trades civil liberties against security, and abuses can surface later.
- [x] **Attacks as turning points.** A major attack reshapes public mood, values and the law book overnight. It is a prime moment for real and false flags (Phase 22).
- [x] **CHECKPOINT:** survive a major attack in a democracy without losing the next election.

## Phase 25: Deeper economy and daily life (done, v0.70)

- [x] **Inflation, interest rates and a central bank** that can be independent or captured. Unemployment, inequality, strikes, and cost-of-living protests.
- [x] **Public health:** pandemics with real policy choices (lockdowns, vaccines, borders), overdose crises (Phase 17), and healthcare capacity.
- [x] **Housing, energy prices and food prices** feeding approval directly.
- [x] **Corruption:** officials skim, and contracts go to cronies. Anti-corruption drives can be genuine or a cover for purges.
- [x] **Real-world news hooks.** Real headlines also map to domestic effects (a real overdose report, a real border surge, a real strike).
- [x] **CHECKPOINT:** full statecraft playtest: one real month as Mexico, balancing cartels, the US and elections.

---

## More ideas in the same spirit

- **Defections.** Generals, scientists or spies defect, bringing secrets and a diplomatic crisis.
- **Hostage diplomacy.** Detained foreigners are used as bargaining chips; prisoner swaps.
- **Elections abroad that you can sway,** and blowback when it's discovered.
- **Assassinations,** of foreign scientists, dissidents abroad or rival leaders. They are high-risk, and exposure brings sanctions and revenge.
- **Sanctions-busting networks,** shadow fleets for oil, and front companies.
- **Sovereign wealth funds and debt-trap diplomacy:** buying ports and infrastructure abroad for influence.
- **Water and climate conflict:** dams on shared rivers, droughts, crop failures, climate migration.
- **Pandemic origin disputes:** blame, cover-ups and investigations, the same structure as Phase 22.
- **Arms sales as foreign policy,** including selling to both sides.
- **Show trials and political prisoners:** silencing rivals, at a cost abroad.
- **Succession crises** in autocracies when a leader ages or dies.
- **Memorials and historical memory:** official history shapes nationalism and grievances with neighbours.
- **Your own security detail:** a trusted guard, or one infiltrated by a faction. Coup attempts as live events you respond to hour by hour.

## Order of work

Phase 16 comes first, because every later system reports through the cabinet, the blocs and the daily brief. Phases 17 and 18 come next: crime and migration connect neighbours in a way players feel quickly. Phases 19 to 21 (laws, society, media) belong together. Phase 22 depends on 16 and 21. Phase 23 builds on the existing war, peace and puppet systems. Phases 24 and 25 tie the rest together.

Size: 51 tasks and 10 checkpoints, comparable to Phases 1 to 7 combined.
