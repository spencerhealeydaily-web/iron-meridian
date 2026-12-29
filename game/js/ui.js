import {flankPreview} from './flankPreview.js';
import {localOrders} from './localOrders.js';
import {availableAims,willingness} from './warAims.js';
import {warBrief} from './warBrief.js';
import {SUPPORT_NAMES,supportChoices,requestSupport,cancelSupport} from './operationSupport.js';
import {LEVELS,controlOf} from './operationControl.js';
import {activeAssaults,orderSummary,startAssault,withdrawAssault,setOperationLevel,setOperationLimit,decideOperation,reinforcementCandidates,reinforceAssault} from './assault.js';
import {businessHTML,businessAction} from './stateBusiness.js';
import {remaining as contractHours} from './serviceRecords.js';
import {assignCommand,mandates} from './regions.js';
import {optionsFor,fieldForecast} from './fieldOrders.js';
import {inbox,meeting,incoming} from './briefingRoom.js';
import {dayOf,morningMeeting,startMeeting,citation} from './morning.js';
import {terrainType,distributeScenes,surveyURL} from './aerialPlans.js';
import {sectors} from './strongpoints.js';
import {ashore,battery,batteries,shields,guards} from './posture.js';
import {conference} from './conference.js';
import { openLocalCity } from './localcity.js';
import { arrangeDesk } from './desk.js';
import { legislationHTML, legislationClick } from './legislation.js';
import { integrity } from './integrity.js';
import { marchPlan } from './march.js';
import { projectFor, held, quote, submitPlan } from './development.js';
import { hospital, benefit, operation, serviceRules } from './services.js';
import { armyStrength, recovery } from "./sim.js";
import { captureGoal, rules, operates, marchStep, captureSummary, holdHours } from './territory.js';
import { moraleOf } from './empire.js';
// DOM UI: top bar, dossier panels, drawer tabs, modals.
import { PACE, UNITS, UNIT_ORDER, BUILDINGS, BLD_ORDER, TECHS, BRANCHES, TECH_BY_ID, RES_LABEL } from './data.js';
import { getB, fmtDate, fmtCal, nowCal, hourFrac, RATE, calMs } from './state.js';
import {
  op, atWar, allied, hasTreaty, enemiesOf, treatiesOf, nationStrength, armyDomain, armySpeed, returnPort, moveArmy, extendMove, pathDays, build, recruit, canBuild, canRecruit,
  bCost, uCost, station, formation, trainingHours, rush, rushCost, cancelItem, provOutput, buyTech, splitArmy, splitCounts, splitByType, canMerge, mergeInto, mergeAt, declareWar, makePeace, addTreaty, cancelTreaty, gift, sanction, launchNukes,
  nukeDelivery, mdLevel, dailyIncome, hasT, nm, pn, fmtB, fmtPop, maxHP, TREATY_NAME, missing, findPath,
} from './sim.js';
import { neighborsOf } from './ai.js';
import { talk, consult, claudeState, PROPOSAL_LABEL, negotiate, briefing, chronicleClaude, chronicleAuto, headlineToItem , aiAsk, aiIsSite, siteAiState, enableClaude, disableClaude } from './claude.js';
import { chronicles, dateline } from './chronicle.js';
import { SCENARIO_DEFAULT, TENSION, AGGR, scenarioLabel } from './scenario.js';
import { METRICS, nationStats, ranking, history, growth } from './stats.js';
import { achProgress } from './achievements.js';
import { scoreRanking, papers, numbersLine } from './empire.js';
import { KIT, personnel, aircraftOf, shipsOf, fmtK, troopsOf, orderStrength } from './forces.js';
import { handbookHTML } from './handbook.js';
import { Tour, tourSeen } from './tutorial.js';
import { realState, describe as realDescribe, problem as realProblem, applyRealItem, decidePending } from './realnews.js';
import { LEADERS, isDemocracy } from './personality.js';
import { stabParts, approval, protestIn } from './politics.js';
import { masterOf, puppetsOf, reparationsOf } from './peace.js';
import { DOCTRINES, setDoctrine, doctrineOf, resolveAlarm, detection, basing, secondStrike, SURVIVE, siloSurvival, RUNGS, escLevel, rungOf, ruleResponse, leaveNPT, ARMS, armsProblem, armsOf } from './nuclear.js';
import { leaderOf } from './personality.js';
import { PATHS, choosePath, devScale } from './devpath.js';
import { renewShare, civOil } from './energy.js';
import { techCost, knownBy, transferable } from './techtrade.js';
import { asatProblem, asatStrike, spaceUp } from './space.js';
import { activeEvents, finCrisis } from './events.js';
import { maxLevel, armyUpgrade, upgradeProblem, upgradeArmy } from './upgrade.js';
import { refugeesIn, refugeesFrom, nationPop, refugeeStrain } from './pop.js';
import { rating, rate, interestDaily, borrowLimit, borrowProblem, borrow, repay, imfOffer, acceptIMF, underIMF, annualGDP } from './debt.js';
import { GOODS, price, buyPrice, sellPrice, BASE, capacity, trade, tradeProblem } from './market.js';
import { nukeCtx, secCtx, atkMult } from './sim.js';
import * as SEC from './security.js';
import { CHALLENGES, chalProgress } from './challenges.js';
import * as MIS from './missions.js';
import * as CARDS from './cards.js';
import * as CMD from './command.js';
import { unSanctionLoss } from './un.js';
import { ATTACKS, attackProblem, cyberAttack, chance as cyChance, fundDefense, defense as cyDefense, effectsOn } from './cyber.js';
import { SAT_EVERY, intelEstimate, inSight } from './spy.js';
import { OPS, level as spyLevel, ci as ciLevel, seen, knowsArsenal, fundNetwork, fundProblem, fundCI, opChance, opProblem as spyProblem, runOp } from './spy.js';
import { KINDS as UNK, P5, council, propose as unPropose, problem as unProblem, liveTally, regime, keepers } from './un.js';
import { decideOffer, offerDeal, offerBlock } from './correspondence.js';
import { RES, PRICE, itemLabel, dealProblem, valueDeal, acceptCounter, dealText } from './negotiate.js';
import { symbolURL, stackType, echelon, unitStyle, setUnitStyle } from './symbols.js';
import { sfx, sound, ambience } from './sound.js';
import { isRiver, hasBridge, demolishProblem, demolish, strikeProblem, strike, strikersFor } from './bridges.js';
import { BICON } from './icons.js';
import { buildingArt, unitArt } from './art.js';
import { WORKS, WORK_ORDER, workProblem, startWork, cancelWork, strikeWork, buildTime } from './works.js';
import { provSeason } from './seasons.js';
import { depotProblem, buildDepot, DEPOT } from './supply.js';
import {liftPool,airlift,available,fields,flightQuote,runway,supportBase} from './airbridge.js';
import {installations} from './operationsMap.js';
import {basePanel,requestBase} from './facilities.js';
import {investigate,sourceStatus} from './sources.js';
import {requestCheck,checkLabel,agentAvailable} from './corroboration.js';
import {briefing as reconBrief,describe,comparison} from './recon.js';
import {fleetStatus,offshore,openPort,escortCount,carrierReady,resupply} from './fleetDuty.js';
import {delivery,defense,magazine,platforms} from './strategic.js';
import { adNear, MISSILES as MSL, MSL_ORDER, stock, launchSite, launchMissiles, launchProblem, buyMissiles, buyProblem, coverage } from './missiles.js';
import { droneTargets, dispatchDrone, MISSIONS, setMission, clearMission, missionProblem, airRange, isAir } from './airwar.js';
import { opProblem, opEstimate, startOp, cancelOp, opProgress, STAGES, opThreats, threatLevel, pushThrough } from './ops.js';
import { PLAYER_COLOR } from './map.js';
import { FrontView } from './frontview.js';
import { UnitBar } from './unitbar.js';
import { govCtx } from './sim.js';
import * as SG from './strategist.js';
import * as FR from './frontier.js';
import * as CO from './cosmos.js';
import * as EG from './endgame.js';
import * as SW from './starwar.js';
import * as INC from './incidents.js';
const justified = (G, a, b) => INC.justified(G, a, b);
import * as IV from './intervene.js';
import * as TR from './terror.js';
import * as LV from './living.js';
import { AXES, LAWS, LAW_CATS, RELIGIONS, MOVES, socOf, lawFit, propose as proposeLaw, proposeProblem, odds as lawOdds, packCourts, answerMove, setReligion } from './society.js';
import { LICENSE, PLATFORMS, THEMES, CAMPAIGNS, mediaOf, reach, warSupport, setMedia, campaign, covertOp, opProblem as mediaOpProblem } from './media.js';
import { CITIZEN, POLICY, ASYLUM, PROGRAMS, ROUTES, push as migPush, setPolicy as setMigPolicy, holdDeal, dealProblem as holdProblem, dealCost, openBorder, openProblem, takeRefugees } from './migration.js';
import { MARKETS, CORRIDORS, DRUGLAW, GUN, setPolicy, jointOps, jointProblem, extradition, extraditionProblem, designate, strike as strikeLabs, strikeProblem as strikeLabsProblem, od100k, hotspots } from './crime.js';
import { dailyBrief, REGIMES, BLOCS, INFLUENCE, ROLES, OUTLOOKS, AGENCIES, PLACATE, CONF, gov as govOf, coupRisk, candidates, appoint, dismiss, setFunding, purge, oversight, placate, reform, reformProblem, agencyCost, legitimacy } from './government.js';

const $ = s => document.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmtN = v => (Math.abs(v) >= 1000 ? (v / 1000).toFixed(1) + 'k' : Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(1));
const costStr = c => [c.money ? '$' + fmtB(c.money) : '', c.manpower ? fmtN(c.manpower) + 'k troops' : '', c.steel ? fmtN(c.steel) + ' steel' : '', c.oil ? fmtN(c.oil) + ' oil' : '', c.uranium ? c.uranium + ' U' : ''].filter(Boolean).join(' · ');
const TICK_MS = { 1: 150000, 6: 25000, 24: 6250, 120: 1250 };

const ICONS = {
  ops: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
  nation: '<path d="M4 21V4m0 0h12l-2 4 2 4H4"/>',
  research: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/>',
  diplo: '<path d="M3 12h4l3-3 4 4 3-3h4M7 12l3 3m4-2l-2 2"/>',
  military: '<path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z"/>',
  nuclear: '<circle cx="12" cy="12" r="2"/><path d="M12 10l-3-6a9 9 0 0 1 6 0zm1.7 3l6.4.6a9 9 0 0 1-3 5.2zm-3.4 0l-3.4 5.8a9 9 0 0 1-3-5.2z"/>',
  log: '<path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/>',
  un: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c-3 3-3 13 0 16M12 4c3 3 3 13 0 16"/>',
  stats: '<path d="M4 20h16M7 16v-5M12 16V6M17 16v-8"/>',
  help: '<path d="M5 4h9a4 4 0 0 1 4 4v12H9a4 4 0 0 1-4-4z"/><path d="M5 16a4 4 0 0 1 4-4h9"/><path d="M10 7h5"/>',
  news: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 12h7M7 15h4"/>',
  brief: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 11h7M9 14h7M9 17h4"/><circle cx="9" cy="7.5" r="1"/>',
  crime: '<path d="M7 17l10-10M9.5 4.5l10 10a2.5 2.5 0 0 1-3.5 3.5l-10-10A2.5 2.5 0 0 1 9.5 4.5zM12 12l-4.5-4.5"/>',
  borders: '<path d="M3 12h18M3 12l4-4M3 12l4 4M21 12l-4-4M21 12l-4 4M12 4v4M12 16v4"/>',
  frontier: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4M10 10h4v4h-4z"/>',
  space: '<circle cx="12" cy="12" r="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-25 12 12)"/><circle cx="20" cy="6" r="1.2"/>',
  incidents: '<circle cx="10" cy="10" r="6"/><path d="M14.5 14.5L20 20M8.4 8.4a1.7 1.7 0 1 1 2.2 1.6c-.5.2-.6.5-.6 1M10 12.4v.4"/>',
  interv: '<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
  security: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  econ: '<path d="M3 3h7l11 11-7 7L3 10z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  laws: '<path d="M12 3v18M5 7h14M5 7l-3 7h6zM19 7l-3 7h6zM8 21h8"/>',
  media: '<path d="M3 6h14v10H3zM17 9l4-2v8l-4-2M7 20h6M10 16v4"/>',
  gov: '<path d="M3 21h18M5 21V10m14 11V10M9 21V10m6 11V10M3 10l9-6 9 6z"/>',
};
const TABS = [['brief', 'Situation room · Daily brief'], ['nation', 'Nation'], ['gov', 'Government'], ['econ', 'Economy and daily life'], ['laws', 'Laws and society'], ['media', 'Media and propaganda'], ['security', 'Terrorism and security'], ['crime', 'Crime and drugs'], ['borders', 'Borders and migration'], ['frontier', 'AI and automation'], ['research', 'Research'], ['stats', 'Statistics'],
  ['diplo', 'Diplomacy'], ['news', 'World news'], ['un', 'United Nations'], ['incidents', 'Incidents and intelligence'], ['interv', 'Interventions abroad'], ['space', 'Space'], ['ops', 'Operations: missions, decisions, covert ops'], ['military', 'Military'], ['nuclear', 'Nuclear'], ['log', 'Log'], ['help', 'Handbook']];
const HOME_TABS = new Set(['brief', 'nation', 'gov', 'econ', 'laws', 'media', 'security', 'crime', 'borders', 'frontier', 'research', 'stats']);

// research tree layout: one band per branch, column = depth in the prerequisite chain (computed once)
let _tl = null;
function techLayout() {
  if (_tl) return _tl; const depth = {}; const d = t => depth[t.id] ??= t.req.length ? 1 + Math.max(...t.req.map(r => TECH_BY_ID[r] ? d(TECH_BY_ID[r]) : 0)) : 0;
  for (const t of TECHS) d(t);
  const w = 170, h = 40, cw = 210, rh = 50; const pos = {}, bands = {}; let y = 0;
  for (const br of BRANCHES) {
    const list = TECHS.filter(t => t.br === br); const cols = {}; for (const t of list) (cols[depth[t.id]] ||= []).push(t);
    const rows = Math.max(...Object.values(cols).map(c => c.length)); bands[br] = y + 8;
    for (const [c, ts] of Object.entries(cols)) ts.forEach((t, k) => { pos[t.id] = { x: +c * cw, y: y + 8 + k * rh }; });
    y += rows * rh + 26;
  }
  const W = (Math.max(...Object.values(depth)) + 1) * cw; return (_tl = { pos, bands, w, h, W, H: y });
}
// resource icons for the top bar (inline SVG, drawn for the v0.58 command-post look)
const svgURL = b => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'>${b}</svg>`).replace(/'/g, '%27')}")`;
const BICON_SVG = k => `<path d="${BICON[k] || BICON.industry}"/>`;
const RES_NAME = { money: 'Treasury', manpower: 'Troops', steel: 'Steel', oil: 'Oil', uranium: 'Uranium', ammo: 'Munitions' };
const UNIT_VS = [['vs Infantry', 'INF'], ['vs Armor', 'ARM'], ['vs Air', 'AIR'], ['vs Ships', 'SEA']]; const ATK_MAX = 16, TOUGH_MAX = 420; // unit infographics
const RES_ICON = {
  Treasury: svgURL("<ellipse cx='12' cy='18' rx='8' ry='3' fill='#a8802f'/><rect x='4' y='14' width='16' height='4' fill='#c99a3e'/><ellipse cx='12' cy='14' rx='8' ry='3' fill='#f0c35a' stroke='#6d5520'/><rect x='4' y='9' width='16' height='5' fill='#c99a3e'/><ellipse cx='12' cy='9' rx='8' ry='3' fill='#ffd977' stroke='#6d5520'/><text x='12' y='11' font-size='5' text-anchor='middle' fill='#6d5520' font-family='sans-serif' font-weight='700'>$</text>"),
  Troops: svgURL("<path d='M4 13a8 7 0 0 1 16 0z' fill='#7d8a4e' stroke='#2c3118'/><rect x='3' y='12.5' width='18' height='2.2' rx='1' fill='#5f6a37' stroke='#2c3118'/><path d='M7 15h10l-1 5H8z' fill='#d9b48a'/><path d='M8 6.5q4-2 8 0' stroke='#a8b47a' fill='none'/>"),
  Steel: svgURL("<path d='M3 9l4-3h14l-4 3z' fill='#c9ced3'/><path d='M3 9h14v9H3z' fill='#8d949b'/><path d='M17 9l4-3v9l-4 3z' fill='#6b7178'/><path d='M3 9h14v9H3z' fill='none' stroke='#2a2e33'/>"),
  Oil: svgURL("<rect x='5' y='4' width='14' height='17' rx='2' fill='#2f3a2c' stroke='#0d110c'/><rect x='5' y='8' width='14' height='1.6' fill='#a8b47a'/><rect x='5' y='15' width='14' height='1.6' fill='#a8b47a'/><path d='M12 10.5c-1.6 2-2.2 3-2.2 3.9a2.2 2.2 0 0 0 4.4 0c0-.9-.6-1.9-2.2-3.9z' fill='#e2b24a'/>"),
  Munitions: svgURL("<path d='M5 20V10l2-5 2 5v10z' fill='#c9a24a' stroke='#3a2c0c'/><path d='M10 20V9l2-5 2 5v11z' fill='#d8b25a' stroke='#3a2c0c'/><path d='M15 20V10l2-5 2 5v10z' fill='#c9a24a' stroke='#3a2c0c'/><rect x='4' y='17' width='16' height='3' fill='#7a6a3a' stroke='#3a2c0c'/>"),
  Uranium: svgURL("<circle cx='12' cy='12' r='10' fill='#f2c230' stroke='#3a2f05'/><circle cx='12' cy='12' r='2' fill='#1a1606'/><path d='M12 10L9 4.8a8 8 0 0 1 6 0zM13.7 13l6 .1a8 8 0 0 1-3 5.2zM10.3 13l-3 5.3a8 8 0 0 1-3-5.2z' fill='#1a1606'/>"),
  Research: svgURL("<path d='M9 3h6M10 3v6l-5 10a2 2 0 0 0 1.8 2.8h10.4A2 2 0 0 0 19 19l-5-10V3' fill='#cfe3ea' stroke='#24343a' stroke-width='1.3'/><path d='M7.2 16h9.6l1.6 3.3a1 1 0 0 1-.9 1.4H6.5a1 1 0 0 1-.9-1.4z' fill='#5fb7c9'/><circle cx='11' cy='13' r='1' fill='#5fb7c9'/>"),
  Stability: svgURL("<path d='M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z' fill='#3b78d8' stroke='#0d1f3d'/><path d='M12 4.3l5.8 2.2v4.6c0 3.7-2.4 6.8-5.8 8.5z' fill='#6fa0ec'/><path d='M8 12l3 3 5-6' stroke='#fff' stroke-width='1.8' fill='none' stroke-linecap='round'/>"),
  Warheads: svgURL("<circle cx='11' cy='14' r='7' fill='#2a2b24' stroke='#0d0d0a'/><rect x='14' y='4' width='4' height='5' rx='1' transform='rotate(35 16 6.5)' fill='#4b4737'/><path d='M18 3l2-1M19 5l2.4.2M17 2l.3-1.8' stroke='#f0c35a' stroke-width='1.4' stroke-linecap='round'/><circle cx='8.5' cy='11.5' r='1.6' fill='#5b5c52'/>"),
};
// Research categories in the manner of Call of War: every technology sits in exactly one
const RCATS = [
  ['infantry', 'Infantry', ['sof1', 'inf2', 'inf3', 'land2', 'nvg', 'urb1', 'sof2', 'mtn2', 'land3']],
  ['armor', 'Armor', ['mech1', 'armor1', 'mob1', 'armor2', 'mob2', 'apsys', 'armor3']],
  ['artillery', 'Artillery & Air Defense', ['arty1', 'arty2', 'arty3', 'ad1', 'ad2', 'ew1', 'md1', 'md2', 'md3', 'md4']],
  ['air', 'Air', null],
  ['naval', 'Naval', null],
  ['support', 'Engineering', null],
  ['secret', 'Secret Weapons', null],
  ['intel', 'Intelligence & Cyber', null],
  ['economy', 'Economy', null],
  ['society', 'Society', null],
  ['ai', 'Artificial Intelligence', null],
  ['space', 'Space', null],
];
const RCAT_BR = { air: 'Air', naval: 'Sea', support: 'Engineering', secret: 'Strategic', intel: 'Intel', economy: 'Economy', society: 'Society', ai: 'AI', space: 'Space' };
let _rcatMap = null;
function rcatIds(k) {
  if (!_rcatMap) { _rcatMap = {}; const taken = new Set(); for (const [c, , ids] of RCATS) if (ids) { _rcatMap[c] = ids.filter(id => TECH_BY_ID[id]); ids.forEach(id => taken.add(id)); }
    for (const [c] of RCATS) if (!_rcatMap[c]) _rcatMap[c] = TECHS.filter(t => t.br === RCAT_BR[c] && !taken.has(t.id)).map(t => t.id);
    const placed = new Set(Object.values(_rcatMap).flat()); for (const t of TECHS) if (!placed.has(t.id)) (_rcatMap[{ Land: 'infantry', Society: 'society' }[t.br] || 'society'] ||= []).push(t.id); }
  return _rcatMap[k] || [];
}
const _depth = {}; function techDepth(id) { if (_depth[id] != null) return _depth[id]; const t = TECH_BY_ID[id]; return _depth[id] = t.req.length ? 1 + Math.max(...t.req.map(techDepth)) : 0; }

export class UI {
  constructor(G, map, hooks) {
    this.announcedFronts=new WeakSet(Object.values(G.S.fronts||{}));
    this.followBattles=false;
    this.G = G; this.map = map; this.hooks = hooks; this.tab = null; this.view = null; this.dip = null; this.moveMode = false; this.logFilter = 'all'; this.deltas = null; this.busy = false;
    // home affairs on the left, the world on the right; each panel opens beside its buttons
    const btn = ([k, l]) => `<button data-tab="${k}" title="${l}" aria-label="${l}"><svg viewBox="0 0 24 24">${ICONS[k]}</svg><span class="badge hidden"></span></button>`;
    $('#dockL').innerHTML = '<div class="dockh">Home</div>' + TABS.filter(([k]) => HOME_TABS.has(k)).map(btn).join('');
    $('#dock').innerHTML = '<div class="dockh">World</div>' + TABS.filter(([k]) => !HOME_TABS.has(k)).map(btn).join('');
    for (const d of ['#dock', '#dockL']) $(d).onclick = e => { const b = e.target.closest('button[data-tab]'); if (b) this.openTab(this.tab === b.dataset.tab ? null : b.dataset.tab); };
    this.front = new FrontView(this); this.ubar = new UnitBar(this); $('#frontBtn').onclick = () => this.front.toggle();
    $('#boxBtn').onclick = () => this.setBoxMode(!map.boxMode);
    { const L = { all: 'Troops: all', foes: 'Troops: ours + enemies', mine: 'Troops: ours' }; const order = ['all', 'foes', 'mine']; try { map.troops = localStorage.getItem('war.troops') || 'all'; } catch { map.troops = 'all'; } if (!L[map.troops]) map.troops = 'all';
      const show = () => { const b = $('#troopBtn'); b.textContent = L[map.troops]; b.classList.toggle('on', map.troops !== 'all'); b.setAttribute('aria-pressed', map.troops !== 'all'); }; show();
      $('#troopBtn').onclick = () => { map.troops = order[(order.indexOf(map.troops) + 1) % 3]; try { localStorage.setItem('war.troops', map.troops); } catch { } show(); map.invalidate?.(); this.toast({ all: 'Showing every force we can see.', foes: 'Showing our forces and our enemies\' only.', mine: 'Showing only our forces.' }[map.troops]); }; }
    { const setShut = v => { $('#modes').classList.toggle('shut', v); $('#modesBtn').textContent = v ? 'Show' : 'Hide'; try { localStorage.setItem('im-modes', v ? 'shut' : 'open'); } catch { } }; let shut = true; try { shut = localStorage.getItem('im-modes') !== 'open'; } catch { } setShut(shut); $('#modesBtn').onclick = () => setShut(!$('#modes').classList.contains('shut')); }
    $('#modes').onclick = e => { const b = e.target.closest('button[data-m]'); if (!b) return; map.mode = b.dataset.m; map.invalidate(); for (const x of $('#modes').querySelectorAll('button[data-m]')) x.classList.toggle('on', x === b); this.legend(); };
    $('#menuBtn').onclick = () => this.menu();
    $('#moveCancel').onclick = () => this.setMove(false);
    $('#ticker').onclick = () => this.openTab('log');
    $('#side').addEventListener('click', e => this.onSide(e)); $('#drawer').addEventListener('click', e => this.onDrawer(e));
    { // pan and zoom the research tree
      const dr = $('#drawer'); let drag = null; const apply = () => { const v = this._tt, g = $('#ttg'); if (g && v) g.setAttribute('transform', `translate(${v.x},${v.y}) scale(${v.k})`); };
      dr.addEventListener('wheel', e => { const tt = e.target.closest?.('#techtree'); if (!tt || !this._tt) return; e.preventDefault(); const r = tt.getBoundingClientRect(); const v = this._tt; const f = e.deltaY < 0 ? 1.12 : 1 / 1.12; const k2 = Math.max(0.25, Math.min(2.5, v.k * f)); const mx = e.clientX - r.left, my = e.clientY - r.top; v.x = mx - (mx - v.x) * k2 / v.k; v.y = my - (my - v.y) * k2 / v.k; v.k = k2; apply(); }, { passive: false });
      dr.addEventListener('pointermove', e => { const sv = e.target.closest?.('#sgraph'); const tip = $('#sgtip'); const gx = $('#sgx'); const sg = this._sg; if (!tip || !gx || !sg) return; if (!sv) { tip.classList.add('hidden'); gx.setAttribute('x1', -10); gx.setAttribute('x2', -10); return; }
        const r = sv.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width * sg.Wd; let j = 0, best = 1e9; sg.ts.forEach((t, k) => { const d = Math.abs(sg.X(t) - x); if (d < best) { best = d; j = k; } });
        const px = sg.X(sg.ts[j]); gx.setAttribute('x1', px); gx.setAttribute('x2', px);
        tip.innerHTML = `<b>${esc(fmtDate(sg.ts[j]).replace(/ \d\d:\d\d$/, ''))}</b>` + [...sg.rows].sort((a, b) => b.v[j] - a.v[j]).map(q => `<div><i style="background:${q.col}"></i>${esc(q.name)} <span>${esc(sg.fmt(q.v[j]))}</span></div>`).join('');
        tip.classList.remove('hidden'); const left = px / sg.Wd * r.width; tip.style.left = `${Math.max(0, Math.min(r.width - tip.offsetWidth, left > r.width / 2 ? left - tip.offsetWidth - 10 : left + 10))}px`; });
      dr.addEventListener('pointerdown', e => { if (!e.target.closest?.('#techtree') || e.target.closest('button')) return; drag = { x: e.clientX, y: e.clientY, ox: this._tt.x, oy: this._tt.y, moved: false }; this._ttMoved = false; });
      window.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) { drag.moved = true; this._ttMoved = true; } this._tt.x = drag.ox + dx; this._tt.y = drag.oy + dy; apply(); });
      window.addEventListener('pointerup', () => { drag = null; });
    }
    $('#drawer').addEventListener('input', e => this.onDrawerInput(e));
    for (const id of ['#dispatch', '#bpanel']) { const el = $(id); if (el) el.onclick = e => this.playClick(e); }
    map.hoverOrder = h => this.moveMode && !this.attackMode && !this.missionMode && !(h.army && h.army.o === this.P) ? this.selected() : null;
    map.onClick = (hit, e) => this.onMapClick(hit, e); map.onRight = (hit, e) => this.onMapRight(hit, e);
    map.onDragMove = (a, p, add, site) => { const g = this.groupList(); if (g && g.includes(a)) this.command(g, { prov: p, site }, add); else { this.openArmy(a); this.command([a], { prov: p, site }, add); } };
    map.onLongPress = (hit, x, y) => this.ctxMenu(hit, x, y);
    this.sheet($('#side'), () => this.close()); this.sheet($('#drawer'), () => this.openTab(null));
    window.addEventListener('resize', () => { if (innerWidth > 760) for (const el of [$('#side'), $('#drawer')]) { el.style.height = ''; el.style.maxHeight = ''; } });
    document.addEventListener('pointerdown', e => { if (!$('#ctx').classList.contains('hidden') && !e.target.closest('#ctx')) this.closeCtx(); }, true);
    map.onBoxSelect = (list, e) => { // lasso: Shift adds to what's already selected
      this.setBoxMode(false); if (e?.shiftKey) list = [...new Set([...this.selected(), ...list])];
      if (!list.length) { this.toast('No armies of yours inside the lasso'); return; } this.openGroup(list); sfx('click');
    };
    document.addEventListener('keydown', e => { if(this.residence?.active || this.localCity) return; if (e.target.closest('input,textarea,select')) return; if (!this.front?.on && !e.ctrlKey && !e.metaKey) { const st = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (st) { e.preventDefault(); if (this.map.globeMain) this.map.turnGlobe(st[0] * 10, st[1] * 8); else { const c = this.map.cam; c.x -= st[0] * this.map.vw * 0.12; c.y += st[1] * this.map.vh * 0.12; this.map.clampCam(); this.map.camMoved(); } return; } } if (e.key === 'Escape') { if(this.moveMode) { this.setMove(false); return; } this.setBoxMode(false); this.close(); } if (e.key === 'm' || e.key === 'M') { sound.setOn(!sound.on); this.toast(sound.on ? 'Sound on' : 'Sound muted'); } });
    document.addEventListener('click', e => { if (e.target.closest('button:not([disabled])')) sfx('click'); }, true);
  }
  setG(G) { if(this.endConference)this.closeModal(); this.announcedFronts=new WeakSet(Object.values(G.S.fronts||{})); this.residence?.resetRadar(); this.localCity?.close(); this.G = G; this.dip = null; this.view = null; this.close(); if (this.front) { this.front.layers = {}; this.front.masks = {}; this.front.views = {}; this.front.sel = null; if (this.front.on) this.front.toggle(false); } }

  // ---------- helpers ----------
  get P() { return this.G.S.player; }
  get me() { return this.G.S.nations[this.P]; }
  toast(msg, bad, onClick) { const d = document.createElement('div'); d.textContent = msg; if (bad) d.className = 'bad'; if (onClick) { d.classList.add('link'); d.onclick = () => { d.remove(); onClick(); }; } $('#toast').append(d); setTimeout(() => d.remove(), onClick ? 7000 : 4200); }
  relPill(i) { const P = this.P; if (i === P) return '<span class="pill you">You</span>'; if (atWar(this.G, i, P)) return '<span class="pill war">At war</span>'; if (allied(this.G, i, P)) return '<span class="pill ally">Ally</span>'; const o = op(this.G, i, P); return `<span class="pill">Opinion ${o > 0 ? '+' : ''}${o}</span>`; }
  focusInside(el) { const a = document.activeElement; return a && el.contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName); }
  // legend for the terrain and supply map modes
  legend() {
    const el = $('#legend'); const m = this.map.mode;
    if (m === 'migration') { const sw = (c, t) => `<span><i style="background:${c}"></i>${t}</span>`; el.innerHTML = `<b>Migration</b><div class="k">${sw('hsl(28 80% 52%)', 'People leaving')}${sw('hsl(28 25% 80%)', 'Little change')}${sw('hsl(205 75% 45%)', 'People arriving')}</div><div style="margin-top:4px;color:var(--mute)">Arrows are the largest flows a year. Policy and migration diplomacy: the Borders and migration tab.</div>`; el.classList.remove('hidden'); return; }
    if (m === 'crime') { const sw = (c, t) => `<span><i style="background:${c}"></i>${t}</span>`; el.innerHTML = `<b>Organised crime</b><div class="k">${sw('hsl(45 30% 82%)', 'Little')}${sw('hsl(25 55% 64%)', 'Strong')}${sw('hsl(0 85% 40%)', 'Cartels rule')}</div><div style="margin-top:4px;color:var(--mute)">Dashed lines are the drug routes: thicker where more gets through, red where more is seized. Policies and action abroad: the Crime and drugs tab.</div>`; el.classList.remove('hidden'); return; }
    if (m !== 'terrain' && m !== 'supply' && m !== 'airdef') { el.classList.add('hidden'); return; }
    if (m === 'airdef') { const sw = (c, t) => `<span><i style="background:${c}"></i>${t}</span>`; el.innerHTML = `<b>Missile defense</b><div class="k">${sw('#d9d6cf', 'Open sky')}${sw('hsl(205 45% 70%)', 'Some air defense')}${sw('hsl(205 75% 40%)', 'Dense air defense')}${sw('hsl(255 55% 60%)', 'Plus missile defense')}</div><div style="margin-top:4px;color:var(--mute)">Chance to shoot down cruise missiles comes from Air Defense units within 300 km; ballistic missiles need national Missile Defense. Hypersonics mostly get through. Gray indicates unknown coverage. Select your own or allied provinces for odds.</div>`; el.classList.remove('hidden'); return; }
    const sw = (c, t) => `<span><i style="background:${c}"></i>${t}</span>`, ln = (c, t) => `<span><i class="ln" style="border-color:${c}"></i>${t}</span>`;
    el.innerHTML = m === 'terrain'
      ? `<b>Terrain</b><div class="k">${sw('rgb(28,96,44)', 'Jungle')}${sw('rgb(62,128,66)', 'Forest')}${sw('rgb(178,202,118)', 'Farmland')}${sw('rgb(206,186,128)', 'Steppe')}${sw('rgb(236,214,160)', 'Desert')}${sw('rgb(170,188,186)', 'Tundra')}${sw('rgb(246,249,252)', 'Ice / snow')}${sw('rgb(146,136,128)', 'Rock')}${sw('rgb(176,72,150)', 'Urban')}${sw('rgb(130,100,70)', 'Mud now')}</div><div class="k" style="margin-top:4px">${ln('rgba(122,32,24,.9)', 'Mountains')}${ln('rgba(160,130,90,.9)', 'Hills')}${ln('rgba(40,110,210,.9)', 'River')}</div>`
      : `<b>Your supply</b><div class="k">${sw('#9fcfa0', 'Home ground')}${sw('hsl(120 62% 50%)', 'Well supplied')}${sw('hsl(60 62% 54%)', 'Thin')}${sw('hsl(0 62% 58%)', 'Almost none')}${sw('#c9c7c2', 'Out of reach')}</div><div style="margin-top:4px;color:var(--mute)">Supply flows from home through ground you hold. Depots in conquered provinces push it further.</div>`;
    el.classList.remove('hidden');
  }
  setBoxMode(on) { this.map.boxMode = on; const b = $('#boxBtn'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
  setMove(on, mission, attack) {
    this.map.preview = null; this.map.hoverPreview = false;
    this.moveMode = on; this.missionMode = on ? mission || null : null; this.attackMode = !!(on && attack); $('#movehint').classList.toggle('hidden', !on); $('#movehint').classList.toggle('atk', this.attackMode);
    const h = $('#movehint'); if (h.firstChild?.nodeType === 3) h.firstChild.textContent = mission ? `Tap a province for the ${MISSIONS[mission].name.toLowerCase()} mission ` : attack ? 'Choose a province to attack. Direct local forces inside ' : 'Choose a province or a friendly army ';
    this.map.missionMode = this.missionMode; this.map.targetSites=this.attackMode; this.map.planning=!!on && !attack && !mission;
  }

  // ---------- periodic refresh ----------
  announceFronts() {
    const {S}=this.G;
    if(this.residence?.active || !$('#modal').classList.contains('hidden')) return;
    for(const [key,f] of Object.entries(S.fronts||{})) {
      const p=+key;
      if(this.announcedFronts.has(f) || !(f.owner===this.P || S.prov.occBy[p]===this.P || f.support?.includes(this.P))) continue;
      this.announcedFronts.add(f);
      if(this.localCity?.p===p) continue;
      if(this.followBattles && !this.localCity && !this.moveMode && !this.tab && !this.view) {
        this.openLocalCity(p);
        continue;
      }
      const notice=document.createElement('div');
      notice.className='front-alert';notice.dataset.province=p;
      notice.textContent='Battle for '+pn(this.G,p)+' ';
      const enter=document.createElement('button');
      enter.textContent='Enter battle';
      enter.onclick=()=>{
        notice.remove();
        if(S.fronts[p]!==f) return this.toast('This battle has ended');
        this.residence?.leave();
        this.openLocalCity(p);
      };
      const label=document.createElement('label'), input=document.createElement('input');
      input.type='checkbox'; input.checked=this.followBattles;
      input.onchange=()=>{ this.followBattles=input.checked; };
      label.append(input,' Follow automatically');
      notice.append(enter,label);
      $('#toast').append(notice);
      setTimeout(()=>notice.remove(),14000);
    }
  }
  refresh() {
    if(incoming(this))return;
    const meeting=$('#modal:not(.hidden) .conference[data-morning-day]');
    if(meeting && Number(meeting.dataset.morningDay)!==dayOf(this.G.S)){
      this.closeModal();
      this.toast('A new brief is ready. The previous meeting is in the transcript.');
    }
    this.strikeNotice();
    this.announceFronts();
    this.localCity?.refresh();
    const district=$('#modal:not(.hidden) .district-order');
    if(district && Number(district.dataset.tick)!==this.G.S.t && !this.focusInside(district)) {
      const p=Number(district.dataset.province), i=Number(district.dataset.site);
      const pick=$('#district-army')?.value, scroll=$('#modalCard').scrollTop;
      if(this.map.siteList(p)[i]?.kind===district.dataset.kind) {
        this.siteOrders(p,i,district.querySelector('#flankPlan')?.forecast);
        if(pick && $('#district-army')) {
          const input=$('#district-army');
          if([...input.options].some(o=>o.value===pick)) { input.value=pick; input.onchange?.(); }
        }
        $('#modalCard').scrollTop=scroll;
      } else this.closeModal();
    }
    this.renderTop(); this.renderTicker(); this.renderBadges(); this.renderPlay();
    if (this.view && !this.focusInside($('#side'))) this.renderSide();
    if (this.tab && !this.focusInside($('#drawer')) && !this.busy) this.renderDrawer();
  }
  renderTop() {
    const { S, W } = this.G; const n = this.me; const d = this.deltas || {};
    $('#natName').textContent = W.countries[W.codes[this.P]].name; $('#natChip').style.background = PLAYER_COLOR;
    const dl = (k, f = fmtN) => d[k] == null ? '' : `<em class="${d[k] < 0 ? 'neg' : ''}">${d[k] >= 0 ? '+' : ''}${f(d[k])}/day</em>`;
    const chips = [
      ['Treasury', '$' + fmtB(n.money), dl('money', fmtB)], ['Troops', fmtPop(n.manpower * 1000), dl('manpower', v => fmtPop(v * 1000))], ['Steel', fmtN(n.steel), dl('steel')], ['Oil', fmtN(n.oil), dl('oil')], ['Munitions', fmtN(n.ammo ?? 0), dl('ammo')],
      ['Uranium', fmtN(n.uranium), ''], ['Research', fmtN(n.rp) + ' RP', dl('rp')], ['Stability', Math.round(n.stab) + '%', ''], ...(n.warheads ? [['Warheads', String(n.warheads), '']] : []),
    ];
    $('#res').innerHTML = chips.map(([l, v, x]) => `<div class="rc" style='--ic:${RES_ICON[l] || 'none'}' title="${l}"><b>${v}</b><small>${l} ${x}</small></div>`).join('');
    const sess = S.scn?.pace === 'session'; const rb = $('#rtclock'); if (rb) { rb.textContent = sess ? 'SESSION' : 'LIVE'; rb.title = sess ? 'Session pace: the clock is real Eastern time, but a game day of income, research and fighting passes every 5 real minutes while you play. The world pauses when you leave.' : 'Live pace: the date is the real date and US Eastern time. A game day of income and research passes every 5 real hours; armies march and fight five times faster than real life.'; }
    $('#date').textContent = fmtCal(nowCal(S)) + ' ET · ' + provSeason(this.G.W, S.nations[this.P].cap, S.t).name;
    this.renderRank();
  }
  // the score rank badge (#rank) beside the nation's name; opens the Statistics tab
  renderRank() {
    let r = $('#rank'); if (!r) { const host = $('#top .nat'); if (!host) return; r = document.createElement('button'); r.id = 'rank'; r.className = 'mini'; r.style.cssText = 'margin-left:6px;padding:1px 6px;font-weight:700'; r.onclick = () => this.openTab('stats'); host.append(r); }
    const rk = scoreRanking(this.G); const k = rk.find(x => x.i === this.P)?.rank; const t = k ? '#' + k : '—'; if (r.textContent !== t) { r.textContent = t; r.title = k ? `Score rank #${k} of ${rk.length} (Statistics)` : 'Score rank'; }
  }
  renderTicker() {
    const S = this.G.S; const P = this.P;
    const rel = S.log.filter(l => l.kind !== 'build' || true).filter(l => l.a === P || l.b === P || ['nuke', 'msg', 'start', 'loss', 'capture', 'build'].includes(l.kind) || (l.kind === 'war' && (l.a === P || l.b === P))).slice(-3);
    const key = rel.map(l => l.t + l.msg).join('|'); if (key === this._tk) return; this._tk = key;
    $('#ticker').innerHTML = rel.map(l => `<div class="${l.kind}">${esc(l.msg)}</div>`).join('');
  }
  renderBadges() {
    const S = this.G.S; const unread = Object.values(S.unread || {}).reduce((a, b) => a + b, 0) + (S.offers || []).length + (S.demands || []).length + (S.ult || []).length;
    { const bb = $('.dock [data-tab=brief] .badge'); const br = S.brief; if (this.tab === 'brief' && br) br.read = true; const un = br && !br.read ? br.items.length : 0; if (bb) { bb.textContent = un; bb.classList.toggle('hidden', !un); } }
    const b = $('.dock [data-tab=diplo] .badge'); b.textContent = unread; b.classList.toggle('hidden', !unread);
    const uv = (S.un?.res || []).filter(r => r.status === 'voting' && r.pv == null && (UNK[r.kind].body === 'GA' || (S.un.sc || []).includes(this.P))).length; const ub = $('.dock [data-tab=un] .badge'); if (ub) { ub.textContent = uv; ub.classList.toggle('hidden', !uv); }
    if (this.tab === 'news') S.newsSeenN = S.newsN || 0; const nn = Math.min(99, (S.news || []).filter(n => n.id > (S.newsSeenN || 0)).length); /* bug bash: counting by length stuck at 0 once the 300-item feed was full */ const nb = $('.dock [data-tab=news] .badge'); if (nb) { nb.textContent = nn; nb.classList.toggle('hidden', nn <= 0); }
    for (const x of document.querySelectorAll('.dock [data-tab]')) x.classList.toggle('on', x.dataset.tab === this.tab);
  }

  // ---------- map interaction ----------
  onMapClick(hit, e) {
    const S = this.G.S;
    if(hit.operation!=null&&!this.moveMode&&!this.missionMode){
      this.openTab('brief');const el=document.querySelector('[data-operation-id="'+hit.operation+'"]');el?.scrollIntoView({block:'nearest'});return;
    }
    if (hit.battle != null && !this.moveMode) { const b = S.battles?.[hit.battle]; if (b) { this.battleReport(b.id); return; } }
    const dest = hit.army ? hit.army.loc : hit.prov;
    if (this.missionMode && this.view?.type === 'army' && dest != null && dest >= 0) { const r = setMission(this.G, this.view.a, this.missionMode, dest); sfx(r.ok ? 'order' : 'error'); this.toast(r.msg, !r.ok); if (r.ok) this.setMove(false); this.renderSide(); return; }
    if (this.moveMode && this.selected().length && dest != null && dest >= 0) {
      if (this.attackMode && !this.map.hostile(dest) && hit.site==null && !S.fronts[dest] && (dest>=this.G.W.P || S.prov.o[dest]===this.P) && (!hit.army || hit.army.o===this.P)) { sfx('error'); this.toast('Not an enemy target: pick a province or army of a nation you are at war with, or use Move', true); return; }
      this.command(this.selected(), hit, e?.shiftKey, this.attackMode);
      this.setMove(false); return;
    }
    // An ordinary second tap previews contextual orders. Inspect and
    // cancel stay available, and command() still owns all war consent.
    const ready=this.selected();
    if(!e?.shiftKey && ready.length && dest>=0 && hit.site==null &&
      (!hit.stack?.length||hit.stack.every(a=>a.o!==this.P&&a.loc===dest)) && (!hit.army || hit.army.o!==this.P) &&
      ready.some(a=>a.loc!==dest) && ready.every(a=>armyDomain(a)==='land') && dest<this.G.W.P) {
      const owner=S.prov.o[dest],G=this.G;
      const choices=()=>optionsFor(G,ready,dest,this.map.siteList(dest),hit.army?.o);
      const orders=choices();
      const recommended=orders.find(x=>!x.reason&&x.id==='attack')||orders.find(x=>!x.reason&&x.id==='reinforce')||orders.find(x=>!x.reason);
      let selected=orders.find(x=>!x.reason&&x.id===hit.intent)||recommended;
      let commanderId=hit.commanderId;
      const flight=ready.length===1&&available(G,ready[0])&&runway(G,this.P,dest)?flightQuote(G,ready[0],dest):null;
      const panel=()=>{
        const plan=selected?.plan;
        const forecast=plan?fieldForecast(G,selected).map(line=>'<div>'+esc(line)+'</div>').join(''):'';
        const summary=plan?orderSummary(G,dest,selected,commanderId):null;
        const offensive=['attack','blitz','encircle','siege','raid','occupy'].includes(selected?.id);
        const reason=selected?.id==='attack'?'One entry point. The commander will secure the gate and advance automatically.':
          selected?.id==='reinforce'?'Friendly territory. Join the local garrison.':selected?.detail;
        const eta=summary?(summary.earliest===summary.latest?summary.latest:summary.earliest+'–'+summary.latest)+' h':'';
        const changed=hit.priorReport!==undefined&&summary&&summary.observation!==hit.priorReport;
        const intel=summary&&offensive?'<div class="orderIntel">'+(changed?'<b>Updated since your draft · </b>':'')+esc(summary.observation)+
          (summary.conflict?'<br>'+esc(summary.conflict)+'<br>Prior · '+esc(summary.prior):'')+'</div>'+
          '<p>Loss risk · '+summary.exposure+'　 Civilian exposure · '+summary.civilian+'<br><small>'+esc(summary.duration)+' Loss risk compares recent observed units to yours and accounts for supply. Civilian exposure reflects population.</small></p>':'';
        this.modal('<div class="orderBrief"><div class="kick">Field order · '+esc(nm(G,owner))+'</div><h2 class="ttl">'+esc(pn(G,dest))+'</h2>'+
          (summary?'<header><strong>'+esc(selected.name)+'</strong><small>'+(selected===recommended?'Recommended':'Manual choice')+'</small></header>'+
            '<p>'+esc(reason)+'</p><div class="orderStats"><div>Committed<b>'+esc(orderStrength(plan.reachable.map(it=>it.a)))+'</b></div>'+
            '<div>Travel estimate<b>'+esc(eta)+'</b></div><div>Readiness<b>'+esc(summary.risk)+' · '+summary.supply+'%</b></div></div>'+
            (offensive?'<p>'+esc(summary.objective)+'</p>':'')+
            (offensive&&summary.commander?'<p class="note"><b>Commander · '+esc(summary.commander.title)+'</b> · '+esc(summary.commander.profile.traits.specialization)+' · '+summary.commander.score+' match</p>':'')+
            intel+
            '<div class="field-status">'+forecast+'</div>':'<p>No valid order. Check the reasons below.</p>')+
          '<details '+(!plan||selected!==recommended?'open':'')+'><summary>Modify order</summary><div class="fieldChoices">'+orders.map(x=>'<button data-m="intent-'+x.id+'" aria-pressed="'+(x===selected)+'" '+(x.reason?'disabled':'')+'><b>'+x.name+'</b><small>'+esc(x.reason||x.detail)+'</small></button>').join('')+'</div></details>'+
          (summary&&offensive&&summary.commanders.length>1?'<details '+(commanderId!=null?'open':'')+'><summary>Appoint commander</summary><div class="fieldChoices">'+summary.commanders.map(c=>'<button data-m="commander-'+c.army+'" aria-pressed="'+(c.army===summary.commander.army)+'"><b>'+esc(c.title)+'</b><small>'+c.score+' match · '+esc(c.reason)+'</small></button>').join('')+'</div></details>':'')+
          '<div class="actions">'+(plan?'<button class="btn-blue" data-m="advance">'+(plan.wars.length?'Review war declaration':'Authorize '+selected.name.toLowerCase())+'</button>':'')+
          (flight&&!flight.reason?'<button data-m="fly">Airlift · '+flight.hours+'h</button>':'')+
          '<button data-m="gather">Gather intel</button><button data-m="survey">View city</button><button data-m="suspend">Save plan</button><button data-m="look">Inspect</button><button data-m="cancel">Cancel</button></div></div>',key=>{
          if(key.startsWith('commander-')){const id=+key.slice(10);if(summary?.commanders.some(c=>c.army===id)){commanderId=id;panel();}return;}
          if(key.startsWith('intent-')){
            const option=orders.find(x=>x.id===key.slice(7));
            if(option&&!option.reason){selected=option;panel();}
            return;
          }
          this.closeModal();
          if(key==='suspend'||key==='survey'||key==='gather'){
            const draft={S,dest,owner,ids:ready.map(a=>a.id),target:hit.army?.id,intent:selected?.id,commanderId,priorReport:summary?.observation};
            this.fieldDraft=draft;
            if(key==='gather'){this.openTab('satdesk');return;}
            if(key==='survey')return this.openLocalCity(dest,()=>{
              if(this.fieldDraft===draft&&!document.querySelector('#modal:not(.hidden)'))this.resumeFieldOrder();
            });
            this.toast('Plan retained · '+pn(G,dest));this.renderSide();return;
          }
          if(key==='fly'&&flight)return this.flightPlanner(ready[0],dest);
          if(key==='look')return hit.army?this.openArmy(hit.army):this.openProvince(dest);
          if(key!=='advance'||!selected)return;
          if(this.G!==G||G.S!==S||S.prov.o[dest]!==owner||ready.some(a=>!S.armies.includes(a)||a.o!==this.P)||
            (hit.army&&(!S.armies.includes(hit.army)||hit.army.loc!==dest||!seen(G,this.P,hit.army))))
            return this.toast('Situation changed. Select the destination again.');
          const fresh=choices().find(x=>x.id===selected.id);
          const signature=x=>JSON.stringify([x.site,x.strike,x.plan?.wars,x.plan?.reachable.map(i=>[i.a.id,i.path]),x.corridor]);
          if(fresh.reason||signature(fresh)!==signature(selected))return this.toast('Route changed. Review the destination again.',true);
          if(offensive&&orderSummary(G,dest,fresh).observation!==summary.observation)
            return this.onMapClick({...hit,priorReport:summary.observation,intent:selected.id,commanderId},{});
          this.fieldDraft=null;
          const assault=offensive&&fresh.strike===owner&&owner!==this.P&&!allied(G,this.P,owner);
          if(assault){
            const units=fresh.plan.reachable.map(i=>i.a);
            const expected={kind:fresh.id,corridor:fresh.corridor,commanderId:summary.commander?.army,routes:fresh.plan.reachable.map(({a,path})=>({id:a.id,from:a.loc,path}))};
            const issue=()=>{
              const result=startAssault(G,units,dest,owner,expected);
              this.toast(result.msg,!result.ok);
              if(result.ok){this.map.preview=null;this.close();sfx('order');}
            };
            if(!fresh.plan.wars.length)return issue();
            const wars=fresh.plan.wars;
            const valid=()=>this.G===G&&G.S===S&&orderSummary(G,dest,fresh).observation===summary.observation&&S.prov.o[dest]===owner&&units.every((a,i)=>S.armies.includes(a)&&a.o===this.P&&a.loc===expected.routes[i].from)&&
              (!hit.army||S.armies.includes(hit.army)&&hit.army.loc===dest&&seen(G,this.P,hit.army))&&
              choices().some(x=>x.id===fresh.id&&!x.reason&&signature(x)===signature(fresh));
            return this.warPrompt(wars[0],issue,{wars,valid,detail:'<p>'+esc(fresh.name)+' · '+esc(pn(G,dest))+' · '+esc(orderStrength(units))+'</p>'});
          }
          this.command(fresh.plan.reachable.map(it=>it.a),{prov:dest,site:fresh.site,army:fresh.id==='attack'?hit.army:null},false,fresh.strike!=null);
        });
      };
      panel();
      return;
    }
    if(hit.site!=null) return this.siteOrders(dest,hit.site);
    if (hit.ghost && !this.moveMode) { const g = hit.ghost; const age = this.G.S.t - g.t; this.toast(`${nm(this.G, g.o)}: about ${this.sizeLabel(g.u)} in ${pn(this.G, g.loc)}, last seen ${age < 48 ? Math.round(age) + ' game hours' : Math.round(age / 24) + ' game days'} ago (${g.by === 'satellite' ? 'satellite pass' : g.by === 'agents' ? "agents' report" : 'our own eyes'}). It may have moved.`); return; }
    if (hit.army && e?.shiftKey && hit.army.o === this.P) { // Shift-click: add to or take out of the selection
      const cur = new Set(this.selected()); cur.has(hit.army) ? cur.delete(hit.army) : cur.add(hit.army); const list = [...cur];
      list.length ? this.openGroup(list) : this.close(); return;
    }
    if(hit.stack?.length>1) {
      const list=hit.stack.filter(a=>S.armies.includes(a)&&seen(this.G,this.P,a));
      const rows=list.map(a=>`<button class="row" data-m="${a.id}">${esc(nm(this.G,a.o))} · #${a.id} · ${esc(this.sizeLabel(a.u))}</button>`);
      this.modal('<h2 class="ttl">Contacts</h2>'+rows.join('')+'<button data-m="cancel">Close</button>',k=>{
        this.closeModal();
        const a=list.find(a=>a.id===+k);
        if(a&&S.armies.includes(a)&&seen(this.G,this.P,a)) this.openArmy(a);
      });
      return;
    }
    if (hit.army) { this.openArmy(hit.army); return; }
    if (hit.prov >= 0) this.openProvince(hit.prov); else this.close();
  }
  resumeFieldOrder(){
    const d=this.fieldDraft,{S}=this.G;
    if(!d||d.S!==S)return;
    const list=d.ids.map(id=>S.armies.find(a=>a.id===id&&a.o===this.P));
    const target=d.target==null?null:S.armies.find(a=>a.id===d.target&&a.loc===d.dest&&seen(this.G,this.P,a));
    if(S.prov.o[d.dest]!==d.owner||list.some(a=>!a||armyDomain(a)!=='land')||
       list.every(a=>a.loc===d.dest)||d.target!=null&&!target){
      this.fieldDraft=null;this.toast('Plan expired. Select the formation and destination again.',true);return;
    }
    list.length===1?this.openArmy(list[0]):this.openGroup(list);
    this.onMapClick({prov:d.dest,army:target,intent:d.intent,commanderId:d.commanderId,priorReport:d.priorReport},{});
  }
  developmentPlan(key='steelmill',back=null) {
    const G=this.G;
    const options={key,target:3,percent:25,includeNew:false};
    let shown;
    this.modal(`<div class="planning">
      <div class="kick">National upgrades</div><h2 class="ttl">Upgrade across provinces</h2>
      <p>Fund the lowest levels first, starting with the largest economies. Each province works on one level at a time.</p>
      <div class="plan-fields">
        <label>Building<select id="plan-key">${BLD_ORDER.map(k=>`<option value="${k}" ${k===key?'selected':''}>${esc(BUILDINGS[k].name)}</option>`).join('')}</select></label>
        <label>Target<select id="plan-level"><option value="3">Level 3</option><option value="2">Level 2</option><option value="1">Level 1</option></select></label>
        <label>Spending limit<select id="plan-limit">${[10,25,50,100].map(v=>`<option value="${v}" ${v===25?'selected':''}>${v}% of each stock</option>`).join('')}</select></label>
      </div>
      <label class="plan-new"><input id="plan-new" type="checkbox"> Include services awaiting activation</label>
      <div id="plan-quote"></div>
      <div class="actions"><button class="btn-green" data-m="fund">Queue projects</button><button data-m="back">${back?'Back to site':'Close'}</button></div></div>`,k=>{
        if(k==='fund') {
          const result=submitPlan(G,options,shown);
          this.toast(result.msg,!result.ok);
          if(!result.ok) { update(); return; }
          sfx('build'); this.map.invalidate(); this.refresh();
        }
        this.closeModal();
        if(back) this.siteOrders(back.p,back.i);
      });
    const update=()=>{
      options.key=$('#plan-key').value;
      options.target=+$('#plan-level').value;
      options.percent=+$('#plan-limit').value;
      options.includeNew=$('#plan-new').checked;
      shown=quote(G,options);
      const {locations,jobs,costs,skipped,unfunded}=shown;
      const levels=new Map(jobs.map(j=>[j.p,j.next]));
      $('#plan-quote').innerHTML=`<section class="field-status">
        <header>${jobs.length} projects · ${locations.size} provinces</header>
        <p>${esc(BUILDINGS[options.key].desc)}</p>
        <b>Pay now &nbsp; $${fmtB(costs.money)} · ${costs.steel} steel</b>
        <p class="note">After orders &nbsp; $${fmtB(this.me.money-costs.money)} · ${fmtN(this.me.steel-costs.steel)} steel</p>
        ${jobs.length?`<details open><summary>Selected provinces</summary><div class="plan-list">${[...locations].map(p=>`<div class="row"><span>${esc(pn(G,p))}</span><span>Level ${getB(G.S,p,options.key)} → ${levels.get(p)}</span></div>`).join('')}</div></details>`:
          '<p>No projects fit. Include inactive services, raise the spending limit or change the target.</p>'}
        <p class="note">${skipped} busy, contested or unavailable · ${unfunded} below target due to budget</p>
        </section>`;
      $('#modalCard [data-m=fund]').disabled=!jobs.length;
    };
    $('#modalCard .planning').onchange=update;
    update();
  }

  siteManagement(p,s,key,job) {
    const {G,P}=this, {S}=G, B=BUILDINGS[key];
    if(S.prov.o[p]!==P) return '';
    if(!held(S,p,P,s)) return '<p class="note">Regain control of this site to upgrade facilities.</p>';
    const lvl=getB(S,p,key), cost=bCost(G,P,p,key);
    const reason=canBuild(G,P,p,key), need=missing(this.me,cost);
    const blocked=reason || (need.length?'Need more '+need.join(' and '):'');
    const group=key==='infra'?'Shared by local settlements, rural districts and the transport network.':key==='fort'?'Fortifications also strengthen the regional garrison.':'';
    let controls='';
    if(job) {
      const q=S.prov.q[p], index=q.indexOf(job);
      const waiting=q.find(x=>x.k==='b')!==job;
      controls=`<div class="row"><b>Level ${lvl+1} · ${waiting?'Waiting':this.realDur(job.left)+' left'}</b><progress max="${job.tot}" value="${job.tot-job.left}"></progress></div>
        <div class="actions"><button data-m="site-rush">Rush $${fmtB(rushCost(G,P,p,index))}</button>
        <button data-m="site-cancel">Cancel · ${job.inherited?'no':job.left<job.tot?'half':'full'} refund</button></div>`;
    } else if(lvl<3) {
      controls=`<div class="actions"><button data-m="site-build" class="btn-green" ${blocked?'disabled':''}>${lvl?'Upgrade to level '+(lvl+1):'Activate level 1'}</button>
        <span>$${fmtB(cost.money)} · ${cost.steel} steel · ${this.realDur(B.days*24)}</span></div>
        ${blocked?`<small>${esc(blocked)}</small>`:S.prov.q[p].some(q=>q.k==='b')?'<small>Starts after the current upgrade.</small>':''}`;
    }
    return `<section class="field-status site-management"><header>${esc(B.name)} · ${lvl===3?'Fully upgraded':'Level '+lvl+' / 3'}</header>
      <p>${esc(B.desc)} ${group}</p>${controls}
      <div class="actions"><button data-m="plan" class="mini">Upgrade across provinces</button><button data-m="construction" class="mini">All upgrades</button>
      ${['port','airbase','military','city'].includes(s.kind)?'<button data-m="training" class="mini">Recruit</button>':''}</div></section>`;
  }

  siteForecast(p,i,list) {
    const {G}=this, sites=this.map.siteList(p), s=sites[i];
    const friendly=s.owner===this.P || allied(G,this.P,s.owner);
    const plan=marchPlan(G,list,p,{site:i,strike:friendly?undefined:s.owner});
    if(!plan.reachable.length) return '<p class="dispatch-warn">'+esc(plan.items[0]?.why?.short||'No available route')+'</p>';
    const units=plan.reachable.map(it=>it.a);
    const hours=Math.ceil(Math.max(...plan.reachable.map(({a,days})=>{
      if(a.loc!==p) return days*24;
      if((a.site??0)===i) return 0;
      const remaining=a.march?.to===i ? 1-a.march.progress : 1;
      return remaining/marchStep(G,p,a,sites,i);
    })));
    const supply=Math.max(...units.map(a=>a.sup??1));
    const defense=G.S.prov.o[p]===this.P ? 1 : s.defense+(operates(G.S,p,'fort') ? .35*getB(G.S,p,'fort'):0);
    const capture=Math.ceil(rules.captureHours*defense*(s.by===this.P?1-s.progress:1)/(PACE*(.35+.65*supply)));
    return `<div class="dispatch-metrics"><div><small>Committed</small><b>${esc(orderStrength(units))}</b></div>
      <div><small>March</small><b>${hours?'~'+hours+' h':'On site'}</b></div>
      <div><small>${friendly?'Supply':'Capture'}</small><b>${friendly?Math.round(supply*100)+'%':s.contested?'Contested':'~'+capture+' h'}</b></div></div>
      <small>Game hours at current supply. Fighting pauses capture.${units.length<list.length?' '+(list.length-units.length)+' cannot join.':''}</small>
      ${plan.wars.length?`<p class="dispatch-warn">War declaration required · ${plan.wars.map(o=>esc(nm(G,o))).join(', ')}</p>`:''}`;
  }
  siteOrders(p,i,previousForecast) {
    const {G,map}=this, {S,W}=G, s=map.siteList(p)[i];
    if(!s) return;
    distributeScenes(W.provinces);
    const key=projectFor(s), level=getB(S,p,key);
    const job=S.prov.q[p].find(q=>q.k==='b' && q.id===key);
    const selected=this.selected().filter(a=>armyDomain(a)==='land');
    const candidates=S.armies.filter(a=>a.o===this.P && armyDomain(a)==='land' && a.u.length)
      .sort((a,b)=>W.dist(a.loc,p)-W.dist(b.loc,p));
    const friendly=s.owner===this.P || allied(G,this.P,s.owner);
    const present=candidates.filter(a=>a.loc===p && !a.march && (a.site??0)===i);
    const action=friendly ? (present.length?'Reinforce':'Hold position') : S.prov.o[p]===this.P?'Counterattack':'Attack and hold';
    const pick=selected.length ? `<p>${orderStrength(selected)} selected · ${esc(this.mix({u:selected.flatMap(a=>a.u)}))}</p>` :
      `<label>Choose a land army<select id="district-army">${candidates.map(a=>`<option value="${a.id}">#${a.id} · ${esc(pn(G,a.loc))} · ${esc(this.sizeLabel(a.u))}${present.includes(a)?' · Here':''}</option>`).join('')}</select></label>`;
    this.modal(`<div class="district-order" data-tick="${S.t}" data-province="${p}" data-site="${i}" data-kind="${esc(s.kind)}">
      <header class="district-hero">
        <img alt="" src="${surveyURL(terrainType(W.provinces[p]))}">
        <div class="kick">${esc(pn(G,p))} &nbsp; / &nbsp; Tier ${s.tier||1}</div>
        <h2 class="ttl">${esc(s.name)}</h2>
        <span class="${friendly?'friendly':'hostile'}">${s.contested?'Contested · ':''}Held by ${esc(nm(G,s.owner))}</span>
        ${s.flank!=null?'<p>'+esc(nm(G,s.flank))+' · Crossfire · +'+(s.flankPct||20)+'% firepower</p>':''}
        <b>${sectors.includes(s.kind)?'Capture area':'Support site'}</b>${s.population?' · '+fmtPop(s.population)+' residents':''}
        ${s.by!=null?`<div><progress max="1" value="${s.progress}"></progress> ${Math.floor(s.progress*100)}% · ${esc(nm(G,s.by))}</div>`:''}
      </header>
      <div class="district-columns">
      <div><section class="service-card"><strong>${esc(benefit(s))}</strong><p>${esc(inSight(G,this.P,p)?operation(G,p,s):'Current service status unavailable without observation.')}</p>
        ${s.loss?`<small>Occupation cuts local output by ${Math.round(100*s.loss)} percentage points.</small>`:''}</section>
      ${this.localCity?'':this.siteManagement(p,s,key,job)}</div>
      <section class="dispatch"><div class="kick">Army orders</div>
      ${candidates.length?pick:'No land army available.'}
      <div class="dispatch-forecast" aria-live="polite"></div>
      ${candidates.length?`<button class="${friendly?'btn-blue':'btn-red'}" data-m="site">${action}</button>
      <button data-m="auto">${S.prov.o[p]===this.P?'Defend':'Capture'} province · Auto</button>`:''}
      <div id="flankPlan" aria-live="polite"></div>
      <div class="actions"><button data-m="reserve">Reserve</button><button data-m="flank">Flank</button>
      <button data-m="fallback">Fall back to gate</button><button data-m="withdraw">Withdraw</button></div>
      <small>Local orders finish the current street first. Reserves hold there. Flank with 2+ formations. Arrive within 4h at 45° for +20% firepower or 120° for +35%. The lead waits up to 6h. Withdrawal leaves immediately for a secure neighbor.</small>
      <p class="note">A site order holds this location. Auto advances between objectives. ${captureGoal(S,p)}</p>
      </section></div>
      <footer><button data-m="view">View province</button><button data-m="no">Close</button></footer></div>`,k=>{
      if(k==='plan') return this.developmentPlan(key,{p,i});
      if(k==='construction' || k==='training') {
        this.closeModal();
        this.localCity?.close(); this.openProvince(p);
        const target=$(k==='construction'?'#pc':'#pr');
        if(target) $('#side').scrollTop=target.offsetTop-60;
        return;
      }
      if(['site-build','site-rush','site-cancel'].includes(k)) {
        const current=map.siteList(p)[i], q=S.prov.q[p];
        const now=q.find(x=>x.k==='b' && x.id===key);
        if(!current || current.kind!==s.kind || projectFor(current)!==key || !held(S,p,this.P,current) ||
            now!==job || getB(S,p,key)!==level || (k==='site-build')!==!job) {
          this.toast('Site changed. Review the current orders.',true);
          this.closeModal(); return this.siteOrders(p,i);
        }
        const result=k==='site-build'?build(G,this.P,p,key):
          k==='site-rush'?rush(G,this.P,p,q.indexOf(job)):cancelItem(G,this.P,p,q.indexOf(job));
        sfx(result.ok?'build':'error');
        if(result.msg) this.toast(result.msg,!result.ok);
        map._siteTime=-1; map.invalidate(); this.refresh();
        return this.siteOrders(p,i);
      }
      const list=selected.length?selected:candidates.filter(a=>a.id===+$('#district-army')?.value);
      if(k==='flank'){
        if(!flank(map.siteList(p),list,true))return;
        this.closeModal();
        return this.toast('Orders issued to '+list.length+' formations');
      }
      this.closeModal();
      if(['reserve','fallback','withdraw'].includes(k)){
        const error=localOrders(G,p,map.siteList(p),list,k,i);
        return this.toast(error||'Orders issued to '+list.length+' formations',!!error);
      }
      if(k==='view') { this.localCity?.close(); return this.openProvince(p); }
      if(k!=='site' && k!=='auto') return;
      if(!list.length) return this.toast('Choose an available land army',true);
      this.command(list.filter(a=>S.armies.includes(a) && a.o===this.P),{prov:p,site:k==='site'?i:undefined},false,!friendly);
    });
    const flank=flankPreview($('#modalCard'),G,p,s.kind,i);
    if(selected.length>=2)flank(map.siteList(p),selected,false,previousForecast);
    const input=$('#district-army');
    const update=()=>{
      const list=selected.length?selected:candidates.filter(a=>a.id===+input?.value);
      if(list.length) $('.dispatch-forecast').innerHTML=this.siteForecast(p,i,list);
    };
    if(input) input.onchange=update;
    update();
  }
  selected() { const g = this.groupList(); if (g) return g; return this.view?.type === 'army' && this.view.a.o === this.P ? [this.view.a] : []; }
  onMapRight(hit, e) { if (e?.ctrlKey || e?.metaKey) return this.forceAttack(this.selected(), hit); this.command(this.selected(), hit, e?.shiftKey); }
  // Ctrl + right click (or the long-press menu): attack even an ally or a country that gave us access
  forceAttack(list,hit) { return this.command(list,hit,false,true); }
  // All map inputs use the same read-only border forecast as Move preview.
  command(list,hit,add=false,attack=false) {
    const G=this.G, S=G.S, P=this.P, dest=hit.army?.loc??hit.prov;
    if(!list.length || dest==null || dest<0) return;
    const site=hit.site ?? (hit.army?.o===P && armyDomain(hit.army)==='land' && dest<G.W.P ? (hit.army.march?.to ?? hit.army.site ?? 0) : undefined);
    const objective=site!=null?this.map.siteList(dest)[site]:null;
    const strike=hit.army?.o ?? (attack ? objective?.owner??S.prov.o[dest] : undefined);
    const options={site,add,strike};
    const plan=marchPlan(G,list,dest,options);
    if(!plan.reachable.length) {
      this.map.preview=null;
      const why=plan.items.find(it=>it.why)?.why;
      sfx('error'); return this.toast(why?.msg || why?.short || 'Choose another crossing',true);
    }
    if(!plan.wars.length) return this.orderMoves(list,dest,add,site);
    const units=plan.reachable.map(it=>it.a);
    const name=objective?.name||pn(G,dest);
    const eta=Math.max(...plan.reachable.map(it=>it.days));
    const detail=`<div class="field-status"><header>${esc(name)} · ${orderStrength(units)}</header>
      <p>${eta?'Estimated travel '+this.realDur(eta*24):'Local advance'}${plan.reachable.some(it=>it.transport)?' · Includes sea transport':''} · Fighting can delay arrival.</p>
      ${list.length!==units.length?`<p>${list.length-units.length} armies cannot join this order.</p>`:''}</div>`;
    const valid=()=>{
      if(hit.army && (hit.army.loc!==dest || !S.armies.includes(hit.army))) return false;
      if(units.some(a=>!S.armies.includes(a) || a.o!==P) || S.prov.o[dest]!==plan.owner ||
         (objective && (this.map.siteList(dest)[site]?.kind!==objective.kind || this.map.siteList(dest)[site]?.owner!==strike && attack))) return false;
      const check=marchPlan(G,units,dest,options);
      return check.reachable.length===units.length && check.wars.join()===plan.wars.join();
    };
    this.warPrompt(plan.wars[0],()=>this.orderMoves(units,dest,add,site),{detail,valid,wars:plan.wars});
  }
  warPrompt(t,then,{detail='',valid,wars=[t]}={}) {
    const G = this.G, S = G.S, P = this.P; const ally = allied(G, P, t); const nap = hasTreaty(G, P, t, 'nap');
    const joins = S.nations.map((n, j) => j).filter(j => j !== P && j !== t && S.nations[j].alive && allied(G, j, t) && !allied(G, j, P)).slice(0, 8);
    const just = justified(G, P, t);
    const names=wars.map(j=>esc(nm(G,j))).join(', ');
    const extra=wars.length>1?`<p class="note">This route requires ${wars.length} declarations. The estimates below concern ${esc(nm(G,t))}. Cancel to seek military access instead.</p>`:'';
    const body = `<h2 class="ttl">Declare war on ${names}?</h2>${detail}${extra}<p>${ally ? `<b>${esc(nm(G, t))} is your ally.</b> Attacking ends the alliance and is seen everywhere as betrayal. ` : nap ? 'You have a non-aggression pact with them: breaking it is seen as betrayal. ' : ''}Your armies will move in as soon as war is declared.</p>
      <div class="sec"><div class="row"><span>National strength</span><b>Your forces · ${Math.round(nationStrength(G, P))}</b></div>
      <div class="row"><span>Likely to join them</span><span>${joins.length ? joins.map(j => esc(nm(G, j))).join(', ') : 'no one we know of'}</span></div>
      <div class="row"><span>The world's view</span><span>${just ? 'justified by the recent incident' : ally || nap ? 'a betrayal' : 'unprovoked aggression'}</span></div>${S.nations[t].warheads ? `<div class="row"><span>Nuclear weapons</span><b style="color:var(--red)">${S.nations[t].warheads} warheads</b></div>` : ''}</div>
      <div class="actions"><button class="btn-red" data-m="ok">${wars.length>1?'Declare all '+wars.length+' wars and march':'Declare war and attack'}</button><button data-m="no">Cancel</button></div>`;
    this.modal(body, k => { this.closeModal(); if (k !== 'ok') { sfx('click'); return; } if(valid && !valid()) return this.toast('The route changed. Choose the destination again.',true);
      for(const country of wars) declareWar(G,P,country);
      sfx('alert'); this.map.ownersChanged?.(); then?.(); this.renderTop?.(); this.renderBadges(); });
  }
  orderMoves(list, p, add, site) {
    if(site!=null && list.some(a=>armyDomain(a)==='land')) {
      const objective=this.map.siteList(p)[site];
      if(!objective) return this.toast('That building is no longer available',true);
      const accepted=[];
      for(const a of list) {
        if(armyDomain(a)!=='land') continue;
        const local=a.loc===p && !(add && a.path.length);
        const ongoing=local && a.march?.to===site ? a.march : null;
        const r=add && a.path.length ? extendMove(this.G,a,p) : moveArmy(this.G,a,p,{noSea:true,seaFallback:true});
        if(r.ok) {
          a.priority={p,i:site};
          const entering=local && atWar(this.G,this.P,this.G.S.prov.o[p]) &&
            this.map.siteList(p)[a.site??0]?.kind==='transport' && atWar(this.G,this.P,this.map.siteList(p)[a.site].owner);
          if(local && !entering && (a.site??0)!==site) {
            a.march=ongoing || {to:site,progress:0,step:marchStep(this.G,p,a,this.map.siteList(p),site)};
          }
          accepted.push(a);
        }
      }
      const sent=accepted.length;
      sfx(sent?'order':'error');
      this.toast(sent ? `${orderStrength(accepted)} ordered to hold ${objective.name}${sent<list.length?' · '+(list.length-sent)+' unable to join':''}` : 'No land route to this building',sent<list.length);
      if(sent && !add) this.close();
      else this.renderSide();
      return;
    }
    if (list.length === 1) return this.orderMove(list[0], p, add);
    const moving=[]; for (const a of list) { const r = add && a.path.length ? extendMove(this.G, a, p) : moveArmy(this.G, a, p); if (r.ok) moving.push(a); }
    const ok=moving.length;
    this.map.preview = null;
    sfx(ok ? 'order' : 'error'); this.toast(ok === list.length ? `${orderStrength(moving)} ${add ? 'adding waypoint' : 'moving to'} ${pn(this.G, p)}` : `${ok?orderStrength(moving)+' · '+ok+' of '+list.length+' armies':'No armies'} can reach ${pn(this.G, p)}`, ok < list.length);
    if (ok && !add) { this.close(); return; } // as in Call of War: once the order is given, the selection clears (Shift keeps it for more waypoints)
    this.renderSide();
  }
  orderMove(a, p, add) {
    const r = add && a.path.length ? extendMove(this.G, a, p) : moveArmy(this.G, a, p); this.map.preview = null;
    if (!r.ok) {
      const o = this.G.S.prov.o[p];
      sfx('error'); this.toast(r.terrain || p >= this.G.W.P || o == null ? r.msg : o !== this.P && !atWar(this.G, this.P, o) && !allied(this.G, this.P, o) ? `Can't enter ${nm(this.G, o)} — you're not at war, allied, or granted access.` : r.msg, true);
    } else { sfx('order'); this.toast(`${orderStrength([a])} · ${add && a.path.length ? 'Waypoint added' : 'Moving to'} ${pn(this.G, p)}`); if (!add) { this.close(); return; } }
    this.renderSide();
  }

  // ---------- touch: long-press menu and draggable bottom sheets ----------
  ctxMenu(hit, x, y) {
    if(hit.site!=null) return this.siteOrders(hit.prov,hit.site);
    const { S, W } = this.G; const p = hit.army ? hit.army.loc : hit.prov; if (p == null || p < 0) return;
    const o = S.prov.o[p]; const sea = p >= W.P; const sel = this.selected(); const mineHere = S.armies.filter(a => a.o === this.P && a.loc === p);
    const items = [];
    if (sel.length && !sel.every(a => a.loc === p)) items.push(['move', `Move ${orderStrength(sel)} here`, true]);
    if (sel.some(a => a.path.length)) items.push(['wp', 'Add as waypoint']);
    if (sel.length && !sea && o != null && o !== this.P && !atWar(this.G, this.P, o)) items.push(['atk', `Attack: declare war on ${nm(this.G, o)}`]);
    if (mineHere.length) items.push(['sel', mineHere.length > 1 ? `Select ${mineHere.length} armies here` : 'Select army here']);
    if (S.battles?.[p]) items.push(['rep', 'Battle report']);
    items.push(['prov', sea ? 'Sea zone details' : o === this.P ? 'Province: build & recruit' : 'Province details']);
    if (!sea && o !== this.P) items.push(['dip', `Diplomacy with ${nm(this.G, o)}`]);
    const el = $('#ctx'); el.innerHTML = `<div class="hd"><b>${esc(W.provinces[p].n)}</b><small>${sea ? 'Open sea' : esc(nm(this.G, o))}</small></div>` + items.map(([k, l, pri]) => `<button data-c="${k}" class="${pri ? 'pri' : ''}">${esc(l)}</button>`).join('') + '<button data-c="x">Cancel</button>';
    el.classList.remove('hidden'); const r = this.map.cv.getBoundingClientRect(); const w = el.offsetWidth, h = el.offsetHeight;
    el.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + x - w / 2)) + 'px'; el.style.top = Math.max(r.top + 6, Math.min(innerHeight - h - 6, r.top + y - h - 18)) + 'px';
    el.onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; const k = b.dataset.c; this.closeCtx();
      if (k === 'atk') this.forceAttack(sel,{prov:p}); else if (k === 'move') this.command(sel, { prov: p }, false); else if (k === 'wp') this.command(sel, { prov: p }, true);
      else if (k === 'sel') mineHere.length > 1 ? this.openGroup(mineHere) : this.openArmy(mineHere[0]);
      else if (k === 'rep') this.battleReport(S.battles[p].id); else if (k === 'prov') this.openProvince(p); else if (k === 'dip') this.openDiplo(o); };
  }
  // phones: after a panel opens, slide the map so the selected place isn't hidden under the sheet
  keepVisible(p) {
    if (innerWidth > 760 || p == null || p < 0) return; const side = $('#side'); if (side.classList.contains('hidden')) return;
    const m = this.map; const pr = this.G.W.provinces[p]; const [x, y] = m.toScreen(pr.x, pr.y); const cv = m.cv.getBoundingClientRect();
    const bottom = side.getBoundingClientRect().top - cv.top - 30; const want = Math.max(60, bottom / 2);
    if (y > bottom || y < 40) { m.cam.y += want - y; m.clampCam(); m.camMoved(); }
  }
  sheetMax() { return innerHeight - $('#top').getBoundingClientRect().bottom - 10; } // tallest a bottom sheet may get: just under the top bar
  closeCtx() { $('#ctx').classList.add('hidden'); }
  // phones: drag a panel's top edge to resize it, tap the handle to toggle, swipe down to close
  sheet(el, onClose) {
    let st = null;
    el.addEventListener('pointerdown', e => {
      if (innerWidth > 760) return; const r = el.getBoundingClientRect();
      if (e.clientY - r.top > 28 || e.target.closest('button,input,textarea,select,a,label')) return;
      st = { y: e.clientY, h: r.height, id: e.pointerId }; el.setPointerCapture(e.pointerId); el.classList.add('dragging'); e.preventDefault();
    });
    // stop the browser from scrolling the panel when the finger starts on the handle strip
    el.addEventListener('touchstart', e => { if (innerWidth > 760) return; const r = el.getBoundingClientRect(); const t = e.touches[0]; if (t && t.clientY - r.top <= 28 && !e.target.closest('button,input,textarea,select,a,label')) e.preventDefault(); }, { passive: false });
    el.addEventListener('pointermove', e => { if (!st || e.pointerId !== st.id) return; el.style.maxHeight = 'none'; el.style.height = Math.max(70, Math.min(this.sheetMax(), st.h - (e.clientY - st.y))) + 'px'; });
    const end = e => {
      if (!st || e.pointerId !== st.id) return; el.classList.remove('dragging'); const vh = innerHeight; const h = el.getBoundingClientRect().height; const tap = Math.abs(e.clientY - st.y) < 5; const h0 = st.h; st = null;
      const snaps = [0.32, 0.58, 1].map(f => Math.min(this.sheetMax(), f * vh));
      if (!tap && h < vh * 0.2) { el.style.height = ''; el.style.maxHeight = ''; onClose(); return; }
      const to = tap ? (h0 < vh * 0.7 ? snaps[2] : snaps[1]) : snaps.reduce((a, b) => Math.abs(b - h) < Math.abs(a - h) ? b : a);
      el.style.maxHeight = 'none'; el.style.height = to + 'px';
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }

  // ---------- side dossier ----------
  openLocalCity(p,onReturn) {
    for(const notice of document.querySelectorAll('.front-alert'))if(+notice.dataset.province===p)notice.remove();
    this.localCity?.close();
    this.localCity=openLocalCity(this,p,onReturn);
  }
  openProvince(p) { this.residence?.leave(); this.view = { type: 'prov', p }; this.map.sel = p; this.map.selArmy = null; this.map.selArmies = new Set(); this.map.preview = null; this.setMove(false); this.renderSide(); this.keepVisible(p); }
  openArmy(a) { this.residence?.leave(); this.setMove(false); this.view = { type: 'army', a, take: {} }; this.map.selArmies = new Set(); this.map.selArmy = a; this.map.sel = a.loc; this.renderSide(); this.keepVisible(a.loc); }
  close() { this.setMove(false); this._sideView=null; this._sideHTML=null; this.view = null; this.map.sel = null; this.map.selArmy = null; this.map.selArmies = new Set(); this.map.preview = null; $('#side').classList.add('hidden'); this.ubar?.hide(); }
  renderSide() {
    const el = $('#side'); if (!this.view) { el.classList.add('hidden'); this.ubar?.hide(); return; }
    if (this.view.type === 'army' && !this.G.S.armies.includes(this.view.a)) { this.close(); return; }
    if (this.view.type === 'group' && this.groupList().length < 2) { const l = this.groupList(); l.length ? this.openArmy(l[0]) : this.close(); return; }
    const army=this.view.type==='army'&&this.view.a;
    el.classList.toggle('compact-army',!!(army&&army.o===this.P&&armyDomain(army)==='land'&&army.loc<this.G.W.P&&!this.view.expanded));
    el.classList.remove('hidden'); el.classList.toggle('unitpanel', this.view.type !== 'prov'); const same=this._sideView===this.view;
    const st=same?el.scrollTop:0, listTop=same?el.querySelector('.district-list')?.scrollTop:0;
    const html = this.view.type === 'prov' ? this.provHTML(this.view.p) : this.view.type === 'group' ? this.groupHTML(this.groupList()) : this.armyHTML(this.view.a);
    // Keep focused controls and touch targets mounted through idle refreshes.
    if(this._sideHTML===html && this._sideView===this.view) { this.ubar?.update(); return; }
    const keepBase=same&&el.querySelector('.baseRequests')?.open;
    this._sideHTML=html; this._sideView=this.view; el.innerHTML=html;
    if(keepBase&&el.querySelector('.baseRequests'))el.querySelector('.baseRequests').open=true;
    const list=el.querySelector('.district-list');
    if(list && listTop) list.scrollTop=listTop;
    const mini=el.querySelector('.province-outline');
    if(mini) this.provinceOutline(mini,this.view.p);
    const fire=el.querySelector('.fire-report');
    if(fire) fire.ontoggle=()=>{ if(this.view && fire.isConnected) this.view.fire=fire.open; };
    el.scrollTop = st; this.ubar?.update();
  }
  // a sea zone: who sails it, whose coasts it washes, and what it means for convoys and supply
  seaHTML(p) {
    const { S, W } = this.G; const pr = W.provinces[p]; const G = this.G;
    let h = `<button class="x" data-act="close" aria-label="Close">×</button><div class="kick">Sea zone</div><h2 class="ttl">${esc(pr.n)}</h2>`;
    const st = (W.straits || []).find(x => x.a === p || x.b === p); if (st) h += `<div><span class="pill">${esc(st.n)}</span></div>`;
    const bt = S.battles?.[p]; if (bt) h += `<div class="actions"><button class="btn-red" data-act="breport" data-id="${bt.id}">Battle under way — report</button></div>`;
    if(reconBrief(G,p))h+='<p class="note">Intelligence · '+esc(reconBrief(G,p))+'</p>';
    const here = S.armies.filter(a => a.loc === p&&seen(G,this.P,a));
    const foes = here.filter(a => atWar(G, a.o, this.P) && armyDomain(a) === 'naval'); const mine = here.filter(a => (a.o === this.P || allied(G, a.o, this.P)) && armyDomain(a) === 'naval');
    h += `<div class="sec"><div class="row"><span>Sea lanes</span><span>${foes.length ? `<b style="color:var(--red)">Blockaded by ${esc(nm(G, foes[0].o))}</b>` : mine.length ? 'Held by your fleet' : 'Open'}</span></div>`;
    const shores = W.edges[p].filter(e => e.to < W.P).map(e => e.to); const owners = [...new Set(shores.map(q => S.prov.o[q]))];
    if (shores.length) h += `<div class="row"><span>Coasts</span><span>${owners.slice(0, 5).map(o => esc(nm(G, o))).join(', ')}${owners.length > 5 ? '…' : ''}</span></div>`;
    h += `<div class="row"><span>Open sea next door</span><span>${W.edges[p].filter(e => e.to >= W.P).length} zones</span></div></div>`;
    h += `<p class="note">Fleets can sail here and hold the zone. Enemy warships in a zone stop troop convoys passing through and sink them (troops on transports can't fight back), and cut supply by sea through it. Armies cross the sea on transports at about 380 km a day; they can't wait at sea and make for the nearest friendly coast if stopped.</p>`;
    if (here.length) {
      h += `<div class="sec"><h3>Ships and convoys here</h3>`;
      for (const a of here) h += `<div class="nl" data-act="army" data-id="${a.id}"><i style="background:${a.o === this.P ? PLAYER_COLOR : this.map.colors[a.o]}"></i><span>${esc(nm(G, a.o))} · ${a.u.length} ${armyDomain(a) === 'naval' ? 'ship' : 'unit'}${a.u.length > 1 ? 's' : ''}${armyDomain(a) === 'land' ? ' on transports' : ''}</span><span class="note">${a.path.length ? 'sailing' : this.G.btl.has(p) ? 'fighting' : 'holding'}</span></div>`;
      h += `</div>`;
    }
    return h;
  }
  provinceOutline(canvas,p) {
    const {path,bb:[x,y,r,b]}=this.map.paths[p], c=canvas.getContext('2d');
    const scale=Math.min((canvas.width-22)/(r-x),(canvas.height-22)/(b-y));
    c.translate(canvas.width/2,canvas.height/2);
    c.scale(scale,scale); c.translate(-(x+r)/2,-(y+b)/2);
    c.lineJoin='round'; c.strokeStyle='#edca80'; c.lineWidth=2.5/scale;
    c.fillStyle='#445c50'; c.fill(path,'evenodd');
    if(this.map.earth) {
      c.save(); c.clip(path,'evenodd');
      c.drawImage(this.map.earth,0,0,this.G.W.w,this.G.W.h); c.restore();
    }
    c.stroke(path);
    const list=this.map.siteList(p);
    this.map.districtPoints(p).forEach(([cx,cy],i)=>{
      c.beginPath(); c.arc(cx,cy,(i?3:6)/scale,0,2*Math.PI);
      c.fillStyle=list[i]?.owner===this.G.S.prov.o[p]?'#fff1c3':'#ff7755'; c.fill();
      c.lineWidth=1.5/scale; c.strokeStyle='#102026'; c.stroke();
    });
  }
  territoryHTML(p,a) {
    const G=this.G,S=G.S,f=S.fronts?.[p], owner=S.prov.o[p], list=this.map.siteList(p);
    const control=f?.controller ?? owner;
    const status=f?.status || (atWar(G,this.P,owner)?'Enemy controlled':'Secured');
    const target=a?.priority?.p===p?a.priority.i:-1;
    return `<section class="territory atlas-sites"><header>
      <span>${esc(status)}${f?' · '+Math.floor(S.prov.occ[p]*100)+'%':''}</span>
      ${a?`<button class="mini" data-act="priority" data-i="-1" data-p="${p}" aria-pressed="${target===-1}">${owner===this.P?'Auto defend':'Capture province'}</button>`:''}
      <button class="district-focus" data-act="locate" data-p="${p}">View map ↗</button></header>
      ${f && S.nations[S.prov.occBy[p]] && f.held!=null ? `<div class="front-summary">Control · ${esc(nm(G,control))}<progress aria-label="Occupation" max="1" value="${S.prov.occ[p]}"></progress>
        ${esc(nm(G,S.prov.occBy[p]))} · ${esc(captureSummary(f))}<br>
        Consolidation · ${Math.floor(f.timer*10)/10}/${holdHours(f)} h · Output ${Math.round(f.output*100)}%</div>`:''}
      <p class="note">${captureGoal(S,p)}</p>
      <div class="atlas-index"><b>Sites · ${list.length}</b><span>${a?'Prioritize':'Manage'} &nbsp; / &nbsp; Role</span></div>
      <div class="district-list">${list.map((s,i)=>{
        const active=s.contested || s.by!=null || s.owner!==owner;
        const info=active ? (s.contested?'Contested · ':'')+nm(G,s.owner)+(s.by!=null?' → '+nm(G,s.by)+' '+Math.floor(s.progress*100)+'%':'') : benefit(s);
        return `<div class="control-site${active?' at-risk':''}">
          <button class="site-icon" data-act="manage-site" aria-label="Manage ${esc(s.name)}" data-p="${p}" data-i="${i}"><b>${i+1}</b></button>
          <button class="site-summary" data-act="${a?'priority':'site-detail'}" data-i="${i}" data-p="${p}" ${a?`aria-pressed="${target===i}"`:''} title="${esc(info)}">
            <span>${esc(s.name)} <em>${['','I','II','III'][s.tier||1]}</em></span><b>${sectors.includes(s.kind)?'Area':'Support'}</b>
            <small class="site-use">${esc(info)}</small>
          </button>
          <button class="site-locate" data-act="locate" data-p="${p}" data-i="${i}" aria-label="Locate ${esc(s.name)}" title="Locate on map">⌖</button>
        </div>`;
      }).join('')}</div></section>`;
  }
  provHTML(p) {
    if (p >= this.G.W.P) return this.seaHTML(p);
    const { S, W } = this.G; const pr = W.provinces[p]; const o = S.prov.o[p]; const mine = o === this.P; const core = W.cidx[pr.c];
    const occ = core !== o; const n = S.nations[o];
    let h = `<div class="province-banner"><button class="x" data-act="close" aria-label="Close">×</button>
      <canvas class="province-outline" width="220" height="158" aria-hidden="true"></canvas>
      <div class="kick">${esc(nm(this.G,o))}</div><h2 class="ttl">${esc(pr.n)}</h2>
      <div class="province-census">${fmtPop(S.prov.pop[p])} people &nbsp; · &nbsp; $${fmtB(S.prov.gdp[p]/1000)} GDP</div></div>`;
    h+=`<button class="local-enter" data-act="localcity" data-p="${p}"><span>Province</span><small>Open local map &nbsp; ↗</small></button>`;
    h+=basePanel(this.G,p);
    if(reconBrief(this.G,p))h+='<p class="note">Intelligence · '+esc(reconBrief(this.G,p))+'</p>';
    if(n.cap===p)h+='<p class="note">★ National capital · Hold for '+(S.fronts[p]?holdHours(S.fronts[p]):10)+' hours. Wartime loss costs 20 stability and 12% of reserves. Income falls 25% and research suffers a 20% penalty for 14 days.</p>';
    const air=runway(this.G,this.P,p),platform=mine&&platforms(this.G,p);
    const shield=ashore(this.G,p);
    if(shield&&[shield.host,shield.sponsor].includes(this.P))
      h+='<div class="row"><b>'+shield.name+' · Aegis Ashore</b><span>'+(shield.reason||shield.left+' / 24 defense cells')+'</span></div>';
    if(air||platform.fixed||platform.mobile){
      const labels=[air&&'Air base Lv '+air,platform.fixed&&'Missile silo',platform.mobile&&'Mobile launcher'].filter(Boolean);
      h+='<div class="row"><b>'+labels.join(' · ')+'</b>'+(air?'<button class="mini" data-act="fly-here">Fly troops here</button>':'')+'</div>';
    }
    if(!mine&&atWar(this.G,this.P,o)){
      h+='<div class="actions"><button data-act="pjump" data-s="strikeOptions">Conventional missiles</button>'+
        (this.me.warheads?'<button class="btn-red" data-act="nuke" data-p="'+p+'">Nuclear review…</button>':'')+'</div>';
    }
    if (mine) h += `<div class="ptabs">${[['po','Sites',1],['pq', 'Under way', S.prov.q[p].length], ['pc', 'Upgrades', 1], ['pr', 'Recruit', 1], ['pw', 'Roads', 1], ['pi', 'Info', 1]].filter(x => x[2]).map(([id, l]) => `<button data-act="pjump" data-s="${id}">${l}</button>`).join('')}</div>`; // quick jumps, like Call of War's province tabs
    h+='<span id="po"></span>';
    h += this.territoryHTML(p);
    if (!mine && o != null) h += `<div class="actions" style="margin:2px 0 6px"><button class="mini" data-act="diplo" data-n="${o}">Intelligence on ${esc(nm(this.G, o))}'s forces</button></div>`;
    h += `<div>${this.relPill(o)} ${occ ? `<span class="pill">Part of ${esc(nm(this.G, o))} · taken from ${esc(nm(this.G, core))}</span>` : ''} ${n.cap === p ? '<span class="pill">Capital</span>' : ''} ${S.blkP?.includes(p) ? '<span class="pill war">Port blockaded</span>' : ''}</div>`;
    const bt = S.battles?.[p]; if (bt) h += `<div class="actions"><button class="btn-red" data-act="breport" data-id="${bt.id}">Battle under way — report</button></div>`;
    // construction (Call of War style): a card per building with its next level, effect, cost and time
    if (mine && S.prov.q[p].length) h += `<span id="pq"></span>` + this.queueHTML(p); // what is being built and trained here, first
    h += `<span id="pc"></span>` + this.constructionHTML(p, mine);
    if (mine) {
      h += `<span id="pr"></span>`;
      h += `<div class="sec"><h3>Recruit</h3><div class="grid2">`;
      for (const t of UNIT_ORDER) {
        const U = UNITS[t]; const err = canRecruit(this.G, this.P, p, t); if (err && /^Needs/.test(err) && U.tech && !hasT(this.me, U.tech)) continue;
        const c = uCost(this.G, this.P, t); const miss = missing(this.me, c);
        const why = err || (miss.length ? 'Not enough ' + miss.map(m => RES_LABEL[m] || m).join(', ') : '');
        h += `<button class="unitbtn" data-act="recruit" data-t="${t}" ${why ? `disabled title="${esc(why)}"` : `title="${esc((U.desc ? U.desc + '. ' : '') + costStr(c))} · ${Math.ceil(trainingHours(this.G,p,t))} hours"`}><span class="uart">${unitArt(t)}</span><b>${formation(t).map(k=>esc(UNITS[k].name)).join(' + ')}</b><small>${Math.ceil(trainingHours(this.G,p,t))} h · ${(c.manpower*1000).toLocaleString()} personnel</small>${this.miniBars(t)}<small>${esc(why || costStr(c))}</small></button>`;
      }
      h += `</div></div>`;
    } else {
      h += `<div class="actions"><button data-act="diplo" data-n="${o}">Diplomacy with ${esc(nm(this.G, o))}</button>`;
      h += `</div>`;
    }
    h += `<span id="pw"></span>` + this.worksHTML(p); // roads, bridges, railways and tunnels
    h += `<span id="pi"></span>`;
    h += `<div class="sec"><div class="row"><span>Population</span><span>${fmtPop(S.prov.pop[p])}</span></div><div class="row"><span>GDP</span><span>$${fmtB(S.prov.gdp[p] / 1000)}/yr</span></div>`;
    if (pr.city) h += `<div class="row"><span>Main city</span><span>${esc(pr.city)}</span></div>`;
    if (o != null && (mine || inSight(this.G, this.P, p))) { const out = provOutput(this.G, p); const st = Math.round(S.nations[o].stab ?? 50); h += `<div class="row"><span>Makes each game day</span><span class="bcc">${this.costChips(Object.fromEntries(Object.entries(out).filter(([, v]) => v >= 0.005)))}</span></div><div class="row"><span>Morale</span><span class="morale"><span class="mt"><i style="width:${st}%;background:${st >= 60 ? '#6fbf73' : st >= 35 ? '#e0b44a' : '#d2473b'}"></i></span><b>${st}%</b></span></div>`; }
    h += `<div class="row"><span>Sea access</span><span>${pr.coast ? 'Coastal' : 'Inland'}</span></div>`;
    if (S.prov.fall[p] > 1) h += `<div class="row"><span>Fallout</span><span style="color:var(--red)">${Math.round(S.prov.fall[p])}% — output reduced</span></div>`;
    if (S.prov.occ[p] > 0 && S.nations[S.prov.occBy[p]]) h += `<div class="row"><span>Being captured</span><span style="color:var(--red)">${Math.round(S.prov.occ[p] * 100)}% by ${esc(nm(this.G, S.prov.occBy[p]))}</span></div>`;
    h += `</div>`;
    h += this.terrainHTML(p);
    h += this.bridgesHTML(p);
    if (this.G.S.prov.o[p] === this.P && this.G.W.cidx[this.G.W.provinces[p].c] !== this.P) { // conquered ground: forward depot
      const d = this.G.S.depots?.[p]; const why = d ? null : depotProblem(this.G, this.P, p);
      h += `<div class="sec"><h3>Forward supply</h3>${d ? `<p class="note">${d.ready > this.G.S.t ? `Supply depot going up: ready in ${Math.ceil((d.ready - this.G.S.t) / 24)} day(s).` : 'Supply depot: supply is stocked here and sent on to the front.'}</p>` : `<div class="actions"><button data-act="depot" ${why ? `disabled title="${esc(why)}"` : ''}>Build supply depot (${DEPOT.steel} steel, $${DEPOT.money}B)</button></div><p class="note">Conquered ground carries supply but doesn't make it. A depot here restarts the supply line for armies further on.</p>`}</div>`;
    }
    h += '<span id="strikeOptions"></span>'+this.missileHTML(p);
    const here = S.armies.filter(a => a.loc === p && seen(this.G, this.P, a)); // fog of war
    if (here.length) {
      h += `<div class="sec"><h3>Forces here</h3>`;
      for (const a of here) h += `<div class="nl" data-act="army" data-id="${a.id}"><i style="background:${a.o === this.P ? PLAYER_COLOR : this.map.colors[a.o]}"></i><span>${esc(nm(this.G, a.o))} · ${a.u.length} ${armyDomain(a)} unit${a.u.length > 1 ? 's' : ''}</span><span class="note">${a.path.length ? 'moving' : this.G.btl.has(p) ? 'fighting' : 'holding'}</span></div>`;
      h += `</div>`;
    }
    return h;
  }
  // missiles: the province's defenses, and (at war) your strike options
  missileHTML(p) {
    const G = this.G; const { S } = G; const o = S.prov.o[p]; const cv = coverage(G, p); const kinds = MSL_ORDER.filter(k => hasT(this.me, MSL[k].tech));
    const pct = x => Math.round(x * 100) + '%';
    let h = `<div class="sec"><h3>Missile defense</h3><div class="row"><span>Shoots down</span><span>cruise ${pct(cv.cruise)} · ballistic ${pct(cv.ballistic)} · hypersonic ${pct(cv.hyper)}</span></div>`;
    if(o===this.P) {
      const site=platforms(G,p), d=defense(G,p);
      if(runway(G,this.P,p))h+='<p>Air base · Level '+runway(G,this.P,p)+' · Select a land army here to airlift.</p>';
      h+=`<p class="note">Ready capacity · ${site.fixed*50} fixed / ${site.mobile*24} mobile. Upgrade silos and munitions plants in Upgrades.</p>
        <p class="note">${d.left} national interceptors ready · ${adNear(G,o,p)} local air defense equivalents within 300 km${d.degraded?' · Contested, half protection':''}</p>`;
    } else if(!allied(G,this.P,o)) h='<div class="sec"><h3>Missile defense</h3><p class="note">Foreign coverage unavailable.</p>';
    if(atWar(G,this.P,o)&&!kinds.length)h+='<p>Research conventional missiles to enable strikes.</p>';
    if (atWar(G, this.P, o) && kinds.length) {
      const st = stock(this.me);
      h += `<div class="note" style="margin:6px 0 4px">Fire from your arsenal at the forces here, or at its air bases, ports and industry.</div>`;
      for (const k of kinds) {
        const why = launchProblem(G, this.P, k, p, 1);
        if(k==='cruise'&&st[k]){
          for(const fleet of offshore(G,this.P,p,k)){
            if(fleet.distance>MSL[k].range)continue;
            h+='<div class="row"><span>'+esc(fleet.platform)+' · '+esc(pn(G,fleet.from))+'<br><small>'+Math.round(fleet.distance)+' km · '+fleet.cells+' cells ready</small></span>'+
              [1,3].filter(n=>n<=fleet.cells&&n<=st[k]).map(n=>'<button class="mini" data-act="msl" data-k="cruise" data-fleet="'+fleet.id+'" data-n="'+n+'" data-mode="forces">Sea × '+n+'</button>').join('')+'</div>';
          }
        }
        if(!why){
          const [origin,km,label,source]=launchSite(G,this.P,p,k);
          h+='<p class="note">'+label+(source?' #'+source.a.id:'')+' · '+Math.round(km).toLocaleString()+' km · '+esc(pn(G,origin))+' → '+esc(pn(G,p))+' · '+(MSL[k].hrs?MSL[k].hrs+' game hours':'Immediate')+'</p>';
        }
        h += `<div class="row wrow"><span>${esc(MSL[k].name)}s <small>(${st[k]} in stock)</small></span><span>` + [[1, 'forces', 'Fire 1'], [3, 'forces', 'Fire 3'], [2, 'infra', 'At infrastructure']].map(([n, mode, l]) => { const w = launchProblem(G, this.P, k, p, n); return `<button class="mini" data-act="msl" data-k="${k}" data-n="${n}" data-mode="${mode}" ${w ? `disabled title="${esc(w)}"` : ''}>${l}</button>`; }).join('') + `</span></div>`;
        if (why && st[k]) h += `<div class="note">${esc(why)}</div>`;
      }
    }
    return h + `</div>`;
  }
  // terrain summary for a province: elevation, relief, climate, land cover, and its hardest borders
  terrainHTML(p) {
    const W = this.G.W; const pr = W.provinces[p]; const t = pr.t; const T = W.terrain; if (!t || !T) return '';
    const COL = { jungle: '#1e6b30', forest: '#3c8a46', farmland: '#a9c46c', steppe: '#c9b47a', desert: '#e8d29c', tundra: '#a9bcbc', ice: '#f2f6fa', rock: '#8c8279', wetland: '#5a96a0', urban: '#b0449c' };
    const lc = t.lc.map((v, i) => [v, T.cover[i]]).filter(([v]) => v >= 1).sort((a, b) => b[0] - a[0]);
    const bar = lc.map(([v, c]) => `<i style="width:${v}%;background:${COL[c]}" title="${c} ${v}%"></i>`).join('');
    const top = lc.slice(0, 3).map(([v, c]) => `${c} ${v}%`).join(' · ');
    let h = `<div class="sec"><h3>Terrain</h3>`;
    h += `<div class="row"><span>Elevation</span><span>${t.e.toLocaleString()} m avg · ${t.mx.toLocaleString()} m high</span></div>`;
    h += `<div class="row"><span>Relief</span><span>${t.r.toLocaleString()} m${t.rg >= 0 ? ` · ${esc(T.ranges[t.rg])}` : ''}</span></div>`;
    h += `<div class="row"><span>Climate</span><span>${T.climate[t.cz]}</span></div>`;
    { const ss = provSeason(W, p, this.G.S.t); const n = this.G.S.nations[this.P]; const fx = [];
      if (ss.mud) fx.push(ss.mud + ': vehicles slowed'); if (ss.cold) fx.push(n.techs.includes('cold1') ? 'bitter cold (your troops have cold-weather gear)' : 'bitter cold: armies lose strength without Cold-Weather Equipment');
      if (ss.hot) fx.push(n.techs.includes('desert1') ? 'desert heat (your troops have desert gear)' : 'desert heat: armies and vehicles wear down without Desert Equipment');
      const shut = W.edges[p].filter(e => !e.sea && e.sn?.closed && !(e.wk?.tunnel && !e.wk.cut)).length; if (shut) fx.push(`${shut} pass${shut > 1 ? 'es' : ''} snowed shut to vehicles`);
      h += `<div class="row"><span>Season</span><span>${esc(ss.name)}</span></div>${fx.length ? `<p class="note">${esc(fx.join('; '))}.</p>` : ''}`; }
    h += `<div class="lcbar">${bar}</div><p class="note">${esc(top)}</p>`;
    const xs = (pr.nbt || []).flatMap((e, i) => (e[7] || []).map(ci => [T.crossings[ci], pr.nb[i]])).concat((pr.seax || []).map(([q, ci]) => [T.crossings[ci], q]));
    if (xs.length) { h += `<div class="note"><b>Crossings:</b><ul class="borders">`; for (const [c, q] of xs) h += `<li>${esc(c.n)} → ${esc(W.provinces[q].n)} · ${c.k}${c.el > 400 ? `, ${c.el.toLocaleString()} m` : ''} · ${[c.road && 'road', c.rail && 'rail'].filter(Boolean).join(' + ') || 'footpath'}</li>`; h += `</ul></div>`; }
    const hard = (pr.nbt || []).map((e, i) => [e, pr.nb[i]]).filter(([e]) => e[0] === 2 || e[0] === 3).sort((a, b) => b[0][1] - a[0][1] || (a[0][4] - b[0][4])).slice(0, 4);
    if (hard.length) {
      h += `<div class="note"><b>Hard borders:</b><ul class="borders">`;
      for (const [e, q] of hard) h += `<li>${esc(W.provinces[q].n)}: ${e[0] === 2 ? `${['', 'hills', 'mountains', 'high mountains'][e[1]]}${e[6] >= 0 ? ` (${esc(T.ranges[e[6]])})` : ''}, lowest crossing ~${e[2].toLocaleString()} m` : `river ${esc(T.rivers[e[5]] || '')}`}</li>`;
      h += `</ul></div>`;
    }
    return h + `</div>`;
  }
  // river borders of a province: bridge state and what you can do about it
  bridgesHTML(p) {
    const { S, W } = this.G; const es = W.edges[p].filter(isRiver); if (!es.length) return '';
    let h = `<div class="sec"><h3>Rivers & bridges</h3>`;
    for (const e of es) {
      const rv = e.terr?.river >= 0 ? W.terrain.rivers[e.terr.river] : 'River'; const q = W.provinces[e.to];
      const st = !hasBridge(e) ? 'no bridges (ferries, fords)' : e.blown ? '<b style="color:var(--red)">bridges blown</b>' : e.mv.br === 'named' ? 'major bridge' : 'road bridges';
      const dem = hasBridge(e) && !e.blown ? demolishProblem(this.G, this.P, p, e.to) : null;
      const stp = hasBridge(e) && !e.blown ? strikeProblem(this.G, this.P, p, e.to, atWar) : null;
      let act = '';
      if (hasBridge(e) && !e.blown && S.prov.o[p] === this.P) act = `<button class="mini" data-act="blow" data-to="${e.to}" ${dem ? `disabled title="${esc(dem)}"` : 'title="Demolish the bridges: vehicles can no longer cross a major river here without pontoons"'}>Blow</button>`;
      else if (hasBridge(e) && !e.blown && [S.prov.o[p], S.prov.o[e.to]].some(o => atWar(this.G, this.P, o))) act = `<button class="mini" data-act="bstrike" data-to="${e.to}" ${stp ? `disabled title="${esc(stp)}"` : `title="${strikersFor(this.G, this.P, p, e.to)} aircraft in range"`}>Air strike</button>`;
      h += `<div class="row"><span>${esc(rv)} → ${esc(q.n)}${e.mv.big ? '' : ' <small>(small)</small>'}</span><span>${st}${act}</span></div>`;
    }
    return h + `<p class="note">With the bridges down over a major river, vehicles need a Bridging Unit to cross and infantry go over in boats. Attacking straight across a river with no bridge is an assault crossing: heavy losses for the first day.</p></div>`;
  }
  // military infrastructure on this province's borders: what's built, what's being built, what you could build
  worksHTML(p) {
    const { S, W } = this.G; const P = this.P; const mine = S.prov.o[p] === P;
    const es = W.edges[p].filter(e => !e.sea && e.mv);
    const builds = (S.builds || []).filter(c => !c.done && (c.from === p || c.to === p));
    const built = es.filter(e => e.wk && WORK_ORDER.some(k => e.wk[k]));
    const eng = S.armies.filter(a => a.o === P && a.loc === p && !a.path.length).reduce((t, a) => t + a.u.filter(u => u.t === 'engineer').length, 0);
    if (!built.length && !builds.length && !mine) return '';
    let h = `<div class="sec"><h3>Roads, bridges, railways and tunnels</h3>`;
    for (const c of builds) {
      const pct = Math.round((1 - c.left / c.total) * 100); const rate = Math.min(2.5, 1 + 0.5 * eng);
      h += `<div class="qcard on"><div class="bart sm">${buildingArt(c.kind)}</div><div class="qb"><div class="row"><span><b>${esc(WORKS[c.kind].name)}</b> <small class="note">${esc(W.provinces[c.from].n)} → ${esc(W.provinces[c.to].n)}</small></span><span>${c.wait ? `<b style="color:var(--red)">${esc(c.wait)}</b>` : `${this.realDur(c.left / (c.from === p ? rate : 1))} left`}</span></div><div class="bar"><i style="width:${pct}%"></i></div>${c.o === P ? `<div class="actions"><button class="mini" data-act="wcancel" data-id="${c.id}">Cancel</button></div>` : ''}</div></div>`;
    }
    for (const e of built) {
      const w = e.wk; const tags = WORK_ORDER.filter(k => w[k]).map(k => `<span class="wtag"><svg viewBox="0 0 24 24">${BICON_SVG(k)}</svg>${WORKS[k].name}${w.cut && w.cutKind === k ? ' <b style="color:var(--red)">(cut)</b>' : ''}</span>`).join('');
      const enemy = atWar(this.G, P, S.prov.o[p]) || atWar(this.G, P, S.prov.o[e.to]);
      const btns = enemy ? WORK_ORDER.filter(k => w[k] && k !== 'bridge').map(k => `<button class="mini" data-act="wstrike" data-to="${e.to}" data-k="${k}">Strike ${WORKS[k].name.toLowerCase()}</button>`).join('') : '';
      h += `<div class="row"><span>→ ${esc(W.provinces[e.to].n)}</span><span>${tags}${btns}</span></div>`;
    }
    if (mine) {
      const n = S.nations[P]; let rows = '';
      for (const e of es) {
        const opts = WORK_ORDER.map(k => [k, workProblem(this.G, P, p, e.to, k)]).filter(([k, why]) => !/Already|No bridge needed|Tunnels are for|Needs a road or tunnel/.test(why || ''));
        if (!opts.length) continue;
        const kind = e.mv.mountain ? (e.mv.road ? 'mountain road' : 'mountains, no road') : e.mv.hill ? 'hills' : e.blown ? 'bridges blown' : 'open ground';
        rows += `<div class="wborder"><div class="wbh">→ <b>${esc(W.provinces[e.to].n)}</b> <small class="note">${kind}</small></div><div class="bgrid">${opts.map(([k, why]) => { const hrs = buildTime(this.G, n, e, k) / Math.min(2.5, 1 + 0.5 * eng);
          return `<div class="bcard"><div class="bart">${buildingArt(k)}</div><div class="bcb"><div class="bct"><b>${esc(WORKS[k].name)}</b></div><small>${esc(WORKS[k].desc)}</small><div class="bcc">${this.costChips(WORKS[k].cost)}<span class="cc">⏱ ${this.realDur(hrs)}</span></div><button class="${why ? '' : 'btn-green'}" data-act="wbuild" data-to="${e.to}" data-k="${k}" ${why ? `disabled title="${esc(why)}"` : ''}>${why ? esc(why) : 'Build'}</button></div></div>`; }).join('')}</div></div>`;
      }
      if (rows) h += `<details class="ulist" ${eng || builds.length ? 'open' : ''}><summary>Build toward a neighbour${eng ? ` · ${eng} Engineer unit${eng > 1 ? 's' : ''} here: ${Math.min(2.5, 1 + 0.5 * eng)}× faster` : ''}</summary>${rows}</details>`;
    }
    return h + `<p class="note">Works stay with the ground: whoever holds the province uses them. Crews need no units; Engineers holding position here make the work up to 2.5× faster. Aircraft can destroy roads, railways and bridges (tunnel portals close for a month); enemy special forces can cut roads and railways for days.</p></div>`;
  }

  armyHTML(a) {
    const { S, W } = this.G; const mine = a.o === this.P; const n = S.nations[a.o];
    if (!seen(this.G, this.P, a)) return `<button class="x" data-act="close" aria-label="Close">×</button><div class="kick">Unidentified force · ${esc(nm(this.G, a.o))}</div><h2 class="ttl">Forces in ${esc(pn(this.G, a.loc))}</h2><div>${this.relPill(a.o)}</div><p class="note">Size and make-up unknown. You see foreign forces in detail only near your own ground and armies, with Recon Satellites, or with a spy network of 40+ in ${esc(nm(this.G, a.o))} (Diplomacy → Intelligence).</p><div class="actions"><button data-act="prov" data-p="${a.loc}">Open ${a.loc >= W.P ? 'sea zone' : 'province'}</button></div>`;
    const dom = armyDomain(a); const dest = mine && a.path.length ? a.path[a.path.length - 1] : null;
    let eta = ''; if (dest != null) { const hrs = pathDays(this.G, a, a.path) * 24; eta = hrs < 48 ? `~${Math.max(1, Math.round(hrs))} game hours` : `~${(hrs / 24).toFixed(1)} game days`; }
    let h = `<button class="x" data-act="close" aria-label="Close">×</button><div class="kick">${dom === 'air' ? 'Air wing' : dom === 'naval' ? 'Fleet' : 'Army'} · ${esc(nm(this.G, a.o))}</div><h2 class="ttl">${this.sizeLabel(a.u)} in ${esc(pn(this.G, a.loc))}</h2><p class="note">${a.u.length} formation${a.u.length > 1 ? 's' : ''}: ${esc(this.mix(a))}</p>`;
    const front=S.fronts[a.loc], here=front?.sites[a.site??0];
    const localBattle=here && dom==='land'?here.contested && !a.march:this.G.btl.has(a.loc);
    if(!mine || dom!=='land' || a.loc>=W.P) h += `<div>${this.relPill(a.o)} <span class="pill">${localBattle ? 'In battle' : dest != null ? `Moving to ${esc(pn(this.G, dest))} · ${eta}` : 'Holding'}</span></div>`;
    if (mine) h += this.ordersHTML([a]);
    if(mine&&this.fieldDraft?.S===S&&this.fieldDraft.ids.includes(a.id))
      h+='<button data-act="resume-field">Resume plan · '+esc(pn(this.G,this.fieldDraft.dest))+'</button>';
    if (mine && dom==='land' && a.loc<W.P) {
      const hp=a.u.reduce((v,u)=>v+u.hp,0)/a.u.reduce((v,u)=>v+maxHP(n,u.t),0);
      const travel=dest!=null && !a.march;
      const goal=travel?dest:a.loc;
      const service=hospital(this.G,a.loc,a.o), health=recovery(this.G,a);
      const state=localBattle?'Fighting':a.march?'Moving · '+Math.floor(a.march.progress*100)+'%':
        travel?'Moving · '+eta:here?.by===a.o?'Capturing · '+Math.floor(here.progress*100)+'%':
        a.priority?.recover?'Recovering':front?.controller===a.o && front.owner!==a.o?'Consolidating':a.priority || front?'Defending':'Holding';
      const meters=[['Health',hp*100],['Morale',moraleOf(this.G,a.loc)],['Supply',(a.sup??1)*100]];
      h+=`<section class="field-status"><header>${state} · ${esc(pn(this.G,goal))}</header>
        <div class="field-meters">${meters.map(([label,v])=>`<div>${label} <b>${Math.round(v)}%</b><progress max="100" value="${v}"></progress></div>`).join('')}</div>
        ${a.supLocal?`<small>${esc(a.supLocal)}</small>`:'' }<small>Strength ${Math.round(armyStrength(a))} · ${Math.round(armySpeed(this.G,a,false))} km/day · ${a.priority?.recover?'Resume at 90% health':a.priority?'Hold objective':travel?'Move order':'Automatic control'}</small></section>`;
      if(hp<1 || a.priority?.recover) {
        h+=`<div class="row"><small>Recovery +${+health.rate.toFixed(1)}% HP/day</small>
          ${!a.priority?.recover && !a.path.length && service?.care && hp<serviceRules.release && (a.sup??1)>=.5 && !localBattle?
          '<button class="mini" data-act="recover">Recover</button>':''}</div>`;
      }
      if(a.priority)h+='<button class="mini" data-act="resume-auto">Resume automatic command</button>';
      if(!a.path.length)h+='<button class="mini" data-act="localcity" data-p="'+a.loc+'">Province ↗</button>';
      h+='<button class="mini" data-act="army-details">'+(this.view.expanded?'Less':'Army details')+'</button>';
      if(!this.view.expanded)return h;
    }
    if (mine) { const g = CMD.commanderProfile(a); const r = CMD.rankOf(g.xp); const nx = CMD.RANKS[r + 1]; h += `<p class="note">Commander: <b>${esc(CMD.genTitle(g))}</b> · ${g.xp} xp${nx ? ` (${nx[0]} at ${nx[1]})` : ''} · +${r * 5}% fire</p><p class="note">${esc(g.traits.specialization)} · Competence ${g.traits.competence} · Aggression ${g.traits.aggression} · Loyalty ${g.traits.loyalty} · Reputation ${g.reputation}</p>`; }
    if(mine&&dom==='land'&&S.prov.o[a.loc]===a.o&&!a.path.length&&!a.prog){
      const local=S.regional?.[a.loc];
      h+='<h3>Regional command · '+esc(pn(this.G,a.loc))+'</h3><p class="note">'+
        (local?esc(local.name)+' · '+mandates[local.mandate]:'Automatic command')+
        '. Limits automatic defense in this province. Manual orders take priority.</p>'+
        Object.entries(mandates).map(([k,label])=>'<button data-act="regional" data-role="'+k+'">'+label+'</button>').join('')+
        (local?'<button data-act="regional" data-role="clear">Release command</button>':'');
    }
    const bat=a.o===this.P&&battery(this.G,a);
    if(bat)h+='<div class="row"><b>'+bat.label+'</b><span>'+(bat.reason||bat.ready.length+' / '+bat.units.length+' ready · Cruise')+'</span></div>';
    h += `<details class="fire-report"  ${this.view.fire?'open':''}><summary>Combat effectiveness</summary>${this.armyProfileHTML(a)}</details>`;
    if (dom === 'land') { // supply line
      const sp = a.sup ?? 1; const pct = Math.round(sp * 100); const col = sp >= 0.5 ? 'var(--green)' : sp >= 0.25 ? 'var(--amber)' : 'var(--red)';
      const route = sp === 1 && !a.supKm ? 'home ground' : a.supKm == null ? 'cut off: no route home through ground you hold' : `${a.supKm.toLocaleString()} km of supply line${a.supHow ? ' by ' + a.supHow : ''}`;
      h += `<div class="row"><span>Supply</span><span style="color:${col};font-weight:700">${pct}%</span></div><p class="note">${esc(route)}${sp < 0.5 ? `. <b style="color:var(--red)">Out of supply:</b> fighting at ${Math.round((0.5 + sp) * 100)}%, vehicles slowed for lack of fuel, losing strength daily and no healing. Take back the route, or build a Supply Depot in held ground nearer the front.` : ''}</p>`;
    }
    const aff = this.map.affOf(a.o); const types = [...new Set(a.u.map(u => u.t))].sort((x, y) => UNIT_ORDER.indexOf(x) - UNIT_ORDER.indexOf(y));
    const take = this.view.take || (this.view.take = {}); const nTake = Object.values(take).reduce((t, v) => t + v, 0);
    h += `<div class="sec"><h3><span><img class="sym" src="${symbolURL(stackType(a.u), aff, 9)}" alt=""> Composition · ${echelon(a.u.length)}</span></h3>`;
    for (const t of types) {
      const us = a.u.filter(u => u.t === t); const f = us.reduce((q, u) => q + u.hp, 0) / us.reduce((q, u) => q + maxHP(n, u.t), 0); const k = Math.min(take[t] || 0, us.length);
      h += `<div class="urow" title="Each: ${esc(KIT[t] || '')}${UNITS[t].desc ? `. ${esc(UNITS[t].desc)}` : ''}"><span class="uart sm">${unitArt(t)}</span><div><b>${us.length} × ${esc(UNITS[t].name)}</b> <small class="note">${esc(this.sizeLabel(us))}</small><div class="hp"><i style="width:${Math.round(f * 100)}%;background:${f > 0.6 ? 'var(--green)' : f > 0.3 ? 'var(--amber)' : 'var(--red)'}"></i></div></div>`;
      h += mine && a.u.length > 1 ? `<span class="step" title="Units of this type to split off"><button data-act="take" data-t="${t}" data-d="-1" ${k ? '' : 'disabled'} aria-label="Fewer">−</button><b>${k}</b><button data-act="take" data-t="${t}" data-d="1" ${k < us.length ? '' : 'disabled'} aria-label="More">+</button></span>` : `<span class="note">${Math.round(f * 100)}%</span>`;
      h += `</div>`;
    }
    h += `<details class="ulist"><summary>Individual units</summary>`;
    a.u.forEach(u => { const f = u.hp / maxHP(n, u.t); h += `<div class="unit"><span></span><div><b>${esc(UNITS[u.t].name)}</b>${u.lv ? ` <small title="Upgrade level: +${u.lv * 10}% attack, −${u.lv * 8}% damage taken">${'★'.repeat(u.lv)}</small>` : ''}${mine && (u.lv || 0) < maxLevel(n, u.t) ? ' <small class="note">(can upgrade)</small>' : ''}<div class="hp"><i style="width:${Math.round(f * 100)}%;background:${f > 0.6 ? 'var(--green)' : f > 0.3 ? 'var(--amber)' : 'var(--red)'}"></i></div></div><span class="note">${Math.round(u.hp)}/${Math.round(maxHP(n, u.t))}</span></div>`; });
    h += `</details></div>`;
    if (mine) { const uc = armyUpgrade(this.G, a); if (uc.units) { const w = upgradeProblem(this.G, a); h += `<div class="actions"><button class="mini" data-act="upgrade" ${w ? `disabled title="${esc(w)}"` : ''}>Refit ${uc.units} unit${uc.units > 1 ? 's' : ''} to the latest standard ($${uc.money.toFixed(2)}B, ${Math.ceil(uc.steel)} steel)</button></div>`; } }
    if (mine) {
      if(a.u.some(u=>['navy','sub','carrier'].includes(u.t)))h+=this.fleetPanel(a);
      if (isAir(a)) {
        const turnaround=Math.max(0,...a.u.map(u=>(u.turnaround||0)-this.G.S.t));
        if(a.mis?.k==='recon')h+='<p>Intelligence due in '+(a.mis.due-this.G.S.t)+' h</p>';
        else if(turnaround)h+='<p>Reconnaissance turnaround · '+turnaround+' h</p>';
        else h+='<p class="note">Reconnaissance costs one oil per aircraft per hour. Select a province or sea zone for a dated report.</p>';
        h += `<div class="sec"><h3>Air missions</h3><p class="note">Range ${airRange(a).toLocaleString()} km from its base in ${esc(pn(this.G, a.loc))} (the ring on the map). ${a.mis ? `Now <b>${esc(MISSIONS[a.mis.k].verb)} ${esc(pn(this.G, a.mis.p))}</b>.` : 'No mission: the wing is grounded at its base.'}</p><div class="actions">`;
        for (const [k, M] of Object.entries(MISSIONS)) if(!['superiority','patrol'].includes(k) || a.u.some(u=>UNITS[u.t].atk[2]>3)) h += `<button class="mini${a.mis?.k === k ? ' btn-blue' : ''}" data-act="mission" data-k="${k}" title="${esc(M.desc)}">${esc(M.name)}</button>`;
        if(a.u.some(u=>u.t==='loiter') && a.mis?.targetId==null) {
          const targets=droneTargets(this.G,a);
          h+=`</div><h3>Single drone · 700 km</h3><div class="actions">`;
          if(!targets.length) h+='<small>No visible enemy force in reach from this base.</small>';
          for(const x of targets) h+=`<button class="mini" data-act="sortie" data-id="${x.id}">Launch 1 · ${W.codes[x.o]} #${x.id} · ${esc(pn(this.G,x.loc))}</button>`;
        }
        if (a.mis) h += `<button class="mini" data-act="mend">End mission</button>`;
        h += `</div></div>`;
      }
      if(a.u.some(u=>u.formation)) h+='<p class="note">Attached support moves and splits with its formation.</p>';
      if (a.u.length > 1) h += `<div class="sec"><h3>Split</h3><div class="actions"><button data-act="split" ${nTake && nTake < a.u.length ? '' : 'disabled'}>Split off ${nTake || ''} ${nTake === 1 ? 'unit' : 'units'}</button><button data-act="half">Split in half</button>${types.length > 1 ? '<button data-act="bytype">One army per type</button>' : ''}</div>${a.path.length ? '<p class="note">Split-off units keep the current orders.</p>' : ''}</div>`;
      const mates = S.armies.filter(b => canMerge(a, b, this.G));
      if (mates.length) {
        h += `<div class="sec"><h3>Merge</h3>`;
        for (const b of mates) h += `<div class="urow"><img class="sym" src="${symbolURL(stackType(b.u), 'friend')}" alt=""><div><b>${esc(this.sizeLabel(b.u))}</b><div class="note">${esc(this.mix(b))}</div></div><button data-act="mergeone" data-id="${b.id}">Merge in</button></div>`;
        h += `<div class="actions"><button data-act="merge">Merge all ${mates.length + 1} here</button></div></div>`;
      }
      h += this.opsSectionHTML(a);
    }
    if (!mine) h += `<div class="actions"><button data-act="prov" data-p="${a.loc}">${a.loc >= W.P ? 'Open sea zone' : 'Open province'}</button></div>`;
    return h;
  }
  // the row of order buttons under a selected army or group, in the manner of Call of War
  ordersHTML(list) {
    const G = this.G; const one = list.length === 1 ? list[0] : null; const air = list.every(a => isAir(a));
    const I = { move: '<path d="M4 12h12M12 6l6 6-6 6"/>', attack: '<path d="M5 5l14 14M19 5L5 19"/><path d="M4 9l5-5M15 20l5-5"/>', split: '<path d="M6 4v6l6 4 6-4V4M12 14v6"/>', merge: '<path d="M6 20v-6l6-4 6 4v6M12 10V4"/>', stop: '<rect x="6" y="6" width="12" height="12" rx="1"/>', prov: '<path d="M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2z"/><path d="M9 4v14M15 6v14"/>' };
    const btn = (act, label, ic, on = true, extra = '') => `<button class="ord" data-act="${act}" ${on ? '' : 'disabled'} title="${esc(label)}" ${extra}><svg viewBox="0 0 24 24">${I[ic]}</svg><span>${esc(label)}</span></button>`;
    let h = '<div class="orders">';
    h += btn('move', air ? 'Rebase' : 'Move', 'move');
    if(one&&armyDomain(one)==='land')h+=btn('fly','Airlift','move');
    if (!air) h += btn('attack', 'Attack', 'attack');
    if (one) { h += btn('half', 'Split', 'split', one.u.length > 1); h += btn('merge', 'Merge', 'merge', G.S.armies.some(b => canMerge(one, b, G))); h += btn('stop', 'Hold', 'stop'); if(armyDomain(one)!=='land'||one.loc>=G.W.P) h += btn('prov', one.loc >= G.W.P ? 'Sea zone' : 'Province', 'prov', true, `data-p="${one.loc}"`); }
    else { h += btn('gmerge', 'Merge', 'merge'); h += btn('gstop', 'Hold', 'stop'); }
    return h + `</div>`;
  }
  // crossing operations for one army: the active one, and roadless borders it could cross
  opsSectionHTML(a) {
    const { S, W } = this.G; const ops = S.ops || []; const cur = ops.find(o => o.army === a.id && !o.done);
    if (cur) return `<div class="sec"><h3>Crossing operation</h3>${this.opCardHTML(cur)}</div>`;
    const closed = W.edges[a.loc].filter(e => !e.sea && e.mv && e.mv.v === 0 && !(e.wk && (e.wk.road || e.wk.tunnel) && !e.wk.cut));
    if (!closed.length || !a.u.some(u => ['armor', 'mech', 'artillery', 'airdef', 'bridging'].includes(u.t))) return '';
    let h = `<div class="sec"><h3>Roadless borders</h3><p class="note">Vehicles can't drive into these provinces. A crossing operation can haul them over.</p>`;
    for (const e of closed) {
      const why = opProblem(this.G, a, e.to); const rg = e.terr?.range >= 0 ? W.terrain.ranges[e.terr.range] : 'mountains';
      h += `<div class="urow"><span></span><div><b>${esc(W.provinces[e.to].n)}</b><div class="note">${esc(rg)} · lowest crossing ~${e.terr.pass.toLocaleString()} m${why ? ` · <span style="color:var(--red)">${esc(why)}</span>` : ''}</div></div><button data-act="opplan" data-to="${e.to}" ${why ? 'disabled' : 'class="btn-blue"'}>Plan</button></div>`;
    }
    return h + `</div>`;
  }
  opCardHTML(op) {
    const W = this.G.W; const st = op.done ? null : STAGES[op.stage]; const pct = Math.round(opProgress(op) * 100);
    const hrs = st && st.h ? `${op.left} h left in this stage` : st ? `${op.moved} of ${op.total} vehicles across` : '';
    const steps = STAGES.map((x, i) => `<span class="${op.done || i < op.stage ? 'did' : i === op.stage ? 'now' : ''}">${esc(x.name)}</span>`).join('');
    return `<div class="opcard"><div class="row"><span><b>${esc(W.provinces[op.from].n)} → ${esc(W.provinces[op.to].n)}</b></span><span>${op.done ? esc(op.res) : pct + '%'}</span></div>
      <div class="opbar"><i style="width:${pct}%"></i></div><div class="opsteps">${steps}</div>
      <p class="note">${op.wait ? `<b style="color:var(--red)">Halted: ${esc(op.wait)}.</b> ` : ''}${esc(hrs)}${op.cargo.length ? ` · ${op.cargo.length} on the mountain now, exposed` : ''}${op.lost ? ` · <b>${op.lost} lost</b>` : ''}</p>
      ${op.done ? '' : this.opThreatHTML(op)}
      ${op.done ? '' : `<div class="actions">${op.cargo.length ? `<button class="${op.stranded ? 'btn-red' : ''}" data-act="oppush" data-id="${op.id}" title="Bring everything on the line straight down, disorganised">Push through (${op.cargo.length})</button>` : ''}<button data-act="opcancel" data-id="${op.id}">Call off</button></div>`}</div>`;
  }
  // what the enemy can do to this operation, in plain words
  opThreatHTML(op) {
    const t = opThreats(this.G, op); const lvl = threatLevel(t); const col = { none: 'var(--green)', low: 'var(--amber)', high: 'var(--red)', severe: 'var(--red)' }[lvl];
    const bits = [];
    if (t.airNet > 0) bits.push(`enemy aircraft in range (${t.air} vs your cover ${t.cover}) can strike the depots and the line`); else if (t.air) bits.push(`enemy aircraft in range are held off by your air cover (${t.cover} vs ${t.air})`);
    const u = k => `${k} enemy unit${k === 1 ? '' : 's'}`; if (t.lz) bits.push(`${u(t.lz)} hold${t.lz === 1 ? 's' : ''} the landing zone: nothing can reassemble there`); else if (t.ambush) bits.push(`${u(t.ambush)} next to the landing zone can ambush the descent`);
    if (t.sof) bits.push(`${t.sof} enemy special forces unit${t.sof === 1 ? '' : 's'} nearby: sabotage risk`);
    if (t.startLost) bits.push('the start of the line has fallen');
    const dep = op.stage >= 1 ? `<div class="row"><span>Depots</span><span>${Math.round(op.dep || 0)}%</span></div>` : '';
    const ev = (op.events || []).slice(-3).reverse().map(e => `<li>${esc(fmtDate(e.t))}: ${esc(e.msg)}</li>`).join('');
    return `<div class="row"><span>Threat</span><span style="color:${col};font-weight:700">${lvl}</span></div>${dep}${bits.length ? `<p class="note">${esc(bits.join('; '))}. Air defense in the army and your fighters nearby reduce air strikes.</p>` : ''}${ev ? `<ul class="borders">${ev}</ul>` : ''}`;
  }
  opPlanModal(a, to) {
    const W = this.G.W; const est = opEstimate(this.G, a, to); const e = W.edges[a.loc].find(x => x.to === to);
    const days = (est.hours / 24).toFixed(1); const rg = e.terr?.range >= 0 ? 'the ' + W.terrain.ranges[e.terr.range] : 'the mountains';
    let h = `<div class="kick">Crossing operation</div><h2 class="ttl">${esc(W.provinces[a.loc].n)} → ${esc(W.provinces[to].n)}</h2>`;
    h += `<p>There is no road over ${esc(rg)} here (lowest crossing about ${e.terr.pass.toLocaleString()} m). Your engineers will survey a route, build staging depots on both sides, then haul ${est.units} vehicle${est.units === 1 ? '' : 's'} across with ${esc(est.methods.map(m => ({ crane: 'cranes and winches', heli: 'heavy-lift helicopters', ropeway: 'the ropeway' })[m]).join(' and '))}, about ${est.perDay} a day.</p>`;
    h += `<div class="row"><span>Time</span><span>about ${days} days</span></div><div class="row"><span>Cost</span><span>${est.cost.steel} steel · ${Math.round(est.cost.oil)} oil · $${est.cost.money.toFixed(2)}B</span></div>`;
    h += `<ol class="opplan">${STAGES.map(s => `<li>${esc(s.name)}${s.h ? ` · ${s.h} h` : ''}</li>`).join('')}</ol>`;
    h += `<p class="note">Vehicles on the line are out of their army and exposed on the mountain until they reassemble on the far side. Keep the army holding here, with its engineers, until the operation is done.${est.left.length ? ` Can't lift with this gear: ${esc(est.left.join(', '))} (they stay behind).` : ''} Foot troops can simply walk over.</p>`;
    h += `<div class="actions"><button class="btn-blue" data-m="go">Begin operation</button><button data-m="no">Cancel</button></div>`;
    this.modal(h, k => { if (k === 'go') { const r = startOp(this.G, a, to); this.closeModal(); if (!r.ok) { sfx('error'); this.toast(r.msg, true); } else { sfx('order'); this.toast(`Crossing operation under way: about ${days} days`); this.renderSide(); } } if (k === 'no') this.closeModal(); });
  }
  mix(a) { const c = {}; for (const u of a.u) c[u.t] = (c[u.t] || 0) + 1; return Object.entries(c).map(([t, n]) => `${n} ${UNITS[t].name.toLowerCase()}`).join(', '); }
  groupHTML(list) {
    const moving = list.filter(a => a.path.length || a.march);
    let h = `<button class="x" data-act="close" aria-label="Close">×</button><div class="kick">Selection</div><h2 class="ttl">${orderStrength(list)} · ${list.length} armies</h2>`;
    h += `<div><span class="pill">${moving.length ? `${orderStrength(moving)} moving` : 'All holding'}</span></div>${this.ordersHTML(list)}<div class="sec">`;
    for (const a of list) h += `<div class="urow nl" data-act="army" data-id="${a.id}"><img class="sym" src="${symbolURL(stackType(a.u), 'friend')}" alt=""><div><b>${orderStrength([a])} in ${esc(pn(this.G, a.loc))}</b><div class="note">${esc(this.mix(a))}</div></div><span class="note">${a.march ? 'marching' : a.path.length ? 'to ' + esc(pn(this.G, a.path[a.path.length - 1])) : this.G.btl.has(a.loc) ? 'fighting' : 'holding'}</span></div>`;
    h += `</div><p class="note">Each army takes its own best route. Shift-click an army to add or remove it. Esc clears the selection.</p>`;
    return h;
  }
  openGroup(list) {
    list = list.filter(a => a.o === this.P && this.G.S.armies.includes(a));
    if (!list.length) { this.close(); return; } if (list.length === 1) { this.map.selArmies = new Set(); this.openArmy(list[0]); return; }
    this.view = { type: 'group', list }; this.map.selArmy = null; this.map.selArmies = new Set(list); this.map.sel = null; this.map.preview = null; this.setMove(false); this.renderSide();
  }
  groupList() { return this.view?.type === 'group' ? this.view.list.filter(a => this.G.S.armies.includes(a)) : null; }
  onSide(e,v=this.view) {
    const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act; const G = this.G;
    let r;
    switch (act) {
      case 'regional':
        if(!assignCommand(G,v.a,b.dataset.role))this.toast('Select a local commander.',true);
        this.renderSide();return;
      case 'fleet-supply':
        this.toast(resupply(G,v.a)?'Stores replenished.':'Check port access and oil reserves.');
        this.renderTop();this.renderSide();return;
      case 'fleet-home':{
        const a=v.a,route=returnPort(G,a);
        if(!route)return this.toast('No secure home port reachable.',true);
        this.modal('<h2>Return to '+esc(pn(G,route.p))+'</h2><p>'+route.hours+' h · '+route.path.length+' legs. Replaces current sailing orders. Port conditions may change en route.</p><button data-m="sail">Sail to port</button><button data-m="cancel">Cancel</button>',key=>{
          this.closeModal();
          if(key!=='sail')return;
          const check=returnPort(G,a);
          if(!check||check.p!==route.p)return this.toast('Port or fleet status changed. Review again.',true);
          const result=moveArmy(G,a,route.p);this.toast(result.msg,!result.ok);this.renderSide();
        });
        return;
      }
      case 'deck':{
        const a=v.a;
        if(a?.o===this.P&&a.u.some(u=>u.t==='carrier'))a.screen=!a.screen;
        this.renderSide();return;
      }
      case 'base-request':
        r=requestBase(G,v.p,b.dataset.k);
        this.toast(r.msg,!r.ok);this.map.invalidate();this.renderTop();this.renderSide();return;
      case 'army-details':
        if(v.type==='army'){v.expanded=!v.expanded;this.renderSide();}
        return;
      case 'fly-here': return this.flightPlanner(null,v.p);
      case 'fly': return this.flightPlanner(v.a);
      case 'upgrade': r = upgradeArmy(G, v.a); sfx(r.ok ? 'build' : 'error'); this.toast(r.msg, !r.ok); this.renderSide(); this.renderTop(); return;
      case 'close': this.close(); return;
      case 'pjump': { const t = $('#' + b.dataset.s); const side = $('#side'); if (t && side) side.scrollTo({ top: t.offsetTop - 60, behavior: 'smooth' }); return; }
      case 'breport': this.battleReport(+b.dataset.id); return;
      case 'build': r = build(G, this.P, v.p, b.dataset.k); break;
      case 'recruit': r = recruit(G, this.P, v.p, b.dataset.t); break;
      case 'rush': r = rush(G, this.P, v.p); break;
      case 'rushI': r = rush(G, this.P, v.p, +b.dataset.i); break;
      case 'cancelI': r = cancelItem(G, this.P, v.p, +b.dataset.i); if (r.ok) this.toast(r.msg); break;
      case 'diplo': this.openDiplo(+b.dataset.n); return;
      case 'nuke': this.nukeModal(+b.dataset.p); return;
      case 'army': { const a = G.S.armies.find(x => x.id === +b.dataset.id); if (a) this.openArmy(a); return; }
      case 'prov': this.openProvince(+b.dataset.p); return;
      case 'move': this.setMove(true); return;
      case 'attack': this.setMove(true, null, true); return;
      case 'sortie':
        r=dispatchDrone(G,v.a,+b.dataset.id);
        this.toast(r.msg,!r.ok); this.renderSide(); return;
      case 'mission': this.setMove(true, b.dataset.k); return;
      case 'msl': r = launchMissiles(G, this.P, b.dataset.k, v.p, +b.dataset.n, b.dataset.mode,b.dataset.fleet?+b.dataset.fleet:null); if (r.ok) { sfx('order'); if(MSL[b.dataset.k].hrs)this.toast(r.msg); this.strikeNotice(); } break;
      case 'mend': clearMission(v.a); break;
      case 'national-build': return this.developmentPlan();
      case 'localcity': return this.openLocalCity(+b.dataset.p);
      case 'site-detail': case 'manage-site': return this.siteOrders(+b.dataset.p,+b.dataset.i);
      case 'locate': {
        const p=+b.dataset.p, i=b.dataset.i==null?undefined:+b.dataset.i;
        this.close(); this.map.sel=p; this.map.focusDistrict(p,i);
        this.toast('Tap a building for upgrades or orders'); return;
      }
      case 'recover': {
        const a=v.a;
        if(!a || a.o!==this.P || a.path.length || armyDomain(a)!=='land') return;
        const i=this.map.siteList(a.loc).findIndex(s=>s.kind==='hospital');
        if(i<0 || !hospital(G,a.loc,a.o)?.care || (a.sup??1)<.5) return this.toast('Hospital care unavailable',true);
        this.setMove(false);
        if(a.march?.to!==i) a.march=null;
        a.priority={p:a.loc,i,recover:true};
        this.toast('Returning to automatic orders at 90% health'); break;
      }
      case 'resume-field':return this.resumeFieldOrder();
      case 'resume-auto': {
        if(v.a?.o!==this.P)return;
        v.a.priority=null;v.a.march=null;this.toast('Local objectives delegated. March route retained.');break;
      }
      case 'priority': {
        const a=v.a;
        if(a?.o!==G.S.player || +b.dataset.p!==a.loc) return;
        a.march=null; a.priority=+b.dataset.i<0 ? null : {p:a.loc,i:+b.dataset.i};
        this.toast(a.priority?'Ordered to take and hold':'Securing automatically'); break;
      }
      case 'stop': case 'gstop':
        this.setMove(false);
        for(const a of this.selected()) { a.path=[]; a.prog=0; a.mis=null; a.march=null; a.priority=armyDomain(a)==='land' && a.loc<G.W.P ? {p:a.loc,i:a.site??0}:null; }
        this.toast('Holding position'); break;
      case 'opplan': this.opPlanModal(v.a, +b.dataset.to); return;
      case 'depot': r = buildDepot(G, this.P, v.p); if (r.ok) { sfx('build'); this.toast(r.msg); } break;
      case 'wbuild': r = startWork(G, this.P, v.p, +b.dataset.to, b.dataset.k); if (r.ok) { sfx('build'); this.toast(r.msg); this.map.invalidate(); } break;
      case 'wcancel': { const c = (G.S.builds || []).find(x => x.id === +b.dataset.id); if (c) cancelWork(G, c); break; }
      case 'wstrike': r = strikeWork(G, this.P, v.p, +b.dataset.to, b.dataset.k, atWar); if (r.hit) { sfx('nuke'); this.toast(r.msg); this.map.invalidate(); } else if (r.msg) { sfx('alert'); this.toast(r.msg, true); r = null; } break;
      case 'blow': r = demolish(G, this.P, v.p, +b.dataset.to); if (r.ok) { sfx('shelling'); this.toast(r.msg); this.map.invalidate(); } break;
      case 'bstrike': r = strike(G, this.P, v.p, +b.dataset.to, atWar); if (r.hit) { sfx('nuke'); this.toast(r.msg); this.map.invalidate(); } else if (r.msg && !r.hit && r.p != null) { sfx('alert'); this.toast(r.msg, true); r = null; } break;
      case 'opcancel': { const op = (G.S.ops || []).find(o => o.id === +b.dataset.id); if (op) cancelOp(G, op, 'by your order'); if (op?.stranded && !op.done) this.toast("The start of the line has fallen: they can't come back. Push through instead.", true); break; }
      case 'oppush': { const op = (G.S.ops || []).find(o => o.id === +b.dataset.id); if (op) { r = pushThrough(G, op); if (r.ok) { this.toast(`Pushed through: ${r.army.u.length} vehicle${r.army.u.length === 1 ? '' : 's'} in ${pn(G, op.to)}`); this.map.ownersChanged?.(); } } break; }
      case 'take': { const t = b.dataset.t; v.take ||= {}; v.take[t] = Math.max(0, (v.take[t] || 0) + +b.dataset.d); this.renderSide(); return; }
      case 'split': { const na = splitCounts(G, v.a, v.take || {}); v.take = {}; if (na) { this.toast(`Split off ${orderStrength([na])}`); this.openGroup([v.a, na]); } return; }
      case 'half': { const idx = v.a.u.map((u, i) => i).filter(i => i % 2); const na = splitArmy(G, v.a, idx); if (na) this.openGroup([v.a, na]); return; }
      case 'bytype': { const out = splitByType(G, v.a); this.openGroup(out); return; }
      case 'mergeone': { const o = G.S.armies.find(x => x.id === +b.dataset.id); if (o && mergeInto(G, v.a, o)) this.toast(`Merged: ${this.sizeLabel(v.a.u)}`); this.openArmy(v.a); return; }
      case 'merge': { for (const o of G.S.armies.filter(x => canMerge(v.a, x, G))) mergeInto(G, v.a, o); this.openArmy(v.a); return; }

      case 'gmerge': { const list = this.groupList(); const keep = []; for (const a of list) { if (!G.S.armies.includes(a)) continue; for (const o of list) if (G.S.armies.includes(o) && canMerge(a, o, G)) mergeInto(G, a, o); keep.push(a); } this.openGroup(keep.filter(a => G.S.armies.includes(a))); return; }
    }
    if (r && !r.ok) { sfx('error'); this.toast(r.msg, true); } else if (r && (act === 'build' || act === 'recruit' || act === 'rush')) sfx('build');
    if(r?.ok && ['rush','rushI','cancelI','build'].includes(act)) { this.map._siteTime=-1; this.map.invalidate(); }
    this.renderSide(); this.renderTop();
  }

  // ---------- drawer ----------
  openTab(t) { this.tab = t; if(this.residence?.active) this.residence.el.inert=!!t; $('#drawer').classList.toggle('hidden', !t); const home = !!t && HOME_TABS.has(t); $('#drawer').classList.toggle('home', home); document.body.classList.toggle('homeopen', home); if (t) { $('#drawer').scrollTop = 0; this.renderDrawer(); } this.renderBadges(); }
  openDiplo(i) { this.dip = i; const k = this.G.W.codes[i]; if (this.G.S.unread) delete this.G.S.unread[k]; this.openTab('diplo'); }
  renderDrawer() {
    const el = $('#drawer'); const st = el.scrollTop; const f = { business:()=>businessHTML(this.G,esc),assessments:this.assessmentsHTML,satdesk:this.satdeskHTML,communications:this.communicationsHTML,logistics:this.logisticsHTML,feeds:this.feedsHTML,ops: this.opsHTML, brief: this.briefHTML, gov: this.govHTML, crime: this.crimeHTML, borders: this.bordersHTML, laws: this.lawsHTML, media: this.mediaHTML, incidents: this.incidentsHTML, frontier: this.frontierHTML, space: this.spaceHTML, interv: this.intervHTML, security: this.securityHTML, econ: this.econHTML, nation: this.nationHTML, research: this.researchHTML, diplo: this.diploHTML, news: this.newsHTML, un: this.unHTML, military: this.militaryHTML, nuclear: this.nuclearHTML, stats: this.statsHTML, log: this.logHTML, help: this.helpHTML }[this.tab];
    if (!f) return; const html = `<button class="x" data-act="closeTab" aria-label="Close">×</button>` + f.call(this);
    el.classList.toggle('wide', ['research','brief','space'].includes(this.tab));
    if (html !== this._dh) { el.innerHTML = html; arrangeDesk(el,this.tab); this._dh = html; el.scrollTop = st; const th = el.querySelector('.thread'); if (th && this._scrollThread) { th.scrollTop = th.scrollHeight; this._scrollThread = false; } }
  }
  nationHTML() {
    const { S, W } = this.G; const n = this.me; const d = S.lastDaily?.[this.P] || {}; const b = n.budget;
    const inc = dailyIncome(this.G, this.P);
    let h = `<div class="kick">Your nation</div><h2 class="ttl">${esc(nm(this.G, this.P))}</h2>`;
    h += `<div class="row"><span>GDP</span><span>$${fmtB((d.gdp || 0) / 1000)}/yr</span></div><div class="row"><span>Population</span><span>${fmtPop(d.pop || 0)}</span></div><div class="row"><span>Provinces</span><span>${d.provs || 0}</span></div>`;
    h += `<div class="row"><span>Gross income</span><span>$${fmtB(inc)}/day</span></div><div class="row"><span>Military strength</span><span>${Math.round(nationStrength(this.G, this.P))}</span></div><div class="row"><span>Stability</span><span>${Math.round(n.stab)}%</span></div>`;
    { const G = this.G; const P = this.P; const debt = n.debt || 0; const lots = [0.02, 0.1].map(f => Math.max(1, Math.round(annualGDP(G, P) * f)));
      h += `<div class="sec"><h3>Debt and credit</h3><div class="row"><span>Debt</span><span>$${fmtB(debt)} · ${Math.round(debt / annualGDP(G, P) * 100)}% of GDP</span></div><div class="row"><span>Credit rating</span><span><b>${rating(G, P)}</b> · ${(rate(G, P) * 100).toFixed(1)}% a year · interest $${fmtB(interestDaily(G, P))}/day</span></div>`;
      if (n.defaulted > S.t) h += `<p class="note" style="color:var(--red)">In default: shut out of the markets until ${esc(fmtDate(n.defaulted))}.</p>`;
      if (underIMF(G, P)) h += `<p class="note">IMF programme until ${esc(fmtDate(n.imf.until))}: welfare capped at 5%, no new recruitment.</p>`;
      h += `<div class="actions">${lots.map(a => { const w = borrowProblem(G, P, a); return `<button class="mini" data-act="borrow" data-a="${a}" ${w ? `disabled title="${esc(w)}"` : ''}>Borrow $${a}B</button>`; }).join('')}${debt > 0 ? `<button class="mini" data-act="repay" data-a="${Math.min(debt, lots[1])}">Repay $${fmtB(Math.min(debt, lots[1]))}</button>` : ''}</div>`;
      const off = imfOffer(G, P); if (off) h += `<div class="opcard"><b>IMF rescue offer</b><p class="note">$${off.amt}B at 1% for a year, on conditions: welfare spending capped at 5%, no new recruitment, and some stability lost to austerity.</p><div class="actions"><button class="mini btn-blue" data-act="imf">Accept the IMF loan</button></div></div>`;
      h += `<p class="note">If the treasury runs dry with debts you can't service, you default: half the debt is written off, but you can't borrow for a year and stability falls 20.</p></div>`; }
    { const G = this.G; const pp = nationPop(G, this.P); const ri = refugeesIn(G, this.P), ro = refugeesFrom(G, this.P); const mg = S.mig?.[this.P] || 0;
      h += `<div class="sec"><h3>Population</h3><div class="row"><span>People</span><span>${fmtPop(pp)}</span></div><div class="row"><span>Migration last week</span><span>${mg >= 0 ? '+' : '−'}${fmtPop(Math.abs(mg))}</span></div>${ri ? `<div class="row"><span>Refugees sheltered</span><span>${fmtPop(ri)} · $${fmtB(refugeeStrain(G, this.P).cost)}/day · stability ${refugeeStrain(G, this.P).stab}</span></div>` : ''}${ro ? `<div class="row"><span>Our people abroad as refugees</span><span>${fmtPop(ro)}</span></div>` : ''}<p class="note">Poorer nations grow faster. People leave poor or unstable countries for richer, stable neighbours. Civilians flee battles, first to safe ground at home and then abroad, and go home when the war ends.</p></div>`; }
    { const G = this.G; const rs = renewShare(G, this.P); const need = n._oilCiv ?? 0; const fl = S.flow?.[this.P];
      h += `<div class="sec"><h3>Energy</h3><div class="row"><span>From renewables and nuclear power</span><span>${Math.round(rs * 100)}%</span></div><div class="hp" style="margin:2px 0 6px"><i style="width:${Math.round(rs * 100)}%;background:var(--green)"></i></div><div class="row"><span>Oil burned by the economy</span><span>${need.toFixed(1)}/day · stock ${Math.round(n.oil)}${fl && fl.oil - need < 0 ? ` · lasts ${Math.max(0, Math.floor(n.oil / Math.max(0.01, need - fl.oil)))} days` : ''}</span></div>${n.short ? '<p class="note" style="color:var(--red)">Energy shortage: output and stability are falling. Buy oil on the world market.</p>' : ''}<p class="note">Wind and Solar farms (a building, after Renewable Grid research), Grid Storage and Next-Generation Nuclear Power cut the oil your economy needs.</p></div>`; }
    { const G = this.G; const dv = n.dev; h += `<div class="sec"><h3>Development path</h3>${dv ? `<div class="row"><span>${esc(PATHS[dv.k].name)}</span><span>${Math.round(Math.min(1, (S.t - dv.t) / (24 * 730)) * 100)}% mature · effect ×${devScale(G, this.P).toFixed(2)}</span></div>` : '<p class="note">Choose how your economy grows. Benefits build up over two years and are biggest for smaller economies; you can switch every two years.</p>'}` + Object.entries(PATHS).map(([k, D]) => `<div class="row wrow"><span><b>${esc(D.name)}</b> <small>${esc(D.desc)}</small></span><span>${dv?.k === k ? '<span class="pill you">Current</span>' : `<button class="mini" data-act="devpath" data-k="${k}">Choose</button>`}</span></div>`).join('') + `</div>`; }
    { const G = this.G; const M = S.mkt; h += `<div class="sec"><h3>World market</h3><p class="note">Prices move with world supply and demand, wars that hit producers, and blockades. You buy at +6% and sell at −6%.</p>`;
      for (const k of GOODS) { const hist = M?.h?.[k] || []; const mx = Math.max(...hist, price(G, k)), mn = Math.min(...hist, price(G, k)); const pts = hist.map((v, j) => `${(j / Math.max(1, hist.length - 1) * 60).toFixed(1)},${(14 - (mx > mn ? (v - mn) / (mx - mn) : 0.5) * 12).toFixed(1)}`).join(' ');
        const ch = price(G, k) / BASE[k] - 1; const cap = capacity(G, this.P, k); const lots = k === 'uranium' ? [1, 5] : [10, 100];
        h += `<div class="row wrow"><span><b>${k[0].toUpperCase() + k.slice(1)}</b> $${(price(G, k) * 1000).toFixed(1)}M <small style="color:${ch > 0.1 ? 'var(--red)' : ch < -0.1 ? 'var(--green)' : 'inherit'}">${ch >= 0 ? '+' : ''}${Math.round(ch * 100)}%</small> ${hist.length > 1 ? `<svg width="62" height="16" style="vertical-align:middle"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>` : ''}</span><span>${lots.map(q => { const w1 = tradeProblem(G, this.P, k, q), w2 = tradeProblem(G, this.P, k, -q); return `<button class="mini" data-act="mkt" data-k="${k}" data-q="${q}" ${w1 ? `disabled title="${esc(w1)}"` : ''}>Buy ${q}</button><button class="mini" data-act="mkt" data-k="${k}" data-q="${-q}" ${w2 ? `disabled title="${esc(w2)}"` : ''}>Sell ${q}</button>`; }).join('')}</span></div>`; }
      h += `<p class="note">Trade capacity per day: ${GOODS.map(k => `${capacity(G, this.P, k)} ${k}`).join(', ')}${S.blk?.[this.P] ? ' (cut by the blockade of your ports)' : ''}.</p></div>`; }
    { const G = this.G; const P = this.P; const wars = enemiesOf(G, P).length; const sanc = (S.sanctions || []).filter(x => x[1] === P).length; const sp = stabParts(G, P, { wars, sanc, unSanc: unSanctionLoss(G, P) > 0 });
      const prots = W.coreProvs[P].filter(p => protestIn(S, p));
      h += `<div class="sec"><h3>Home front</h3><div class="row"><span>Stability</span><span>${Math.round(n.stab)}% → heading for ${Math.round(sp.target)}%</span></div>`;
      h += `<p class="note">${sp.parts.map(([k, v]) => `${esc(k)} ${v > 0 ? '+' : ''}${v}`).join(' · ')}</p>`;
      h += `<div class="row"><span>War weariness</span><span>${Math.round(n.ww || 0)} / 100</span></div><div class="hp" style="margin:2px 0 6px"><i style="width:${Math.round(n.ww || 0)}%;background:var(--red)"></i></div>`;
      if (prots.length) h += `<p class="note" style="color:var(--red)">${prots.map(p => `${protestIn(S, p).riot ? 'Riots' : 'Protests'} in ${esc(W.provinces[p].n)}`).join(' · ')}: output there is cut until they end.</p>`;
      if (isDemocracy(G, P) && n.lead?.elect != null) h += `<div class="row"><span>Next election</span><span>${esc(fmtDate(n.lead.elect))} · approval ${Math.round(approval(G, P) * 100)}%</span></div>`;
      else h += `<p class="note">No elections. Below 20% stability, unstable autocracies risk a coup, and a coup purges the army.</p>`;
      if (n.mandate > S.t) h += `<p class="note">Fresh electoral mandate until ${esc(fmtDate(n.mandate))}.</p>`; if (n.lameDuck > S.t) h += `<p class="note" style="color:var(--red)">Hostile parliament until ${esc(fmtDate(n.lameDuck))}: research −10%.</p>`;
      h += `<p class="note">Stability scales the output of every province. Below 35% protests break out in the largest cities, and below 20% they turn to riots.</p></div>`; }
    { const hit = effectsOn(this.G, this.P); h += `<div class="sec"><h3>Cyber defense</h3><div class="row"><span>Defense strength</span><span>${cyDefense(this.G, this.P).toFixed(1)}</span></div>${hit.length ? `<p class="note" style="color:var(--red)">Under attack: ${hit.map(f => `${esc(ATTACKS[f.k].name.toLowerCase())} until ${esc(fmtDate(f.until))}`).join('; ')}.</p>` : ''}<p class="note">Cyber Defense and Hardened Networks research raise it; funding adds a temporary boost.</p><div class="actions"><button class="mini" data-act="cydef">Reinforce cyber defenses ($0.3B)</button></div></div>`; }
    h += `<div class="sec"><h3>Counterintelligence</h3><div class="row"><span>Chance-weighted protection</span><span>${Math.round(ciLevel(this.G, this.P) * 100)}%</span></div><p class="note">Slows foreign spy networks and uncovers their plots. Cyber Defense research raises it; funding raises it further for a while.</p><div class="actions"><button class="mini" data-act="cifund">Fund counterintelligence ($0.3B)</button></div></div>`;
    h += `<div class="sec"><h3>National budget</h3><p class="note">Shares of gross income. What's left goes to the treasury for construction, recruitment and upkeep.</p>`;
    const sl = (k, label, help) => `<div class="slider"><label for="b_${k}"><span>${label}</span><span>${Math.round(b[k] * 100)}%</span></label><input id="b_${k}" type="range" min="0" max="50" value="${Math.round(b[k] * 100)}" data-bud="${k}"><small>${help}</small></div>`;
    h += sl('res', 'Research', `≈ ${(8 * Math.sqrt(inc * b.res)).toFixed(1)} RP/day from funding, plus research labs`);
    h += sl('dev', 'Development', 'Grows GDP permanently. Poorer nations grow much faster per dollar.');
    h += sl('wel', 'Welfare', 'Raises stability, which boosts all output and resists war weariness.');
    h += `<div class="row"><span>To treasury</span><span>${Math.round(Math.max(0, 1 - b.res - b.dev - b.wel) * 100)}%</span></div></div>`;
    if (hasT(n, 'nuke2')) h += `<div class="sec"><h3>Warhead production</h3><label class="row"><span>Build 1 warhead/day (5 uranium)</span><input type="checkbox" data-act="nukeprod" ${n.nukeProd ? 'checked' : ''}></label></div>`;
    h += `<div class="sec"><h3>AI leaders</h3><p class="note">${claudeState() === 'ready' ? `On. Foreign leaders answer your messages and review their strategy with ${aiIsSite() ? 'the site\'s AI (Gemini)' : 'Claude, using your Claude usage'} (Diplomacy tab).` : 'Off in this view. Leaders follow simple rules.'}</p></div>`;
    return h;
  }
  researchHTML() {
    const n = this.me; const S = this.G.S; const rpd = this.deltas?.rp;
    let h = `<div class="kick">Research</div><h2 class="ttl">${fmtN(n.rp)} RP available</h2><p class="note">No timers: unlock any tech the moment you can afford it. ${rpd != null ? `You earn about ${rpd.toFixed(1)} RP/day.` : ''} Raise the Research budget or build Research Labs to earn faster.</p>`;
    const rv = this._rv || 'cat';
    h += `<div class="actions"><button class="mini${rv === 'cat' ? ' btn-blue' : ''}" data-act="rview" data-k="cat">By category</button><button class="mini${rv === 'tree' ? ' btn-blue' : ''}" data-act="rview" data-k="tree">Full tree</button><button class="mini${rv === 'list' ? ' btn-blue' : ''}" data-act="rview" data-k="list">List</button>${rv==='tree'?`<select id="techBranch" aria-label="Find research branch"><option value="">Find a branch</option>${BRANCHES.map((br,i)=>`<option value="${i}">${esc(br)}</option>`).join('')}</select>`:''}<span class="note">${TECHS.filter(t => hasT(n, t.id)).length} of ${TECHS.length} researched</span></div>`;
    if (rv === 'cat') return h + this.researchCatHTML();
    if (rv === 'tree') return h + this.techTreeHTML();
    for (const br of BRANCHES) {
      h += `<div class="branch"><h4>${br}</h4>`;
      for (const t of TECHS.filter(t => t.br === br)) {
        const own = hasT(n, t.id); const ok = t.req.every(r => hasT(n, r));
        const why = own ? '' : !ok ? 'Needs ' + t.req.filter(r => !hasT(n, r)).map(r => TECH_BY_ID[r].name).join(', ') : n.rp < t.cost ? `${t.cost} RP` : '';
        h += `<div class="tech ${own ? 'own' : ok ? '' : 'lock'}"><b>${esc(t.name)}</b><small>${esc(t.eff)}${!own && !ok ? ` · ${esc(why)}` : ''}</small>${own ? '' : `<button data-act="tech" data-id="${t.id}" ${ok && n.rp >= t.cost ? 'class="btn-blue"' : 'disabled'}>${t.cost} RP</button>`}</div>`;
      }
      h += `</div>`;
    }
    return h;
  }
  // what we know of a nation's forces: estimates, not map markers (the fog of war)
  intelHTML(i) {
    const G = this.G, W = G.W; const e = intelEstimate(G, i);
    let h = `<div class="sec"><h3>Their forces: what we know</h3>`;
    if (!e.known) return h + `<p class="note">No reliable estimate. Their forces are out of sight; Recon Satellites or a spy network of 20+ would report on them.</p></div>`;
    const pm = Math.round(e.err * 100); const src = e.reports ? (e.by === 'satellite' ? 'satellite imagery' : e.by === 'agents' ? "agents' reports" : 'last visual contact') : 'our own forces';
    h += `<div class="row"><span>Troops</span><b>about ${e.troops.toLocaleString()}</b></div>${e.air ? `<div class="row"><span>Aircraft</span><b>about ${e.air.toLocaleString()}</b></div>` : ''}${e.ships ? `<div class="row"><span>Warships</span><b>about ${e.ships.toLocaleString()}</b></div>` : ''}`;
    h += `<div class="row"><span>Source</span><span>${esc(src)}${e.live ? `, ${e.live} formation${e.live > 1 ? 's' : ''} in sight` : ''}</span></div><div class="row"><span>Accuracy</span><span>±${pm}%${e.age >= 1 ? ` · as of ${e.age < 48 ? Math.round(e.age) + ' game hours' : Math.round(e.age / 24) + ' game days'} ago` : ''}</span></div>`;
    h+='<p class="note">'+(pm<=12?'High':pm<=25?'Moderate':'Low')+' confidence · '+esc(e.reason)+' · Oldest observation on day '+(1+Math.floor((G.S.t-e.age)/24))+' at '+String((G.S.t-e.age)%24).padStart(2,'0')+':00</p>';
    if (e.top.length) h += `<p class="note">Largest concentrations: ${esc(e.top.map(x => `${W.provinces[x.loc].n} (${x.k} formation${x.k > 1 ? 's' : ''})`).join(', '))}. Positions are not shown on the map unless your forces can see them.</p>`;
    return h + '</div>';
  }
  morningCard(m){
    if(!m)return '';
    const finished=m.status==='done';
    const action=m.history.length?'Resume meeting':m.status==='pending'?'Meet now':'Start meeting';
    return `<section class="morning-card">
      <img src="assets/advisors/civil.webp" alt="">
      <div><div class="kick">Chief of staff · Day ${m.day+1} · ${finished?'Meeting complete':m.status==='postponed'?'Postponed':'Morning meeting'}</div>
      <p>${esc(m.lead.text)}</p><small>${esc(citation(m.lead))}</small>
      <div class="actions">
      ${finished?'':'<button class="btn-blue" data-act="morning-start">'+action+'</button>'}
      ${m.status==='pending'?'<button data-act="morning-later">Later</button>':''}
      ${m.history.length?'<button data-act="morning-log">Transcript</button>':''}
      ${m.lead.p!=null?'<button data-act="bfocus" data-p="'+m.lead.p+'">View province</button>':''}
      </div></div></section>`;
  }
  morningLog(){
    const {S}=this.G;
    const records=[S.morning,...(S.morningArchive||[])].filter(m=>m?.history.length);
    const pages=records.map((m,i)=>`<details ${i?'':'open'} class="morning-source">
      <summary>Day ${m.day+1} · ${esc(fmtDate(m.t))}</summary>
      ${m.history.map(msg=>'<p><b>'+(msg.role==='player'?'You':'Chief of staff')+'</b><br>'+esc(msg.line)+'</p>').join('')}
      <h3>Source reports</h3>${m.reports.map(x=>'<p><b>'+esc(citation(x))+'</b><br>'+esc(x.text)+'</p>').join('')}</details>`);
    this.modal('<h2 class="ttl">Meeting record</h2>'+pages.join('')+'<button data-m="close">Close</button>',()=>this.closeModal());
  }
  // the daily brief: today's intelligence, home and world items, each with a confidence and a source
  briefHTML() {
    const S = this.G.S; if (!S.brief || S.brief.day !== Math.floor(S.t / 24)) dailyBrief(this.G, govCtx(this.G)); // first morning, or a new day
    const br = S.brief; if (br) br.read = true;
    const meeting=morningMeeting(this.G,br);
    const {W}=this.G, n=this.me;
    const unread=Object.keys(S.unread||{}).find(code=>S.unread[code] && W.cidx[code]!=null);
    const envoy=S.offers?.[0]?.from ?? (unread ? W.cidx[unread] : null);
    const wars=S.wars.filter(([a,b])=>a===this.P || b===this.P).length;
    const crisis=Object.keys(S.fronts||{}).find(p=>S.prov.o[p]===this.P);
    const next=TECHS.filter(t=>!hasT(n,t.id) && t.req.every(r=>hasT(n,r)) && techCost(this.G,this.P,t.id)<=n.rp);
    const station=(tab,title,detail,extra='')=>`<button data-act="desk" data-dest="${tab}" ${extra}><small>${title}</small>${esc(detail)}</button>`;
    let h=`<header class="chamber"><div class="kick">Situation room &nbsp; / &nbsp; Daily brief</div>
      <h2>${esc(nm(this.G,this.P))}</h2>
      <div>${esc(fmtDate(S.t))} &nbsp; · &nbsp; ${Math.round(n.stab)}% stability</div></header>
      ${this.morningCard(meeting)}
      <div class="stations">
      ${station('diplo','Foreign office',envoy!=null?'Reply to '+nm(this.G,envoy):'Open a channel',envoy!=null?'data-envoy="'+envoy+'"':'')}
      ${station('military','High command',crisis!=null?'Defend '+pn(this.G,+crisis):wars?wars+' active conflict'+(wars===1?'':'s'):'Review readiness',crisis!=null?'data-front="'+crisis+'"':'')}
      ${station('gov','Cabinet',n.gov?.approval!=null?Math.round(n.gov.approval)+'% public approval':'Meet the ministers')}
      ${station('research','Science council',next.length?next.length+' affordable projects':fmtN(n.rp)+' RP available')}
      </div>`;
    h+=this.assaultDesk()+this.conflictCards()+inbox(this.G);
    h+='<button data-act="desk" data-dest="business">State business · Cabinet, press and visits</button>';
    if(S.homeResponse)h+='<section class="sec"><h3>Home front · Peace pressure '+S.homeResponse.pressure+'/100</h3><p>'+esc(S.homeResponse.report)+'</p>'+(S.homeResponse.pressure>=30?'<b>Voters are calling for peace negotiations.</b>':'')+'</section>';
    if(S.decisions?.length)h+='<button data-act="decision-history">Decision history · '+S.decisions.length+'</button>';
    if(S.morningArchive?.length&&!meeting?.history.length)h+='<button class="mini" data-act="morning-log">Earlier meetings</button>';
    const waitingCard=CARDS.cardsOf(this.G).open[0];
    if(waitingCard)h+='<div class="sec"><h3>Awaiting your decision</h3>'+this.cardHTML(waitingCard)+'</div>';
    h+=this.findings();
    const review=integrity(this.G);
    if(review) {
      const waiting=review.actors.filter(a=>a.status==='documented').length;
      const open=review.actors.filter(a=>a.status==='investigating').length;
      h+=`<div class="sec"><h3>Legislative report · Fictional scenario</h3><div class="row">${open} inquiries · ${waiting} documented cases <button class="mini" data-act="lawmaking">Review</button></div><p class="note">${esc(review.history[0])}</p></div>`;
    }
    if (!br || !br.items.length) return h + '<p class="note">Nothing that needs your attention today.</p>';
    const CAT = { intel: 'Intelligence', home: 'Home front', econ: 'Economy', world: 'World' };
    for (const [c, label] of Object.entries(CAT)) {
      const it = (meeting?.reports||br.items).filter(x => x.cat === c); if (!it.length) continue;
      h += `<div class="sec"><h3>${label}</h3>`;
      for (const x of it) h += `<div class="bitem${x.p != null ? ' bclick' : ''}" title="${x.p != null ? 'Show on the map' : ''}" ${x.p != null ? `data-act="bfocus" data-p="${x.p}"` : ''}><span class="conf ${x.conf}">${esc(CONF[x.conf])}</span><span class="bsrc">${x.number?'#'+x.number+' · ':''}${esc(x.src)}</span><div>${esc(x.text)}</div></div>`;
      h += `</div>`;
    }
    return h;
  }
  // Laws and society: the law book, the courts, the society's values, religion and social movements
  lawsHTML() {
    const G = this.G, S = G.S, P = this.P; const x = socOf(G, P); if (!x) return '<p class="note">No data.</p>'; const reg = S.nations[P].gov?.regime;
    const cat = this._lcat || 'social';
    let h = `<div class="kick">Laws and society</div><h2 class="ttl">The law book</h2><p class="note">${reg === 'democracy' ? 'Parliament votes on every change (about three weeks) and may refuse; the courts can strike down laws that curb rights' + (x.packed ? ' (they are packed: rarely now)' : '') + '.' : reg === 'hybrid' ? 'Parliament votes within a week and rarely refuses.' : 'You rule by decree: changes take effect at once.'} A law far from what your society believes costs you with the blocs that disagree; abroad, like-minded countries warm to you and opposed ones cool.</p>`;
    h += legislationHTML(this);
    h += `<div class="rtabs" style="grid-template-columns:repeat(4,1fr)">${Object.entries(LAW_CATS).map(([k, l]) => `<button class="rtab${k === cat ? ' on' : ''}" data-act="lcat" data-k="${k}"><b>${esc(l)}</b></button>`).join('')}</div>`;
    for (const [k, L] of Object.entries(LAWS).filter(([, L]) => L.cat === cat)) {
      const cur = x.laws[k]; const pend = x.pending.find(p => p.k === k); const fit = lawFit(G, P, k);
      h += `<div class="agency"><div class="row"><span><b>${esc(L.name)}</b>${L.con && reg === 'democracy' ? ' <small class="note">(constitutional rights)</small>' : ''}</span><span>${fit.gap > 0.05 ? `<small style="color:var(--amber)">${fit.dir > 0 ? 'ahead of' : 'behind'} your society</small>` : '<small class="note">fits your society</small>'}</span></div><div class="wrapbtns" style="justify-content:flex-start">`;
      for (const [v, o] of Object.entries(L.opts)) { const why = v === cur ? null : proposeProblem(G, P, k, v); h += `<button class="mini${v === cur ? ' btn-blue' : pend?.v === v ? ' btn-red' : ''}" data-act="lprop" data-k="${k}" data-v="${v}" ${v === cur || why ? 'disabled' : ''} title="${v === cur ? 'In force' : why ? esc(why) : reg === 'democracy' || reg === 'hybrid' ? `Propose: about ${Math.round(lawOdds(G, P, k, v) * 100)}% likely to pass` : 'Decree it'}">${esc(o.name)}</button>`; }
      h += `</div>${pend ? `<p class="note">Vote in ${Math.max(1, Math.round((pend.t - S.t) / 24))} days on: ${esc(L.opts[pend.v].name)} (about ${Math.round(lawOdds(G, P, k, pend.v) * 100)}% to pass).</p>` : ''}</div>`;
    }
    if (reg === 'democracy') h += `<div class="actions"><button class="mini${x.packed ? '' : ' btn-red'}" data-act="lpack" ${x.packed ? 'disabled' : ''}>${x.packed ? 'Courts packed' : 'Pack the courts'}</button></div>`;
    // society
    h += `<div class="sec"><h3>Your society</h3><p class="note">Values move about half a point a year on their own: prosperity, education, the law, the media and migration push them. They decide which laws your people accept.</p>`;
    for (const [k, l] of Object.entries(AXES)) { const v = x.val[k]; h += `<div class="row"><span>${esc(l)}</span><span>${Math.round(v)}</span></div><div class="hp"><i style="width:${Math.round(v)}%;background:var(--brass)"></i></div>`; }
    h += `</div><div class="sec"><h3>Religion</h3><div class="row"><span>Main faith</span><span>${esc(RELIGIONS[x.religion])}</span></div>`;
    h += `<div class="row"><span>The state</span><span class="wrapbtns">${[['state', 'State religion'], ['neutral', 'Neutral'], ['secular', 'Officially secular']].map(([k, l]) => `<button class="mini${x.state === k ? ' btn-blue' : ''}" data-act="lrel" data-k="state" data-v="${k}">${l}</button>`).join('')}</span></div>`;
    h += `<div class="row"><span>Funding for religious institutions</span><span class="wrapbtns">${['None', 'Some', 'Generous'].map((l, k) => `<button class="mini${x.fund === k ? ' btn-blue' : ''}" data-act="lrel" data-k="fund" data-v="${k}">${l}</button>`).join('')}</span></div>`;
    h += `<p class="note">A state religion and funding please the clergy and raise religiosity over time; secularism pleases the young. Governments with the same state religion warm to each other.</p></div>`;
    h += `<div class="sec"><h3>Social movements</h3>`;
    if (!x.moves.length) h += '<p class="note">No movement threatens you now. They grow from grievances: angry unions, believers who feel left behind, frustrated young people, nationalists, restless regions.</p>';
    for (const m of x.moves) h += `<div class="agency"><div class="row"><span><b>${esc(MOVES[m.k].name)}</b><br><small class="note">${esc(MOVES[m.k].why)}</small></span><span>strength ${Math.round(m.str)}</span></div><div class="hp"><i style="width:${Math.round(m.str)}%;background:var(--red)"></i></div><div class="actions"><button class="mini" data-act="lmove" data-id="${m.id}" data-how="grant">Give them what they want</button><button class="mini" data-act="lmove" data-id="${m.id}" data-how="coopt">Co-opt the leaders</button><button class="mini btn-red" data-act="lmove" data-id="${m.id}" data-how="suppress">Suppress</button></div></div>`;
    return h + '</div>';
  }
  // AI and automation: how far our AI has come, who it has displaced, and how we share the gains
  frontierHTML() {
    const G = this.G, S = G.S, P = this.P; const x = FR.frOf(G, P); if (!x) return '<p class="note">No data.</p>'; const net = FR.displacedPts(G, P); const e = LV.econOf(G, P);
    const step = (k, labels, need) => `<span class="step"><button data-act="fset" data-k="${k}" data-d="-1" ${x[k] > 0 ? '' : 'disabled'} aria-label="Less">−</button><b>${labels[x[k]]}</b><button data-act="fset" data-k="${k}" data-d="1" ${x[k] < 2 && (!need || G.hasT(P, need)) ? '' : 'disabled'} title="${need && !G.hasT(P, need) ? 'Needs ' + esc(TECH_BY_ID[need].name) + ' research' : ''}" aria-label="More">+</button></span>`;
    let h = `<div class="kick">AI and automation</div><h2 class="ttl">${esc(FR.level(G, P))}</h2><p class="note">The AI research branch raises how much work machines can do. They make the country richer and put people out of work; how you share the gains decides whether people thank you or turn on you.</p>`;
    h += `<div class="sec"><div class="row"><span>Work done by AI and robots</span><b>${Math.round(x.auto)}%</b></div><div class="hp"><i style="width:${Math.round(x.auto)}%;background:var(--brass)"></i></div><div class="row"><span>Ceiling with our research</span><span>${FR.ceiling(G, P)}%</span></div>`;
    h += `<div class="row"><span>Income from AI</span><span>+${Math.round((FR.aiIncomeMult(G, P) - 1) * 100)}%</span></div><div class="row"><span>Research multiplier</span><span>×${FR.aiResearchMult(G, P)}</span></div></div>`;
    h += `<div class="sec"><h3>Work and people</h3><div class="row"><span>Jobs taken by automation</span><span>${x.disp.toFixed(1)}% of the workforce</span></div><div class="row"><span>New kinds of work</span><span>${x.newJobs.toFixed(1)}%</span></div><div class="row"><span>Net out of work</span><b style="color:${net > 6 ? 'var(--red)' : net > 2 ? 'var(--amber)' : 'inherit'}">${net.toFixed(1)}%</b></div>${e ? `<div class="row"><span>Unemployment / inequality</span><span>${e.unemp.toFixed(1)}% · Gini ${Math.round(e.ineq)}</span></div>` : ''}`;
    h += `<div class="row"><span>Retraining</span>${step('retrain', ['None', 'Funded', 'National'], 'retrain')}</div><div class="row"><span>Robot and compute tax</span>${step('robotax', ['None', 'Moderate', 'High'], 'robotax')}</div><div class="row"><span>Universal basic income</span>${step('ubi', ['None', 'Partial', 'Full'], 'ubi')}</div>`;
    h += `<p class="note">Retraining turns displaced workers into new kinds of work (1% of income a level). A robot tax pays for it but slows adoption and annoys business. A basic income takes the sting out of joblessness and wins labour; it costs 3% of income a level.</p></div>`;
    h += `<div class="sec"><h3>The race and its risks</h3><div class="row"><span>Compute investment</span>${step('compute', ['Market only', 'Subsidised', 'National priority'], 'ai1')}</div><div class="row"><span>Regulation</span><span class="wrapbtns">${Object.entries(FR.REG).map(([k, l]) => `<button class="mini${x.reg === k ? ' btn-blue' : ''}" data-act="fset" data-k="reg" data-v="${k}" title="${esc(l)}">${esc(l.split(':')[0])}</button>`).join('')}</span></div>`;
    h += `<div class="row"><span>AI safety spending</span>${step('safety', ['None', 'Serious', 'Major'], 'ai1')}</div><div class="row"><span>Risk of AI going wrong</span><b style="color:${x.risk > 40 ? 'var(--red)' : x.risk > 15 ? 'var(--amber)' : 'var(--green)'}">${Math.round(x.risk)}/100</b></div>`;
    const firsts = Object.entries(S.fr.first || {}).map(([t, i]) => `${t === 'agi' ? 'General' : 'Super'}intelligence first: ${esc(nm(G, +i))}`); h += `<p class="note">${firsts.length ? firsts.join(' · ') + '. ' : 'No one has built general intelligence yet. '}General intelligence and superintelligence multiply research. Without alignment research, safety spending or rules, they can go wrong, from sabotage to a loss of control.</p></div>`;
    h += this.frontierLateHTML();
    return h;
  }

  // After superintelligence (F11) and AI arms control (F13)
  frontierLateHTML() {
    const G = this.G, S = G.S, P = this.P; const x = FR.frOf(G, P); for (const k of ['aiRights', 'aiGov', 'augment', 'week4']) x[k] ||= 0;
    const step = (k, labels, need, max = 2) => `<span class="step"><button data-act="fset" data-k="${k}" data-d="-1" ${x[k] > 0 ? '' : 'disabled'} aria-label="Less">−</button><b>${labels[x[k]]}</b><button data-act="fset" data-k="${k}" data-d="1" ${x[k] < max && G.hasT(P, need) ? '' : `disabled title="${G.hasT(P, need) ? 'At the top' : 'Needs research'}"`} aria-label="More">+</button></span>`;
    let h = `<div class="sec"><h3>Life after superintelligence</h3>`;
    h += `<div class="row"><span>Rights for AI minds</span>${step('aiRights', ['None', 'Protections', 'Personhood'], 'asi')}</div><div class="row"><span>AI in government</span>${step('aiGov', ['Advisers only', 'Runs ministries', 'Runs the state'], 'asi')}</div>`;
    h += `<div class="row"><span>Human augmentation</span>${step('augment', ['Banned', 'Licensed', 'Subsidised'], 'bci')}</div><div class="row"><span>Working week</span>${step('week4', ['Five days', 'Four days'], 'agi', 1)}</div>`;
    h += `<div class="row"><span>Share of income going to the owners of AI</span><b>${EG.ownersShare(G, P)}%</b></div>`;
    h += `<p class="note">AI rights calm the machines (risk falls) but cost a little and anger the devout. AI in government is efficient (+3% income a level) but takes power from people and raises risk. Augmentation adds 10% research a level and widens inequality. A four-day week shares the remaining work (25% less joblessness) for 3% of income. With high joblessness and no basic income, people turn on the machines.</p></div>`;
    const E = EG.initEnd(G); const mem = E.pact.members; const why = EG.pactProblem(G, P);
    h += `<div class="sec"><h3>AI arms control</h3><p class="note">A pause on superintelligence: members stop research on self-improving AI and superintelligence, cap compute at "subsidised" and accept inspections. Leaving angers them.</p>`;
    h += `<div class="row"><span>The pause</span><span>${mem.length ? `${mem.length} member${mem.length > 1 ? 's' : ''}: ${mem.slice(0, 8).map(i => esc(nm(G, i))).join(', ')}${mem.length > 8 ? '…' : ''}` : 'no pact yet'}</span></div>`;
    h += `<div class="actions">${EG.inPact(G, P) ? `<button data-act="eg" data-op="leave">Leave the pact</button>` : `<button class="btn-blue" data-act="eg" data-op="pact" ${why ? `disabled title="${esc(why)}"` : ''}>${mem.length ? 'Join the pause' : 'Propose a pause on superintelligence'}</button>`}</div>`;
    const rivals = S.nations.map((n, i) => i).filter(i => i !== P && S.nations[i].alive && G.hasT(i, 'ai1')).sort((a, b) => (FR.frOf(G, b)?.auto || 0) - (FR.frOf(G, a)?.auto || 0)).slice(0, 6);
    if (rivals.length) h += `<div class="row"><span>Sabotage a rival's data centres ($4B)</span><span class="wrapbtns">${rivals.map(i => { const w = EG.sabotageProblem(G, P, i); return `<button class="mini" data-act="eg" data-op="sab" data-t="${i}" ${w ? `disabled title="${esc(w)}"` : ''}>${esc(nm(G, i))}</button>`; }).join('')}</span></div><p class="note">Success wrecks their training runs (automation −3, research −30%) but may be traced back to us.</p>`;
    return h + '</div>';
  }
  // Law in space (F10) and Earth from orbit (F9b)
  spaceLateHTML() {
    const G = this.G, S = G.S, W = G.W, P = this.P; const E = EG.initEnd(G); const reg = EG.regime(G);
    let h = `<div class="sec"><h3>Law in space</h3><div class="row"><span>In force</span><b>${esc(EG.REGIMES[reg].name)}</b></div><p class="note">${esc(EG.REGIMES[reg].desc)}</p><div class="wrapbtns" style="justify-content:flex-start">`;
    for (const [k, R] of Object.entries(EG.REGIMES)) if (k !== reg) { const w = EG.lawProblem(G, P, k); h += `<button class="mini" data-act="eg" data-op="law" data-v="${k}" ${w ? `disabled title="${esc(w)}"` : `title="${esc(R.desc)}"`}>Put "${esc(R.name)}" to a UN vote</button>`; }
    const last = E.law.hist.at(-1); h += `</div>${last ? `<p class="note">Last vote: ${esc(nm(G, last.by))} proposed "${esc(EG.REGIMES[last.v].name)}": ${last.pass ? 'adopted' : 'rejected'} ${last.yes}–${last.no}.</p>` : ''}`;
    const allies = S.nations.map((n, i) => i).filter(i => i !== P && S.nations[i].alive && G.allied(P, i)); const mine = (S.cos?.sites || []).filter(x => x.o === P);
    if (mine.length && allies.length) h += `<div class="row"><span>Joint colony</span><span class="wrapbtns"><select id="egShareS">${mine.map(x => `<option value="${x.id}">${esc(x.name)}${x.co != null ? ' (shared)' : ''}</option>`).join('')}</select><select id="egShareA">${allies.map(i => `<option value="${i}">${esc(nm(G, i))}</option>`).join('')}</select><button class="mini" data-act="eg" data-op="share">Share</button></span></div><p class="note">A joint colony pays the ally a share of its output on top of ours; settlements can also be traded in deals (Diplomacy).</p>`;
    h += '</div>';
    const foes = enemiesOf(G, P); h += `<div class="sec"><h3>Earth from orbit</h3>`;
    h += `<div class="row"><span>Space solar power</span><span>${G.hasT(P, 'sbsp') ? '+3% income' : 'needs research'}</span></div><div class="row"><span>Space elevator</span><span>${G.hasT(P, 'elevator') ? 'supply runs ×2, stations −30%' : 'needs research'}</span></div><div class="row"><span>Orbital recon</span><span>${EG.orbitEyes(G, P) ? 'every enemy province in sight' : G.hasT(P, 'orecon') ? 'needs a fleet or station in Earth orbit' : 'needs research'}</span></div>`;
    for (const e of foes.slice(0, 4)) { const ps = W.coreProvs[e].filter(p => S.prov.o[p] === e && p !== S.nations[e].cap).sort((a, b) => S.prov.gdp[b] - S.prov.gdp[a]).slice(0, 3); const w = ps.length ? EG.dropProblem(G, P, ps[0]) : 'No target';
      h += `<div class="row"><span>Drop troops on ${esc(nm(G, e))}</span><span class="wrapbtns">${ps.map(p => `<button class="mini" data-act="eg" data-op="drop" data-p="${p}" ${w ? `disabled title="${esc(w)}"` : ''}>${esc(W.provinces[p].n)}</button>`).join('')}</span></div>`;
      const aw = EG.asatProblem(G, P, e); if (G.hasT(P, 'asat')) h += `<div class="row"><span>Shoot at ${esc(nm(G, e))}'s ships in orbit ($3B)</span><button class="mini" data-act="eg" data-op="asat" data-t="${e}" ${aw ? `disabled title="${esc(aw)}"` : ''}>Fire</button></div>`; }
    if (!foes.length) h += `<p class="note">Orbital drops and anti-satellite fire need a war.</p>`;
    return h + '</div>';
  }
  // Space: the system map, our spaceport and fleets, the sites on each body, strikes on Earth from orbit
  spaceHTML() {
    const G = this.G, S = G.S, W = G.W, P = this.P; const K = S.cos; if (!K) return '<p class="note">No data.</p>'; const sum = CO.cosmosSummary(G, P);
    const b = this._sb || 'luna'; const col = o => o === P ? 'var(--brass)' : o < 0 ? 'rgba(150,160,170,.35)' : atWar(G, P, o) ? 'var(--red)' : allied(G, P, o) ? '#4f8fdc' : '#9aa3ad';
    let h = `<div class="kick">Space</div><h2 class="ttl">${sum.sites ? `${sum.sites} settlement${sum.sites > 1 ? 's' : ''} beyond Earth · ${sum.pop}k people` : 'The race into space'}</h2>`;
    // system map
    const xs = { leo: 40, luna: 110, venus: 180, mars: 255, belt: 335, europa: 420, ganymede: 480, callisto: 540, titan: 640, enceladus: 720 }; const R = { leo: 22, luna: 11, venus: 15, mars: 14, belt: 18, europa: 9, ganymede: 11, callisto: 10, titan: 12, enceladus: 8 };
    let svg = `<svg viewBox="0 0 800 170" width="100%" role="img" aria-label="Map of the solar system"><line x1="20" y1="85" x2="780" y2="85" stroke="rgba(200,180,120,.25)" stroke-dasharray="4 6"/>`;
    for (const [k, B] of Object.entries(CO.BODIES)) { if (B.dyn) continue; const x = xs[k]; const on = k === b; const open = k === 'leo' ? G.hasT(P, 'orbit1') : CO.canReach(G, P, k);
      svg += `<g data-act="sbody" data-k="${k}" style="cursor:pointer"><circle cx="${x}" cy="85" r="${R[k] + 10}" fill="transparent"/>${k === 'belt' ? Array.from({ length: 14 }, (_, n) => `<circle cx="${x + Math.cos(n) * 22}" cy="${85 + Math.sin(n * 1.7) * 20}" r="2.5" fill="#8b8173"/>`).join('') : `<circle cx="${x}" cy="85" r="${R[k]}" fill="${({ leo: '#2f6fb0', luna: '#b8b5ad', mars: '#c0532f', europa: '#d9c9a8', titan: '#c99a3e', venus: '#e8cf8e', ganymede: '#a9a39a', callisto: '#6f665e', enceladus: '#e9f2f6' })[k] || '#999'}" stroke="${on ? '#ffd24a' : 'none'}" stroke-width="3"/>`}
      <text x="${x}" y="${85 + R[k] + 24}" text-anchor="middle" font-size="13" fill="${open ? 'currentColor' : 'rgba(180,180,180,.5)'}">${B.name}</text>`;
      if (k !== 'leo') { const st = CO.sitesOf(G, k); st.forEach((s, n) => { svg += `<circle cx="${x - (st.length - 1) * 4 + n * 8}" cy="${85 - R[k] - 14}" r="3" fill="${col(s.o)}"/>`; }); }
      const fl = K.fleets.filter(f => !f.dest && f.at === k && (f.o === P || allied(G, P, f.o) || atWar(G, P, f.o))); if (fl.length) svg += `<text x="${x}" y="${85 - R[k] - 26}" text-anchor="middle" font-size="12" fill="${fl.some(f => atWar(G, P, f.o)) ? '#e2574c' : '#ffd24a'}">▲ ${fl.length}</text>`;
      svg += '</g>'; }
    for (const f of K.fleets.filter(f => f.dest && (f.o === P || atWar(G, P, f.o)))) { const a = xs[f.at], d = xs[f.dest]; const t = 1 - Math.max(0, f.eta - S.t) / Math.max(1, f.eta - (f.t0 || S.t - 24)); const x = a + (d - a) * Math.min(1, Math.max(0, t)); svg += `<text x="${x}" y="112" text-anchor="middle" font-size="12" fill="${f.o === P ? '#ffd24a' : '#e2574c'}">➤</text>`; }
    h += svg + '</svg>';
    // the spaceport and shipbuilding
    const pw = CO.portProblem(G, P);
    h += `<div class="sec"><h3>Spaceport and fleet</h3>${CO.portOf(G, P) ? '' : `<div class="actions"><button class="btn-blue" data-act="sport" ${pw ? `disabled title="${esc(pw)}"` : ''}>Build a spaceport ($${CO.PORT_COST}B)</button></div>${pw ? `<p class="note">${esc(pw)}.</p>` : ''}`}`;
    if (CO.portOf(G, P)) h += `<div class="wrapbtns" style="justify-content:flex-start">${Object.entries(CO.SHIPS).map(([k, s]) => { const why = CO.shipProblem(G, P, k); return `<button class="mini" data-act="sship" data-k="${k}" ${why ? `disabled title="${esc(why)}"` : `title="${esc(s.desc)}"`}>${esc(s.name)} ($${s.cost}B, ${s.steel} steel)</button>`; }).join('')}</div>`;
    const mine = K.fleets.filter(f => f.o === P);
    for (const f of mine) { const ships = Object.entries(f.ships).filter(([, n]) => n).map(([k, n]) => `${n} ${CO.SHIPS[k].name.toLowerCase()}${n > 1 ? 's' : ''}`).join(', ');
      h += `<div class="agency"><div class="row"><b>${f.dest ? `Under way to ${esc(CO.BODIES[f.dest].name)}` : esc(CO.BODIES[f.at].name)}</b><small class="note">${f.dest ? `arrives in ${Math.ceil((f.eta - S.t) / 24)} days` : ''}</small></div><p class="note">${esc(ships)}</p>`;
      if (!f.dest) h += `<div class="wrapbtns" style="justify-content:flex-start">${Object.keys(CO.BODIES).filter(k => k !== f.at && !CO.BODIES[k].dyn).map(k => { const why = CO.sendProblem(G, P, f.id, k, 'all'); return `<button class="mini" data-act="ssend" data-f="${f.id}" data-k="${k}" ${why ? `disabled title="${esc(why)}"` : `title="${CO.travel(G, P, f.at, k)} days"`}>To ${esc(CO.BODIES[k].name)}</button>`; }).join('')}</div>`;
      h += '</div>'; }
    h += '</div>';
    // sites on the chosen body
    if (b !== 'leo') { const st = CO.sitesOf(G, b); const here = K.fleets.find(f => f.o === P && f.at === b && !f.dest); const reach = CO.canReach(G, P, b);
      h += `<div class="sec"><h3>${esc(CO.BODIES[b].name)}</h3>${reach ? '' : `<p class="note">Needs ${esc(TECH_BY_ID[CO.BODIES[b].need].name)} research.</p>`}<div class="sites">`;
      const shown = [...st.filter(s => s.o >= 0), ...st.filter(s => s.o < 0).sort((a, c) => (c.r ? 1 : 0) - (a.r ? 1 : 0)).slice(0, 8)]; const hidden = st.length - shown.length;
      for (const s of shown) { const cw = CO.colonizeProblem(G, P, s.id); const iw = CO.invadeProblem(G, P, s.id); const leo = K.fleets.find(f => f.o === P && f.at === 'leo' && !f.dest);
        let act = '';
        if (s.o < 0 && reach) act = !cw ? `<button class="mini btn-blue" data-act="scol" data-site="${s.id}">Found an outpost</button>` : leo?.ships.transport ? `<button class="mini" data-act="ssend" data-f="${leo.id}" data-k="${b}" data-w="transport" data-o="colonize" data-site="${s.id}" title="${CO.travel(G, P, 'leo', b)} days">Send a transport to settle</button>` : `<small class="note">${esc(cw)}</small>`;
        else if (s.o === P) act = `<button class="mini" data-act="sfort" data-site="${s.id}" ${s.odef >= 3 ? 'disabled' : ''}>Orbital defenses ($${CO.ODEF_COST}B)</button>`;
        else if (s.o >= 0) act = !iw || (!atWar(G, P, s.o) && here?.ships.lander) ? `<button class="mini btn-red" data-act="sinv" data-site="${s.id}">Land troops</button>` : leo?.ships.lander && reach ? `<button class="mini" data-act="ssend" data-f="${leo.id}" data-k="${b}" data-w="war" data-o="invade" data-site="${s.id}">Send the war fleet</button>` : `<small class="note">${esc(iw || '')}</small>`;
        h += `<div class="site" style="border-left:4px solid ${col(s.o)}"><b>${esc(s.name)}</b><small class="note">${esc(CO.RES[s.r])} · ${s.o < 0 ? 'unclaimed' : `${esc(nm(G, s.o))} · ${CO.LEVELS[s.lvl].toLowerCase()} · ${Math.round(s.pop)}k · defense ${Math.round(s.def + s.odef * 20 + s.lvl * 8)}`}</small>${act}</div>`; }
      h += `</div>${hidden > 0 ? `<p class="note">${hidden} more unclaimed regions: see the ${esc(CO.BODIES[b].name)} map in the Frontier (planet button, top right).</p>` : ''}</div>`; }
    // strikes on Earth from orbit
    if (G.hasT(P, 'kinetic')) { const foes = enemiesOf(G, P); const targets = []; for (const e of foes) { const ps = W.coreProvs[e].filter(p => S.prov.o[p] === e).map(p => [p, S.armies.filter(a => a.loc === p && a.o === e).reduce((t, a) => t + a.u.length, 0) + (p === S.nations[e].cap ? 3 : 0)]).sort((a, c) => c[1] - a[1]).slice(0, 3); targets.push(...ps.map(([p]) => p)); }
      const why = targets.length ? CO.orbitalProblem(G, P, targets[0]) : 'Only against a country you are at war with';
      h += `<div class="sec"><h3>Kinetic bombardment</h3><p class="note">Warships in Earth orbit drop tungsten rods on enemy provinces: units and buildings, not cities. Every strike costs you a little opinion everywhere.</p><div class="wrapbtns" style="justify-content:flex-start">${targets.slice(0, 9).map(p => `<button class="mini btn-red" data-act="sorb" data-p="${p}" ${why ? `disabled title="${esc(why)}"` : ''}>${esc(W.provinces[p].n)} (${esc(nm(G, S.prov.o[p]))})</button>`).join('') || `<small class="note">${esc(why)}</small>`}</div></div>`; }
    h += this.spaceLateHTML();
    // the race
    const ranks = S.nations.map((n, i) => [i, CO.cosmosSummary(G, i)]).filter(([, c]) => c.sites).sort((a, c) => c[1].sites - a[1].sites || c[1].pop - a[1].pop).slice(0, 8);
    if (ranks.length) { h += `<div class="sec"><h3>The race</h3>`; for (const [i, c] of ranks) h += `<div class="row"><span>${esc(nm(G, i))}</span><span>${c.sites} site${c.sites > 1 ? 's' : ''} on ${c.bodies.map(k => esc(CO.BODIES[k].name)).join(', ')} · ${c.pop}k</span></div>`; h += '</div>'; }
    return h;
  }
  // AI leaders: strategic reviews by the model (strategist.js), their status, budget and recent decisions
  aiLeadersHTML() {
    const G = this.G, S = G.S; const st = SG.localStore(); const site = aiIsSite(); const set = SG.settings(st, site); const u = SG.usage(st); const live = !!aiAsk(); const x = SG.status();
    const COVERT = new Set(['spy_network', 'spy_op', 'influence_campaign', 'meddle_election', 'stage_false_flag', 'back_proxy']);
    const ss = siteAiState(); if (ss === 'signed-out' || ss === 'no-key') return `<div class="sec"><h3>AI leaders</h3><p class="note">${ss === 'signed-out' ? '<b>Sign in</b> (button at the bottom left) to switch on the AI leaders: every government then reviews the news, decides and writes back with Gemini. Until then they follow built-in rules and still write back.' : 'The site has no AI key configured, so leaders follow built-in rules. See DEPLOY.md: add GEMINI_API_KEY in Cloudflare.'}</p></div>`;
    if (!site && claudeState() !== 'ready') return `<div class="sec"><h3>AI leaders</h3><p class="note">Your Gemini key works on the website version of the game, where every government thinks, decides and writes with it: <a href="https://iron-meridian-2jw.pages.dev" target="_blank" rel="noopener">iron-meridian-2jw.pages.dev</a> (sign in to keep your saves there). Pages inside Claude can't reach other websites, so here leaders use the built-in AI and still write back.</p>${claudeState() === 'optional' ? '<div class="actions"><button class="mini" data-act="claudeon">Use Claude here instead (asks for access)</button></div>' : ''}</div>`;
    let h = `<div class="sec"><h3>AI leaders</h3><p class="note">${!live ? 'No AI model is available here, so governments follow built-in rules.' : set.on ? `Every few game days ${set.batch} governments review the world and the news, or their home affairs (budget, research, building, laws, prices, crime), with ${site ? 'the site\'s AI (Gemini)' : 'Claude (your own Claude usage)'} and decide what to do; their choices are checked against the same rules you face. Armies and battles stay with the built-in AI.` : `Off. Governments follow built-in rules.${site ? '' : ' Turning this on here uses your own Claude usage.'}`}</p>`;
    h += `<div class="row"><span>Strategic reviews</span><button class="mini${set.on ? ' btn-blue' : ''}" data-act="aion" ${live ? '' : 'disabled'}>${set.on ? 'On' : 'Off'}</button></div>`;
    h += `<div class="row"><span>Reviews today</span><span class="step"><button data-act="aibud" data-d="-100" aria-label="Lower the budget">−</button><b>${u.n} / ${set.budget}</b><button data-act="aibud" data-d="100" aria-label="Raise the budget">+</button></span></div>`;
    const paused = x.pauseUntil > Date.now(); h += `<p class="note">${x.busy ? 'Leaders are deliberating…' : paused ? `The AI's free quota is used up for now; trying again at ${new Date(x.pauseUntil).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}. Built-in rules meanwhile.` : u.n >= set.budget ? 'Today\'s budget is spent; built-in rules until midnight Pacific.' : x.lastError ? `Last attempt: ${esc(x.lastError)}` : S.strat?.calls ? `${S.strat.calls} reviews so far in this game.` : 'The first review runs once the clock is moving.'} Google's free tier allows a fixed number of requests a day per project; the budget keeps the game inside it.</p>`;
    if (live && set.on) h += `<div class="actions"><button class="mini" data-act="airun" ${x.busy || paused ? 'disabled' : ''}>Run a review now</button></div>`;
    const log = (S.strat?.log || []).slice(-10).reverse();
    if (log.length) { h += '<h3 style="margin-top:8px">Recent decisions</h3>'; for (const l of log) { const rd = SG.readOf(G, l.i); const acts = l.actions.filter(a => a.ok && (rd?.full || !COVERT.has(a.do))); h += `<div class="row"><span><b>${esc(nm(G, l.i))}</b>${l.kind === 'cabinet' ? ' <small class="note">home policy</small>' : ''}${rd ? `<br><small class="note">${esc(l.kind === 'cabinet' ? l.goal : rd.goal || '')}</small>` : ''}</span><small class="note" style="text-align:right">${acts.length ? acts.map(a => esc(a.do.replace(/_/g, ' ') + (a.target ? ' ' + (G.W.cidx[String(a.target).toUpperCase()] != null ? nm(G, G.W.cidx[String(a.target).toUpperCase()]) : a.target) : ''))).join('<br>') : 'no visible move'}</small></div>`; } }
    return h + '</div>';
  }
  // what another government is thinking, as far as our intelligence reaches
  thinkingHTML(i) {
    const G = this.G; const rd = SG.readOf(G, i); if (!rd) return SG.planOf(G, i) ? '<div class="sec"><h3>Their intentions</h3><p class="note">Their leaders have reviewed their strategy, but we have no one close enough to know what they decided. A stronger spy network there would tell us.</p></div>' : '';
    let h = `<div class="sec"><h3>Their intentions</h3><p class="note">${rd.full ? 'From sources close to their leadership' : 'Our analysts\' best guess'}, ${Math.max(0, Math.round((G.S.t - rd.t) / 24))} days ago.</p><div class="row"><span>Aim</span><span>${esc(rd.goal || '—')}</span></div>`;
    { const pol = G.S.nations[i].policy; if (pol && G.S.t - pol.t < 24 * 120 && (rd.full || G.S.nations[i].gov?.regime === 'democracy')) h += `<div class="row"><span>At home</span><span>${esc(pol.aims || '—')}</span></div>`; }
    if (rd.full) { if (rd.assessment) h += `<p class="note">“${esc(rd.assessment)}”</p>`; const st = Object.entries(rd.stance || {}); if (st.length) h += `<div class="row"><span>How they see others</span><small class="note" style="text-align:right">${st.map(([j, v]) => `${esc(nm(G, +j))}: ${esc(v)}`).join('<br>')}</small></div>`; if (rd.posture && rd.posture !== 'steady') h += `<div class="row"><span>Armed forces</span><span>${rd.posture === 'mobilize' ? 'building up' : 'standing down'}</span></div>`; }
    return h + '</div>';
  }
  // Incidents and intelligence: reports you can't fully trust, inquiries, and false flags of your own
  incidentsHTML() {
    const G = this.G, S = G.S, P = this.P; const all = INC.incidents(G); const day = t => Math.max(0, Math.round((S.t - t) / 24));
    const open = all.filter(x => x.vic === P && !x.closed && !x.acted && x.truth !== 'staged').reverse();
    let h = `<div class="kick">Incidents and intelligence</div><h2 class="ttl">${open.length ? `${open.length} report${open.length > 1 ? 's' : ''} to decide on` : 'No open reports'}</h2><p class="note">Reports arrive with a confidence level and are sometimes wrong: a misreading, a source who lied, a rogue faction in your own agencies, or another country trying to set you against the accused. The truth comes out later, through an inquiry, a leak or history. Acting on a lie costs you when it does.</p>`;
    const row = (x, btns) => { const inv = x.inv; const left = inv && !inv.done ? Math.max(1, Math.round((inv.until - S.t) / 24)) : 0;
      return `<div class="agency"><div class="row"><span><b>${esc(INC.KINDS[x.kind].name)}</b>: ${esc(INC.claimOf(G, x))}</span></div><div class="row"><small class="note">${esc(x.src)} · ${day(x.t)} days ago</small><small style="color:${x.conf >= 0.75 ? 'var(--green)' : x.conf >= 0.5 ? 'var(--amber)' : 'var(--red)'}">${INC.confWord(x.conf)} confidence (${Math.round(x.conf * 100)}%)</small></div>${inv ? `<p class="note">${inv.done ? `Inquiry finding: <b>${esc(x.found === 'real' ? 'the report is sound' : INC.TRUTHS[x.found])}</b>${x.found === 'foreign' && x.by != null ? ` (${esc(nm(G, x.by))})` : ''}.` : `Inquiry under way: about ${left} days left.${inv.obst && S.t - inv.t > 24 * 7 ? ' Files are going missing and witnesses won\'t talk.' : ''}`}</p>` : ''}${btns}</div>`; };
    for (const x of open) {
      const pi = INC.invProblem(G, x.id);
      h += row(x, `<div class="actions"><button class="mini" data-act="iinv" data-id="${x.id}" ${pi ? `disabled title="${esc(pi)}"` : 'title="$0.5B and some political capital (approval −2)"'}>Investigate</button>${Object.entries(INC.ACTIONS).map(([k, l]) => { const why = INC.actProblem(G, x.id, k); return `<button class="mini${k === 'war' ? ' btn-red' : ''}" data-act="iact" data-id="${x.id}" data-k="${k}" ${why ? `disabled title="${esc(why)}"` : ''}>${esc(l)}</button>`; }).join('')}<button class="mini" data-act="idis" data-id="${x.id}">Set aside</button></div>`);
    }
    const waiting = all.filter(x => x.vic === P && !x.known && (x.acted || x.dismissed) && x.truth !== 'staged').reverse().slice(0, 6);
    if (waiting.length) { h += `<div class="sec"><h3>Waiting for the truth</h3>`; for (const x of waiting) h += row(x, `<p class="note">${x.acted ? `You chose: ${esc(INC.ACTIONS[x.acted].toLowerCase())}.` : 'Set aside.'}</p>`); h += '</div>'; }
    const known = all.filter(x => x.vic === P && x.known).reverse().slice(0, 8);
    if (known.length) { h += `<div class="sec"><h3>What really happened</h3>`; for (const x of known) h += `<div class="row"><span>${esc(INC.KINDS[x.kind].name)} (${esc(nm(G, x.acc))})</span><span><b style="color:${x.truth === 'real' ? 'var(--green)' : 'var(--red)'}">${esc(x.truth === 'real' ? INC.TRUTHS.real : INC.TRUTHS[x.truth])}</b><br><small class="note">${esc(x.how || '')}</small></span></div>`; h += '</div>'; }
    // a false flag of your own
    const f = this._ff ||= {}; const foes = S.nations.map((n, j) => j).filter(j => j !== P && S.nations[j].alive).sort((a, b) => op(G, P, a) - op(G, P, b)).slice(0, 30); if (f.t == null) f.t = foes[0];
    const risk = INC.ffRisk(G, P, f.a || 'foreign'); const why = INC.ffProblem(G, P, +f.t, f.k || 'border', f.a || 'foreign');
    h += `<div class="sec"><h3>Stage an incident</h3><p class="note">A false flag gives you a reason for war: for 60 days a war against the accused looks justified to the world. If it is ever exposed, legitimacy collapses, allies leave and there will be calls for a tribunal${S.nations[P].gov?.regime === 'democracy' ? ' and a snap election' : ' or a coup'}. The more people who know and the less loyal they are, the likelier exposure.</p>`;
    h += `<div class="row"><span>Blame</span><select data-in="fft">${foes.map(j => `<option value="${j}" ${+f.t === j ? 'selected' : ''}>${esc(nm(G, j))}</option>`).join('')}</select></div>`;
    h += `<div class="row"><span>What</span><select data-in="ffk">${Object.entries(INC.KINDS).filter(([k]) => k !== 'terror').map(([k, K]) => `<option value="${k}" ${(f.k || 'border') === k ? 'selected' : ''}>${esc(K.name)}</option>`).join('')}</select></div>`;
    h += `<div class="row"><span>Run by</span><select data-in="ffa">${Object.entries(INC.FF_AGENCIES).map(([k, l]) => `<option value="${k}" ${(f.a || 'foreign') === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`;
    h += `<div class="row"><span>Chance of exposure</span><b style="color:${risk > 0.03 ? 'var(--red)' : 'var(--amber)'}">about ${(risk * 100).toFixed(1)}% a week</b></div><div class="actions"><button class="mini btn-red" data-act="iff" ${why ? `disabled title="${esc(why)}"` : ''}>Stage it ($2B)</button></div></div>`;
    const world = all.filter(x => x.vic !== P && x.truth !== 'staged').reverse().slice(0, 5);
    if (world.length) { h += `<div class="sec"><h3>Accusations elsewhere</h3>`; for (const x of world) h += `<div class="row"><span>${esc(nm(G, x.vic))} accuses ${esc(nm(G, x.acc))}: ${esc(INC.KINDS[x.kind].name.toLowerCase())}</span><small class="note">${x.known ? esc(INC.TRUTHS[x.truth]) : x.acted === 'war' ? 'war followed' : 'unconfirmed'}</small></div>`; h += '</div>'; }
    return h;
  }
  // Interventions abroad: regime change, occupation, precision campaigns, strangling, proxies
  intervHTML() {
    const G = this.G, S = G.S, P = this.P; const K = IV.intervState(G);
    const list = S.nations.map((n, j) => j).filter(j => j !== P && S.nations[j].alive).sort((a, b) => (atWar(G, P, b) - atWar(G, P, a)) || op(G, P, a) - op(G, P, b));
    if (this._vt == null || !S.nations[this._vt]?.alive || this._vt === P) this._vt = list[0]; const t = this._vt; const tn = S.nations[t];
    let h = `<div class="kick">Interventions abroad</div><h2 class="ttl">Breaking a country without annexing it</h2>`;
    const mine = Object.entries(K.occ).filter(([, o]) => o.by === P);
    if (mine.length) { h += `<div class="sec"><h3>Occupations</h3>`; for (const [k, o] of mine) { const j = +k; const days = Math.round((S.t - o.since) / 24); const ep = IV.electProblem(G, P, j), rp = IV.reconProblem(G, P, j);
      h += `<div class="agency"><div class="row"><b>${esc(nm(G, j))}</b><small class="note">${o.phase === 'authority' ? 'Occupation authority' : o.phase === 'client' ? 'Elected client government' : 'Left to itself'} · ${days} days · ${o.deaths} of our soldiers killed</small></div><div class="row"><span>Insurgency</span><b>${Math.round(o.insurg)}/100</b></div><div class="hp"><i style="width:${Math.round(o.insurg)}%;background:var(--red)"></i></div>
      <p class="note">Administration · $${((o.weeklyCost||0)*1000).toFixed(1)}M this week · $${(o.spent||0).toFixed(3)}B to date · ${(o.displaced||0).toLocaleString()} displaced</p>
      ${o.left?'':o.compact?'Municipal relief agreement in force':o.talks?'Relief talks · '+Math.max(0,o.talks-S.t)+' h to review':'<button data-act="vtalks" data-n="'+j+'">Negotiate civilian relief</button><p class="note">Requires reconstruction or elections. Talks take a week. Insurgency must be below 65 at review.</p>'}
      <div class="actions">${o.purge ? '' : `<button class="mini btn-red" data-act="vpurge" data-n="${j}" title="Ban the old regime's officials and officers from public life. The insurgency grows.">Purge the old regime</button>`}<button class="mini" data-act="vrecon" data-n="${j}" ${rp ? `disabled title="${esc(rp)}"` : ''}>Reconstruction ($${IV.reconCost(G, j).toFixed(1)}B)</button><button class="mini" data-act="velect" data-n="${j}" ${ep ? `disabled title="${esc(ep)}"` : ''}>Hold elections</button>${o.left ? '' : `<button class="mini" data-act="vleave" data-n="${j}">Bring the troops home</button>`}</div></div>`; } h += `<p class="note">Troops in the country, reconstruction and time wear the insurgency down; the purge, foreign fighters from hostile neighbours and a divided society feed it. Leave while it is strong and the government you installed may fall.</p></div>`; }
    h += `<div class="sec"><div class="row"><span>Target</span><select data-in="vtgt">${list.slice(0, 60).map(j => `<option value="${j}" ${j === t ? 'selected' : ''}>${esc(nm(G, j))}${atWar(G, P, j) ? ' (at war)' : ''}</option>`).join('')}</select></div><small class="note">Opinion of you ${op(G, t, P)} · stability ${Math.round(tn.stab)}%${IV.isFailed(G, t) ? ' · a failed state' : ''}</small></div>`;
    const rc = IV.rcProblem(G, P, t);
    h += `<div class="sec"><h3>Regime change</h3><p class="note">Defeat their army, take the capital, then dissolve the government. ${esc(nm(G, t))} stays on the map as your client under an occupation authority until you hold elections.</p><div class="actions"><button class="mini btn-red" data-act="vrc" data-n="${t}" ${rc ? `disabled title="${esc(rc)}"` : ''}>Topple the government</button><button class="mini btn-red" data-act="vrc" data-n="${t}" data-k="purge" ${rc ? `disabled title="${esc(rc)}"` : ''}>Topple it and purge the old regime</button></div>${rc ? `<p class="note">${esc(rc)}.</p>` : ''}</div>`;
    h += `<div class="sec"><h3>Precision campaigns</h3><p class="note">Destroy what threatens you and leave the state standing, and angry. Outside a war the world sees an act of aggression.</p><div class="wrapbtns" style="justify-content:flex-start">${Object.entries(IV.STRIKES).map(([k, x]) => { const why = IV.strikeProblem(G, P, t, k); return `<button class="mini" data-act="vstrike" data-n="${t}" data-k="${k}" ${why ? `disabled title="${esc(why)}"` : `title="${esc(x.desc)}"`}>Strike: ${esc(x.name.toLowerCase())}</button>`; }).join('')}</div>`;
    const nf = K.nfz[t]; const nfw = nf?.by === P ? null : IV.nfzProblem(G, P, t); h += `<div class="actions"><button class="mini" data-act="vnfz" data-n="${t}" ${nfw ? `disabled title="${esc(nfw)}"` : ''}>${nf?.by === P ? 'Lift the no-fly zone' : 'Impose a no-fly zone'}</button></div></div>`;
    const cut = K.swift.some(s => s[0] === P && s[1] === t); const sw = cut ? null : IV.swiftProblem(G, P, t); const sz = IV.seizeProblem(G, P, t);
    h += `<div class="sec"><h3>Strangling a state</h3><div class="actions"><button class="mini" data-act="vswift" data-n="${t}" ${cut ? 'data-k="off"' : ''} ${sw ? `disabled title="${esc(sw)}"` : ''}>${cut ? 'Reconnect their banks' : 'Cut them off from the banks'}</button><button class="mini" data-act="vseize" data-n="${t}" ${sz ? `disabled title="${esc(sz)}"` : ''}>Seize their reserves</button></div><p class="note">Isolation empties their shops and treasury until the regime collapses or digs in behind a siege mentality. Everyone else wonders if their money is safe with you.</p></div>`;
    h += `<div class="sec"><h3>Proxy and covert war</h3><div class="wrapbtns" style="justify-content:flex-start">${Object.entries(IV.PROXY).map(([k, x]) => { const why = IV.proxyProblem(G, P, t, k); return `<button class="mini" data-act="vproxy" data-n="${t}" data-k="${k}" ${why ? `disabled title="${esc(why)}"` : `title="${esc(x.desc)}"`}>${esc(x.name)} ($${x.cost}B)</button>`; }).join('')}</div>`;
    for (const p of K.proxies.filter(p => p.by === P)) h += `<div class="row"><span>${esc(IV.PROXY[p.k].name)} in ${esc(nm(G, p.t))}</span><span>strength ${Math.round(p.str)} <button class="mini" data-act="vdrop" data-id="${p.id}">Cut them off</button></span></div>`;
    h += `<p class="note">Proxies have their own goals. Some turn on their sponsor, and those you abandon may too.</p></div>`;
    const failed = Object.entries(K.failed); if (failed.length) { h += `<div class="sec"><h3>Failed states</h3>`; for (const [k, f] of failed) h += `<div class="row"><span>${esc(nm(G, +k))}</span><small class="note">${f.by != null ? `blamed on ${esc(nm(G, f.by))}` : ''}</small></div>`; h += `<p class="note">They breed refugees, armed groups and smuggling, and the region remembers who broke them.</p></div>`; }
    return h;
  }
  // Terrorism and security: groups, threat, counter-terrorism, raids and drones
  securityHTML() {
    const G = this.G, S = G.S, P = this.P; const x = TR.ctOf(G, P); if (!x) return '<p class="note">No data.</p>'; const th = TR.threat(G, P); const ct = TR.ctEff(G, P);
    const law = S.soc?.nat[P]?.laws.surveil; const step = (k, labels) => `<span class="step"><button data-act="tset" data-k="${k}" data-d="-1" ${x[k] > 0 ? '' : 'disabled'} aria-label="Less">−</button><b>${labels[x[k]]}</b><button data-act="tset" data-k="${k}" data-d="1" ${x[k] < 2 ? '' : 'disabled'} aria-label="More">+</button></span>`;
    let h = `<div class="kick">Terrorism and security</div><h2 class="ttl">Threat: ${th >= 60 ? 'severe' : th >= 40 ? 'substantial' : th >= 20 ? 'moderate' : 'low'}</h2>`;
    h += `<div class="sec"><div class="row"><span>Threat level</span><b>${th}/100</b></div><div class="hp"><i style="width:${th}%;background:var(--red)"></i></div><div class="row"><span>Protection</span><b>${Math.round(ct * 100)}%</b></div><div class="row"><span>Domestic extremism</span><span>${Math.round(x.ext)}/100</span></div>`;
    h += `<div class="row"><span>Surveillance powers</span><span>${esc(LAWS.surveil.opts[law]?.name || '—')} <small class="note">(Laws and society)</small></span></div><div class="row"><span>Watch lists</span>${step('watch', ['None', 'Targeted', 'Broad'])}</div><div class="row"><span>Border screening</span>${step('screen', ['Basic', 'Enhanced', 'Strict'])}</div>`;
    h += `<div class="row"><span>Hidden abuses</span><span style="color:${x.abuse > 20 ? 'var(--red)' : 'inherit'}">${x.abuse > 20 ? 'piling up' : x.abuse > 8 ? 'some' : 'few'}</span></div><p class="note">More surveillance and broader watch lists stop more plots, cost money and civil liberties, and pile up abuses that a free press may expose later.</p>${x.push > S.t && x.pushLaw ? '<p class="note"><b>After the attack, people back tougher laws: passing them now is popular.</b></p>' : ''}</div>`;
    h += `<div class="sec"><h3>Armed groups</h3>`;
    for (const g of TR.groups(G).slice().sort((a, b) => (b.cells[P] || 0) - (a.cells[P] || 0) || b.str - a.str)) {
      const here = g.cells[P] || 0; const where = here ? P : g.home; const rw = TR.raidProblem(G, P, g.id, where), dw = TR.droneProblem(G, P, g.id);
      h += `<div class="agency"><div class="row"><span><b>${esc(g.name)}</b><br><small class="note">${esc(TR.MOTIVES[g.motive])} · based in ${esc(nm(G, g.home))}${g.sponsor != null && ct > 0.25 ? ` · suspected backer: ${esc(nm(G, g.sponsor))}` : ''}${g.foes.includes(P) ? ' · <b>targets us</b>' : ''}</small></span><span>${here ? `<b style="color:var(--red)">${here} cell${here > 1 ? 's' : ''} here</b>` : ''}</span></div><div class="hp"><i style="width:${Math.round(g.str)}%;background:var(--red)"></i></div>
      <div class="actions"><button class="mini" data-act="traid" data-id="${g.id}" data-n="${where}" ${rw ? `disabled title="${esc(rw)}"` : ''}>Special forces raid${where !== P ? ` in ${esc(nm(G, where))}` : ''}</button><button class="mini" data-act="tdrone" data-id="${g.id}" ${dw ? `disabled title="${esc(dw)}"` : ''}>Drone strike on the leader</button></div></div>`;
    }
    h += `<p class="note">Wars, occupations, strikes and proxies that turn feed these groups. Raids abroad violate sovereignty; drone strikes kill civilians often enough to recruit more fighters.</p></div>`;
    const atk = (S.terror?.attacks || []).slice(-8).reverse(); if (atk.length) { h += `<div class="sec"><h3>Recent attacks</h3>`; for (const a of atk) h += `<div class="row"><span>${esc(nm(G, a.i))}: ${esc(TR.SIZES[a.size].toLowerCase())}</span><small class="note">${a.deaths} dead · ${esc(a.by)}</small></div>`; h += '</div>'; }
    return h;
  }
  // Economy and daily life: inflation, rates, jobs, prices, health, corruption
  econHTML() {
    const G = this.G, S = G.S, P = this.P; const e = LV.econOf(G, P); if (!e) return '<p class="note">No data.</p>';
    const pct = v => `${v >= 100 ? '+' : ''}${Math.round(v - 100)}%`; const col = c => c > 25 ? 'var(--red)' : c > 12 ? 'var(--amber)' : 'var(--green)';
    const step = (k, val, labels) => `<span class="step"><button data-act="eset" data-k="${k}" data-d="-1" ${val > 0 ? '' : 'disabled'} aria-label="Less">−</button><b>${labels[val]}</b><button data-act="eset" data-k="${k}" data-d="1" ${val < 2 ? '' : 'disabled'} aria-label="More">+</button></span>`;
    let h = `<div class="kick">Economy and daily life</div><h2 class="ttl">Cost of living <b style="color:${col(e.col)}">${e.col > 25 ? 'crisis' : e.col > 12 ? 'squeeze' : 'manageable'}</b></h2>`;
    h += `<div class="sec"><div class="row"><span>Inflation</span><b>${e.infl.toFixed(1)}%</b></div><div class="row"><span>Interest rate</span>${e.cb === 'captured' ? `<span class="step"><button data-act="eset" data-k="rate" data-d="-1" aria-label="Cut">−</button><b>${e.rate.toFixed(1)}%</b><button data-act="eset" data-k="rate" data-d="1" aria-label="Raise">+</button></span>` : `<span>${e.rate.toFixed(1)}%</span>`}</div>`;
    h += `<div class="row"><span>Central bank</span><span class="wrapbtns">${Object.entries(LV.CB).map(([k, l]) => `<button class="mini${e.cb === k ? ' btn-blue' : ''}" data-act="eset" data-k="cb" data-v="${k}">${k === 'indep' ? 'Independent' : 'Government control'}</button>`).join('')}</span></div><p class="note">${e.cb === 'indep' ? 'The bank raises rates when inflation rises. It costs some growth and jobs now and brings prices down later.' : 'You set the rate. Cheap money buys growth and jobs now; inflation follows.'}</p>`;
    h += `<div class="row"><span>Unemployment</span><b>${e.unemp.toFixed(1)}%</b></div><div class="row"><span>Inequality (Gini)</span><span>${Math.round(e.ineq)}</span></div>${e.strike > S.t ? `<div class="row"><span>General strike</span><b style="color:var(--red)">${Math.ceil((e.strike - S.t) / 24)} days left</b></div>` : ''}</div>`;
    h += `<div class="sec"><h3>Prices people pay</h3><div class="row"><span>Energy</span><span>${pct(e.energy)}</span></div><div class="row"><span>Food</span><span>${pct(e.food)}</span></div><div class="row"><span>Housing</span><span>${pct(e.house)}</span></div><div class="row"><span>Energy subsidies</span>${step('subE', e.subs.energy, ['None', 'Some', 'Large'])}</div><div class="row"><span>Food subsidies</span>${step('subF', e.subs.food, ['None', 'Some', 'Large'])}</div><p class="note">Compared with the start. Subsidies lower prices and cost money every week. Housing follows growth, arrivals and rates, and the housing law (Laws and society).</p></div>`;
    const pan = S.ev?.pan; const hit = pan?.hit.includes(P); const od = od100k(G, P);
    h += `<div class="sec"><h3>Public health</h3><div class="row"><span>Extra health funding</span>${step('health', e.health, ['None', 'More', 'Much more'])}</div><div class="row"><span>Overdose deaths</span><span>${od.toFixed(1)} per 100,000 a year</span></div>`;
    h += `<div class="row"><span>Pandemic${pan ? `: ${esc(pan.name)}${hit ? ' (here)' : ''}` : ''}</span><span class="wrapbtns"><button class="mini${e.lock === 'lockdown' ? ' btn-blue' : ''}" data-act="eset" data-k="lock" data-v="${e.lock === 'lockdown' ? 'none' : 'lockdown'}">${e.lock === 'lockdown' ? 'End lockdown' : 'Lockdown'}</button><button class="mini${e.border ? ' btn-blue' : ''}" data-act="eset" data-k="border" data-v="${e.border ? '0' : '1'}">${e.border ? 'Reopen borders' : 'Close borders'}</button><button class="mini" data-act="eset" data-k="vacc" ${!pan || e.vacc > S.t ? 'disabled' : ''}>Vaccination drive</button></span></div><p class="note">A lockdown cuts the pandemic's damage by more than half and output by 7%. Closed borders keep it out more often than not.</p></div>`;
    const c = S.crime?.nat?.[P]; const dw = LV.driveProblem(G, P, 'genuine');
    h += `<div class="sec"><h3>Corruption</h3><div class="row"><span>Corruption</span><b>${Math.round((c?.corr || 0) * 100)}%</b></div>${e.drive?.until > S.t ? `<p class="note">${esc(LV.DRIVES[e.drive.k])}: ${Math.ceil((e.drive.until - S.t) / 24)} days left.</p>` : ''}<div class="actions"><button class="mini" data-act="edrive" data-k="genuine" ${dw ? `disabled title="${esc(dw)}"` : ''}>Genuine drive</button><button class="mini btn-red" data-act="edrive" data-k="purge" ${dw ? `disabled title="${esc(dw)}"` : ''}>A drive that purges your rivals</button></div><p class="note">Officials skim and contracts go to cronies: less tax collected, a happier business elite. A genuine drive cuts it over six months and scares the bosses; a purge removes rivals and pleases the security services.</p></div>`;
    return h;
  }
  // Media and propaganda: the landscape, messaging, campaigns, operations abroad, war support
  mediaHTML() {
    const G = this.G, S = G.S, W = G.W, P = this.P; const m = mediaOf(G, P); if (!m) return '<p class="note">No data.</p>';
    const step = (k, labels) => `<span class="step"><button data-act="dset" data-k="${k}" data-d="-1" ${m[k] > 0 ? '' : 'disabled'} aria-label="Less">−</button><b>${labels[m[k]]}</b><button data-act="dset" data-k="${k}" data-d="1" ${m[k] < 2 ? '' : 'disabled'} aria-label="More">+</button></span>`;
    let h = `<div class="kick">Media and propaganda</div><h2 class="ttl">Press freedom ${Math.round(m.free)}<small class="note"> / 100</small></h2>`;
    h += `<div class="sec"><div class="row"><span>Trust in the media</span><b>${Math.round(m.trust)}%</b></div><div class="row"><span>How far your messaging reaches</span><span>${Math.round(reach(G, P) / 1.2 * 100)}%</span></div>`;
    h += `<div class="row"><span>Outlets</span><span class="wrapbtns">${Object.entries(LICENSE).map(([k, l]) => `<button class="mini${m.lic === k ? ' btn-blue' : ''}" data-act="dset" data-k="lic" data-v="${k}">${l}</button>`).join('')}</span></div>`;
    h += `<div class="row"><span>Social platforms</span><span class="wrapbtns">${Object.entries(PLATFORMS).map(([k, l]) => `<button class="mini${m.plat === k ? ' btn-blue' : ''}" data-act="dset" data-k="plat" data-v="${k}">${l}</button>`).join('')}</span></div>`;
    h += `<div class="row"><span>State media</span>${step('state', ['None', 'Funded', 'Dominant'])}</div><p class="note">Controlling outlets and platforms extends your reach but costs press freedom, the media and the young, and the democracies notice. Heavy-handed messaging erodes trust, and messages then land less well.</p></div>`;
    h += `<div class="sec"><h3>Themes in news and entertainment</h3><p class="note">Up to two at a time. TV series, films and influencers carrying them slowly shift your society's values (Laws and society tab), faster the further your reach.</p><div class="wrapbtns" style="justify-content:flex-start">${Object.entries(THEMES).map(([k, t]) => `<button class="mini${m.themes.includes(k) ? ' btn-blue' : ''}" data-act="dset" data-k="theme" data-v="${k}">${esc(t.name)}</button>`).join('')}</div>`;
    const foes = S.nations.map((n, j) => j).filter(j => j !== P && S.nations[j].alive).sort((a, b) => op(G, P, a) - op(G, P, b)).slice(0, 25);
    h += `<div class="row" style="margin-top:6px"><span>The enemy</span><select data-in="denemy">${foes.map(j => `<option value="${j}" ${m.enemy === j ? 'selected' : ''}>${esc(nm(G, j))}</option>`).join('')}</select></div></div>`;
    h += `<div class="sec"><h3>Campaigns</h3><p class="note">Sixty days of saturation coverage; costs about a day and a half of income ($${Math.max(0.2, (G._inc?.[P] || 1) * 1.5).toFixed(1)}B).</p>${m.camp && m.camp.until > S.t ? `<p class="note">Running: ${esc(CAMPAIGNS[m.camp.k])}${m.camp.target != null ? ` (${esc(nm(G, m.camp.target))})` : ''}, ${Math.round((m.camp.until - S.t) / 24)} days left.</p>` : ''}<div class="actions">${Object.entries(CAMPAIGNS).map(([k, l]) => `<button class="mini" data-act="dcamp" data-k="${k}" ${m.camp && m.camp.until > S.t ? 'disabled' : ''} title="${k === 'war' ? 'Against the enemy chosen above' : ''}">${esc(l)}</button>`).join('')}</div></div>`;
    const wars = S.wars.filter(w => w[0] === P || w[1] === P);
    if (wars.length) { h += `<div class="sec"><h3>Support for your wars</h3>`; for (const w of wars) { const e = w[0] === P ? w[1] : w[0]; const sp = warSupport(G, P, e); h += `<div class="row"><span>${esc(nm(G, e))}</span><b style="color:${sp < 40 ? 'var(--red)' : sp < 55 ? 'var(--amber)' : 'var(--green)'}">${sp}%</b></div>`; } h += `<p class="note">Defending, a named enemy and a rally campaign raise support; losses and a free press showing them lower it. In a democracy, a war without support wears the country down faster.</p></div>`; }
    h += `<div class="sec"><h3>Information war abroad</h3><div class="row"><span>Foreign-language broadcasting</span>${step('bcast', ['None', 'Some', 'Global'])}</div><div class="row"><span>Counter-disinformation agency</span>${step('counter', ['None', 'Active', 'Strong'])}</div>`;
    for (const j of foes.slice(0, 6)) { const pi = mediaOpProblem(G, P, j, 'influence'), pe = mediaOpProblem(G, P, j, 'election'); const running = m.ops.filter(o => o.t === j).map(o => o.k);
      h += `<div class="agency"><div class="row"><b>${esc(nm(G, j))}</b><small class="note">opinion of you ${op(G, j, P)}${running.length ? ` · running: ${running.join(', ')}` : ''}</small></div><span class="wrapbtns" style="justify-content:flex-start"><button class="mini" data-act="dop" data-n="${j}" data-k="influence" ${pi ? `disabled title="${esc(pi)}"` : ''}>Influence campaign ($1.5B)</button><button class="mini" data-act="dop" data-n="${j}" data-k="election" data-w="oust" ${pe ? `disabled title="${esc(pe)}"` : ''}>Sway their election ($3B)</button></span></div>`; }
    return h + `<p class="note">Covert campaigns can be exposed (their opinion of you −30, the democracies' −3). Your own counter-disinformation agency blunts what others do to you and catches more of it.</p></div>`;
  }
  // Borders and migration: who arrives and who leaves, policy, and the diplomacy of migration
  bordersHTML() {
    const G = this.G, S = G.S, W = G.W, P = this.P; const K = S.migr; if (!K) return '<p class="note">No migration data.</p>'; const m = K.nat[P]; const c = S.crime?.nat[P];
    const fmtP = n => n >= 1e6 ? (n / 1e6).toFixed(1) + ' million' : n >= 1e3 ? Math.round(n / 1e3).toLocaleString() + ',000' : String(Math.round(n));
    const pop = W.coreProvs[P].reduce((t, p) => t + (S.prov.o[p] === P ? S.prov.pop[p] : 0), 0) || 1; const ps = migPush(G, P);
    let h = `<div class="kick">Borders and migration</div><h2 class="ttl">${esc(POLICY[m.pol].split(' (')[0])} borders</h2>`;
    h += `<div class="sec"><div class="row"><span>Arriving</span><b>${fmtP(m.inW * 52)} a year</b></div><div class="row"><span>of whom irregular</span><span>${fmtP((m.irrIn || 0) * 52)} a year</span></div><div class="row"><span>Living here without status</span><span>${fmtP(m.irr)}</span></div>`;
    h += `<div class="row"><span>Integration</span><span>${Math.round(m.integ * 100)}%</span></div><div class="row"><span>Society's mood about the change</span><b style="color:${m.mood > 1.5 ? 'var(--red)' : m.mood > 0.4 ? 'var(--amber)' : 'var(--green)'}">${m.mood > 1.5 ? 'Angry' : m.mood > 0.4 ? 'Uneasy' : 'Calm'}</b></div>`;
    h += `<div class="row"><span>Foreign-born</span><span>${fmtP(m.nat + m.res + m.irr)}: ${fmtP(m.nat)} citizens, ${fmtP(m.res)} residents, ${fmtP(m.irr)} undocumented</span></div>${m.gen2 > 1000 ? `<div class="row"><span>Born here, still foreigners</span><span>${fmtP(m.gen2)}</span></div>` : ''}${m.removed > 0 ? `<div class="row"><span>Removed so far</span><span>${fmtP(m.removed)}</span></div>` : ''}`;
    h += `<div class="row"><span>Leaving</span><span>${fmtP(m.outW * 52)} a year${m.skOut ? `, ${fmtP(m.skOut * 52)} of them skilled` : ''}</span></div><div class="row"><span>Diaspora abroad</span><span>${fmtP(m.dia)} · send home $${m.remIn.toFixed(1)}B a year</span></div>`;
    if (ps.why.length) h += `<p class="note">People leave because of ${esc(ps.why.join(', '))}.</p>`;
    h += `</div><div class="sec"><h3>Policy</h3>`;
    h += `<div class="row"><span>Immigration</span><span>${Object.entries(POLICY).map(([k, l]) => `<button class="mini${m.pol === k ? ' btn-blue' : ''}" data-act="mpol" data-k="pol" data-v="${k}" title="${esc(l)}">${esc(l.split(' (')[0])}</button>`).join('')}</span></div>`;
    h += `<div class="row"><span>Asylum</span><span>${Object.entries(ASYLUM).map(([k, l]) => `<button class="mini${m.asy === k ? ' btn-blue' : ''}" data-act="mpol" data-k="asy" data-v="${k}">${esc(l)}</button>`).join('')}</span></div>`;
    h += `<div class="row"><span>Citizenship by birth</span><span class="wrapbtns">${Object.entries(CITIZEN).map(([k, l]) => `<button class="mini${m.cit === k ? ' btn-blue' : ''}" data-act="mpol" data-k="cit" data-v="${k}" ${m.citPending ? 'disabled' : ''}>${esc(l)}</button>`).join('')}</span></div>${m.citPending ? `<p class="note">Before the courts: ${esc(CITIZEN[m.citPending.to])}, ruling in about ${Math.max(1, Math.round((m.citPending.t - S.t) / 24))} days.</p>` : ''}`;
    const SHORT = { none: 'None', amnesty: 'Amnesty', deport: 'Deport undocumented', residents: 'Remove non-citizen residents', firstgen: 'Strip foreign-born citizens' };
    h += `<div class="row"><span>Programme</span><span class="wrapbtns">${Object.entries(PROGRAMS).map(([k, l]) => `<button class="mini${(k === 'amnesty' ? m.amnestyT > S.t : m.prog === k) ? (k === 'residents' || k === 'firstgen' ? ' btn-red' : ' btn-blue') : ''}" data-act="mpol" data-k="prog" data-v="${k}" title="${esc(l)}">${esc(SHORT[k])}</button>`).join('')}</span></div>`;
    if (c) h += `<div class="row"><span>Border security</span><span class="step"><button data-act="mborder" data-d="-1" ${c.border > 0 ? '' : 'disabled'} aria-label="Less">−</button><b>${['Light', 'Normal', 'Tight'][c.border]}</b><button data-act="mborder" data-d="1" ${c.border < 2 ? '' : 'disabled'} aria-label="More">+</button></span></div>`;
    h += `<div class="row"><span>Refugee resettlement</span><span class="step"><button data-act="mquota" data-d="-25000" ${m.quota > 0 ? '' : 'disabled'} aria-label="Fewer">−</button><b>${fmtP(m.quota)} a year</b><button data-act="mquota" data-d="25000" aria-label="More">+</button></span></div>`;
    h += `<p class="note">Open borders bring workers and growth; managed ones integrate best; closed ones push people to cross irregularly. Business likes immigration; the regions and labour sour when it comes faster than they can absorb. Asylum rules decide how many people fleeing wars next door you take in. Amnesty gives status to those already here; deportations cost about $15,000 a removal and anger business and your partners. Most of the world gives citizenship by descent or residence, not by birth, so changing it barely registers abroad; at home it splits the blocs, and where it is in the constitution the courts decide. Removing legal residents, let alone citizens, hurts the economy and research and draws condemnation.</p></div>`;
    // the diplomacy of migration
    const mine = ROUTES.filter(r => r.to[W.codes[P]] && r.via.length);
    const transits = [...new Set(mine.flatMap(r => r.via))].map(x => W.cidx[x]).filter(t => t != null && t !== P && S.nations[t]?.alive);
    const hosts = Object.keys(S.ref || {}).map(Number).filter(hh => hh !== P && Object.values(S.ref[hh]).reduce((t, x) => t + x, 0) > 50000);
    const through = ROUTES.filter(r => r.via.includes(W.codes[P]) || r.from.includes(W.codes[P])); const targets = [...new Set(through.flatMap(r => Object.keys(r.to)))].map(x => W.cidx[x]).filter(t => t != null && t !== P && S.nations[t]?.alive);
    if (transits.length || hosts.length || targets.length) {
      h += `<div class="sec"><h3>Migration diplomacy</h3>`;
      for (const t of transits) { const why = holdProblem(G, P, t); h += `<div class="urow"><span></span><div><b>${esc(nm(G, t))}</b><div class="note">Transit country on the way to you${K.nat[t].deal[P] > S.t ? ' · <b>holding migrants for you</b>' : ''}</div></div><button class="mini" data-act="mdeal" data-n="${t}" ${why ? `disabled title="${esc(why)}"` : ''}>Pay to hold them back ($${dealCost(G, P, t)}B/yr)</button></div>`; }
      for (const hh of hosts.slice(0, 5)) h += `<div class="urow"><span></span><div><b>${esc(nm(G, hh))}</b><div class="note">Shelters ${fmtP(Object.values(S.ref[hh]).reduce((t, x) => t + x, 0))} refugees</div></div><button class="mini" data-act="mtake" data-n="${hh}">Resettle 50,000</button></div>`;
      for (const t of targets.slice(0, 6)) { const why = openProblem(G, P, t); h += `<div class="urow"><span></span><div><b>${esc(nm(G, t))}</b><div class="note">Migrants pass through you toward them</div></div><button class="mini btn-red" data-act="mopen" data-n="${t}" ${why ? `disabled title="${esc(why)}"` : ''}>${K.nat[P].opened[t] > S.t ? 'Border open toward them' : 'Wave migrants toward them'}</button></div>`; }
      h += `</div>`;
    }
    return h;
  }
  // Crime and drugs: the state of things at home, the drug market and where it comes from, policies, and action abroad
  crimeHTML() {
    const G = this.G, S = G.S, W = G.W, P = this.P; const K = S.crime; if (!K) return '<p class="note">No crime data.</p>'; const c = K.nat[P];
    const step = (k, labels) => `<span class="step"><button data-act="cpol" data-k="${k}" data-d="-1" ${c[k] > 0 ? '' : 'disabled'} aria-label="Less">−</button><b>${labels[c[k]]}</b><button data-act="cpol" data-k="${k}" data-d="1" ${c[k] < 2 ? '' : 'disabled'} aria-label="More">+</button></span>`;
    let h = `<div class="kick">Crime and drugs</div><h2 class="ttl">Organised crime ${Math.round(c.str)}<small class="note"> / 100</small></h2>`;
    const hot = hotspots(G, P).slice(0, 3).map(x => W.provinces[x.p].n).join(', ');
    h += `<div class="sec"><div class="row"><span>Homicides</span><b>${c.hom} per 100,000 a year</b></div><div class="row"><span>Overdose deaths</span><b>${c.od.toLocaleString()} a year (${od100k(G, P).toFixed(1)} per 100,000)</b></div>`;
    h += `<div class="row"><span>Drug market</span><span>$${(c.deliv || 0).toFixed(1)}B a year reaches your streets</span></div><div class="row"><span>Trafficking money here</span><span>$${c.rev.toFixed(1)}B a year</span></div>`;
    h += `<div class="row"><span>Corruption</span><span>${Math.round(c.corr * 100)}% of officials compromised (−${Math.round(c.corr * 8)}% tax)</span></div><div class="row"><span>Prisoners</span><span>${c.prison} per 100,000</span></div><div class="row"><span>Cost of police, borders, treatment, prisons</span><span>$${(c.cost || 0).toFixed(2)}B a day</span></div><p class="note">Crime concentrates in ${esc(hot)}. Switch to the Crime map mode to see the drug routes.</p></div>`;
    // where your drugs come from
    const mine = CORRIDORS.filter(k => k.to.includes(W.codes[P]) && K.flow[k.id]);
    if (mine.length) { h += `<div class="sec"><h3>Where the drugs come from</h3>`; for (const k of mine) { const f = K.flow[k.id]; h += `<div class="row"><span>${esc(k.name)}</span><span>${Math.round(f.seized * 100)}% seized on the way</span></div>`; } h += `</div>`; }
    const through = CORRIDORS.filter(k => (k.src[W.codes[P]] || k.via.includes(W.codes[P])) && K.flow[k.id]);
    if (through.length) { h += `<div class="sec"><h3>Trafficking through your country</h3>`; for (const k of through) h += `<div class="row"><span>${esc(k.name)}</span><span>$${K.flow[k.id].delivered.toFixed(0)}B a year reaches buyers</span></div>`; h += `</div>`; }
    // policies
    h += `<div class="sec"><h3>Policies</h3>`;
    h += `<div class="row"><span>Police</span>${step('police', ['Cut', 'Normal', 'Expanded'])}</div><div class="row"><span>Border security</span>${step('border', ['Light', 'Normal', 'Tight'])}</div><div class="row"><span>Addiction treatment</span>${step('treat', ['Minimal', 'Normal', 'Expanded'])}</div>`;
    h += `<div class="row"><span>Anti-money-laundering</span><button class="mini${c.aml ? ' btn-blue' : ''}" data-act="cpol" data-k="aml">${c.aml ? 'Banks tracked' : 'Off'}</button></div>`;
    h += `<div class="row"><span>Drug law</span><span>${Object.entries(DRUGLAW).map(([k, l]) => `<button class="mini${c.law === k ? ' btn-blue' : ''}" data-act="cpol" data-k="law" data-v="${k}" title="${esc(l)}">${esc(l.split(' ')[0])}</button>`).join('')}</span></div>`;
    h += `<div class="row"><span>Gun law</span><span>${Object.entries(GUN).map(([k, l]) => `<button class="mini${c.gun === k ? ' btn-blue' : ''}" data-act="cpol" data-k="gun" data-v="${k}">${esc(l)}</button>`).join('')}</span></div>`;
    h += `<p class="note">Police and border security seize more and push crime down, at a cost. Treatment and decriminalisation save lives; a legal market takes trade from the cartels; each angers someone. ${W.codes[P] === 'USA' ? 'Loose American gun laws arm the cartels from Mexico to Colombia.' : ''}</p></div>`;
    // abroad: the cartel states that feed your market or border you
    const feeders = new Set(); for (const k of mine) for (const x of [...Object.keys(k.src), ...k.via]) { const j = W.cidx[x]; if (j != null && j !== P && S.nations[j]?.alive) feeders.add(j); }
    for (const j of K.nat.map((x, j) => j).filter(j => j !== P && S.nations[j]?.alive && K.nat[j].str >= 40)) if (W.coreProvs[P].some(p => W.provinces[p].nb.some(q => S.prov.o[q] === j))) feeders.add(j);
    if (feeders.size) {
      h += `<div class="sec"><h3>Action abroad</h3><p class="note">Joint operations need their consent. Strikes need the cartels designated as terrorists first; without consent they are a sovereignty crisis.</p>`;
      for (const j of [...feeders].sort((a, b) => K.nat[b].str - K.nat[a].str).slice(0, 8)) {
        const x = K.nat[j]; const jp = jointProblem(G, P, j), ep = extraditionProblem(G, P, j), sp = strikeLabsProblem(G, P, j); const des = c.desig.includes(j);
        h += `<div class="agency"><div class="row"><span><b>${esc(nm(G, j))}</b></span><span>crime ${Math.round(x.str)} · ${x.hom} homicides/100k${x.joint[P] > S.t ? ' · <b>joint ops</b>' : ''}</span></div><div class="actions">`;
        h += `<button class="mini" data-act="cjoint" data-n="${j}" ${jp ? `disabled title="${esc(jp)}"` : ''}>Joint operations ($2B)</button><button class="mini" data-act="cextr" data-n="${j}" ${ep ? `disabled title="${esc(ep)}"` : ''}>${c.extr.includes(j) ? 'Extradition agreed' : 'Extradition treaty'}</button>`;
        h += `<button class="mini" data-act="cdesig" data-n="${j}" ${des ? 'disabled' : ''}>${des ? 'Designated terrorists' : 'Designate as terrorists'}</button><button class="mini${des ? ' btn-red' : ''}" data-act="cstrike" data-n="${j}" ${sp ? `disabled title="${esc(sp)}"` : ''}>Strike their labs ($3B)</button></div></div>`;
      }
      h += `</div>`;
    }
    return h;
  }
  // Government: regime, legitimacy and the blocs, the cabinet, the agencies, standing orders
  govHTML() {
    const G = this.G, S = G.S, P = this.P; const g = govOf(G, P); if (!g) return '<p class="note">No government data.</p>';
    const R = REGIMES[g.regime]; const W8 = INFLUENCE[g.regime]; const cr = coupRisk(G, P);
    const bar = (v, col) => `<div class="hp"><i style="width:${Math.round(v)}%;background:${col || (v >= 55 ? 'var(--green)' : v >= 40 ? 'var(--amber)' : 'var(--red)')}"></i></div>`;
    let h = `<div class="kick">Government</div><h2 class="ttl">${esc(R.name)}</h2><p class="note">${esc(R.desc)}</p>`;
    h += `<div class="sec"><div class="row"><span>Public approval</span><b>${g.approval}%</b></div>${bar(g.approval)}<div class="row"><span title="How far the blocs that matter accept your right to rule">Legitimacy</span><b>${g.legit}</b></div>${bar(g.legit)}${cr > 0.005 ? `<div class="row"><span>Coup risk this week</span><b style="color:${cr > 0.03 ? 'var(--red)' : 'var(--amber)'}">${(cr * 100).toFixed(1)}%</b></div>` : ''}</div>`;
    h+=`<div class="sec"><h3>Constitution &amp; oversight</h3><div class="row"><span>Public ${Math.round(g.approval)}% · Military ${Math.round(g.blocs.military)}%</span><button class="mini" data-act="lawmaking">Laws and society</button></div><p class="note">${integrity(G)?'Draft amendments and investigate documented influence in the fictional scenario.':'Open the law book to enable the optional influence scenario and write bills.'}</p></div>`;
    h += `<div class="sec"><h3>Power blocs</h3><p class="note">Approval of the government. Influence (the weight in legitimacy) depends on the regime.</p>`;
    for (const k of Object.keys(BLOCS).sort((a, b) => W8[b] - W8[a])) {
      const v = g.blocs[k]; const busy = g.placated?.[k] > S.t;
      h += `<div class="bloc"><div class="row"><span><b>${esc(BLOCS[k].name)}</b> <small class="note">influence ${Math.round(W8[k] * 100)}%</small></span><span>${Math.round(v)}</span></div>${bar(v)}<button class="mini" data-act="gplac" data-k="${k}" ${busy ? 'disabled' : ''} title="${esc(PLACATE[k])}">${busy ? 'Placated recently' : esc(PLACATE[k])}</button></div>`;
    }
    h += `</div><div class="sec"><h3>Cabinet</h3>`;
    for (const r of Object.keys(ROLES)) {
      const m = g.cabinet[r];
      h += `<div class="minister"><div class="row"><span><small class="note">${esc(ROLES[r].name)}</small><br>${m ? `<b>${esc(m.name)}</b> <small class="pill">${esc(OUTLOOKS[m.out])}</small>` : '<b style="color:var(--red)">Vacant</b>'}</span><span>${m ? `<small class="note">Competence</small> ${Math.round(m.comp * 100)} · <small class="note">Loyalty</small> <b style="color:${m.loy < 30 ? 'var(--red)' : m.loy < 50 ? 'var(--amber)' : 'inherit'}">${m.loy}</b>` : ''}</span></div>
        <div class="actions"><button class="mini" data-act="gcand" data-r="${r}">${m ? 'Replace…' : 'Appoint…'}</button>${m ? `<button class="mini" data-act="gdismiss" data-r="${r}">Dismiss</button>` : ''}</div>`;
      if (this._gc === r) { h += '<div class="cands">'; candidates(G, P, r).forEach((c, k) => { h += `<div class="urow"><span></span><div><b>${esc(c.name)}</b> <small class="pill">${esc(OUTLOOKS[c.out])}</small><div class="note">Competence ${Math.round(c.comp * 100)} · loyalty ${c.loy}</div></div><button class="mini btn-blue" data-act="gappoint" data-r="${r}" data-k="${k}">Appoint ($0.5B)</button></div>`; }); h += '</div>'; }
      h += '</div>';
    }
    h += `<p class="note">Doves and reformers may resign when you go to war; hawks and hardliners when you make peace. Disloyal ministers leak.</p></div>`;
    h += `<div class="sec"><h3>Security agencies</h3><p class="note">Funding costs about 0.5% of output per level per agency (now $${agencyCost(G, P).toFixed(2)}B a day). Underfunded, distrusted agencies grow rogue cells that act without orders.</p>`;
    for (const [k, a] of Object.entries(g.agencies)) {
      h += `<div class="agency"><div class="row"><span><b>${esc(AGENCIES[k].name)}</b><br><small class="note">${esc(AGENCIES[k].does)}</small></span><span class="step"><button data-act="gfund" data-k="${k}" data-d="-1" ${a.fund > 0 ? '' : 'disabled'} aria-label="Less funding">−</button><b title="Funding level">${['Cut', 'Normal', 'Expanded'][a.fund]}</b><button data-act="gfund" data-k="${k}" data-d="1" ${a.fund < 2 ? '' : 'disabled'} aria-label="More funding">+</button></span></div>
        <div class="row"><span>Loyalty ${a.loy} · Competence ${Math.round(a.comp * 100)}</span><span style="color:${a.rogue > 0.2 ? 'var(--red)' : a.rogue > 0.08 ? 'var(--amber)' : 'inherit'}">Rogue ${Math.round(a.rogue * 100)}%</span></div>
        <div class="actions"><button class="mini" data-act="gpurge" data-k="${k}" ${a.purged > S.t ? 'disabled' : ''}>Purge</button><button class="mini" data-act="gover" data-k="${k}" ${a.oversight > S.t ? 'disabled' : ''}>${a.oversight > S.t ? 'Oversight under way' : 'Reform oversight ($1B)'}</button></div></div>`;
    }
    h += `</div><div class="sec"><h3>Standing orders</h3><p class="note">What your ministers do without asking, including while you're away.</p>`;
    h += `<label class="chk"><input type="checkbox" data-act="gorder" data-k="defend" ${g.orders.defend ? 'checked' : ''}> Defence moves idle armies toward threatened borders each week</label><br>`;
    h += `<label class="chk"><input type="checkbox" data-act="gorder" data-k="solvent" ${g.orders.solvent ? 'checked' : ''}> Finance cuts research and development before the treasury runs dry</label></div>`;
    const op = reformProblem(G, P, 'open'), cl = reformProblem(G, P, 'close');
    if(!integrity(G)) h += `<div class="sec"><h3>Change the system</h3><p class="note">A crisis either way: stability −15 and the blocs reshuffle. Opening up pleases the young, the media and business and angers the security services. Closing down does the reverse.</p><div class="actions"><button data-act="greform" data-d="open" ${op ? `disabled title="${esc(op)}"` : ''}>Open up</button><button data-act="greform" data-d="close" ${cl ? `disabled title="${esc(cl)}"` : ''}>Tighten control</button></div></div>`;
    return h;
  }
  // research by category, laid out the way Call of War does it: a row of category tabs, and inside each a grid
  // of cards in columns by tier (how deep the tech sits in the tree), cheapest and earliest on the left
  researchCatHTML() {
    const n = this.me; const cat = this._rcat || 'infantry';
    const tabs = RCATS.map(([k, name]) => { const ids = rcatIds(k); const done = ids.filter(id => hasT(n, id)).length; const ready = ids.some(id => !hasT(n, id) && TECH_BY_ID[id].req.every(r => hasT(n, r)) && n.rp >= techCost(this.G, this.P, id));
      return `<button class="rtab${k === cat ? ' on' : ''}" data-act="rcat" data-k="${k}"><b>${esc(name)}</b><small>${done}/${ids.length}${ready ? ' <i class="dot"></i>' : ''}</small></button>`; }).join('');
    const ids = rcatIds(cat); const cols = new Map(); for (const id of ids) { const d = techDepth(id); cols.has(d) ? cols.get(d).push(id) : cols.set(d, [id]); }
    const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
    let grid = ''; [...cols.keys()].sort((a, b) => a - b).forEach((d, ci) => {
      grid += `<div class="rcol"><div class="rtier">Tier ${ROMAN[ci] || ci + 1}</div>`;
      for (const id of cols.get(d).sort((a, b) => TECH_BY_ID[a].cost - TECH_BY_ID[b].cost)) {
        const t = TECH_BY_ID[id]; const own = hasT(n, id); const ok = t.req.every(r => hasT(n, r)); const cost = techCost(this.G, this.P, id); const can = !own && ok && n.rp >= cost;
        const need = !own && !ok ? t.req.filter(r => !hasT(n, r)).map(r => TECH_BY_ID[r].name).join(', ') : '';
        grid += `<div class="rcard ${own ? 'own' : can ? 'buy' : ok ? 'ok' : 'lock'}"><b>${esc(t.name)}</b><small>${esc(t.eff)}</small>${need ? `<small class="need">Needs ${esc(need)}</small>` : ''}${own ? '<span class="rdone">✓ Researched</span>' : `<button data-act="tech" data-id="${id}" ${can ? 'class="btn-blue"' : 'disabled'}>${cost} RP${knownBy(this.G, this.P, id) ? ' · partners know it' : ''}</button>`}</div>`;
      }
      grid += `</div>`;
    });
    return `<div class="rtabs">${tabs}</div><div class="rgrid">${grid}</div>`;
  }
  // zoomable graph of the whole tree: one band per branch, columns by depth, lines to prerequisites
  techTreeHTML() {
    const n = this.me; const L = techLayout(); const v = this._tt ||= { x: 10, y: 10, k: innerWidth>1100 ? 1 : 0.7 };
    let edges = '', nodes = '', labels = '';
    for (const t of TECHS) { const a = L.pos[t.id]; for (const r of t.req) { const b = L.pos[r]; if (!b) continue; const own = hasT(n, r); edges += `<path d="M${b.x + L.w},${b.y + L.h / 2} C${b.x + L.w + 30},${b.y + L.h / 2} ${a.x - 30},${a.y + L.h / 2} ${a.x},${a.y + L.h / 2}" class="te${own ? ' own' : ''}"/>`; } }
    for (const t of TECHS) {
      const p = L.pos[t.id]; const own = hasT(n, t.id); const ok = t.req.every(r => hasT(n, r)); const cls = own ? 'own' : ok ? (n.rp >= techCost(this.G, this.P, t.id) ? 'buy' : 'ok') : 'lock';
      nodes += `<g class="tn ${cls}" ${!own && ok ? `data-act="tech" data-id="${t.id}"` : ''} transform="translate(${p.x},${p.y})"><title>${esc(t.name)}: ${esc(t.eff)}${own ? ' (researched)' : ` · ${t.cost} RP${!ok ? ' · needs ' + t.req.filter(r => !hasT(n, r)).map(r => TECH_BY_ID[r].name).join(', ') : ''}`}</title><rect width="${L.w}" height="${L.h}" rx="6"/><text x="8" y="16">${esc(t.name.length > 26 ? t.name.slice(0, 25) + '…' : t.name)}</text><text x="8" y="30" class="tc">${own ? '✓ researched' : techCost(this.G, this.P, t.id) + ' RP' + (knownBy(this.G, this.P, t.id) ? ' · partners know it' : '')}</text></g>`;
    }
    for (const [br, y] of Object.entries(L.bands)) labels += `<text x="-12" y="${y + 18}" class="tb" text-anchor="end">${esc(br)}</text><line x1="-150" x2="${L.W}" y1="${y - 8}" y2="${y - 8}" class="tl"/>`;
    return `<div id="techtree" class="tt"><svg width="100%" height="100%"><g id="ttg" transform="translate(${v.x},${v.y}) scale(${v.k})"><g transform="translate(160,0)">${labels}${edges}${nodes}</g></g></svg><div class="ttz"><button class="mini" data-act="ttz" data-k="1.25">+</button><button class="mini" data-act="ttz" data-k="0.8">−</button></div></div><p class="note">Drag to pan, scroll or use +/− to zoom, tap a tech to research it. Gold outlines mark the ones you can afford now; green ones are done.</p>`;
  }
  diploHTML() { return this.dip != null ? this.nationDetailHTML(this.dip) : this.diploListHTML(); }
  diploListHTML() {
    const { S, W } = this.G; const P = this.P;
    let h = `<div class="kick">Diplomacy</div><h2 class="ttl">Foreign affairs</h2>`;
    h += `<div class="actions"><button class="btn-blue" data-act="consult" ${this.busy ? 'disabled' : ''}>${this.busy ? 'Leaders are deliberating…' : 'Consult world leaders'}</button></div><p class="note">${claudeState() === 'ready' ? `Asks ${aiIsSite() ? 'the AI' : 'Claude'} to play the governments most engaged with you right now. Each may message you, make offers, protest, sanction, or act.` : 'No AI model in this view: leaders respond with simple rules.'}</p>`;
    h += this.aiLeadersHTML();
    const offers = S.offers || [], demands = S.demands || [], ults = SEC.ultimatums(this.G);
    if (offers.length || demands.length || ults.length) {
      h += `<div class="sec"><h3>Inbox</h3>`;
      for (const u of ults) h += `<div class="offer"><b style="color:var(--red)">Ultimatum: ${esc(nm(this.G, u.from))}</b> demands $${fmtB(u.amt)} · ${this.realLeft(u.due)} to answer<div class="actions"><button data-act="ultOpen" data-id="${u.id}">Decide</button></div></div>`;
      for (const o of offers) h += offerDeal(o) ? this.dispatchHTML(o,true) : `<div class="offer"><b>${esc(nm(this.G, o.from))}</b> proposes a ${esc(PROPOSAL_LABEL[o.type] || SW.OFFER_LABEL[o.type] || o.type)}.${o.sid != null ? ' ' + esc(o.text) : ''}<div class="actions"><button class="btn-green" data-act="offerYes" data-id="${o.id}">Accept</button><button data-act="offerNo" data-id="${o.id}">Decline</button><button data-act="nat" data-n="${o.from}">Open</button></div></div>`;
      demands.forEach((d, k) => { h += `<div class="offer"><b>${esc(nm(this.G, d.from))}</b> demands $${fmtB(d.amt)}.<div class="actions"><button data-act="payDemand" data-k="${k}">Pay</button><button class="btn-red" data-act="refuseDemand" data-k="${k}">Refuse</button></div></div>`; });
      h += `</div>`;
    }
    const unread = S.unread || {};
    const nb = new Set(neighborsOf(this.G, P)); const enemies = new Set(enemiesOf(this.G, P));
    const score = i => (enemies.has(i) ? 1e6 : 0) + (unread[W.codes[i]] ? 5e5 : 0) + (nb.has(i) ? 1e5 : 0) + (allied(this.G, i, P) ? 5e4 : 0) + nationStrength(this.G, i);
    const q = (this._dq || '').toLowerCase();
    const list = W.codes.map((c, i) => i).filter(i => i !== P && S.nations[i].alive && (!q || nm(this.G, i).toLowerCase().includes(q))).sort((a, b) => score(b) - score(a)).slice(0, q ? 60 : 40);
    h += `<div class="sec"><h3>Nations</h3><input type="search" placeholder="Search nations" value="${esc(this._dq || '')}" data-in="dq" aria-label="Search nations">`;
    for (const i of list) {
      const o = op(this.G, i, P); const tag = enemies.has(i) ? '<span class="pill war">War</span>' : allied(this.G, i, P) ? '<span class="pill ally">Ally</span>' : nb.has(i) ? '<span class="pill">Neighbor</span>' : '';
      h += `<div class="nl" data-act="nat" data-n="${i}"><i style="background:${this.map.colors[i]}"></i><span>${esc(nm(this.G, i))} ${tag} ${unread[W.codes[i]] ? `<span class="pill war">${unread[W.codes[i]]} new</span>` : ''}</span><span class="opbar" title="Opinion of you: ${o}"><i style="left:${o < 0 ? 50 + o / 2 : 50}%;width:${Math.abs(o) / 2}%;background:${o < 0 ? 'var(--red)' : 'var(--green)'}"></i></span></div>`;
    }
    return h + `</div>`;
  }
  dispatchHTML(o,inbox=false) {
    const why=offerBlock(this.G,o);
    return `<div class="offer"><b>${esc(nm(this.G,o.from))} · ${o.type==='shipment'?'Shipment':esc(PROPOSAL_LABEL[o.type]||o.type)}</b>
      <p>${esc(o.text)}</p>
      ${o.expires ? '<small>Valid for '+Math.max(0,o.expires-this.G.S.t)+' game hours</small>':''}
      ${why?'<p class="note">'+esc(why)+'</p>':''}
      <div class="actions"><button class="btn-green" data-act="offerYes" data-id="${o.id}" ${why||this.busy?'disabled':''}>Accept</button>
      <button data-act="counterDispatch" data-id="${o.id}" ${this.busy?'disabled':''}>Counter</button>
      <button data-act="offerNo" data-id="${o.id}">Decline</button>
      ${inbox?'<button data-act="nat" data-n="'+o.from+'">Open</button>':''}</div></div>`;
  }
  nationDetailHTML(i) {
    const { S, W } = this.G; const P = this.P; const n = S.nations[i]; const d = S.lastDaily?.[i] || {}; const war = atWar(this.G, i, P);
    let h = `<button data-act="back" style="min-height:30px;padding:2px 10px">← All nations</button><div class="kick" style="margin-top:8px">${esc(W.countries[W.codes[i]].sub || W.countries[W.codes[i]].cont)}</div><h2 class="ttl">${esc(nm(this.G, i))}</h2><div>${this.relPill(i)} ${n.warheads ? `<span class="pill">Nuclear power</span>` : ''}</div>`;
    const me = S.lastDaily?.[P] || {};
    if (i !== P) {
      h+='<button class="btn-blue" data-act="summit">Call leader</button>';
      h+=this.intelHTML(i)+this.thinkingHTML(i);
    }
    h += `<div class="sec cmp"><span></span><b>Them</b><b>You</b><span>GDP</span><span>$${fmtB((d.gdp || 0) / 1000)}</span><span>$${fmtB((me.gdp || 0) / 1000)}</span><span>Military</span><span>${spyLevel(this.G, P, i) >= 40 || allied(this.G, i, P) ? Math.round(nationStrength(this.G, i)) : '~' + Math.round(nationStrength(this.G, i) / 100) * 100}</span><span>${Math.round(nationStrength(this.G, P))}</span><span>Warheads</span><span>${knowsArsenal(this.G, P, i) ? n.warheads : '?'}</span><span>${this.me.warheads}</span><span>Stability</span><span>${Math.round(n.stab)}%</span><span>${Math.round(this.me.stab)}%</span></div>`;
    { const m = masterOf(this.G, i), pp = puppetsOf(this.G, i), rp = reparationsOf(this.G, i); if (m != null || pp.length || rp.length) h += `<div class="sec"><h3>Peace terms in force</h3>${m != null ? `<div class="row"><span>Puppet of</span><span>${esc(nm(this.G, m))}</span></div>` : ''}${pp.length ? `<div class="row"><span>Puppets</span><span>${pp.map(x => esc(nm(this.G, x))).join(', ')}</span></div>` : ''}${rp.map(r => `<div class="row"><span>Reparations ${r.from === i ? 'to' : 'from'} ${esc(nm(this.G, r.from === i ? r.to : r.from))}</span><span>${Math.round(r.share * 100)}% of income until ${esc(fmtDate(r.until))}</span></div>`).join('')}</div>`; }
    if (n.lead) { const L = LEADERS[n.lead.type]; h += `<div class="sec"><h3>Leadership</h3><div class="row"><span>Outlook</span><span><b>${esc(L.name)}</b></span></div><p class="note">${esc(L.desc[0].toUpperCase() + L.desc.slice(1))}.${n.lead.since ? ` In power since ${esc(fmtDate(n.lead.since))}.` : ''} ${isDemocracy(this.G, i) && n.lead.elect != null ? `Next election ${esc(fmtDate(n.lead.elect))}.` : 'No free elections.'}</p></div>`; }
    const tr = treatiesOf(this.G, i).filter(t => t.a === P || t.b === P);
    h += `<div class="sec"><h3>With you</h3><div class="row"><span>Their opinion of you</span><span>${op(this.G, i, P)}</span></div>${tr.map(t => `<div class="row"><span>${TREATY_NAME[t.type]}</span><span><button data-act="cancelT" data-t="${t.type}" style="min-height:26px;padding:1px 8px;font-size:12px">Cancel</button></span></div>`).join('')}`;
    const allies = treatiesOf(this.G, i).filter(t => t.type === 'alliance').map(t => nm(this.G, t.a === i ? t.b : t.a));
    if (allies.length) h += `<p class="note">Allied with: ${esc(allies.slice(0, 12).join(', '))}${allies.length > 12 ? '…' : ''}</p>`;
    const theirWars = enemiesOf(this.G, i).map(j => nm(this.G, j)); if (theirWars.length) h += `<p class="note">At war with: ${esc(theirWars.join(', '))}</p>`;
    h += `</div><div class="sec"><h3>Propose</h3><div class="actions">`;
    for (const t of (war ? ['peace'] : ['nap', 'trade', 'access', 'alliance'])) h += `<button data-act="propose" data-t="${t}" ${(!war && hasTreaty(this.G, i, P, t)) || this.busy ? 'disabled' : ''}>${PROPOSAL_LABEL[t]}</button>`;
    h += `<button class="btn-blue" data-act="deal" ${this.busy ? 'disabled' : ''}>Negotiate a deal…</button>`;
    h += `</div></div><div class="sec"><h3>Message <span class="ai-tag">${claudeState() === 'ready' ? (aiIsSite() ? 'Replies by the AI' : 'Replies by Claude') : 'Rule-based replies'}</span></h3><div class="thread">`;
    for (const m of (S.msgs[W.codes[i]] || [])) h += `<div class="msg ${m.who}">${esc(m.text)}<time>${esc(fmtDate(m.t))}</time></div>`;
    if (this.busy) h += `<div class="msg them">…</div>`;
    h += '</div>'+ (S.offers||[]).filter(o=>o.from===i && offerDeal(o)).map(o=>this.dispatchHTML(o)).join('');
    h += `<div class="actions">${['What do you need?','Buy 20 oil','Sell 10 steel'].map(t=>`<button class="mini" data-act="draftDispatch" data-text="${t}">${t}</button>`).join('')}</div><textarea id="msgBox" placeholder="Write to the government of ${esc(nm(this.G, i))}. Offer, warn, negotiate…" aria-label="Message">${esc(this._draft || '')}</textarea><div class="actions"><button class="btn-blue" data-act="send" ${this.busy ? 'disabled' : ''}>Send</button></div></div>`;
    { const lv = spyLevel(this.G, P, i); const fp = fundProblem(this.G, P, i);
      h += `<div class="sec"><h3>Intelligence</h3><div class="row"><span>Our network in ${esc(nm(this.G, i))}</span><span>${Math.round(lv)} / 100</span></div><div class="hp" style="margin:4px 0"><i style="width:${lv}%;background:var(--blue,#2f6fd6)"></i></div>`;
      h += `<p class="note">Their counterintelligence: ${Math.round(ciLevel(this.G, i) * 100)}%. At 30 you know their arsenal; at 40 you see all their armies.${knowsArsenal(this.G, P, i) && i !== P ? ` Arsenal: ${n.warheads} warheads, ${Object.entries(n.msl || {}).filter(([, v]) => v).map(([k, v]) => `${v} ${k}`).join(', ') || 'no conventional missiles'}.` : ''}</p>`;
      h += `<div class="actions"><button class="mini" data-act="spyfund" ${fp ? `disabled title="${esc(fp)}"` : ''}>Recruit agents ($0.2B)</button></div>`;
      h += Object.entries(OPS).map(([k, O]) => { const w = spyProblem(this.G, P, i, k); return `<div class="row wrow"><span>${esc(O.name)} <small>${w ? '' : `${Math.round(opChance(this.G, P, i, k) * 100)}% · $${O.cost}B`}</small></span><span><button class="mini" data-act="spyop" data-k="${k}" ${w ? `disabled title="${esc(w)}"` : `title="${esc(O.desc)}"`}>Run</button></span></div>`; }).join('') + `</div>`; }
      { const st = transferable(this.G, i, P); if (st.length) h += `<div class="dadd"><span class="note">Steal:</span><select id="stealTech">${st.map(id => `<option value="${id}">${esc(TECH_BY_ID[id].name)}</option>`).join('')}</select></div>`; }
    { h += `<div class="sec"><h3>Cyber operations</h3><p class="note">Their cyber defense: ${cyDefense(this.G, i).toFixed(1)}. Attacks can be traced back to you; in peacetime that causes outrage.</p>`;
      h += Object.entries(ATTACKS).map(([k, A]) => { const w = attackProblem(this.G, P, i, k); return `<div class="row wrow"><span>${esc(A.name)} <small>${w ? '' : `${Math.round(cyChance(this.G, P, i) * 100)}% · $${A.cost}B`}</small></span><span><button class="mini" data-act="cyb" data-k="${k}" ${w ? `disabled title="${esc(w)}"` : `title="${esc(A.desc)}"`}>Attack</button></span></div>`; }).join('');
      { const w = asatProblem(this.G, P, i); if (this.G.hasT(P, 'asat')) h += `<div class="row wrow"><span>Anti-satellite strike <small>${w ? '' : '$2B · blinds them in orbit for 60 days'}</small></span><span><button class="mini btn-red" data-act="asat" ${w ? `disabled title="${esc(w)}"` : ''}>Strike</button></span></div>`; if (!spaceUp(this.G, i)) h += `<p class="note">Their satellites are down.</p>`; }
      const hit = effectsOn(this.G, i); if (hit.length) h += `<p class="note">Under cyber attack now: ${hit.map(f => esc(ATTACKS[f.k].name.toLowerCase())).join(', ')}.</p>`; h += `</div>`; }
    h += `<div class="sec"><h3>Actions</h3><div class="actions"><button data-act="aid">Send aid…</button>${(S.sanctions || []).some(s => s[0] === P && s[1] === i) ? '' : '<button data-act="sanction">Sanction</button>'}${war ? '' : '<button class="btn-red" data-act="war">Declare war</button>'}<button data-act="focus">Show on map</button></div></div>`;
    return h;
  }
  // world news: what the governments of the world are doing to each other, blocs, and an intelligence briefing
  newsHTML() {
    const { S, W } = this.G; const G = this.G; const f = this._nf || 'all';
    let h = `<div class="kick">World news</div><h2 class="ttl">The world this month</h2>`;
    h += `<div class="actions"><button class="mini" data-act="paper">📰 Today's paper</button></div>`;
    if (this._paperOpen !== false) h += this.paperHTML();
    h += `<div class="sec"><h3>Intelligence briefing <span class="ai-tag">${claudeState() === 'ready' ? (aiIsSite() ? 'Written by the AI' : 'Written by Claude') : 'Top stories'}</span></h3>`;
    if (S.brief) h += `<p class="note">${esc(fmtDate(S.brief.t))}</p>` + S.brief.items.map(x => `<div class="brief"><b>${esc(x.head)}</b>${x.text ? `<p>${esc(x.text)}</p>` : ''}</div>`).join('');
    h += `<div class="actions"><button class="btn-blue" data-act="brief" ${this.busy ? 'disabled' : ''}>${this.busy ? 'Briefing…' : S.brief ? 'New briefing' : 'Brief me'}</button></div></div>`;
    { const E = activeEvents(G); const items = []; if (E.pan) items.push(`<b>Pandemic</b>: ${esc(E.pan.name)}, in ${E.pan.hit.length} countries${E.pan.hit.includes(this.P) ? ' <b style="color:var(--red)">including yours</b>' : ''}. A vaccine is expected around ${esc(fmtDate(E.pan.vac))}.`); if (finCrisis(G)) items.push(`<b>Global financial crisis</b> until about ${esc(fmtDate(E.fin.until))}: incomes are down and borrowing costs up.`); for (const d of (E.dis || []).filter(d => d.until > S.t).slice(-4)) items.push(`${esc({ quake: 'Earthquake', hurricane: 'Hurricane', flood: 'Floods', drought: 'Drought', wildfire: 'Wildfires' }[d.kind])} recovery in ${esc(W.provinces[d.p].n)} (${esc(nm(G, d.i))})`);
      if (items.length) h += `<div class="sec"><h3>World events</h3>${items.map(x => `<p class="note">${x}</p>`).join('')}</div>`; }
    { const ms = chronicles(G); const k = Math.max(0, Math.min(ms.length - 1, this._chi ?? ms.length - 1)); const e = ms[k];
      h += `<div class="sec chron"><div class="mast">The World Chronicle</div>`;
      if (!e) h += `<p class="note">The first monthly review goes to press on the 1st of next month.</p>`;
      else { const v = e.ai || e.rule;
        h += `<div class="chm"><button class="mini" data-act="chi" data-k="${k - 1}" ${k ? '' : 'disabled'}>‹</button><span>${esc(e.month)}${e.ai ? ` · <span class="ai-tag">Written by ${aiIsSite() ? 'the AI' : 'Claude'}</span>` : ''}</span><button class="mini" data-act="chi" data-k="${k + 1}" ${k < ms.length - 1 ? '' : 'disabled'}>›</button></div>`;
        h += `<h4 class="chh">${esc(v.title)}</h4>${v.dek ? `<p class="chd">${esc(v.dek)}</p>` : ''}${v.paras.map(x => `<p class="chp">${esc(x)}</p>`).join('')}`;
        if (!e.ai && claudeState() === 'ready') h += `<div class="actions"><button class="btn-blue" data-act="chronai" data-k="${k}" ${this.busy ? 'disabled' : ''}>${this.busy ? 'Writing…' : 'Have the AI write this review'}</button></div>`; }
      h += `</div>`; }
    { const R = realState(G); const pend = R.pending;
      h += `<div class="sec"><h3>Real-world news <span class="ai-tag">${R.on ? 'On' : 'Off'}</span></h3><p class="note">Real headlines can shape this world. A daily wire brings them in automatically when it is set up and you are signed in, or paste one below. Each one is checked against this world: if it has gone its own way (say, those two countries are not at war here), that part is skipped.</p>`;
      h += `<div class="row"><span>Real-world news</span><span><button class="mini" data-act="rwon">${R.on ? 'Turn off' : 'Turn on'}</button></span></div>`;
      h += `<div class="row"><span>When it involves your nation</span><span><select id="rwmine" aria-label="When real-world news involves your nation"><option value="ask" ${R.mine === 'ask' ? 'selected' : ''}>Ask me first</option><option value="auto" ${R.mine === 'auto' ? 'selected' : ''}>Let it happen</option><option value="never" ${R.mine === 'never' ? 'selected' : ''}>Keep my nation out</option></select></span></div>`;
      if (pend.length) h += `<h4 style="margin-top:8px">Waiting for your decision</h4>` + pend.map(x => `<div class="offer"><b>${esc(x.item.headline)}</b>${x.item.source ? ` <small class="ai-tag">${esc(x.item.source)}</small>` : ''}<p class="note">If you accept: ${esc(realDescribe(G, x.e))}.${realProblem(G, x.e) ? ` (Can't happen now: ${esc(realProblem(G, x.e))}.)` : ''}</p><div class="actions"><button class="mini btn-blue" data-act="rwyes" data-k="${esc(x.id)}">Let it happen</button><button class="mini" data-act="rwno" data-k="${esc(x.id)}">Not in this world</button></div></div>`).join('');
      h += `<h4 style="margin-top:8px">Bring in a headline</h4>`;
      if (claudeState() === 'ready') {
        h += `<textarea id="rwtext" placeholder="Paste a real headline or a paragraph from a news report" aria-label="Real-world news report">${esc(this._rwText || '')}</textarea>`;
        if (this._rwItem) { const it = this._rwItem; h += `<div class="offer"><b>${esc(it.headline)}</b><p class="note">${esc(it.summary)}</p>${it.events.length ? `<ul class="borders">${it.events.map(e => `<li>${esc(realDescribe(G, e))}${realProblem(G, e) ? ` <small class="ai-tag">(skipped here: ${esc(realProblem(G, e))})</small>` : ''}</li>`).join('')}</ul>` : '<p class="note">News only: nothing changes in this world.</p>'}<div class="actions"><button class="mini btn-blue" data-act="rwapply">Bring it into the world</button><button class="mini" data-act="rwdrop">Discard</button></div></div>`; }
        else h += `<div class="actions"><button class="btn-blue" data-act="rwread" ${this.busy ? 'disabled' : ''}>${this.busy ? 'Reading…' : 'Have the AI read it'}</button></div>`;
      } else h += `<p class="note">Turning a headline into game effects needs the AI, which isn't available in this view.</p>`;
      h += `</div>`; }
    h += `<div class="sec"><h3>Blocs</h3>` + (S.blocs || []).map(b => `<div class="row"><span><b>${esc(b.name)}</b> <small>${b.kind === 'trade' ? 'trade bloc' : 'alliance'}${b.against != null ? ` · against ${esc(nm(G, b.against))}` : ''}</small></span><span title="${esc(b.m.map(i => nm(G, i)).join(', '))}">${b.m.length} members · led by ${esc(nm(G, b.lead))}</span></div>`).join('') + `</div>`;
    const kinds = [['all', 'All'], ['war', 'Wars'], ['bloc', 'Blocs'], ['cable', 'Statements'], ['demand', 'Demands'], ['politics', 'Politics'], ['event', 'Events'], ['real', 'Real world'], ['peace', 'Peace']];
    h += `<div class="sec"><div class="actions">${kinds.map(([k, l]) => `<button class="mini${f === k ? ' btn-blue' : ''}" data-act="nf" data-k="${k}">${l}</button>`).join('')}</div>`;
    const list = (S.news || []).filter(n => f === 'all' || n.kind === f).slice(-60).reverse();
    h += list.length ? list.map(n => { const dl = dateline(G, n); return `<div class="news ${n.kind}"><small>${n.kind === 'real' ? '<span class="pill realtag">Real world</span> ' : ''}${esc(fmtDate(n.t))}${n.src ? ` · ${n.url ? `<a href="${esc(n.url)}" target="_blank" rel="noopener">${esc(n.src)}</a>` : esc(n.src)}` : ''}</small><b>${esc(n.head)}</b>${n.text || dl ? `<p>${dl ? `<span class="dl">${esc(dl)} —</span> ` : ''}${esc(n.text || '')}</p>` : ''}${n.quote ? `<q>${esc(n.quote)}</q>` : ''}</div>`; }).join('') : '<p class="note">Nothing yet. Governments act on each other week by week.</p>';
    return h + `</div>`;
  }
  // the United Nations: the Council, votes under way (and your vote), regimes in force, and tabling a resolution
  unHTML() {
    const G = this.G; const { S, W } = G; const P = this.P; const sc = council(G); const res = S.un?.res || [];
    const nat = i => esc(nm(G, i));
    let h = `<div class="kick">United Nations</div><h2 class="ttl">Security Council and General Assembly</h2>`;
    h += `<div class="sec"><h3>Security Council</h3><p class="note">Permanent members (veto): ${P5.map(c => nat(W.cidx[c])).join(', ')}. Elected: ${sc.slice(5).map(nat).join(', ')}.${sc.includes(P) ? ' <b>You sit on the Council.</b>' : ''} A Council resolution needs nine votes and no veto.</p></div>`;
    const voting = res.filter(r => r.status === 'voting');
    h += `<div class="sec"><h3>Votes under way</h3>`;
    if (!voting.length) h += `<p class="note">No votes at the moment.</p>`;
    for (const r of voting) {
      if(r.emergency)h+='<p class="note">Emergency session · Confirmed evidence · '+esc(r.evidence)+'</p>';
      const v = liveTally(G, r); const K = UNK[r.kind]; const mine = K.body === 'GA' || sc.includes(P);
      h += `<div class="opcard"><div class="row"><span><b>${esc(K.name)}</b>: ${nat(r.a)}${r.b != null ? ` / ${nat(r.b)}` : ''}</span><span>${K.body === 'SC' ? 'Council' : 'Assembly'}</span></div><p class="note">Tabled by ${nat(r.by)}${r.why ? ` ${esc(r.why)}` : ''}. Closes ${esc(fmtDate(r.due))}. Projected: ${v.yes.length} for, ${v.no.length} against, ${v.abst.length} abstaining${K.body === 'SC' && v.no.some(i => P5.includes(W.codes[i])) ? ` — <b style="color:var(--red)">veto expected (${v.no.filter(i => P5.includes(W.codes[i])).map(nat).join(', ')})</b>` : ''}.</p>`;
      if (mine) h += `<div class="actions">${[[1, 'Vote for'], [-1, 'Against'], [0, 'Abstain']].map(([x, l]) => `<button class="mini${r.pv === x ? ' btn-blue' : ''}" data-act="unvote" data-id="${r.id}" data-v="${x}">${l}</button>`).join('')}</div>`;
      h += `</div>`;
    }
    h += `</div><div class="sec"><h3>In force</h3>`;
    const live = res.filter(r => r.status === 'passed' && (r.kind === 'sanctions' || r.kind === 'peacekeep') && r.until > S.t);
    h += live.length ? live.map(r => `<div class="row"><span>${r.kind === 'sanctions' ? `Sanctions on ${nat(r.a)}` : `Peacekeepers between ${nat(r.a)} and ${nat(r.b)}`}</span><span>until ${esc(fmtDate(r.until))}</span></div>`).join('') : '<p class="note">No sanctions regimes or peacekeeping missions.</p>';
    const past = res.filter(r => r.status !== 'voting').slice(-8).reverse();
    if (past.length) h += `<h3 style="margin-top:8px">Recent votes</h3>` + past.map(r => `<div class="row"><span>${esc(UNK[r.kind].name)}: ${nat(r.a)}${r.b != null ? ` / ${nat(r.b)}` : ''}</span><span>${r.status === 'vetoed' ? `vetoed by ${nat(r.veto)}` : r.status} ${r.votes ? `(${r.votes.yes}–${r.votes.no})` : ''}</span></div>`).join('');
    // table a resolution
    const f = this._unf ||= { k: 'condemn', a: null, b: null }; const opts = sel => W.codes.map((c, i) => i).filter(i => S.nations[i].alive).sort((x, y) => nm(G, x).localeCompare(nm(G, y))).map(i => `<option value="${i}" ${sel === i ? 'selected' : ''}>${nat(i)}</option>`).join('');
    const why = f.a == null ? 'Choose a target' : unProblem(G, P, f.k, f.a, f.b);
    h += `</div><div class="sec"><h3>Table a resolution</h3><div class="dadd"><select data-in="unk">${Object.entries(UNK).map(([k, K]) => `<option value="${k}" ${f.k === k ? 'selected' : ''}>${esc(K.name)}</option>`).join('')}</select></div><p class="note">${esc(UNK[f.k].desc)}</p>`;
    h += `<div class="dadd"><select data-in="una"><option value="">${UNK[f.k].two ? 'First nation…' : 'Target…'}</option>${opts(f.a)}</select>${UNK[f.k].two ? `<select data-in="unb"><option value="">Second nation…</option>${opts(f.b)}</select>` : ''}</div>`;
    h += `<div class="actions"><button class="btn-blue" data-act="unprop" ${why ? `disabled title="${esc(why)}"` : ''}>Table it</button>${why && f.a != null ? `<span class="note">${esc(why)}</span>` : ''}</div></div>`;
    return h;
  }
  flightPlanner(pick,destination){
    const G=this.G,{S,W}=G,o=this.P;
    const armies=S.armies.filter(a=>a.loc!==destination&&available(G,a));
    const bases=fields(G,o).sort((p,q)=>nm(G,S.prov.o[p]).localeCompare(nm(G,S.prov.o[q])));
    const name=p=>esc(nm(G,S.prov.o[p])+' · '+pn(G,p));
    if(pick&&!available(G,pick)){
      const nearest=bases.filter(p=>S.prov.o[p]===o&&p!==pick.loc)
        .sort((p,q)=>W.dist(pick.loc,p)-W.dist(pick.loc,q))
        .find(p=>findPath(G,pick,p,{noSea:true}));
      const canStage=nearest!=null&&!pick.path.length&&!pick.march&&!G.btl.has(pick.loc)&&pick.loc<W.P;
      this.modal(`<div class="kick">Air transport</div><h2 class="ttl">Reach an air base</h2>
        <p>Flights depart from a secure air base. Select an idle land army there to choose a destination.</p>
        <div class="actions">${canStage?'<button data-m="stage">March to '+name(nearest)+'</button>':''}
        <button data-m="other">Other armies</button><button data-m="no">Cancel</button></div>`,k=>{
        this.closeModal();
        if(k==='stage'&&S.armies.includes(pick)&&runway(G,o,nearest)){
          const r=moveArmy(G,pick,nearest,{noSea:true});
          this.toast(r.ok?'Marching to '+pn(G,nearest)+'. Choose Airlift on arrival.':r.msg,!r.ok);
        }else if(k==='other')this.flightPlanner();
      });
      return;
    }
    if(!armies.length||bases.length<2)return this.toast('Airlift needs an idle land army at an air base and a second secure base at home or abroad. Build an Air Base or obtain military access.',true);
    this.modal(`<div class="kick">Air transport · ${bases.length} bases</div><h2 class="ttl">Airlift troops</h2>
      <p><label>Departing army <select id="liftArmy">${armies.map(a=>'<option value="'+a.id+'" '+(a===pick?'selected':'')+'>#'+a.id+' · '+esc(pn(G,a.loc))+' · '+a.u.length+' units</option>').join('')}</select></label></p>
      <p><label>Destination <select id="liftTo"></select></label></p>
      <p class="note" id="liftQuote"></p><p class="note">Forces cannot fight in transit. If access is withdrawn or the airfield closes, the aircraft will divert.</p>
      <div class="actions"><button class="btn-green" data-m="fly">Fly now</button><button data-m="cancel">Cancel</button></div>`,k=>{
        if(k!=='fly'){this.closeModal();return;}
        const dest=+to.value,r=airlift(G,army(),dest);
        if(!r.ok){quote();return this.toast(r.msg,true);}
        this.closeModal();this.openTab(null);this.close();this.residence?.leave();
        this.map.focus(dest,2.5);this.toast(r.msg);this.refresh();
      });
    const to=$('#liftTo'), army=()=>armies.find(a=>a.id===+$('#liftArmy').value);
    const quote=()=>{
      const p=+to.value,a=army(),q=flightQuote(G,a,p);
      $('#liftQuote').textContent=q.reason||q.km.toLocaleString()+' km · '+q.waves+' waves · '+q.aircraft+' transports · '+q.recovery+' h service after arrival · '+q.hours+' game hours ('+this.realDur(q.hours)+') · '+q.oil+' oil · $'+fmtB(q.money)+
        (S.prov.o[p]!==o?' · $'+fmtB(.0015*a.u.length)+'/day to station abroad':'');
      if(!q.reason){
        const plan=marchPlan(G,[a],p),route=plan.reachable[0];
        const surface=!route?'No surface route':plan.wars.length?'Surface route needs war approval':
          (route.transport?'By sea and land':'Overland')+' · '+Math.ceil(route.days*24)+'h';
        $('#liftQuote').textContent+=' — '+surface+'. '+orderStrength([a])+' on board.';
      }
      $('#modalCard [data-m=fly]').disabled=!!q.reason;
    };
    const choices=()=>{
      to.innerHTML=bases.filter(p=>p!==army().loc).map(p=>'<option value="'+p+'" '+(p===destination?'selected':'')+'>'+name(p)+' · Lv '+runway(G,o,p)+'</option>').join('');
      quote();
    };
    $('#liftArmy').onchange=choices;to.onchange=quote;choices();
  }
  strikeCard(r){
    const G=this.G;
    const result=r.recalled?'Recalled':r.hits===0?'Intercepted':r.shot?'Partial impact':'Impact confirmed';
    const type=MSL[r.kind]?.name||r.kind+' nuclear';
    const origin=r.a===this.P?(r.platform||'Launch')+' · '+pn(G,r.from):'Incoming from '+nm(G,r.a);
    return `<article class="strikeCard" data-hit="${!!r.hits}">
      <strong>${result} · ${esc(pn(G,r.to))}</strong>
      ${r.km!=null?'<small>'+r.km+' km · '+r.elapsed+' h flight</small>':''}
      <div>${r.hits} landed · ${r.shot} intercepted · ${r.count} launched</div>
      <small>${esc(type)} · ${esc(origin)} · ${G.S.t-r.t}h ago</small>
      <div>${esc(r.effect)}</div>
      <button class="mini" data-act="bfocus" data-p="${r.to}">Show target</button></article>`;
  }
  strikeHistory(){
    const {S}=this.G;
    const pending=(S.cmsl||[]).filter(m=>!m.done&&m.a===this.P);
    const reports=S.strikes||[];
    return '<div class="sec"><h3>Strike reports</h3>'+
      pending.map(m=>'<p>In flight · '+esc(m.platform||'Launch')+' · '+m.n+' × '+esc(MSL[m.k].name)+' to '+esc(pn(this.G,m.to))+' · '+(m.t1-S.t)+' game hours left</p>').join('')+
      (reports.length?this.strikeCard(reports[0]):'<small>No resolved strikes yet.</small>')+
      (reports.length>1?'<button data-act="all-strikes">All reports ('+reports.length+')</button>':'')+'</div>';
  }
  strikeNotice(){
    const {S}=this.G,r=S.strikes?.[0];
    let banner=$('#strikeNotice');
    if(!r||r.read||this.residence?.active||this.localCity||this.tab||this.front?.on){banner?.remove();return;}
    if(banner?.report===r&&banner.tick===S.t)return;
    banner?.remove();
    banner=document.createElement('aside');banner.id='strikeNotice';banner.report=r;banner.tick=S.t;
    banner.setAttribute('role','status');
    banner.innerHTML=this.strikeCard(r)+'<button class="mini" data-act="dismiss">Dismiss</button>';
    banner.onclick=e=>{
      const act=e.target.closest('button')?.dataset.act;
      if(!act)return;
      r.read=true;banner.remove();
      if(act==='bfocus'){this.close();this.map.focus(r.to,4);this.openProvince(r.to);}
    };
    document.body.append(banner);
  }
  garrisonPlanner() {
    const G=this.G,{S,W}=G;
    const eligible=a=>a && a.o===this.P && S.prov.o[a.loc]===this.P && armyDomain(a)==='land'
      && !a.path.length && !a.march && !G.btl.has(a.loc) && !S.ops?.some(op=>op.army===a.id && !op.done);
    const consent=i=>i!==this.P && S.nations[i]?.alive && !atWar(G,this.P,i)
      && S.prov.o[S.nations[i].cap]===i && (allied(G,this.P,i)||hasTreaty(G,this.P,i,'access'));
    const hosts=S.nations.map((_,i)=>i).filter(consent);
    const armies=S.armies.filter(eligible).sort((a,b)=>a.u.length-b.u.length);
    if(!hosts.length || !armies.length) return this.toast('Need a consenting host and an idle land force at home.',true);
    this.modal(`<div class="kick">Foreign garrisons</div><h2 class="ttl">Post a formation</h2>
      <label>Host capital <select id="postHost">${hosts.map(i=>`<option value="${i}">${esc(nm(G,i))} · ${esc(pn(G,S.nations[i].cap))}</option>`).join('')}</select></label>
      <p><label>Available force <select id="postArmy">${armies.map(a=>`<option value="${a.id}">#${a.id} · ${esc(pn(G,a.loc))} · ${orderStrength([a])}</option>`).join('')}</select></label></p>
      <p class="note" id="postQuote"></p><div class="actions"><button data-m="send" class="btn-green">Deploy</button><button data-m="cancel">Cancel</button></div>`,k=>{
      const order=quote();
      this.closeModal();
      if(k!=='send') return;
      if(!order) return this.toast('Deployment unavailable. Check access, route and funding.',true);
      const result=moveArmy(G,order.a,order.p);
      this.toast(result.ok?'Deployment ordered to '+pn(G,order.p):result.msg,!result.ok);
      this.renderDrawer();
    });
    const quote=()=>{
      const i=+$('#postHost').value,a=S.armies.find(x=>x.id===+$('#postArmy').value);
      if(!eligible(a)||!consent(i)) return null;
      const p=S.nations[i].cap, path=findPath(G,a,p), fee=(supportBase(G,a.o,p) ? .0015 : .003)*a.u.length;
      const ok=path && this.me.money>=fee;
      $('#postQuote').textContent=!path?'No accessible route':!ok?'Insufficient funds':
        Math.ceil(pathDays(G,a,path)*24)+' game hours · $'+fmtB(fee)+'/day while stationed, plus supply costs. Access can be withdrawn.';
      $('#modalCard [data-m=send]').disabled=!ok;
      return ok?{a,p}:null;
    };
    $('#postArmy').onchange=$('#postHost').onchange=quote;
    quote();
  }
  fleetPanel(a){
    const state=fleetStatus(this.G,a,false,true);
    const servicing=a.u.find(u=>u.service)?.service;
    const stage=servicing?'Reloading · '+servicing.work+'/12':battery(this.G,a)?.reason||state.reason||(a.loc<this.G.W.P?'Ready in port':'Ready at sea');
    const carrier=a.u.some(u=>u.t==='carrier');
    const docked=openPort(this.G,a.o,a.loc)&&!a.path.length&&!a.prog;
    const decks=a.u.filter(u=>u.t==='carrier');
    const deckReport=decks.map(u=>carrierReady(this.G.S,u)?'Ready · '+(4-(u.sorties||0))+' sorties before service':u.deckUntil>this.G.S.t?'Deck service · '+(u.deckUntil-this.G.S.t)+' h':'Hull repair required').join(' · ');
    const stores=docked?((a.sup??1)<1?'<button data-act="fleet-supply">Replenish · '+Math.ceil((1-a.sup)*a.u.length)+' oil</button>':'Stores full in port'):'<button data-act="fleet-home">Plan return to port</button>';
    return '<section class="sec"><h3>Fleet #'+a.id+' · '+esc(pn(this.G,a.loc))+'</h3>'+
      (state.total?'<b>'+state.cells+'/'+state.total+' cells · '+stage+'</b><p class="note">Select a hostile province to launch. Reload at a secure home port. Each port level restores one service point per hour.</p>':'')+
      stores+(carrier?'<p>Air group · '+deckReport+'</p><p>'+escortCount(a)+' escorts · '+(escortCount(a)?'20% less carrier damage in sea battles':'Merge with surface ships for protection')+'</p><p>Deck duty · '+(a.screen?'Coastal air cover':'Strike patrol')+'</p><button data-act="deck" data-id="'+a.id+'">'+(a.screen?'Resume strikes':'Cover nearby coasts')+'</button><small> Air cover replaces offensive sorties with +2 air defense on adjacent friendly coasts while stationary.</small>':'')+'</section>';
  }
  forceDesk(tab='land',query=''){
    const G=this.G,{S,W}=G,o=this.P;
    const names={land:'Army',air:'Aircraft',naval:'Fleet',missiles:'Missiles'};
    const groups=S.armies.filter(a=>a.o===o&&a.u.length&&armyDomain(a)===tab);
    const missile=tab==='missiles',st=stock(this.me);
    const targets=[];
    if(missile)for(let p=0;p<W.P;p++)if(G.atWar(o,S.prov.o[p]))targets.push(p);
    const place=p=>pn(G,p)+(p<W.P?' · '+W.codes[S.prov.o[p]]:'');
    const flights=(S.airlifts||[]).filter(f=>f.army.o===o);
    const controls=missile?MSL_ORDER.map(k=>{
      const m=MSL[k],known=G.hasT(o,m.tech);
      return `<div><small>${m.name}</small><b>${known?st[k]+' stored':'Research'}</b>
        ${known?'<button class="mini" data-m="buy" data-k="'+k+'">+1 · $'+fmtB(m.cost.money)+' · '+m.cost.steel+' steel</button>':''}</div>`;
    }).join(''):'';
    this.modal(`<section class="forceDesk">
      <div class="kick">${esc(this.natName())} &nbsp; / &nbsp; Command</div>
      <header><h2 class="ttl">Forces</h2><button data-m="close" aria-label="Close">×</button></header>
      <nav>${Object.keys(names).map(k=>'<button data-m="'+k+'" aria-pressed="'+(tab===k)+'">'+names[k]+'</button>').join('')}</nav>
      ${missile?'<div class="dispatch-metrics">'+controls+'</div>':''}
      ${!missile||targets.length?'<input type="search" aria-label="Find forces or provinces" placeholder="'+(missile?'Find enemy province or country':'Find by location, unit type or number')+'">':''}
      <div class="forceList"></div>
      <footer><button data-m="call">Call commander</button>
      ${missile?'<button data-m="posture">Readiness</button><button data-m="nuclear">Strategic forces</button>':
        (tab!=='naval'?'<button data-m="fly">Airlift</button>':'')+'<button data-m="more">Full report</button>'}</footer>
      </section>`,(key,b)=>{
        if(this.G!==G)return this.closeModal();
        if(Object.hasOwn(names,key))return this.forceDesk(key);
        if(key==='buy'){
          const r=buyMissiles(G,o,b.dataset.k,1);
          this.toast(r.msg,!r.ok);
          if(r.ok)this.forceDesk(tab,input?.value);
          return;
        }
        this.closeModal();
        if(key==='call')return conference(this);
        if(key==='posture')return this.posturePanel();
        if(key==='fly')return this.flightPlanner();
        if(key==='nuclear'||key==='more')return this.openTab(key==='more'?'military':'nuclear');
        if(key==='close')return;
        const a=key==='army'&&S.armies.find(a=>a.o===o&&a.id===+b.dataset.id);
        if(key==='army'&&!a)return this.toast('Formation has redeployed.',true);
        const p=a?a.loc:+b.dataset.p;
        this.residence?.leave(false);this.openTab(null);this.close();this.map.focus(p,4);
        if(a)return this.openArmy(a);
        this.openProvince(p);
        if(key==='target')$('#side #strikeOptions + .sec')?.scrollIntoView({block:'start'});
      });
    const root=$('.forceDesk'),input=root.querySelector('input'),list=root.querySelector('.forceList');
    const render=()=>{
      const q=input?.value.trim().toLowerCase()||'';
      let rows='';
      if(missile){
        for(const p of targets){
          if(!(place(p)+' '+nm(G,S.prov.o[p])).toLowerCase().includes(q))continue;
          rows+='<button data-m="target" data-p="'+p+'"><b>'+esc(place(p))+'</b><span>Review ›</span></button>';
        }
        if(!targets.length)rows='<p>No enemy provinces available for review.</p>';
      }else{
        if(tab!=='naval')for(const f of flights){
          const route='#'+f.army.id+' · '+place(f.from)+' → '+place(f.to);
          if(route.toLowerCase().includes(q))rows+='<button data-m="flight" data-p="'+f.to+'"><b>'+esc(route)+'</b><span>'+(f.holding?'Holding':(f.t1-S.t)+'h in flight')+'</span></button>';
        }
        for(const a of groups){
          const kind=stackType(a.u),title=place(a.loc)+' · #'+a.id;
          if(!(title+' '+(a.loc<W.P?nm(G,S.prov.o[a.loc]):'')+' '+a.u.map(u=>UNITS[u.t].name).join(' ')).toLowerCase().includes(q))continue;
          const state=G.btl.has(a.loc)?'Fighting':a.mis?'On mission':a.path.length?'→ '+pn(G,a.path.at(-1)):a.march?'Advancing':(a.sup??1)<.5?'Low supply':'Stationed';
          rows+=`<button data-m="army" data-id="${a.id}"><i>${unitArt(kind)}</i><b>${esc(title)}<small>${esc(this.sizeLabel(a.u))} · ${esc(UNITS[kind].name)}</small></b><span>${esc(state)} ›</span></button>`;
        }
      }
      list.innerHTML=rows||'<p>No matching '+(missile?'provinces':'formations')+'.</p>';
      list.scrollTop=0;
    };
    if(input){input.value=query;input.oninput=render;}
    render();
  }
  posturePanel(filter='forward'){
    const G=this.G,{S,W}=G,o=this.P;
    const field=batteries(G,o),sites=shields(G,o);
    const fixed=installations(G).filter(b=>b.fixed||b.mobile);
    const forward=b=>b.p>=W.P||S.prov.o[b.p]!==o;
    const fleet=field.filter(b=>b.naval),ground=field.filter(b=>!b.naval);
    const lists={forward:field.filter(forward),ground,fleet,guard:guards(G,o)};
    const tabs={forward:'Deployed',ground:'Ground',fleet:'Fleet',guard:'Air defense',fixed:'Strategic'};
    const focus=p=>'<button class="mini" data-m="place" data-p="'+p+'">Map</button>';
    const place=p=>esc(pn(G,p))+' · '+(p>=W.P?'At sea':W.codes[S.prov.o[p]]);
    const counts={forward:lists.forward.length+sites.length,ground:ground.length,fleet:fleet.length,guard:lists.guard.length,fixed:fixed.length};
    const st=stock(this.me);
    let h=`<div class="kick">${W.codes[o]} &nbsp; / &nbsp; Operations &nbsp; · &nbsp; ${fmtDate(S.t)}</div>
      <h2 class="ttl">Missile readiness</h2>
      <div class="dispatch-metrics">${MSL_ORDER.map(k=>'<div><small>'+MSL[k].name+'</small><b>'+(G.hasT(o,MSL[k].tech)?(st[k]||0)+' stored':'Research')+'</b></div>').join('')}</div>
      <div class="actions">${Object.keys(tabs).map(k=>'<button class="'+(filter===k?'btn-blue':'')+'" data-m="'+k+'">'+tabs[k]+' · '+counts[k]+'</button>').join('')}</div>`;
    if(filter==='forward'&&sites.length){
      h+='<h3>Aegis Ashore · defense only</h3>';
      for(const s of sites)h+='<div class="row"><span><b>'+s.name+'</b> · '+W.codes[s.host]+'</span><span>'+(s.reason||s.left+' / 24 cells')+'</span>'+focus(s.p)+'</div>';
      h+='<p class="note">Local interceptors fire before national reserves. The US refills one cell per site daily for $50M and 1 steel while the alliance and host territory hold.</p>';
    }
    if(filter==='fixed'){
      h+='<p class="note">Strategic basing capacity is separate from your stock of '+this.me.warheads+' warheads. Research ICBMs for silos and road-mobile launchers for dispersed reserves.</p>';
      for(const b of fixed)h+='<div class="row"><span>'+place(b.p)+'</span><b>'+[b.fixed&&b.fixed*50+' silo slots',b.mobile&&b.mobile*24+' road-mobile'].filter(Boolean).join(' · ')+'</b>'+focus(b.p)+'</div>';
    }else{
      const list=lists[filter];
      const vessels=shipsOf(list.filter(b=>b.naval).flatMap(b=>b.units));
      h+='<h3>'+list.filter(b=>!b.reason).length+' / '+list.length+' groups ready'+(vessels?' · ≈'+vessels+' ships':'')+'</h3>';
      if(filter==='guard')h+='<p class="note">Each battery protects friendly provinces within 300 km. Movement, contested ground or low supply halves coverage. Embarked units cannot provide cover.</p>';
      else h+='<p class="note">Select an enemy province to fire. The nearest eligible source supplies each salvo. Fleets need open sea or a working port. Mobile rocket units travel with artillery.</p>';
      h+='<div style="max-height:33vh;overflow:auto">';
      for(const b of list)h+='<div class="row"><span><b>'+place(b.p)+'</b><br><small>'+b.label+' #'+b.a.id+'</small></span><span style="color:var(--'+(b.reason?'amber':'green')+')">'+(filter==='guard'?(b.reason||'Active')+' · '+b.strength+' strength':b.reason||b.ready.length+' / '+b.units.length+' ready')+'</span><button class="mini" data-m="unit" data-id="'+b.a.id+'">Locate</button></div>';
      h+='</div>';
    }
    if(!counts[filter])h+='<p>No platforms here. Check your research and deployments.</p>';
    this.modal(h+'<div class="actions"><button data-m="overlay">Defense map</button><button data-m="close">Close</button></div>',(key,b)=>{
      if(Object.hasOwn(tabs,key))return this.posturePanel(key);
      this.closeModal();
      if(key==='close')return;
      this.openTab(null);this.close();this.residence?.leave();
      if(key==='overlay')return $('#modes [data-m="airdef"]').click();
      const a=key==='unit'&&S.armies.find(a=>a.id===+b.dataset.id&&a.o===o);
      if(key==='unit'&&!a)return this.toast('Formation has redeployed',true);
      const p=a?a.loc:+b.dataset.p;
      this.map.focus(p,4);
      if(a)this.openArmy(a);else this.openProvince(p);
    });
  }
  reconReports(mine){
    const {S}=this.G;
    let h='';
    const recon=mine.filter(a=>a.mis?.k==='recon');
    h+='<div class="sec"><h3>Air reconnaissance</h3><p class="note">Select a wing at an air base, choose Reconnaissance and pick a target. Estimates go stale after 12 h and expire after 48 h.</p>'+
      recon.map(a=>'<p>Wing #'+a.id+' · '+esc(pn(this.G,a.mis.p))+' · '+(a.mis.due-S.t)+' h to report</p>').join('')+
      (S.recon||[]).map(r=>{
        const label=checkLabel(this.G,r),history=r.history||[];
        const evidence=[r,...history].map(x=>{
          const file=S.sources?.[x.country];
          const audit=file&&file.id===x.contact&&!file.cleared&&file.due==null;
          return '<p class="note">'+esc(describe(S,x))+
            (x.contact?'<br>'+esc(sourceStatus(S,x)):'')+
            (audit?'<br><button data-act="investigate-source" data-country="'+x.country+'">Review #'+x.contact+' · $0.05B · 6 h</button>':'')+'</p>';
        });
        const estimate=r.withdrawn||r.expected==null||S.t-r.at>=48?'':'<p>Intelligence director · '+esc(r.review||'')+
          (r.expected?' I expect contact on the next pass.':' I expect no contact on the next pass.')+'</p>';
        return '<section class="reconFile"><div class="row"><b>'+esc(pn(this.G,r.p))+'</b><button data-act="bfocus" data-p="'+r.p+'">Map</button></div>'+
          '<div class="evidence">'+evidence.slice(0,2).join('')+'</div>'+
          (history.length>1?'<details><summary>Older observations</summary>'+evidence.slice(2).join('')+'</details>':'')+
          estimate+(agentAvailable(this.G,r)&&!label.endsWith('Agent network')?'<button data-act="verify-report" data-source="Agent network" data-p="'+r.p+'">Ask agents</button>':'')+
          '<p>'+esc(comparison(S,r))+'</p><button data-act="verify-report" data-p="'+r.p+'" '+(label.startsWith('Corroborate')?'':'disabled')+'>'+esc(label)+'</button></section>';
      }).join('')+'</div>';
    return h;
  }
  contractReport(){
    const {S}=this.G;
    const losses=Object.entries(S.replacementNeeds||{}).filter(([,n])=>n>0);
    return '<section class="sec"><h3>Procurement contracts</h3><p class="note">Recruit in an industrial province to prioritize combat replacements during war. Each factory queue works on one formation at a time.</p>'+
      (losses.length?'<p>Replacement needs · '+losses.map(([type,n])=>n+' '+esc(UNITS[type].name)).join(' · ')+'</p>':'')+
      (S.contracts||[]).map(r=>{
        const hours=contractHours(S,r);
        return '<div class="row"><span>#'+r.id+' · '+esc(UNITS[r.type].name)+' · '+esc(pn(this.G,r.p))+
          '<br><small>'+esc(costStr(r.cost))+' · '+r.replace.length+(r.replace.length===1?' replacement':' replacements')+'</small></span><b>'+
          (hours!=null?hours+' h to delivery':r.status==='Ordered'?'Interrupted':r.status)+'</b></div>';
      }).join('')+'</section>';
  }
  supportDesk(r){
    const t=this.G.S.t;
    return '<h4>Joint support</h4><button data-act="operation-support" data-id="'+r.id+'">Request support</button>'+
      (r.support||[]).slice().reverse().map(q=>'<div class="row"><span><b>'+esc(SUPPORT_NAMES[q.kind])+' · #'+q.army+'</b><br><small>'+
        esc(q.status)+(q.closed?' · '+esc(q.detail):' · '+Math.max(0,q.due-t)+' h to estimated arrival')+
        ' · '+q.oilSpent.toFixed(2)+' / '+q.oil+' oil'+(q.money?' · $'+q.money.toFixed(3)+'B':'')+
        (q.kind==='sea'?' · Escort #'+q.escort:'')+'</small></span>'+
        (!q.closed&&['Requested','Loading'].includes(q.status)?'<button class="mini" data-act="operation-support-cancel" data-id="'+r.id+'" data-q="'+q.id+'">Cancel</button>':'')+'</div>').join('');
  }
  operationControls(r){
    const c=controlOf(r),l=c.limits,a=c.alert,id=r.id;
    const choice=(key,values)=>values.map(([v,label])=>'<button class="mini" data-act="operation-limit" data-id="'+id+'" data-k="'+key+'" data-v="'+v+'" aria-pressed="'+(l[key]===v)+'">'+label+'</button>').join('');
    return '<p><b>Objective:</b> '+esc(r.forecast?.objective||'Secure approved objective')+'</p>'+
      '<div class="actions">'+LEVELS.map(level=>'<button class="mini" data-act="operation-level" data-id="'+id+'" data-v="'+level+'" aria-pressed="'+(c.level===level)+'">'+level+'</button>').join('')+'</div>'+
      '<p class="note">'+(c.level==='Tactical'?'Direct orders · current marches retained':c.level==='Presidential'?'Strategic oversight · commanders execute approved objectives':'Delegated field command')+(c.held?' · New assignments on hold':'')+'</p>'+
      '<p>Strength loss limit</p><div class="actions">'+choice('loss',[[0,'None'],[10,'10%'],[25,'25%'],[50,'50%']])+'</div>'+
      '<p>Reinforcements</p><div class="actions">'+choice('reinforcement',[['ask','Ask'],['allow','Allow'],['deny','Deny']])+'</div>'+
      '<p>Limit or loss of contact</p><div class="actions">'+choice('withdrawal',[['review','Review / hold'],['automatic','Withdraw if safe']])+'</div>'+
      (['attack','blitz','occupy'].includes(r.kind)?'<button data-act="operation-reinforce" data-id="'+id+'" '+(l.reinforcement==='deny'?'disabled':'')+'>Add reinforcement</button>':'')+
      (a?'<article class="opcard"><b>Decision required · '+esc(a.reason)+'</b><p>'+esc(a.evidence)+'</p><p>Alternatives: continue under observation, hold new assignments, or withdraw by a safe route. Default: '+esc(a.action)+(a.resolved?' · applied':' in '+Math.max(0,a.due-this.G.S.t)+' h')+'</p><div class="actions">'+
      [['delay','Delay 6 h'],['hold','Hold'],['resume','Resume'],['withdraw','Withdraw']].map(([v,name])=>'<button data-act="operation-decision" data-id="'+id+'" data-v="'+v+'">'+name+'</button>').join('')+'</div></article>':c.held?'<button data-act="operation-decision" data-id="'+id+'" data-v="resume">Resume delegated orders</button>':'');
  }
  assaultDesk(){
    const {S}=this.G,list=activeAssaults(S).filter(r=>r.owner===S.player);
    if(!list.length&&!S.assaults?.length&&!this.fieldDraft)return '';
    const last=S.assaults?.find(r=>r.ended!=null);
    return '<section class="sec"><h3>Field operations</h3>'+
      (this.fieldDraft?.S===S?'<button data-act="resume-assault">Resume plan · '+esc(pn(this.G,this.fieldDraft.dest))+'</button>':'')+
      list.map(r=>'<article data-operation-id="'+r.id+'"><b>#'+r.id+' · '+esc(pn(this.G,r.dest))+' · '+esc(r.phase)+'</b><p>'+esc(r.commander)+(r.slowed?' · Blitz ended · '+esc(r.slowed):r.kind==='blitz'?' · Blitz':r.kind==='encircle'?' · Encirclement':r.kind==='siege'?' · Siege':r.kind==='raid'?' · Raid':r.kind==='occupy'?' · Occupation':'')+' · '+
        (r.appointment?esc(r.appointment.manual?'Player appointed · '+r.appointment.reason:'Recommended · '+r.appointment.reason)+'<br>':'')+(r.phaseDetail?esc(r.phaseDetail)+'<br>':'')+esc(r.progress||(r.eta>S.t?'Estimated arrival in '+(r.eta-S.t)+' h':'Past original ETA'))+'</p>'+this.operationControls(r)+this.supportDesk(r)+'<div class="actions">'+
        '<button data-act="follow-assault" data-id="'+r.id+'">Follow</button>'+
        '<button data-act="withdraw-assault" data-id="'+r.id+'">Withdraw</button></div></article>').join('')+
      (last?'<p>Last report · '+esc(pn(this.G,last.dest))+' · '+esc(last.result)+' · '+(last.ended-last.authorized)+' h</p>':'')+'</section>';
  }
  missionHistory(){
    const {S}=this.G;
    return this.assaultDesk()+'<section class="sec"><h3>Mission reports</h3>'+
      ((S.missionReports||[]).map(r=>{
        const expired=r.expires!=null&&r.expires<=S.t;
        const status=r.until==null?r.ready:r.until>S.t?r.ready+' · '+(r.until-S.t)+' h remaining':r.ready+' complete';
        return '<details><summary>'+esc(r.objective)+' · '+(S.t-r.at)+' h ago</summary><p>'+
          esc(expired?'Observation expired':r.result+' · '+r.confidence)+'</p><p class="note">'+esc(r.losses)+' · '+esc(r.cost)+'</p><b>'+esc(status)+'</b></details>';
      }).join('')||'<p>No completed operations yet.</p>')+'</section>';
  }
  logisticsReports(mine,bases){
    const {S,W}=this.G;
    let h='';
    const fleets=mine.filter(a=>a.u.some(u=>['navy','sub','carrier'].includes(u.t)));
    h+='<div class="sec"><h3>Fleet readiness</h3>'+fleets.map(a=>{
      const f=fleetStatus(this.G,a,false,true);
      return '<div class="row"><span>#'+a.id+' · '+esc(pn(this.G,a.loc))+'<br><small>'+(f.total?f.cells+'/'+f.total+' cells · '+(battery(this.G,a)?.reason||f.reason||'Ready'):'Carrier')+(a.screen?' · Air cover':'')+'</small></span><button data-act="inspect-fleet" data-id="'+a.id+'">Orders</button></div>';
    }).join('')+'</div>';
    for(const r of S.hostRequests||[])h+='<p>'+esc(pn(this.G,r.p))+' · Base review in '+(r.due-S.t)+' h</p>';
    h+='<div class="sec"><h3>Base network · '+bases.length+'</h3><p class="note">Fly land forces between secure air bases. Each level adds runway capacity. Hosted forts and air bases halve garrison fees and boost daily supply by 15 points per level with oil and funding.</p><button class="btn-blue" data-act="fly">Airlift troops</button>';
    const pool=liftPool(S,this.P);
    h+='<h4>Transport aircraft</h4><p class="note">'+pool.ready+' of '+pool.total+' ready · '+pool.active+' airborne · '+pool.service+' in service</p>';
    for(const batch of pool.queue)h+='<p>'+esc(pn(this.G,batch.p))+' · '+batch.aircraft+' in maintenance · '+(batch.until-S.t)+' h remaining</p>';
    for(const f of S.airlifts||[])if(f.army.o===this.P)h+='<div class="row"><span>✈ Army #'+f.army.id+' · '+esc(pn(this.G,f.from))+' → '+esc(pn(this.G,f.to))+'</span><b>'+(f.holding?'Holding':(f.t1-S.t)+'h left')+'</b></div>';
    h+='<details><summary>Locate bases and launch platforms</summary>';
    for(const b of bases)h+='<div class="row"><span>'+esc(pn(this.G,b.p))+' · '+W.codes[S.prov.o[b.p]]+'<small> '+[b.fixed&&'Silo',b.mobile?'Mobile launcher':b.depot?'Depot':null,b.air&&'Air base '+b.air,b.fort&&!b.air&&'Fort '+b.fort].filter(Boolean).join(' · ')+'</small></span><button class="mini" data-act="bfocus" data-p="'+b.p+'">Map</button></div>';
    h+='</details></div>';
    const posts=mine.map(a=>[a,station(this.G,a)]).filter(([,post])=>post);
    h+=`<div class="sec"><h3>Foreign garrisons · ${posts.length}</h3><p class="note">Station land forces by moving into an allied country or one granting military access. Losing consent triggers withdrawal.</p><button class="mini" data-act="post-force">Post a formation</button>`;
    for(const [a,post] of posts) h+=`<div class="row"><span>${esc(pn(this.G,a.loc))} · ${W.codes[post.host]}<small> ${post.agreement} · $${fmtB(post.fee)}/day · ${post.staff}/${post.needed} support staff · ${a.billet?.p===a.loc?esc(a.billet.status):"Awaiting first supply run"}</small></span><span>${post.ready?'Ready':'Low readiness'} · ${Math.round((a.sup??1)*100)}% supply</span><button class="mini" data-act="recall-force" data-id="${a.id}">Recall</button></div>`;
    h+='</div>';
    return h;
  }
  assessmentsHTML(){
    const {S}=this.G;
    return '<div class="kick">Classified · Situation room</div><h2 class="ttl">Intelligence screen</h2>'+
      '<div class="actions"><button data-act="desk" data-dest="incidents">Incident investigations</button><button data-act="desk" data-dest="satdesk">Satellite terminal</button></div>'+
      this.reconReports(S.armies.filter(a=>a.o===this.P))+
      enemiesOf(this.G,this.P).map(i=>'<h3>'+esc(nm(this.G,i))+'</h3>'+this.intelHTML(i)).join('');
  }
  satdeskHTML(){
    const {S}=this.G,o=this.P,period=SAT_EVERY(this.G);
    const mine=S.armies.filter(a=>a.o===o);
    const wings=mine.filter(a=>isAir(a)&&!a.path.length&&!a.mis&&runway(this.G,o,a.loc)&&a.u.some(u=>['fighter','drone','swarm'].includes(u.t))&&!a.u.some(u=>u.turnaround>S.t));
    const status=!this.G.hasT(o,'sat1')?'Recon satellites require research':S.spaceDown?.[o]>S.t?'Orbital service interrupted':'Next observation in '+(period-S.t%period)+' h';
    return '<div class="kick">Situation room</div><h2 class="ttl">Satellite terminal</h2>'+
      '<p class="note">NASA GIBS · Landsat annual composite, 2000. Blue Marble provides the wider view. Terrain imagery is archival. Formation reports use campaign time.</p>'+
      this.assaultDesk()+'<h3>'+status+'</h3><p>Choose a ready wing, then select a province or sea zone on the map.</p>'+
      (wings.length?wings.map(a=>'<button data-act="recon-target" data-id="'+a.id+'">Wing #'+a.id+' · '+esc(pn(this.G,a.loc))+' · '+airRange(a)+' km</button>').join(''):'<p>No ready fighters or drones at a secure runway.</p>')+
      this.reconReports(mine);
  }
  communicationsHTML(){
    return '<div class="kick">Situation room</div><h2 class="ttl">Communications desk</h2><div class="actions"><button data-act="commander-call">Call commander</button><button data-act="desk" data-dest="diplo">Diplomatic cables</button><button data-act="desk" data-dest="brief">Morning briefing</button></div>'+inbox(this.G);
  }
  logisticsHTML(){
    const {S}=this.G,mine=S.armies.filter(a=>a.o===this.P);
    const short=mine.filter(a=>(a.sup??1)<.5);
    return '<div class="kick">Situation room</div><h2 class="ttl">Logistics terminal</h2><h3>Supply gaps · '+short.length+'</h3>'+
      short.map(a=>'<button data-act="armyF" data-id="'+a.id+'">#'+a.id+' · '+esc(pn(this.G,a.loc))+' · '+Math.round(a.sup*100)+'%</button>').join('')+
      this.logisticsReports(mine,installations(this.G))+this.contractReport()+this.missionHistory();
  }
  feedsHTML(){
    const {S}=this.G;
    const feeds=Object.keys(S.fronts).map(Number).filter(p=>S.prov.o[p]===this.P||S.armies.some(a=>a.o===this.P&&a.loc===p));
    return '<div class="kick">Situation room</div><h2 class="ttl">Video wall</h2><h3>Battle feeds · '+feeds.length+'</h3>'+
      (feeds.length?feeds.map(p=>'<button data-act="watch-battle" data-p="'+p+'">'+esc(pn(this.G,p))+' · '+esc(S.fronts[p].reason||'Live')+'</button>').join(''):'<p>No battles involving your forces.</p>')+
      '<h3>International news</h3>'+(S.news||[]).slice(-10).reverse().map(x=>'<article class="sec"><b>'+esc(x.head)+'</b><p>'+esc(x.text||'')+'</p>'+
        (x.p!=null?'<button data-act="bfocus" data-p="'+x.p+'">Show province</button>':x.a!=null?'<button data-act="desk" data-envoy="'+x.a+'">Country dossier</button>':'')+'</article>').join('')+
      '<button data-act="desk" data-dest="news">World news</button>';
  }
  conflictCards(){
    const G=this.G,{S,W}=G;
    const list=items=>Object.entries(items).map(([t,n])=>n+' × '+(UNITS[t]?.name||t)).join(', ')||'None recorded';
    return G.enemies(S.player).map(i=>{
      const w=warBrief(G,i);
      let h='<section class="sec"><h3>'+esc(nm(G,i))+' · Day '+(1+Math.floor((S.t-w.start)/24))+'</h3>'+
        '<p>'+esc(w.objective)+' · Enemy homeland held '+w.gains+' · Home provinces lost '+w.losses+'</p>'+
        '<p>In theatre · '+esc(list(w.equipment))+'<br>Equipment lost in shared battles · '+esc(list(w.lost))+
        '<br>Estimated upkeep and security · $'+(w.cost*1000).toFixed(2)+'M/day</p>'+
        '<p>National approval '+Math.round(S.nations[S.player].gov.approval)+'% · Sanctions against us '+w.sanctions+'</p>'+
        '<p><b>Command</b> · '+esc(w.advice)+'</p>';
      for(const [p,x] of w.occupied)h+='<button data-act="bfocus" data-p="'+p+'">'+esc(pn(G,+p))+
        ' · Resistance '+x.resistance+'% · '+x.posts+' posted · '+(S.damage?.[p]?.displaced||0)+' displaced</button>';
      for(const p of w.places)h+='<div class="actions"><button data-act="bfocus" data-p="'+p+'">'+esc(pn(G,p))+' · Map</button>'+
        (p<W.P&&S.fronts[p]?'<button data-act="watch-battle" data-p="'+p+'">City</button>':'')+'</div>';
      return h+'<button data-act="desk" data-envoy="'+i+'">Discuss peace and concessions · '+(willingness(G,i,S.player)>=45?'Overtures likely':'No clear signal')+'</button></section>';
    }).join('');
  }
  militaryHTML() {
    const { S, W } = this.G; const mine = S.armies.filter(a => a.o === this.P);
    const all = mine.concat((S.airlifts||[]).map(f=>f.army).filter(a=>a.o===this.P)).flatMap(a => a.u); const landU = all.filter(u => !['air', 'naval'].includes(UNITS[u.t].cls));
    let h = `<div class="kick">Military</div><h2 class="ttl">${fmtK(personnel(landU))} troops, ${fmtK(aircraftOf(all))} aircraft, ${shipsOf(all)} ships</h2><p class="note">${all.length} formations in ${mine.length} armies, wings and fleets. </p>`;
    if(this.me.capitalShock>S.t)h+='<p class="note">Government in exile · −25% income and −20% research for '+Math.ceil((this.me.capitalShock-S.t)/24)+' more days</p>';
    h+='<div class="actions"><button data-act="forces">Find forces</button><button data-act="commander-call">Call commander</button></div>';
    const bases=installations(this.G);
    h+='<button class="btn-blue" data-act="posture">Missile readiness &nbsp; ↗</button>';
    h+=this.strikeHistory();
    h+=this.reconReports(mine)+this.logisticsReports(mine,bases)+this.contractReport()+this.missionHistory();
    h += this.commanderHTML();
    const en = enemiesOf(this.G, this.P);
    h += `<div class="row"><span>Your strength</span><span>${Math.round(nationStrength(this.G, this.P))}</span></div>`;
    for (const e of en) h += `<div class="row"><span>vs ${esc(nm(this.G, e))}</span><span style="color:var(--red)">${Math.round(nationStrength(this.G, e))}</span></div>`;
    const ops = (S.ops || []).filter(o => o.o === this.P && (!o.done || S.t - o.t0 < 24 * 7));
    if (ops.length) h += `<div class="sec"><h3>Crossing operations</h3>${ops.map(o => this.opCardHTML(o)).join('')}</div>`;
    h += `<div class="sec"><h3>Formations</h3>`;
    for (const a of mine) h += `<div class="nl" data-act="armyF" data-id="${a.id}"><i style="background:${PLAYER_COLOR}"></i><span>${esc(this.sizeLabel(a.u))} · ${esc(pn(this.G, a.loc))}</span><span class="note">${this.G.btl.has(a.loc) ? 'battle' : a.path.length ? '→ ' + esc(pn(this.G, a.path[a.path.length - 1])) : 'idle'}</span></div>`;
    if (!mine.length) h += `<p class="note">No forces. Open one of your provinces to recruit.</p>`;
    return h + `</div>` + this.unitGuideHTML();
  }
  nuclearHTML() {
    const { S, W } = this.G; const n = this.me;
    let h = `<div class="kick">Strategic forces</div><h2 class="ttl">${n.warheads ? n.warheads + ' warheads' : 'No nuclear arsenal'}</h2>`;
    h+='<button class="btn-blue" data-act="posture">Missile readiness &nbsp; ↗</button>';
    h+=this.strikeHistory();
    const eligible=Array.from({length:W.P},(_,i)=>i).filter(p=>atWar(this.G,this.P,S.prov.o[p]));
    h+='<div class="sec"><h3>Release review</h3><p class="note">Choose hostile territory for a Defense conference. The order is checked again before release.</p>'+
      (eligible.length&&n.warheads?'<select aria-label="Review province" id="reviewTerritory">'+eligible.map(p=>'<option value="'+p+'">'+esc(pn(this.G,p))+' · '+W.codes[S.prov.o[p]]+'</option>').join('')+'</select><button data-act="review-release">Review with Defense</button>':'No eligible wartime release.')+'</div>';
    h += `<div class="row"><span>Delivery systems</span><span>${[hasT(n, 'icbm') && 'ICBMs', hasT(n, 'slbm') && 'SLBMs', S.armies.some(a => a.o === this.P && a.u.some(u => u.t === 'bomber')) && 'Bombers'].filter(Boolean).join(', ') || 'None'}</span></div>`;
    h += `<div class="row"><span>Missile defense</span><span>${mdLevel(n) ? `Level ${mdLevel(n)} · ${15 * mdLevel(n)}% intercept` : 'None'}</span></div>`;
    const mag=magazine(n);
    if(mag.level) h+=`<p class="note">Interceptors · ${mag.left} / ${mag.capacity} ready. Automatic resupply up to ${mag.level} per day at $50M and 1 steel each. Contested provinces receive half protection.</p>`;
    if (n.warheads > 0) { const B = basing(this.G, this.P); const sv = { ...SURVIVE, silo: siloSurvival(this.G, this.P) };
      h += `<div class="sec"><h3>Basing and second strike</h3>` + [['sea', 'Missile submarines at sea'], ['mobile', 'Road-mobile launchers'], ['silo', 'Silos'], ['stored', 'Stored (vulnerable)']].map(([k, l]) => `<div class="row"><span>${l}</span><span>${B[k]}${k !== 'stored' ? ` / ${B.caps[k]} capacity` : ''} · ${Math.round(sv[k] * 100)}% survive</span></div>`).join('') + `<div class="row"><span><b>Secure second strike</b></span><span><b>${secondStrike(this.G, this.P)} warheads</b></span></div><p class="note">Submarines count only while at sea (Sea-Launched Deterrent research), and road-mobile launchers require research and operating munitions plants (24 per level). Build missile silos and Hardened Silos research for more. Enemies weigh this when deciding whether to risk war, or a disarming first strike.</p></div>`; }
    h += `<div class="sec"><h3>Non-proliferation</h3><div class="row"><span>NPT</span><span>${n.npt ? 'member' : 'outside the treaty'}</span></div>${n.prog ? `<p class="note">${n.prog.secret ? '<b>Your weapons program is secret.</b> IAEA inspections every 90 days, and foreign spies with deep networks, may uncover it. Then the world condemns you and a UN sanctions vote follows.' : 'Your weapons program is public knowledge.'}</p>` : `<p class="note">${n.npt ? 'As a member, any weapons program you start (Research → Nuclear Program) has to stay secret.' : ''}</p>`}${n.npt ? `<div class="actions"><button class="mini btn-red" data-act="leavenpt">Withdraw from the NPT</button></div>` : ''}</div>`;
    { const at = armsOf(this.G, this.P); if (at.length) h += `<div class="sec"><h3>Arms control</h3>` + at.map(t => { const o = t.a === this.P ? t.b : t.a; return `<div class="row"><span>${esc(ARMS[t.k])} with ${esc(nm(this.G, o))}</span><span>caps: you ${t.a === this.P ? t.capA : t.capB}, them ${t.a === this.P ? t.capB : t.capA} · next inspection ${esc(fmtDate(t.next))}</span></div>`; }).join('') + `</div>`; else if (n.warheads > 0) h += `<p class="note">Arms control: propose an arms cap or a reduction to another nuclear power in a deal (Diplomacy → Negotiate). Every warhead costs upkeep.</p>`; }
    h += `<div class="row"><span>Early warning</span><span>${[hasT(n, 'ew1') && 'radar', hasT(n, 'ews') && 'satellites'].filter(Boolean).join(' + ') || 'none'} · detects ${Math.round(detection(this.G, this.P) * 100)}% of launches</span></div>`;
    h += `<div class="sec"><h3>Nuclear doctrine</h3><p class="note">What you declare to the world about using nuclear weapons. Other governments read it when deciding whether to attack you, and when judging you.</p>` + Object.entries(DOCTRINES).map(([k, D]) => `<div class="opcard"><div class="row"><span><b>${esc(D.name)}</b></span><span>${doctrineOf(this.G, this.P) === k ? '<span class="pill you">Current</span>' : `<button class="mini" data-act="doctrine" data-k="${k}">Adopt</button>`}</span></div><p class="note">${esc(D.desc)}</p></div>`).join('') + `</div>`;
    { const st = stock(n); h += `<div class="sec"><h3>Conventional missiles</h3>`;
      for (const k of MSL_ORDER) { const M = MSL[k]; const has = hasT(n, M.tech); h += `<div class="row wrow"><span><b>${esc(M.name)}s</b> · ${st[k]} <small title="${esc(M.desc)}">(${M.range.toLocaleString()} km, $${M.cost.money}B)</small></span><span>${has ? [1, 5].map(c => { const w = buyProblem(this.G, this.P, k, c); return `<button class="mini" data-act="mslbuy" data-k="${k}" data-n="${c}" ${w ? `disabled title="${esc(w)}"` : ''}>Build ${c}</button>`; }).join('') : '<small>research needed</small>'}</span></div>`; }
      h += `<p class="note">Fire them from the panel of any enemy province in range. Air defense near the target stops cruise missiles, missile defense stops ballistic ones, and hypersonics mostly get through. See the Air defense map mode.</p></div>`; }
    h += `<p class="note">To strike, select a province of a nation you are at war with and choose Nuclear review. Launches are detected worldwide: every nation's opinion of you collapses, trade partners may sanction you, and nuclear-armed targets or their allies are likely to retaliate.</p>`;
    if (!n.warheads) h += `<p class="note">Non-nuclear path: Research → Strategic → Nuclear Program, Warhead Production and Ballistic Missiles, then enable warhead production in the Nation tab. Expect international condemnation.</p>`;
    h += `<div class="sec"><h3>Nuclear powers</h3>`;
    for (const i of W.codes.map((c, i) => i).filter(i => S.nations[i].warheads > 0).sort((a, b) => S.nations[b].warheads - S.nations[a].warheads)) h += `<div class="row"><span>${esc(nm(this.G, i))} ${i === this.P ? '(you)' : ''} <small>${esc(DOCTRINES[doctrineOf(this.G, i)].name)}</small></span><span>${knowsArsenal(this.G, this.P, i) ? S.nations[i].warheads : '?'}</span></div>`;
    return h + `</div>`;
  }
  // statistics: where you rank on GDP, military power, territory and population, with history graphs
  // the score ranking (empire.js): victory points from provinces, population, GDP, cities and military strength
  scoreHTML() {
    const G = this.G; const { S } = G; const P = this.P; const rk = scoreRanking(G); if (!rk.length || !S.score) return '';
    const top = rk.slice(0, 20); const mine = rk.find(x => x.i === P); if (mine && !top.includes(mine)) top.push(mine);
    const hs = (S.scoreH || []).filter(x => x.r); const was = hs.length > 1 ? hs[0] : null;
    let h = `<div class="sec" id="scoreRank"><h3>Score ranking${mine ? ` <small>you are #${mine.rank} of ${rk.length}</small>` : ''}</h3><table class="stab"><tr><th>#</th><th>Nation</th><th>Score</th><th>Share</th></tr>`;
    const tot = rk.reduce((t, x) => t + x.v, 0) || 1;
    h += top.map(x => `<tr class="${x.i === P ? 'me' : ''}"><td>${x.rank}</td><td>${esc(nm(G, x.i))}</td><td>${Math.round(x.v).toLocaleString()}</td><td>${(x.v / tot * 100).toFixed(1)}%</td></tr>`).join('');
    h += `</table><p class="note">Victory points, updated daily: every province counts, more for its population, GDP and city size (★), plus military strength.${was && mine ? ` Since ${esc(fmtDate(was.t).replace(/ \d\d:\d\d$/, ''))}: #${was.r} → #${mine.rank}, ${was.s.toLocaleString()} → ${Math.round(mine.v).toLocaleString()} points.` : ''}</p></div>`;
    return h;
  }
  // the daily newspaper (empire.js): one front page per game day, the last seven kept
  paperHTML() {
    const G = this.G; const { W } = G; const ps = papers(G);
    let h = `<style>.paper{background:#f4efe2;color:#1b1d20;border:1px solid #b9ab86;border-radius:6px;padding:10px 12px;font-family:Georgia,'Times New Roman',serif}.paper .pmast{font:700 24px/1 Georgia,serif;text-align:center;letter-spacing:1px;text-transform:uppercase;border-bottom:3px double #333;padding-bottom:5px}.paper .pnav{display:flex;justify-content:space-between;align-items:center;font:12px system-ui,sans-serif;color:#6b6150;margin:4px 0;border-bottom:1px solid #333;padding-bottom:3px}.paper button{color:#1b1d20;background:#e2d6b6;border-color:#a8996f;box-shadow:none}.paper .phead{font:700 22px/1.12 Georgia,serif;margin:8px 0 3px;text-align:center}.paper .pdek{font-style:italic;text-align:center;margin:0 0 8px;color:#4a4335}.paper .pcols{column-count:2;column-gap:14px;column-rule:1px solid #c9bc98;font-size:13px}.paper .pcol{break-inside:avoid;margin:0 0 8px}.paper h5{font:700 11px system-ui,sans-serif;text-transform:uppercase;letter-spacing:.6px;margin:0 0 3px;border-bottom:1px solid #b9ab86}.paper ul{margin:0;padding-left:16px}.paper .pnum{border-top:3px double #333;margin-top:6px;padding-top:4px;font:12px system-ui,sans-serif;color:#4a4335}#drawer .paper h4,#drawer .paper h5,#drawer .paper li,#drawer .paper p,#drawer .paper b,#drawer .paper .pmast{color:#1b1d20}#drawer .paper .pdek{color:#4a4335}</style>`;
    h += `<div class="sec paper" id="paper"><div class="pmast">The Daily Dispatch</div>`;
    if (!ps.length) return h + `<p class="note">The first edition goes to press at the end of the first game day.</p></div>`;
    const k = Math.max(0, Math.min(ps.length - 1, this._pap ?? ps.length - 1)); const x = ps[k];
    h += `<div class="pnav"><button class="mini" data-act="papi" data-k="${k - 1}" ${k ? '' : 'disabled'} aria-label="Previous edition">‹ Prev</button><span>No. ${x.n} · ${esc(fmtDate(x.t))}</span><button class="mini" data-act="papi" data-k="${k + 1}" ${k < ps.length - 1 ? '' : 'disabled'} aria-label="Next edition">Next ›</button></div>`;
    h += `<h4 class="phead">${esc(x.head)}</h4>${x.dek ? `<p class="pdek">${esc(x.dek)}</p>` : ''}<div class="pcols">`;
    const col = (t, items) => items.length ? `<div class="pcol"><h5>${t}</h5><ul>${items.map(i => `<li>${i}</li>`).join('')}</ul></div>` : '';
    h += col('Changed hands', x.changes.map(c => `${esc(W.provinces[c.p]?.n || '?')}: ${esc(nm(G, c.from))} → <b>${esc(nm(G, c.to))}</b>`).concat(x.moreChanges ? [`and ${x.moreChanges} more`] : []));
    h += col('Battles', x.battles.map(b => `${esc(W.provinces[b.p]?.n || '?')}: ${b.sides.map(s => `${esc(nm(G, s.o))} lost ${s.k}`).join(', ')}`));
    h += col('War and peace', [...x.wars, ...x.peace].map(esc));
    h += col('Around the world', (x.world || []).map(esc));
    h += col('At home', x.mine.map(esc));
    if (!x.changes.length && !x.battles.length && !x.wars.length && !x.peace.length && !(x.world || []).length && !x.mine.length) h += `<div class="pcol"><p>Nothing of note was reported.</p></div>`;
    h += `</div><div class="pnum"><b>The world in numbers:</b> ${esc(numbersLine(G, x))}</div></div>`;
    return h;
  }
  statsHTML() {
    const G = this.G; const { S } = G; const P = this.P; const st = nationStats(G); const key = this._sk || 'gdp'; const M = METRICS[key];
    const COL = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17'];
    const alive = S.nations.filter(n => n.alive).length;
    let h = `<div class="kick">Statistics</div><h2 class="ttl">How the nations measure up</h2><p class="note">Your rank among ${alive} nations. Pick a measure to graph it.</p><div class="tiles">`;
    for (const [k, m] of Object.entries(METRICS)) { const rk = ranking(G, k, st); const me = rk.find(x => x.i === P);
      h += `<button class="tile${k === key ? ' on' : ''}" data-act="sk" data-k="${k}"><small>${esc(m.name.replace(' power', ''))}</small><b>${me ? `#${me.rank}` : '—'}</b><span>${esc(m.fmt(st[k][P]))}</span></button>`; }
    h += `</div>`;
    const rk = ranking(G, key, st); const hs = history(G);
    // the graph: you and the five leaders on this measure (colour follows the nation: you are always blue)
    const ids = [P, ...rk.filter(x => x.i !== P).slice(0, 5).map(x => x.i)];
    h += `<div class="sec"><h3>${esc(M.name)} over time</h3>`;
    if (hs.t.length < 2) h += `<p class="note">History builds up week by week. Come back after a couple of weeks of play.</p>`;
    else {
      const Wd = 380, Ht = 220, L = 50, R = 8, T = 8, B = 22; const ts = hs.t; const t0 = ts[0], t1 = ts.at(-1);
      const rows = ids.map((i, k) => ({ i, name: nm(G, i), col: COL[k], v: hs[key].map(a => a[i] ?? 0) }));
      const vmax = Math.max(1e-9, ...rows.flatMap(r => r.v)) * 1.05; const X = t => L + (t - t0) / Math.max(1, t1 - t0) * (Wd - L - R); const Y = v => T + (1 - v / vmax) * (Ht - T - B);
      let g = ''; for (let q = 0; q <= 4; q++) { const v = vmax * q / 4; g += `<line class="sgr" x1="${L}" x2="${Wd - R}" y1="${Y(v)}" y2="${Y(v)}"/><text class="sax" x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${esc(M.fmt(v))}</text>`; }
      for (const t of [t0, (t0 + t1) / 2, t1]) g += `<text class="sax" x="${X(t)}" y="${Ht - 6}" text-anchor="${t === t0 ? 'start' : t === t1 ? 'end' : 'middle'}">${esc(fmtDate(t).replace(/ \d\d:\d\d$/, ''))}</text>`;
      for (const r of [...rows].reverse()) g += `<polyline class="sln${r.i === P ? ' me' : ''}" stroke="${r.col}" points="${r.v.map((v, j) => `${X(ts[j]).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')}"/>`;
      g += `<line id="sgx" class="sgx" y1="${T}" y2="${Ht - B}" x1="-10" x2="-10"/>`;
      this._sg = { ts, rows, X, L, R, Wd, fmt: M.fmt };
      h += `<div class="sgw"><svg id="sgraph" viewBox="0 0 ${Wd} ${Ht}" role="img" aria-label="${esc(M.name)} history">${g}</svg><div id="sgtip" class="sgtip hidden"></div></div>`;
      h += `<div class="slg">${rows.map(r => `<span><i style="background:${r.col}"></i>${r.i === P ? '<b>' : ''}${esc(r.name)}${r.i === P ? '</b>' : ''}</span>`).join('')}</div>`;
    }
    h += `</div>`;
    // the ranking table (also the accessible view of the graph)
    const top = rk.slice(0, 15); const mine = rk.find(x => x.i === P); if (mine && !top.includes(mine)) top.push(mine);
    h += `<div class="sec"><h3>${esc(M.name)} ranking</h3><table class="stab"><tr><th>#</th><th>Nation</th><th>${esc(M.name)}</th><th>Change</th></tr>`;
    h += top.map(x => { const gr = growth(G, key, x.i); return `<tr class="${x.i === P ? 'me' : ''}"><td>${x.rank}</td><td>${esc(nm(G, x.i))}</td><td>${esc(M.fmt(x.v))}</td><td class="${gr == null ? '' : gr >= 0 ? 'up' : 'dn'}">${gr == null ? '—' : `${gr >= 0 ? '+' : ''}${(gr * 100).toFixed(1)}%`}</td></tr>`; }).join('');
    h += `</table><p class="note">Change is since records began${hs.t.length ? ` (${esc(fmtDate(hs.t[0]).replace(/ \d\d:\d\d$/, ''))})` : ''}. Military power counts every unit's strength, scaled by its health.</p></div>`;
    h += this.scoreHTML(); // the score ranking (empire.js)
    { const pr = achProgress(G); const got = pr.filter(x => x.done).length;
      h += `<div class="sec"><h3>Achievements <small>${got} of ${pr.length}</small></h3><p class="note">There is no victory screen in War. These are goals measured against where your nation began.</p>`;
      for (const cat of [...new Set(pr.map(x => x.a.cat))]) {
        h += `<div class="achc">${esc(cat)}</div>` + pr.filter(x => x.a.cat === cat).sort((a, b) => (b.done - a.done) || (b.cur / b.goal - a.cur / a.goal)).map(x => { const f = Math.max(0, Math.min(1, x.cur / x.goal));
          return `<div class="ach${x.done ? ' done' : ''}"><div class="row"><span><b>${esc(x.a.name)}</b></span><span>${x.done ? `<small>${esc(fmtDate(x.t).replace(/ \d\d:\d\d$/, ''))}</small>` : `<small>${Math.floor(f * 100)}%</small>`}</span></div><small>${esc(x.a.desc)}</small>${x.done ? '' : `<div class="achb"><i style="width:${(f * 100).toFixed(0)}%"></i></div>`}</div>`; }).join('');
      }
      h += `</div>`; }
    return h;
  }
  // a force in real terms: troops for armies, aircraft for air wings, ships for fleets
  sizeLabel(units) { const cls = units.map(u => UNITS[u.t].cls); if (cls.length && cls.every(c => c === 'air')) return `${fmtK(aircraftOf(units))} aircraft`; if (cls.length && cls.every(c => c === 'naval')) return `${shipsOf(units)} ships, ${fmtK(personnel(units))} crew`; return `${fmtK(personnel(units))} troops`; }
  helpHTML() { return handbookHTML(this._hbq || '', this._hbOpen || null); }
  natName() { return this.G.W.countries[this.G.W.codes[this.P]].name; }
  tour() { this.residence?.leave(); if (this.front?.on) this.front.toggle(false); this.close(); this.openTab(null); (this._tour ||= new Tour(this)).start(); }
  tourCapital() { this.close(); this.openTab(null); const c = this.G.S.nations[this.P].cap; this.map.focus(c, 3); this.map.sel = c; this.map.dirty = true; }
  tourArmy() { this.openTab(null); const a = this.G.S.armies.filter(a => a.o === this.P && a.loc < this.G.W.P).sort((x, y) => y.u.length - x.u.length)[0]; this.close(); if (a) this.map.focus(a.loc, 3); }
  offerTour() {
    if (tourSeen()) return;
    this.modal(`<h2 class="ttl">New to War?</h2><p>A three-minute guided tour shows you around: resources, time, the map, your armies and the command panels. You can take it any time from the Handbook (book icon) or the Menu.</p><div class="actions"><button class="btn-blue" data-m="ok">Take the tour</button><button data-m="no">Not now</button></div>`, k => { this.closeModal(); if (k === 'ok') this.tour(); else { try { localStorage.setItem('im-tour', 'done'); } catch { } } });
  }
  logHTML() {
    const S = this.G.S; const P = this.P; const f = this.logFilter;
    const ok = l => f === 'all' ? true : f === 'mine' ? (l.a === P || l.b === P || ['build', 'loss', 'capture', 'battle', 'msg'].includes(l.kind)) : f === 'war' ? ['war', 'nuke', 'battle', 'loss', 'capture', 'peace', 'district-control'].includes(l.kind) : ['diplo', 'peace', 'msg'].includes(l.kind);
    let h = `<div class="kick">Event log</div><h2 class="ttl">World events</h2><div class="actions">${[['all', 'All'], ['mine', 'Yours'], ['war', 'War'], ['diplo', 'Diplomacy']].map(([k, l]) => `<button data-act="lf" data-f="${k}" class="${f === k ? 'btn-blue' : ''}">${l}</button>`).join('')}</div>`;
    for (const l of S.log.filter(ok).slice(-120).reverse()) h += `<div class="log ${l.kind}"><time>${esc(fmtDate(l.t))}</time><b>${esc(l.msg)}</b>${l.bid && this.findBattle(l.bid) ? ` <button class="mini" data-act="breport" data-id="${l.bid}">Report</button>` : ''}</div>`;
    return h;
  }
  onDrawerInput(e) {
    if(e.target.id==='techBranch' && e.target.value!=='') {
      const v=this._tt, br=BRANCHES[+e.target.value];
      v.x=10; v.y=16-techLayout().bands[br]*v.k;
      $('#ttg').setAttribute('transform',`translate(${v.x},${v.y}) scale(${v.k})`);
      e.target.value='';
      return;
    }
    if (e.target.id === 'cvt') { this._cvT = +e.target.value; this._dh = null; this.renderDrawer(); return; }
    if (e.target.id === 'hbq') { this._hbq = e.target.value; const pos = e.target.selectionStart; this._dh = null; this.renderDrawer(); const n = $('#hbq'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } return; }
    if (e.target.id === 'rwmine') { realState(this.G).mine = e.target.value; return; }
    if (e.target.id === 'rwtext') { this._rwText = e.target.value; return; }
    const t = e.target;
    if (t.dataset.bud) { const n = this.me; const k = t.dataset.bud; let v = +t.value / 100; if (k === 'wel' && underIMF(this.G, this.P)) v = Math.min(v, 0.05); /* IMF conditions */ const others = ['res', 'dev', 'wel'].filter(x => x !== k).reduce((s, x) => s + n.budget[x], 0); v = Math.min(v, 0.9 - others); n.budget[k] = Math.max(0, v); const lab = t.previousElementSibling?.lastElementChild; if (lab) lab.textContent = Math.round(n.budget[k] * 100) + '%'; }
    if (t.dataset.in === 'unk' || t.dataset.in === 'una' || t.dataset.in === 'unb') { const f = this._unf ||= { k: 'condemn', a: null, b: null }; const v = t.value; if (t.dataset.in === 'unk') f.k = v; else f[t.dataset.in.slice(2)] = v === '' ? null : +v; this._dh = null; this.renderDrawer(); return; }
    if (['fft', 'ffk', 'ffa'].includes(t.dataset.in)) { (this._ff ||= {})[t.dataset.in.slice(2)] = t.value; this._dh = null; this.renderDrawer(); return; }
    if (t.dataset.in === 'vtgt') { this._vt = +t.value; this._dh = null; this.renderDrawer(); return; }
    if (t.dataset.in === 'denemy') { setMedia(this.G, this.P, 'enemy', +t.value); this._dh = null; this.renderDrawer(); return; }
    if (t.dataset.in === 'dq') { this._dq = t.value; const pos = t.selectionStart; this._dh = null; this.renderDrawer(); const inp = $('#drawer input[data-in=dq]'); if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); } }
    if (t.id === 'msgBox') this._draft = t.value;
  }
  async onDrawer(e) {
    const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act; const G = this.G; const S = G.S; const P = this.P; const i = this.dip;
    let r;
    switch (act) {
      case 'resume-assault':
        this.openTab(null);if(this.residence.active)this.residence.leave(false);
        return this.resumeFieldOrder();
      case 'operation-level':case 'operation-limit':case 'operation-decision': {
        const id=+b.dataset.id,v=b.dataset.v,k=b.dataset.k;
        if(act==='operation-decision'&&v==='withdraw')return this.modal('<h2 class="ttl">Confirm withdrawal?</h2><p>Return by a safe approved route.</p><button data-m="yes">Withdraw</button><button data-m="no">Cancel</button>',key=>{this.closeModal();if(key==='yes'){const q=decideOperation(G,id,v);this.toast(q.msg,!q.ok);this.renderDrawer();}});
        const q=act==='operation-level'?setOperationLevel(G,id,v):act==='operation-limit'?setOperationLimit(G,id,k,k==='loss'?+v:v):decideOperation(G,id,v);
        this.toast(q.msg,!q.ok);this.renderDrawer();return;
      }
      case 'operation-support': {
        const r=activeAssaults(S).find(r=>r.id===+b.dataset.id&&r.owner===P);
        if(!r)return;
        const rows=supportChoices(G,r);
        return this.modal('<h2 class="ttl">Joint support · #'+r.id+'</h2><p>Choose an available formation. Arrival uses campaign hours. Costs and readiness are rechecked before launch.</p>'+
          rows.map((q,i)=>'<button class="opcard" data-m="support-'+i+'" '+(q.reason?'disabled':'')+'><b>'+esc(SUPPORT_NAMES[q.kind])+' · #'+q.army+'</b><br><small>'+
            (q.stage!=null?' • '+esc(pn(G,q.stage)):'')+(q.escort?' · Escort #'+q.escort:'')+
            (q.reason?' · '+esc(q.reason):' · '+q.hours+' h · '+q.oil+' oil'+(q.money?' · $'+q.money.toFixed(3)+'B':'')+
              ' · Capacity '+q.capacity+(q.remaining!=null?' · '+q.remaining+' transports remaining':'')+(q.ready?' · Ready again in '+(q.ready-S.t)+' h':''))+'</small></button>').join('')+
            (rows.length?'':'<p>No support formations available.</p>')+'<button data-m="cancel">Cancel</button>',key=>{
          this.closeModal();if(key.startsWith('support-')){const q=rows[+key.slice(8)];if(q){const z=requestSupport(G,r.id,q.kind,q.army,q.stage,q.escort);this.toast(z.msg,!z.ok);this.renderDrawer();}}
        });
      }
      case 'operation-support-cancel': {
        const z=cancelSupport(G,+b.dataset.id,+b.dataset.q);this.toast(z.msg,!z.ok);this.renderDrawer();return;
      }
      case 'operation-reinforce': {
        const id=+b.dataset.id,r=activeAssaults(S).find(x=>x.id===id&&x.owner===P);
        if(!r)return;
        const candidates=reinforcementCandidates(G,r);
        return this.modal('<h2 class="ttl">Authorize reinforcement</h2><p>Select an unassigned formation with an approved route.</p>'+
          candidates.map(a=>'<button data-m="unit-'+a.id+'">#'+a.id+' · '+esc(pn(G,a.loc))+' · '+esc(orderStrength([a]))+'</button>').join('')+
          (candidates.length?'':'<p>No eligible formations.</p>')+'<button data-m="cancel">Cancel</button>',key=>{this.closeModal();if(key.startsWith('unit-')){const q=reinforceAssault(G,id,+key.slice(5),true);this.toast(q.msg,!q.ok);this.renderDrawer();}});
      }
      case 'follow-assault': {
        const r=activeAssaults(S).find(x=>x.id===+b.dataset.id);
        if(!r)return this.toast('Operation already closed.');
        this.openTab(null);
        if(this.residence.active)this.residence.leave(false);
        this.map.focus(r.dest,5);
        if(S.fronts[r.dest])return this.openLocalCity(r.dest);
        const a=S.armies.find(a=>a.o===P&&r.ids.includes(a.id));
        if(a){this.map.focus(a.loc,5);this.openArmy(a);}
        return;
      }
      case 'withdraw-assault': {
        const id=+b.dataset.id;
        return this.modal('<h2 class="ttl">Withdraw from operation #'+id+'?</h2><p>Halt on friendly ground or return to a safe province.</p><button data-m="withdraw">Withdraw</button><button data-m="cancel">Cancel</button>',key=>{
          this.closeModal();
          if(key==='withdraw'){const result=withdrawAssault(G,id);this.toast(result.msg,!result.ok);this.renderDrawer();}
        });
      }
      case 'recon-target': {
        const a=S.armies.find(a=>a.o===P&&a.id===+b.dataset.id);
        if(!a||a.mis||a.path.length)return this.toast('Wing unavailable',true);
        this.openTab(null);this.openArmy(a);this.map.focus(a.loc,3);this.setMove(true,'recon');return;
      }
      case 'watch-battle': {
        const p=+b.dataset.p;
        if(!S.fronts[p])return this.toast('This battle has ended.');
        const room=this.residence,wasOpen=room?.active;
        this.openTab(null);
        if(wasOpen){room.el.hidden=true;document.body.classList.remove('in-office');}
        this.openLocalCity(p,()=>{
          if(wasOpen){room.el.hidden=false;document.body.classList.add('in-office');room.refresh();}
          this.openTab('feeds');
        });return;
      }
      case 'review-release': {
        const p=Number($('#reviewTerritory')?.value);
        if(!Number.isInteger(p)||!atWar(G,P,S.prov.o[p]))return this.toast('The situation has changed.',true);
        return this.nukeModal(p);
      }
      case 'business':this.toast(businessAction(G,b.dataset.key,Number(document.getElementById('summitHost')?.value)));this._dh=null;this.renderDrawer();return;
      case 'decision-history': {
        const stamp=t=>'Day '+(1+Math.floor(t/24))+' · '+String(t%24).padStart(2,'0')+':00';
        const rows=(S.decisions||[]).map(r=>'<article class="sec"><small>'+stamp(r.t)+'</small><h3>'+esc(r.title)+'</h3>'+
          '<p>'+esc(r.action)+'</p>'+(r.warning?'<p class="note">At the time · '+esc(r.warning)+'</p>':'')+
          r.events.map(x=>'<p><b>'+stamp(x.t)+'</b> · '+esc(x.text)+'</p>').join('')+
          (r.pending?'<small>Follow-up pending</small>':'')+'</article>');
        return this.modal('<button data-m="close">Back to brief</button><h2 class="ttl">Decision history</h2>'+rows.join(''),()=>this.closeModal());
      }
      case 'meeting':return meeting(this,S.presidency?.items.find(m=>m.id===+b.dataset.id));
      case 'morning-log':return this.morningLog();
      case 'morning-later':
        if(S.morning?.status==='pending')S.morning.status='postponed';
        this.renderDrawer();return;
      case 'morning-start':{
        const m=S.morning;
        if(!startMeeting(S,m)){this.renderDrawer();return;}
        const valid=()=>this.G===G&&S.morning===m&&dayOf(S)===m.day;
        await conference(this,{morning:m,valid});
        if(this.G===G&&this.tab==='brief')this.renderDrawer();
        return;
      }
      case 'desk': {
        const {dest,envoy,front}=b.dataset;
        if(front!=null) { this.openTab(null); this.map.focusDistrict(+front); this.openProvince(+front); }
        else if(envoy!=null) this.openDiplo(+envoy);
        else { if(dest==='diplo') this.dip=null; this.openTab(dest); }
        return;
      }
      case 'forces': return this.forceDesk();
      case 'commander-call': return conference(this);
      case 'posture': return this.posturePanel();
      case 'fly': return this.flightPlanner();
      case 'all-strikes': return this.modal('<h2 class="ttl">Strike reports</h2>'+S.strikes.map(r=>this.strikeCard(r).replace('data-act="bfocus"','data-m="show"')).join('')+'<button data-m="close">Close</button>',(k,b)=>{
        this.closeModal();
        if(k==='show'){this.openTab(null);this.map.focus(+b.dataset.p,4);this.openProvince(+b.dataset.p);}
      });
      case 'post-force': return this.garrisonPlanner();
      case 'recall-force': {
        const a=S.armies.find(x=>x.id===+b.dataset.id && x.o===P);
        if(!a || !station(G,a)) return this.toast('This formation has moved.',true);
        const result=moveArmy(G,a,this.me.cap);
        this.toast(result.ok?'Returning to '+pn(G,this.me.cap):result.msg,!result.ok);
        this.renderDrawer(); return;
      }
      case 'closeTab': this.openTab(null); return;
      case 'opcancel': { const op = (S.ops || []).find(o => o.id === +b.dataset.id); if (op) cancelOp(G, op, 'by your order'); this.renderDrawer(); return; }
      case 'oppush': { const op = (S.ops || []).find(o => o.id === +b.dataset.id); if (op) { const rr = pushThrough(G, op); if (rr.ok) this.toast(`Pushed through: ${rr.army.u.length} vehicle${rr.army.u.length === 1 ? '' : 's'} in ${pn(G, op.to)}`); } this.renderDrawer(); return; }
      case 'breport': this.battleReport(+b.dataset.id); return;
      case 'rview': this._rv = b.dataset.k; break;
      case 'rcat': this._rcat = b.dataset.k; break;
      case 'gcand': this._gc = this._gc === b.dataset.r ? null : b.dataset.r; break;
      case 'gappoint': r = appoint(G, P, b.dataset.r, +b.dataset.k); if (r.ok) { sfx('build'); this.toast(r.msg); this._gc = null; } break;
      case 'gdismiss': r = dismiss(G, P, b.dataset.r); if (r.ok) this.toast(r.msg); break;
      case 'gfund': { const a = govOf(G, P).agencies[b.dataset.k]; setFunding(G, P, b.dataset.k, a.fund + +b.dataset.d); break; }
      case 'gpurge': r = purge(G, P, b.dataset.k); if (r.ok) { sfx('alert'); this.toast(r.msg); } break;
      case 'gover': r = oversight(G, P, b.dataset.k); if (r.ok) { sfx('build'); this.toast(r.msg); } break;
      case 'gplac': r = placate(G, P, b.dataset.k); if (r.ok) { sfx('build'); this.toast(r.msg); } break;
      case 'greform': r = reform(G, P, b.dataset.d); if (r.ok) { sfx('alert'); this.toast(r.msg); } break;
      case 'cpol': { const k = b.dataset.k; const c = S.crime.nat[P]; const v = b.dataset.v != null ? b.dataset.v : (k === 'aml' ? !c.aml : c[k] + +b.dataset.d); setPolicy(G, P, k, ['police', 'border', 'treat'].includes(k) ? +v : v); break; }
      case 'iact': r = INC.act(G, +b.dataset.id, b.dataset.k); if (r.ok) { sfx(b.dataset.k === 'war' ? 'alert' : 'order'); this.toast(r.msg); this.map.ownersChanged?.(); } break;
      case 'iinv': r = INC.investigate(G, +b.dataset.id); if (r.ok) { sfx('order'); this.toast(r.msg); } break;
      case 'idis': r = INC.dismiss(G, +b.dataset.id); if (r.ok) this.toast(r.msg); break;
      case 'iff': { const f = this._ff || {}; r = INC.stageFalseFlag(G, P, +f.t, f.k || 'border', f.a || 'foreign'); if (r.ok) { sfx('alert'); this.toast(r.msg); } break; }
      case 'vrc': r = IV.regimeChange(G, P, +b.dataset.n, { purge: b.dataset.k === 'purge' }); if (r.ok) { sfx('alert'); this.toast(r.msg); this.map.ownersChanged?.(); } break;
      case 'vpurge': r = IV.setPurge(G, P, +b.dataset.n); if (r.ok) this.toast(r.msg); break;
      case 'vrecon': r = IV.reconstruct(G, P, +b.dataset.n); if (r.ok) { sfx('order'); this.toast(r.msg); } break;
      case 'velect': r = IV.holdElections(G, P, +b.dataset.n); if (r.ok) { sfx('order'); this.toast(r.msg); } break;
      case 'vtalks': r=IV.negotiateRelief(G,P,+b.dataset.n);this.toast(r.msg,!r.ok);break;
      case 'vleave': r = IV.leave(G, P, +b.dataset.n); if (r.ok) this.toast(r.msg); break;
      case 'vstrike': r = IV.precisionStrike(G, P, +b.dataset.n, b.dataset.k); if (r.ok) { sfx('alert'); this.toast(r.msg); } break;
      case 'vnfz': r = IV.toggleNfz(G, P, +b.dataset.n); if (r.ok) { sfx('order'); this.toast(r.msg); } break;
      case 'vswift': r = b.dataset.k === 'off' ? IV.restoreBanks(G, P, +b.dataset.n) : IV.cutBanks(G, P, +b.dataset.n); if (r.ok) { sfx('order'); this.toast(r.msg); } break;
      case 'vseize': r = IV.seizeReserves(G, P, +b.dataset.n); if (r.ok) { sfx('order'); this.toast(r.msg); } break;
      case 'vproxy': r = IV.backProxy(G, P, +b.dataset.n, b.dataset.k); if (r.ok) { sfx('order'); this.toast(r.msg); } break;
      case 'vdrop': r = IV.dropProxy(G, P, +b.dataset.id); if (r.ok) this.toast(r.msg); break;
      case 'tset': { const x = TR.ctOf(G, P); r = TR.setCT(G, P, b.dataset.k, x[b.dataset.k] + +b.dataset.d); break; }
      case 'traid': r = TR.raid(G, P, +b.dataset.id, +b.dataset.n); if (r.ok) { sfx('alert'); this.toast(r.msg); } break;
      case 'tdrone': r = TR.droneStrike(G, P, +b.dataset.id); if (r.ok) { sfx('alert'); this.toast(r.msg); } break;
      case 'eg': { const d2 = b.dataset; const op = d2.op;
        r = op === 'pact' ? EG.joinPact(G, P) : op === 'leave' ? EG.leavePact(G, P) : op === 'sab' ? EG.sabotage(G, P, +d2.t, cyDefense(G, +d2.t)) : op === 'law' ? EG.proposeLaw(G, P, d2.v) : op === 'drop' ? EG.orbitalDrop(G, P, +d2.p) : op === 'asat' ? EG.asatFleet(G, P, +d2.t) : op === 'share' ? EG.shareSite(G, P, +$('#egShareS').value, +$('#egShareA').value) : null;
        if (r) { this.toast(r.msg, !r.ok); sfx(r.ok ? 'click' : 'error'); if (op === 'drop' && r.ok) this.map.ownersChanged?.(); } r = null; this._dh = null; break; }
      case 'fset': r = FR.setFrontier(G, P, b.dataset.k, b.dataset.v != null && isNaN(+b.dataset.v) ? b.dataset.v : (FR.frOf(G, P)[b.dataset.k] || 0) + +(b.dataset.d || 0)); if (r.ok) sfx('click'); break;
      case 'sbody': this._sb = b.dataset.k; break;
      case 'sport': r = CO.buildPort(G, P); if (r.ok) { sfx('order'); this.toast(r.msg); } break;
      case 'sship': r = CO.buildShips(G, P, b.dataset.k, +(b.dataset.n || 1)); if (r.ok) { sfx('order'); this.toast(r.msg); } break;
      case 'ssend': r = CO.sendFleet(G, P, +b.dataset.f, b.dataset.k, b.dataset.w || 'all', b.dataset.site != null ? { k: b.dataset.o, site: +b.dataset.site } : null); if (r.ok) { sfx('order'); this.toast(r.msg); } break;
      case 'scol': r = CO.colonize(G, P, +b.dataset.site); if (r.ok) { sfx('capture'); this.toast(r.msg); } break;
      case 'sinv': { const s = CO.siteById(G, +b.dataset.site); const go = () => { const r2 = CO.invade(G, P, +b.dataset.site); this.toast(r2.msg, !r2.ok || !r2.won); this._dh = null; this.renderDrawer(); }; if (s && s.o >= 0 && s.o !== P && !atWar(G, P, s.o)) { this.warPrompt(s.o, go); return; } go(); return; }
      case 'sfort': r = CO.fortify(G, P, +b.dataset.site); if (r.ok) { sfx('order'); this.toast(r.msg); } break;
      case 'sorb': r = CO.orbitalStrike(G, P, +b.dataset.p); if (r.ok) { sfx('alert'); this.toast(r.msg); this.map.ownersChanged?.(); } break;
      case 'eset': { const e = LV.econOf(G, P); const k = b.dataset.k; let v = b.dataset.v; if (b.dataset.d != null) v = (k === 'rate' ? e.rate : k === 'subE' ? e.subs.energy : k === 'subF' ? e.subs.food : e[k]) + +b.dataset.d; if (k === 'border') v = v === '1'; r = LV.setLiving(G, P, k, v); if (r.ok && r.msg) { sfx('order'); this.toast(r.msg); } break; }
      case 'edrive': r = LV.corruptionDrive(G, P, b.dataset.k); if (r.ok) { sfx('alert'); this.toast(r.msg); } break;
      case 'lprop': r = proposeLaw(G, P, b.dataset.k, b.dataset.v); if (r.ok) { sfx('order'); this.toast(r.msg); } break;
      case 'lpack': r = packCourts(G, P); if (r.ok) { sfx('alert'); this.toast(r.msg); } break;
      case 'lmove': r = answerMove(G, P, +b.dataset.id, b.dataset.how); if (r.ok) { sfx('order'); this.toast(r.msg); } break;
      case 'lrel': r = setReligion(G, P, b.dataset.k, b.dataset.v); if (r.ok && r.msg) this.toast(r.msg); break;
      case 'legislation': return legislationClick(this,b);
      case 'lawmaking': this.openTab('laws'); $('#drawer').scrollTop=0; return;
      case 'lcat': this._lcat = b.dataset.k; break;
      case 'dset': { const m = mediaOf(G, P); const k = b.dataset.k; const v = b.dataset.v != null ? b.dataset.v : m[k] + +b.dataset.d; r = setMedia(G, P, k, k === 'theme' || k === 'lic' || k === 'plat' ? v : +v); if (r.ok && r.msg) this.toast(r.msg); break; }
      case 'dcamp': { const tgt = b.dataset.k === 'war' ? (mediaOf(G, P).enemy ?? +($('#drawer select[data-in=denemy]')?.value ?? -1)) : null; r = campaign(G, P, b.dataset.k, tgt); if (r.ok) { sfx('order'); this.toast(r.msg); } break; }
      case 'dop': r = covertOp(G, P, +b.dataset.n, b.dataset.k, b.dataset.w); if (r.ok) { sfx('order'); this.toast(r.msg); } break;
      case 'mpol': r = setMigPolicy(G, P, b.dataset.k, b.dataset.v); if (r?.ok && r.msg) { sfx(['residents', 'firstgen'].includes(b.dataset.v) ? 'alert' : 'click'); this.toast(r.msg); } break;
      case 'mquota': setMigPolicy(G, P, 'quota', S.migr.nat[P].quota + +b.dataset.d); break;
      case 'mborder': { const c = S.crime.nat[P]; setPolicy(G, P, 'border', c.border + +b.dataset.d); break; }
      case 'mdeal': r = holdDeal(G, P, +b.dataset.n); if (r.ok) { sfx('build'); this.toast(r.msg); } break;
      case 'mopen': r = openBorder(G, P, +b.dataset.n); if (r.ok) { sfx('alert'); this.toast(r.msg); } break;
      case 'mtake': r = takeRefugees(G, P, +b.dataset.n, 50000, S.ref || {}); if (r.ok) { sfx('build'); this.toast(r.msg); } break;
      case 'cjoint': r = jointOps(G, P, +b.dataset.n); if (r.ok) { sfx('order'); this.toast(r.msg); } break;
      case 'cextr': r = extradition(G, P, +b.dataset.n); if (r.ok) { sfx('build'); this.toast(r.msg); } break;
      case 'cdesig': r = designate(G, P, +b.dataset.n); if (r.ok) { sfx('alert'); this.toast(r.msg); } break;
      case 'cstrike': r = strikeLabs(G, P, +b.dataset.n); if (r.ok) { sfx('nuke'); this.toast(r.msg); this.map.invalidate(); } break;
      case 'gorder': { const o = govOf(G, P).orders; o[b.dataset.k] = !o[b.dataset.k]; break; }
      case 'inspect-fleet':{
        const a=S.armies.find(x=>x.id===+b.dataset.id&&x.o===P);
        if(a){this.openTab(null);this.map.focus(a.loc,3);this.openArmy(a);}
        return;
      }
      case 'investigate-source': {
        if(!investigate(G,+b.dataset.country))this.toast('Review unavailable or insufficient funding',true);
        this._dh=null;this.renderDrawer();return;
      }
      case 'verify-report': {
        if(!requestCheck(G,+b.dataset.p,b.dataset.source))this.toast('Source unavailable',true);
        this._dh=null;this.renderDrawer();return;
      }
      case 'bfocus': { const p = +b.dataset.p; if (p >= 0) { this.openTab(null); this.map.focus(p, Math.max(this.map.cam.k, 2.2)); this.openProvince(p); } return; }
      case 'ttz': { const v = this._tt; v.k = Math.max(0.25, Math.min(2.5, v.k * +b.dataset.k)); const g = $('#ttg'); if (g) g.setAttribute('transform', `translate(${v.x},${v.y}) scale(${v.k})`); return; }
      case 'tech': if (this._ttMoved) { this._ttMoved = false; return; } r = buyTech(G, P, b.dataset.id); if (r.ok) this.toast(`Researched ${TECH_BY_ID[b.dataset.id].name}`); break;
      case 'nukeprod': this.me.nukeProd = b.checked; return;
      case 'leavenpt': r = leaveNPT(G, P, nukeCtx(G)); if (r.ok) this.toast(r.msg, true); break;
      case 'mkt': r = trade(G, P, b.dataset.k, +b.dataset.q); if (r.ok) { sfx('build'); this.toast(r.msg); } break;
      case 'devpath': r = choosePath(G, P, b.dataset.k); if (r.ok) this.toast(r.msg); break;
      case 'borrow': r = borrow(G, P, +b.dataset.a); if (r.ok) this.toast(r.msg); break;
      case 'repay': r = repay(G, P, +b.dataset.a); if (r.ok) this.toast(r.msg); break;
      case 'imf': r = acceptIMF(G, P); if (r.ok) this.toast(r.msg); break;
      case 'doctrine': r = setDoctrine(G, P, b.dataset.k); if (r.ok) this.toast(r.msg); break;
      case 'mslbuy': { const r = buyMissiles(this.G, this.P, b.dataset.k, +b.dataset.n); sfx(r.ok ? 'build' : 'error'); this.toast(r.msg, !r.ok); this.renderDrawer?.(); return; }
      case 'nat': this.openDiplo(+b.dataset.n); return;
      case 'back': this.dip = null; break;
      case 'focus': this.residence?.leave(); this.map.focus(S.nations[i].cap, 2.5); return;
      case 'armyF': { const a = S.armies.find(x => x.id === +b.dataset.id); if (a) { this.openArmy(a); this.map.focus(a.loc); } return; }
      case 'lf': this.logFilter = b.dataset.f; break;
      case 'cancelT': cancelTreaty(G, P, i, b.dataset.t); break;
      case 'sanction': sanction(G, P, i); break;
      case 'war': {
        const aims=availableAims(G,P,i);
        this.modal('<h2 class="ttl">Declare war on '+esc(nm(G,i))+'?</h2><p>Allies may intervene. International standing will fall.'+
          (hasTreaty(G,P,i,'nap')?' Breaking the non-aggression pact will be seen as betrayal.':'')+
          '</p><label>War aim <select id="warAim">'+aims.map((x,k)=>'<option value="'+k+'">'+esc(x.label)+'</option>').join('')+
          '</select></label><p>Conditions are assessed when hostilities end.</p><div class="actions"><button class="btn-red" data-m="ok">Declare war</button><button data-m="no">Cancel</button></div>',k=>{
          const aim=aims[+$('#warAim').value];
          this.closeModal();
          if(k==='ok'){declareWar(G,P,i,undefined,aim);this.map.ownersChanged();this.renderDrawer();}
        });return;
      }
      case 'aid': this.aidModal(i); return;
      case 'draftDispatch': {
        const box=$('#msgBox');
        box.value=this._draft=b.dataset.text;
        box.focus(); return;
      }
      case 'counterDispatch': {
        const o=S.offers?.find(x=>x.id===+b.dataset.id);
        if(!o || !offerDeal(o)) return;
        this._deal={ai:o.from,d:structuredClone(offerDeal(o)),note:'',resp:null,dispatch:o.id};
        return this.dealModal(o.from,true);
      }
      case 'offerYes': case 'offerNo': {
        const o = (S.offers || []).find(x => x.id === +b.dataset.id); if (!o) return;
        const important=[o.type,...(offerDeal(o)?.terms||[])].find(t=>['alliance','peace'].includes(t));
        if(act==='offerYes' && important && !await conference(this,{country:o.from,proposal:important,valid:()=>S.offers.includes(o)}))return;
        if(offerDeal(o)) {
          const result=decideOffer(G,o.id,act==='offerYes');
          this.toast(result.msg,!result.ok); this.map.ownersChanged(); this.renderBadges(); this._scrollThread=true;
          break;
        }
        S.offers = S.offers.filter(x => x !== o);
        if (act === 'offerYes') { if (o.type === 'jointcol') { const r3 = EG.shareSite(G, o.from, o.sid, P); this.toast(r3.msg, !r3.ok); } else if (o.type === 'sitepeace') { const s3 = S.cos?.sites[o.sid]; if (s3 && s3.o === o.from) { s3.o = P; s3.q = null; } makePeace(G, o.from, P); this.toast(`Peace with ${nm(G, o.from)}: ${s3?.name || 'the settlement'} is ours`); } else { if (o.type === 'peace') makePeace(G, o.from, P); else addTreaty(G, o.from, P, o.type); this.toast(`${PROPOSAL_LABEL[o.type]} with ${nm(G, o.from)} signed`); } }
        else S.op[o.from * G.W.N + P] -= 3;
        this.map.ownersChanged(); break;
      }
      case 'ugAll': this._ugAll = !this._ugAll; break;
      case 'opsTake': { const r = MIS.accept(G, +b.dataset.id); this.toast(r.msg, !r.ok); break; }
      case 'opsDrop': { MIS.abandon(G, +b.dataset.id); this.toast('Mission abandoned', true); break; }
      case 'cvGo': { const r = MIS.launchCovert(G, +(this._cvT ?? b.dataset.j), b.dataset.k); this.toast(r.msg, !r.ok); break; }
      case 'cardGo': return this.reviewCard(b);
      case 'endSession': this.endSession(); return;
      case 'secOn': { const x = SEC.secOf(G); x.on = !x.on; this.toast(x.on ? 'Security commander on' : 'Security commander off: deadlines you miss resolve on their own', !x.on); break; }
      case 'secFall': { const x = SEC.secOf(G); x.fallback = x.fallback === 'cheap' ? 'refuse' : 'cheap'; break; }
      case 'secAlarm': this.alarmModal(); return;
      case 'ultOpen': { const u = SEC.ultimatums(G).find(x => x.id === +b.dataset.id); if (u) this.ultimatumModal(u); return; }
      case 'payDemand': { const d = S.demands[+b.dataset.k]; if (d) { gift(G, P, d.from, d.amt); S.demands.splice(+b.dataset.k, 1); } break; }
      case 'refuseDemand': { const d = S.demands[+b.dataset.k]; if (d) { S.op[d.from * G.W.N + P] -= 10; S.demands.splice(+b.dataset.k, 1); } break; }
      case 'summit':return conference(this,{country:i});
      case 'send': case 'propose': {
        const text = act === 'send' ? ($('#msgBox')?.value || '').trim() : ($('#msgBox')?.value || '').trim();
        const prop = act === 'propose' ? b.dataset.t : null; if (!text && !prop) return;
        if(['alliance','peace'].includes(prop) && !await conference(this,{country:i,proposal:prop,valid:()=>S.nations[i].alive && this.dip===i}))return;
        this.busy = true; this._draft = ''; this._scrollThread = true; this._dh = null; this.renderDrawer();
        try { await talk(G, i, text, prop); } finally { this.busy = false; this._scrollThread = true; this._dh = null; this.map.ownersChanged(); this.renderDrawer(); this.renderBadges(); }
        return;
      }
      case 'deal': this.dealModal(i); return;
      case 'nf': this._nf = b.dataset.k; break;
      case 'spyfund': r = fundNetwork(G, P, i); if (r.ok) this.toast(r.msg); break;
      case 'spyop': { r = runOp(G, P, i, b.dataset.k, b.dataset.k === 'tech' ? $('#stealTech')?.value : undefined); if (r.ok) { sfx(r.success ? 'build' : 'error'); this.toast(r.msg, !r.success); } break; }
      case 'cifund': r = fundCI(G, P); if (r.ok) this.toast(r.msg); break;
      case 'cyb': { r = cyberAttack(G, P, i, b.dataset.k); if (r.ok) { sfx(r.success ? 'build' : 'error'); this.toast(r.msg, !r.success); } break; }
      case 'asat': r = asatStrike(G, P, i); if (r.ok) { sfx(r.success ? 'build' : 'error'); this.toast(r.msg, !r.success); } break;
      case 'cydef': r = fundDefense(G, P); if (r.ok) this.toast(r.msg); break;
      case 'unvote': { const r = (S.un?.res || []).find(x => x.id === +b.dataset.id); if (r) r.pv = +b.dataset.v; break; }
      case 'unprop': { const f = this._unf; r = unPropose(G, P, f.k, f.a, f.b, ''); if (r.ok) { sfx('order'); this.toast(r.msg); r.r.pv = 1; this._unf = { k: f.k, a: null, b: null }; } break; }
      case 'sk': this._sk = b.dataset.k; this._dh = null; this.renderDrawer(); return;
      case 'rwon': { const R = realState(this.G); R.on = !R.on; this._dh = null; this.renderDrawer(); if (R.on) this.hooks.pullFeed?.(); return; }
      case 'rwyes': case 'rwno': { const r = decidePending(this.G, b.dataset.k, act === 'rwyes'); if (r) this.toast(r.msg, !r.ok); this._dh = null; this.renderDrawer(); this.map.ownersChanged?.(); return; }
      case 'rwread': { const text = ($('#rwtext')?.value || '').trim(); this._rwText = text; if (text.length < 12) { this.toast('Paste a headline or a paragraph first', true); return; } this.busy = true; this._dh = null; this.renderDrawer(); let r; try { r = await headlineToItem(this.G, text); } finally { this.busy = false; } if (r.error) this.toast(r.error, true); else this._rwItem = r.item; this._dh = null; this.renderDrawer(); return; }
      case 'rwdrop': this._rwItem = null; this._dh = null; this.renderDrawer(); return;
      case 'rwapply': { const out = applyRealItem(this.G, this._rwItem); this._rwItem = null; this._rwText = ''; if (out) this.toast(out.pending.length ? 'In the news. It involves your nation: decide above.' : out.applied.length ? `In this world now: ${out.applied.length} change${out.applied.length > 1 ? 's' : ''}` : 'In the news. Nothing changes in this world.'); this._dh = null; this.renderDrawer(); return; }
      case 'tour': this.tour(); return;
      case 'chi': this._chi = +b.dataset.k; this._dh = null; this.renderDrawer(); return;
      case 'papi': this._pap = +b.dataset.k; this._paperOpen = true; this._dh = null; this.renderDrawer(); return;
      case 'paper': this._pap = null; this._paperOpen = true; this._dh = null; this.renderDrawer(); $('#paper')?.scrollIntoView?.({ block: 'start' }); return;
      case 'chronai': { const e = chronicles(G)[+b.dataset.k]; this.busy = true; this._dh = null; this.renderDrawer(); let r = null; try { r = await chronicleClaude(G, e); } finally { this.busy = false; } if (!r) this.toast('The AI could not write the review just now'); this._dh = null; this.renderDrawer(); return; }
      case 'brief': { this.busy = true; this._dh = null; this.renderDrawer(); try { await briefing(G); } finally { this.busy = false; } this._dh = null; this.renderDrawer(); return; }
      case 'claudeon': { const st2 = await enableClaude(); this.toast(st2 === 'ready' ? 'Claude is on in this view: leaders decide and write with it.' : 'Claude access was not granted.', st2 !== 'ready'); break; }
      case 'claudeoff': disableClaude(); this.toast('Claude is off in this view.'); break;
      case 'aion': { const st = SG.localStore(); const set = SG.settings(st, aiIsSite()); set.on = !set.on; SG.saveSettings(st, set); this.toast(set.on ? 'AI leaders on: governments will review their strategy every few days.' : 'AI leaders off: built-in rules only.'); break; }
      case 'aibud': { const st = SG.localStore(); const set = SG.settings(st, aiIsSite()); set.budget = Math.max(50, Math.min(5000, set.budget + +b.dataset.d)); SG.saveSettings(st, set); break; }
      case 'airun': { const ask = aiAsk(); if (!ask) break; this._dh = null; const p = SG.runReview(G, ask, SG.localStore()); this.renderDrawer(); const res = await p; this.toast(res.used === 'ai' ? `${res.done.length} governments reviewed their strategy` : `The review failed: ${res.error || 'no answer'}`, res.used !== 'ai'); this.map.ownersChanged?.(); this.renderBadges(); break; }
      case 'consult': {
        this.busy = true; this._dh = null; this.renderDrawer();
        let res; try { res = await consult(G); } finally { this.busy = false; }
        const n = res?.results?.filter(x => x.msg || (x.action && x.action !== 'none')).length || 0;
        this.toast(n ? `${n} government${n > 1 ? 's' : ''} responded` : 'No government chose to act this week');
        this._dh = null; this.map.ownersChanged(); this.renderDrawer(); this.renderBadges(); return;
      }
    }
    if (r && !r.ok) this.toast(r.msg, true);
    this._dh = null; this.renderDrawer(); this.renderTop();
  }

  // ---------- negotiation: build a multi-item deal, see their likely view, propose, answer counter-offers ----------
  dealModal(ai, keep) {
    const G = this.G; const { S, W } = G; const P = this.P;
    const D = this._deal = keep && this._deal?.ai === ai ? this._deal : { ai, d: { give: [], get: [], terms: [] }, note: '', resp: null };
    const d = D.d; const war = atWar(G, ai, P);
    const provOpts = (o, other) => W.provinces.filter(q => q.id < W.P && S.prov.o[q.id] === o && S.nations[o].cap !== q.id && !d.give.concat(d.get).some(it => it.k === 'prov' && it.p === q.id))
      .map(q => [q.id, W.edges[q.id].some(e => S.prov.o[e.to] === other) ? 0 : 1, q.n]).sort((a, b) => a[1] - b[1] || a[2].localeCompare(b[2])).slice(0, 250);
    const techOpts = (from, to) => TECHS.filter(t => hasT(S.nations[from], t.id) && !hasT(S.nations[to], t.id) && !d.give.concat(d.get).some(it => it.k === 'tech' && it.id === t.id));
    const col = (side, from, to, title) => {
      let h = `<div class="dcol"><h3>${title}</h3>`;
      h += d[side].length ? d[side].map((it, k) => `<div class="row"><span>${esc(itemLabel(G, it))}</span><button class="mini" data-m="rm" data-side="${side}" data-k="${k}" aria-label="Remove">×</button></div>`).join('') : '<p class="note">Nothing yet</p>';
      const n = S.nations[from];
      h += `<div class="dadd"><select id="${side}Res">${RES.map(r => `<option value="${r}">${r === 'money' ? `Money ($B, has ${fmtB(n.money)})` : `${r[0].toUpperCase() + r.slice(1)} (has ${Math.round(n[r]).toLocaleString()})`}</option>`).join('')}</select><input id="${side}Amt" type="number" min="0" step="any" placeholder="amount"><button class="mini" data-m="addres" data-side="${side}">Add</button></div>`;
      { const so = (S.cos?.sites || []).filter(x => x.o === from && !d.give.concat(d.get).some(it => it.k === 'site' && it.sid === x.id)); if (so.length) h += `<div class="dadd"><select id="${side}Site">${so.map(x => `<option value="${x.id}">${esc(x.name)} (${esc(CO.BODIES[x.b]?.name || '')})</option>`).join('')}</select><button class="mini" data-m="addsite" data-side="${side}">Add settlement</button></div>`; }
      const po = provOpts(from, to); if (po.length) h += `<div class="dadd"><select id="${side}Prov">${po.map(([id, far, n2]) => `<option value="${id}">${esc(n2)}${far ? '' : ' (border)'}</option>`).join('')}</select><button class="mini" data-m="addprov" data-side="${side}">Add province</button></div>`;
      if (war) { const has = k => d[side].some(it => it.k === k); const bord = W.provinces.filter(q => q.id < W.P && S.prov.o[q.id] === from && W.edges[q.id].some(e => S.prov.o[e.to] === to) && !d[side].some(it => it.k === 'dmz' && it.p === q.id)).slice(0, 80);
        h += `<div class="dadd"><b style="font-size:12px;align-self:center">Peace terms:</b>${has('puppet') ? '' : `<button class="mini" data-m="addpup" data-side="${side}" title="Becomes a puppet: tribute, alliance, follows its master to war">Puppet state</button>`}</div>`;
        if (!has('repar')) h += `<div class="dadd"><select id="${side}Rep">${[0.05, 0.1, 0.2, 0.3].map(v => `<option value="${v}">${v * 100}% of income</option>`).join('')}</select><button class="mini" data-m="addrep" data-side="${side}">Reparations (1 year)</button></div>`;
        if (bord.length) h += `<div class="dadd"><select id="${side}Dmz">${bord.map(q => `<option value="${q.id}">${esc(q.n)}</option>`).join('')}</select><button class="mini" data-m="adddmz" data-side="${side}">Demilitarize</button></div>`; }
      const to2 = techOpts(from, to); if (to2.length) h += `<div class="dadd"><select id="${side}Tech">${to2.map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select><button class="mini" data-m="addtech" data-side="${side}">Share tech</button></div>`;
      return h + `</div>`;
    };
    const terms = war ? ['peace'] : ['nap', 'trade', 'access', 'alliance'].filter(t => !hasTreaty(G, ai, P, t)).concat(Object.keys(ARMS).filter(t => !armsProblem(G, P, ai, t)));
    let h = `<div class="kick">Negotiation</div><h2 class="ttl">A deal with ${esc(nm(G, ai))}</h2><div class="dgrid">${col('give', P, ai, 'You give')}${col('get', ai, P, 'They give')}</div>`;
    h += `<div class="sec"><h3>Treaties</h3><div class="actions">${terms.map(t => `<label class="chk"><input type="checkbox" data-m="term" data-t="${t}" ${d.terms.includes(t) ? 'checked' : ''}> ${esc(PROPOSAL_LABEL[t] || ARMS[t])}</label>`).join('') || '<span class="note">None available</span>'}</div></div>`;
    const why = dealProblem(G, ai, d); const v = why ? null : valueDeal(G, ai, d);
    h += `<div class="sec"><div class="row"><span>Their advisers</span><span>${why ? esc(why) : v.ok ? `<b style="color:var(--green)">Likely acceptable</b>` : `<b style="color:var(--red)">Short by about $${fmtB(-v.days * v.inc)}</b>`}</span></div>${v?.notes.length ? `<p class="note">${esc(v.notes.join('; '))}</p>` : ''}<p class="note">${claudeState() === 'ready' ? 'Their leaders decide with Claude: they may accept, refuse or come back with a counter-offer.' : 'Leaders answer with simple rules here.'}</p></div>`;
    h += `<textarea id="dealNote" placeholder="A note with your offer (optional)">${esc(D.note)}</textarea>`;
    if (D.resp) {
      const r = D.resp; h += `<div class="sec dresp"><h3>${r.decision === 'accept' ? 'Accepted' : r.decision === 'counter' ? 'Counter-offer' : 'Refused'}</h3><p>${esc(r.reply)}</p>`;
      if (r.counter) h += `<p class="note">${esc(dealText(G, r.counter, ai))}</p><div class="actions"><button class="btn-blue" data-m="takecounter">Accept counter-offer</button><button data-m="editcounter">Edit it</button></div>`;
      h += `</div>`;
    }
    h += `<div class="actions"><button class="btn-blue" data-m="propose" ${why || this.busy ? 'disabled' : ''}>${this.busy ? 'Waiting for their answer…' : 'Propose deal'}</button><button data-m="clear">Clear</button><button data-m="close">Close</button></div>`;
    this.modal(h, async (k, b) => {
      D.note = $('#dealNote')?.value || D.note;
      const side = b.dataset.side;
      if (k === 'close') { this.closeModal(); this._dh = null; this.renderDrawer(); return; }
      if (k === 'clear') { D.d = { give: [], get: [], terms: [] }; D.resp = null; }
      if (k === 'rm') d[side].splice(+b.dataset.k, 1);
      if (k === 'addres') { const r = $(`#${side}Res`).value, a = +$(`#${side}Amt`).value; if (a > 0) { const ex = d[side].find(x => x.k === r); if (ex) ex.v += a; else d[side].push({ k: r, v: a }); } }
      if (k === 'addprov') d[side].push({ k: 'prov', p: +$(`#${side}Prov`).value });
      if (k === 'addsite') d[side].push({ k: 'site', sid: +$(`#${side}Site`).value });
      if (k === 'addtech') d[side].push({ k: 'tech', id: $(`#${side}Tech`).value });
      if (k === 'addpup') d[side].push({ k: 'puppet' });
      if (k === 'addrep') d[side].push({ k: 'repar', v: +$(`#${side}Rep`).value });
      if (k === 'adddmz') d[side].push({ k: 'dmz', p: +$(`#${side}Dmz`).value });
      if (['addpup', 'addrep', 'adddmz'].includes(k) && !d.terms.includes('peace')) d.terms.push('peace');
      if (k === 'term') { const t = b.dataset.t; if (b.checked) { if (!d.terms.includes(t)) d.terms.push(t); } else d.terms = d.terms.filter(x => x !== t); }
      const major=(k==='takecounter'?D.resp.counter:d).terms?.find(t=>['alliance','peace'].includes(t));
      if(major && (k==='propose'||k==='takecounter') && !await conference(this,{country:ai,proposal:major,valid:()=>G.S.nations[ai].alive && this._deal===D}))return;
      if (k === 'takecounter') { const r = acceptCounter(G, ai, D.resp.counter); sfx(r.ok ? 'build' : 'error'); this.toast(r.msg, !r.ok); if (r.ok) { this.closeModal(); this._deal = null; this.map.ownersChanged(); this._dh = null; this.renderDrawer(); this.renderTop(); return; } }
      if (k === 'editcounter') { D.d = D.resp.counter; D.resp = null; }
      if (k === 'propose') {
        this.busy = true; this.dealModal(ai, true);
        let r; try { r = await negotiate(G, ai, D.d, D.note); } finally { this.busy = false; }
        if(D.dispatch && r.decision!=='invalid') {
          S.offers=(S.offers||[]).filter(o=>o.id!==D.dispatch);
          this.renderBadges();
        }
        D.resp = r; if (r.decision === 'accept') { sfx('build'); this.toast(`${nm(G, ai)} accepted the deal`); this.map.ownersChanged(); this.renderTop(); } else sfx(r.decision === 'counter' ? 'click' : 'error');
      }
      this.dealModal(ai, true);
    });
  }
  // early-warning alert: retaliate or wait (under launch on warning, silence means launch)
  // game hours as real time at this world's pace ("25 min", "3 h 20 min", "2 days")
  realDur(h) { const m = Math.max(1, Math.round(h / (this.G.S.rate || RATE) * 60)); return m < 60 ? `${m} min` : m < 48 * 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${Math.round(m / 1440)} days`; }
  costChips(c) { return Object.entries(c).filter(([, v]) => v > 0).map(([r, v]) => `<span class="cc" title="${esc(RES_LABEL[r] || r)}">${RES_ICON[RES_NAME[r]] ? `<i class="ri" style='background-image:${RES_ICON[RES_NAME[r]]}'></i>` : ''}${r === 'money' ? '$' + fmtB(v) : fmtN(v)}</span>`).join(''); }
  constructionHTML(p, mine) {
    const { S } = this.G; const busy = S.prov.q[p].find(x => x.k === 'b');
    let h = `<div class="sec"><h3>Facility upgrades</h3>${mine?'<button class="district-focus" data-act="national-build">Upgrade across provinces</button>':''}${busy ? '<p class="note">Upgrades proceed in queue order.</p>' : ''}<div class="bgrid">`;
    for (const k of BLD_ORDER) {
      const lvl = getB(S, p, k); const B = BUILDINGS[k]; if (!mine && !lvl) continue;
      const err = mine ? canBuild(this.G, this.P, p, k) : 'x'; const c = bCost(this.G, this.P, p, k); const queued = S.prov.q[p].filter(x => x.k === 'b' && x.id === k).length;
      if (mine && err && err !== 'Max level' && !lvl && /^Needs/.test(err)) continue; // not available here yet (coastline, research)
      const status=!operates(S,p,({industry:'economy',infra:'transport'})[k] || k)?'Occupied':queued?'Upgrading':'Operational';
      const max = lvl >= 3; const next = Math.min(3, lvl + 1 + queued);
      h += `<div class="bcard${max ? ' max' : ''}"><div class="bart">${buildingArt(k, Math.max(1, lvl),this.G.W.provinces[p])}<span class="lv">${lvl}</span></div><div class="bcb"><div class="bct"><b>${esc(B.name)}</b><span class="pips">${[1, 2, 3].map(i => `<i class="${lvl >= i ? 'on' : i <= lvl + queued ? 'q' : ''}"></i>`).join('')}</span></div><small>${esc(B.desc)}</small>${lvl ? '<small>'+status+' · Level '+lvl+'</small>' : ''}`;
      if (mine) h += max || lvl+queued>=3 ? `<small class="note">${max?'Fully upgraded':'Final level queued'}</small>` : `<div class="bcc">${this.costChips(c)}<span class="cc">⏱ ${this.realDur(B.days * 24)}</span></div><button class="${err ? '' : 'btn-green'}" data-act="build" data-k="${k}" ${err ? `disabled title="${esc(err)}"` : ''}>${err && err !== 'Max level' ? esc(err) : `${lvl||queued?'Upgrade to':'Activate'} level ${next}`}</button>`;
      h += `</div></div>`;
    }
    return h + `</div></div>`;
  }
  queueHTML(p) {
    const { S } = this.G; const q = S.prov.q[p]; const lineOf = x => x.k === 'b' ? 'Upgrades' : 'Production';
    let h = `<div class="sec"><h3>Under way</h3><p class="note">Upgrades and production run side by side.</p>`;
    q.forEach((it, i) => {
      const head = q.find(x => (x.k === 'b') === (it.k === 'b')) === it; const pct = Math.round((1 - it.left / it.tot) * 100);
      const name = it.k === 'b' ? `${BUILDINGS[it.id].name} → level ${getB(S, p, it.id) + 1 + q.slice(0, i).filter(x => x.k === 'b' && x.id === it.id).length}` : (it.members||[it.id]).map(k=>UNITS[k].name).join(' + ');
      h += `<div class="qcard${head ? ' on' : ''}"><div class="bart sm">${it.k === 'b' ? buildingArt(it.id, getB(S, p, it.id) + 1,this.G.W.provinces[p]) : unitArt(it.id)}</div><div class="qb"><div class="row"><span><b>${esc(name)}</b> <small class="note">${lineOf(it)}${head ? '' : ' · waiting'}</small></span><span>${head ? this.realDur(it.left) + ' left' : ''}</span></div><div class="bar"><i style="width:${pct}%"></i></div><div class="actions"><button class="mini" data-act="rushI" data-i="${i}">Rush $${fmtB(rushCost(this.G, this.P, p, i))}</button><button class="mini" data-act="cancelI" data-i="${i}" title="${it.inherited?'No refund for inherited work':pct > 0 ? 'Half refund: work has started' : 'Full refund'}">Cancel</button></div></div></div>`;
    });
    return h + `</div>`;
  }
  // ---- unit infographics: what each unit hits and how much it takes ----
  unitStats(t, n = this.me) { const U = UNITS[t]; const m = atkMult(n, t); return { atk: U.atk.map(x => x * m), tough: maxHP(n, t) / U.def, spd: U.spd, U }; }
  // four small columns (damage vs infantry, armor, air, ships) and a toughness column, for buttons and rows
  miniBars(t) {
    const st = this.unitStats(t); const col = (v, max, cls, lbl, short) => `<span class="ub ${cls}" title="${lbl}: ${v.toFixed(1)}"><i style="--h:${Math.max(4, Math.min(100, v / max * 100)).toFixed(0)}%"></i><em>${short}</em></span>`;
    return `<span class="ubars" aria-label="Damage vs infantry ${st.atk[0].toFixed(1)}, armor ${st.atk[1].toFixed(1)}, air ${st.atk[2].toFixed(1)}, ships ${st.atk[3].toFixed(1)}; toughness ${Math.round(st.tough)}">${UNIT_VS.map(([lbl, short], i) => col(st.atk[i], ATK_MAX, 'c' + i, 'Damage ' + lbl.toLowerCase(), short)).join('')}${col(st.tough, TOUGH_MAX, 'ct', 'Toughness (health ÷ damage taken)', 'HP')}</span>`;
  }
  // a horizontal bar row: label, bar, number
  hbar(label, v, max, cls, txt) { return `<div class="hb"><span>${label}</span><div class="hbt"><i class="${cls}" style="width:${Math.max(2, Math.min(100, v / max * 100)).toFixed(0)}%"></i></div><b>${txt ?? v.toFixed(1)}</b></div>`; }
  unitGuideHTML() {
    const all = this._ugAll; const n = this.me;
    const list = UNIT_ORDER.filter(t => all || !UNITS[t].tech || hasT(n, UNITS[t].tech)).filter(t => UNITS[t].atk.some(x => x > 0) || all);
    let h = `<div class="sec"><h3>Unit guide</h3><p class="note">Damage each unit deals per hour to each kind of target (with your technology), and how much punishment it can take. Bigger bars are better.</p><div class="actions"><button data-act="ugAll">${all ? 'Show only units you can build' : 'Show all units'}</button></div><div class="ugrid">`;
    for (const t of list) {
      const st = this.unitStats(t); const best = st.atk.indexOf(Math.max(...st.atk)); const own = !UNITS[t].tech || hasT(n, UNITS[t].tech);
      h += `<div class="ug${own ? '' : ' locked'}"><span class="uart big">${unitArt(t)}</span><div class="ugh"><b>${esc(st.U.name)}</b><small>${esc({ soft: 'Infantry-type', hard: 'Armored', air: 'Aircraft', naval: 'Ship' }[st.U.cls])}${own ? '' : ' · not researched'}</small></div>
        ${UNIT_VS.map(([lbl], i) => this.hbar(lbl, st.atk[i], ATK_MAX, 'c' + i)).join('')}${this.hbar('Toughness', st.tough, TOUGH_MAX, 'ct', Math.round(st.tough))}
        <small class="note">${st.atk[best] > 0 ? `Best against ${UNIT_VS[best][0].replace('vs ', '').toLowerCase()} · ` : ''}speed ${st.spd} km/day</small><div class="bcc">${this.costChips(uCost(this.G, this.P, t))}<span class="cc">⏱ ${this.realDur(trainingHours(this.G,null,t))}</span></div></div>`;
    }
    return h + `</div></div>`;
  }
  // what an army as a whole hits, given its current health
  armyProfileHTML(a) {
    const n = this.G.S.nations[a.o]; const tot = [0, 0, 0, 0]; let tough = 0;
    for (const u of a.u) { const st = this.unitStats(u.t, n); const f = 0.5 + 0.5 * u.hp / maxHP(n, u.t); for (let i = 0; i < 4; i++) tot[i] += st.atk[i] * f; tough += u.hp / UNITS[u.t].def; }
    const mx = Math.max(10, ...tot); const best = tot.indexOf(Math.max(...tot));
    return `<div class="sec"><h3>Firepower</h3>${UNIT_VS.map(([lbl], i) => this.hbar(lbl, tot[i], mx, 'c' + i)).join('')}${this.hbar('Toughness', tough, Math.max(tough, 600), 'ct', Math.round(tough))}<p class="note">Strongest ${UNIT_VS[best][0].toLowerCase()}${tot[2] < 1 ? ' · almost no defense against aircraft' : ''}.</p></div>`;
  }
  opsHTML() {
    const G = this.G; const S = G.S; const o = MIS.opsOf(G); MIS.refreshOffers(G); const C = CARDS.cardsOf(G); const st = S.stats || {};
    let h = `<div class="kick">Operations</div><h2 class="ttl">Missions and decisions</h2>`;
    const ch = chalProgress(G); if (ch) h += `<div class="sec"><h3>Challenge: ${esc(ch.name)}</h3><p class="note">${esc(ch.desc)}</p><div class="row"><span>${ch.state === 'on' ? 'Progress' : ch.state === 'won' ? 'Won' : 'Lost'}</span><span>${esc(ch.text)}</span></div></div>`;
    if (S.scn?.pace === 'session') { const r = this.sessionStats(); h += `<div class="sec"><h3>This session</h3><div class="row"><span>Game days played</span><span>${r.days}</span></div><div class="row"><span>Provinces</span><span>${r.dp >= 0 ? '+' : ''}${r.dp}</span></div><div class="row"><span>Battles won / lost</span><span>${r.won} / ${r.lost}</span></div><div class="row"><span>Missions done</span><span>${r.ops}</span></div><div class="actions"><button data-act="endSession">End session</button></div></div>`; }
    h += `<div class="sec"><h3>Active missions (${o.active.length}/${MIS.MAX_ACTIVE})</h3>`;
    h += o.active.length ? o.active.map(m => `<div class="offer"><b>${esc(m.title)}</b> · ${this.realLeft(m.due)} left<br><small>${esc(m.desc)}</small><div class="actions"><button data-act="opsDrop" data-id="${m.id}">Abandon</button></div></div>`).join('') : '<p class="note">None. Pick one below.</p>';
    h += `</div><div class="sec"><h3>Offered today</h3>` + (o.offers.length ? o.offers.map(m => `<div class="offer"><b>${esc(m.title)}</b> · ${m.days} game days<br><small>${esc(m.desc)} Reward: ${m.pay} days of income${m.rp ? `, ${m.rp} research` : ''}${m.xp ? ', experience for a general' : ''}.</small><div class="actions"><button class="btn-green" data-act="opsTake" data-id="${m.id}" ${o.active.length >= MIS.MAX_ACTIVE ? 'disabled' : ''}>Accept</button></div></div>`).join('') : '<p class="note">New offers arrive every game day.</p>') + `</div>`;
    h += `<div class="sec"><h3>Decisions${C.open.length ? ` (${C.open.length})` : ''}</h3>` + (C.open.length ? C.open.map(c => this.cardHTML(c)).join('') : '<p class="note">Nothing waiting. A new matter comes up every few minutes.</p>') + `</div>`;
    h+=this.findings()+this.missionHistory();
    // covert
    const tgt = this._cvT ?? S.nations.findIndex((n, i) => i !== this.P && n.alive && atWar(G, i, this.P)); const T = tgt >= 0 ? tgt : S.nations.findIndex((n, i) => i !== this.P && n.alive);
    h += `<div class="sec"><h3>Covert missions</h3>${o.covert.map(c => `<div class="offer"><b>${esc(MIS.COVERT[c.kind].name)}</b> in ${esc(nm(G, c.j))} · phase ${c.phase + 1} of 3: ${MIS.PHASES[c.phase]} (${Math.round(MIS.covertOdds(c, c.phase) * 100)}% odds)<div class="bar"><i style="width:${Math.round((c.phase + Math.max(0, Math.min(1, 1 - (c.next - S.t) / 8))) / 3 * 100)}%"></i></div></div>`).join('')}
      <div class="row"><label for="cvt">Target</label><select id="cvt" data-act="cvT">${S.nations.map((n, i) => [n, i]).filter(([n, i]) => i !== this.P && n.alive).sort((a, b) => nm(G, a[1]).localeCompare(nm(G, b[1]))).map(([n, i]) => `<option value="${i}" ${i === T ? 'selected' : ''}>${esc(nm(G, i))}${atWar(G, i, this.P) ? ' (at war)' : ''}</option>`).join('')}</select></div>
      ${Object.entries(MIS.COVERT).map(([k, K]) => `<div class="offer"><b>${esc(K.name)}</b> · $${fmtB(MIS.covertCost(G, k))} · ${Math.round(K.odds.reduce((a, b) => a * b, 1) * 100)}% overall<br><small>${esc(K.desc)}</small><div class="actions"><button data-act="cvGo" data-k="${k}" data-j="${T}">Launch</button></div></div>`).join('')}</div>`;
    const gens = S.armies.filter(a => a.o === this.P && a.gen).sort((a, b) => b.gen.xp - a.gen.xp).slice(0, 6);
    if (gens.length) h += `<div class="sec"><h3>Your generals</h3>${gens.map(a => `<div class="row"><span>${esc(CMD.genTitle(a.gen))}</span><span>${a.gen.xp} xp · ${esc(pn(G, a.loc))}</span></div>`).join('')}</div>`;
    h += `<p class="note">Record: ${o.done} missions done, ${o.failed} failed · battles won ${st.won || 0}, lost ${st.lostB || 0}.</p>`;
    return h;
  }
  async reviewCard(b){
    const G=this.G,C=CARDS.cardsOf(G),k=+b.dataset.k,c=C.open.find(item=>item.id===+b.dataset.id);
    if(!c)return this.toast('That decision is already settled');
    const valid=()=>this.G===G && C.open.includes(c) && G.S.t<c.exp;
    if(CARDS.needsMeeting(c,k) && !await conference(this,{review:CARDS.cabinetReview(G,c,k),valid}))return;
    if(!valid())return this.toast('This decision has expired');
    const result=CARDS.decide(G,c.id,k);
    this.toast(result.msg,!result.ok);this._dsp=null;this.renderPlay();this.refresh();
    if(this.tab==='ops'||this.tab==='brief')this.openTab(this.tab);
  }
  findings(){
    const C=CARDS.cardsOf(this.G);
    const row=(r,pending)=>'<p><b>'+esc(r.title)+'</b> · '+(r.auto?'No reply · ':'')+esc(r.choice)+'<br>'+
      (pending?'Report due in '+Math.max(0,r.at-this.G.S.t)+' h':esc(r.summary))+'</p>';
    const rows=[...(C.pending||[]).map(r=>row(r,true)),...(C.reports||[]).slice(0,3).map(r=>row(r,false))];
    return rows.length?'<div class="sec"><h3>Cabinet follow-up</h3>'+rows.join('')+'</div>':'';
  }
  cardHTML(c) { return `<div class="offer card"><b>${esc(c.title)}</b><br><small>${esc(c.text)} · ${Math.max(0,c.exp-this.G.S.t)} h left</small><div class="actions">${CARDS.cardOpts(c).map((o, k) => `<button data-act="cardGo" data-id="${c.id}" data-k="${k}" title="${esc(o.hint)}">${CARDS.needsMeeting(c,k)?"Review · ":""}${esc(o.label)}</button>`).join('')}</div><small class="note">${CARDS.cardOpts(c).map(o => `${esc(o.label)}: ${esc(o.hint)}`).join(' · ')} · if you don't answer: ${esc(CARDS.cardOpts(c).at(-1).label.toLowerCase())}</small></div>`; }
  // the floating dispatch card, the battle panel and the news ticker (called on every refresh)
  renderPlay() {
    const G = this.G; const S = G.S; if (!S) return;
    const dsp = $('#dispatch'); const C = CARDS.cardsOf(G); const c = C.open[0];
    if (dsp) { const html = c && !this._hideCards ? `<div class="kick">Decision${C.open.length > 1 ? ` · ${C.open.length} waiting` : ''} <button class="mini" data-act="cardHide" title="Hide for now">–</button></div>${this.cardHTML(c)}` : ''; if (html !== this._dsp) { dsp.innerHTML = html; this._dsp = html; dsp.classList.toggle('hidden', !html); } }
    const bp = $('#bpanel'); if (bp) {
      const mine = [...G.btl].filter(l => S.armies.some(a => a.loc === l && a.o === this.P)).slice(0, 3);
      const html = mine.map(l => { const b = CMD.battleInfo(G, l); const tot = b.us + b.foe || 1; const pct = Math.round(b.us / tot * 100); const on = (k, f) => b.c[k] > S.t ? ' on' : '';
        return `<div class="bt"><div class="bth"><b>${esc(pn(G, l))}</b> <small>${pct}% of the firepower · ${b.calls} order${b.calls === 1 ? '' : 's'} left</small></div><div class="bar war"><i style="width:${pct}%"></i></div><div class="bto">${Object.entries(CMD.ORDERS).map(([k, O]) => `<button class="mini${on(k)}" data-act="bOrd" data-p="${l}" data-k="${k}" title="${esc(O.desc)}" ${b.calls <= 0 ? 'disabled' : ''}>${esc(O.name)}</button>`).join('')}</div></div>`; }).join('');
      if (html !== this._bp) { bp.innerHTML = html ? `<div class="kick">Your battles</div>` + html : ''; this._bp = html; bp.classList.toggle('hidden', !html); }
    }
    const tk = $('#newsband'); if (tk) { const nw = []; for (const x of (S.news || []).slice(-30).reverse()) if (nw.length < 8 && !nw.some(y => y.head === x.head)) nw.push(x); const key = nw.map(x => x.id).join(); if (key !== this._nb) { this._nb = key; tk.innerHTML = nw.length ? `<div class="tkm">${nw.map(x => `<span>${esc(x.head || x.text || '')}</span>`).join('<i>◆</i>')}</div>` : ''; tk.classList.toggle('hidden', !nw.length); } }
  }
  playClick(e) {
    const b = e.target.closest('[data-act]'); if (!b) return; const G = this.G; const k = b.dataset.act;
    if (k === 'cardGo') return this.reviewCard(b);
    else if (k === 'cardHide') { this._hideCards = true; setTimeout(() => { this._hideCards = false; }, 60000); }
    else if (k === 'bOrd') { const r = CMD.orderBattle(G, +b.dataset.p, b.dataset.k); this.toast(r.msg, !r.ok); if (r.ok) sfx(b.dataset.k === 'barrage' ? 'boom' : 'click'); }
    else return;
    this._dsp = this._bp = null; this.renderPlay(); this.refresh();
  }
  // session statistics since the session began (session pace)
  sessionStats() {
    const S = this.G.S; const s = S.sess || { t: S.t, prov: 0, won: 0, lost: 0, ops: 0, cards: 0 };
    const prov = S.prov.o.reduce((t, o) => t + (o === this.P ? 1 : 0), 0); const st = S.stats || {}; const o = MIS.opsOf(this.G); const C = CARDS.cardsOf(this.G);
    return { days: Math.floor((S.t - s.t) / 24), dp: prov - s.prov, won: (st.won || 0) - s.won, lost: (st.lostB || 0) - s.lost, ops: o.done - s.ops, cards: C.made - s.cards, prov };
  }
  startSession() { const S = this.G.S; const st = S.stats || {}; S.sess = { t: S.t, prov: S.prov.o.reduce((t, o) => t + (o === this.P ? 1 : 0), 0), won: st.won || 0, lost: st.lostB || 0, ops: MIS.opsOf(this.G).done, cards: CARDS.cardsOf(this.G).made }; }
  recapHTML(r, title) {
    const G = this.G; const o = MIS.opsOf(G); const ch = chalProgress(G);
    const next = ch?.state === 'on' ? `${ch.name}: ${ch.text}.` : o.active[0] ? `${o.active[0].title} (${this.realLeft(o.active[0].due)} left).` : o.offers[0] ? `Take on “${o.offers[0].title}” from the operations board.` : 'Pick a mission on the operations board.';
    return `<div class="kick">${title}</div><h2 class="ttl">${r.days} game day${r.days === 1 ? '' : 's'} of ${esc(nm(G, this.P))}</h2><div class="row"><span>Ground</span><span>${r.dp >= 0 ? '+' : ''}${r.dp} province${Math.abs(r.dp) === 1 ? '' : 's'} (now ${r.prov})</span></div><div class="row"><span>Battles</span><span>${r.won} won, ${r.lost} lost</span></div><div class="row"><span>Missions completed</span><span>${r.ops}</span></div><div class="row"><span>Decisions made</span><span>${r.cards}</span></div><p><b>Next time:</b> ${esc(next)}</p>`;
  }
  endSession() { const r = this.sessionStats(); this.G.S.lastRecap = r; this.modal(this.recapHTML(r, 'Session recap') + `<div class="actions"><button class="btn-blue" data-m="ok">Keep playing</button></div>`, () => { this.closeModal(); this.startSession(); }); }
  // real time left until game hour `due`, as text ("4 h 10 min")
  realLeft(due) { const S = this.G.S; const m = Math.max(0, Math.round((due - S.t - Math.max(0, Math.min(1, hourFrac(S)))) / (S.rate || RATE) * 60)); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; }
  ultimatumModal(u) {
    const G = this.G; if (!SEC.ultimatums(G).includes(u)) return; const who = esc(nm(G, u.from)); const sec = SEC.secOf(G);
    const h = `<div class="kick" style="color:var(--red)">Ultimatum</div><h2 class="ttl">${who} demands $${fmtB(u.amt)}</h2><p>${who} is far stronger than us and hostile. It wants $${fmtB(u.amt)} or it may go to war. Time to answer: <b>${this.realLeft(u.due)}</b>.</p><p class="note">${sec.on ? `If you don't answer in time, your security commander opens talks to buy more time (up to ${SEC.MAX_TALKS} times), then ${sec.fallback === 'cheap' ? 'pays if the sum is under 10% of the treasury, otherwise refuses' : 'refuses'}.` : 'Your security commander is off: an unanswered ultimatum counts as refused.'}</p><div class="actions"><button class="btn-green" data-m="pay">Pay $${fmtB(u.amt)}</button><button data-m="talk" ${u.talks >= SEC.MAX_TALKS ? 'disabled' : ''}>Ask for more time</button><button class="btn-red" data-m="refuse">Refuse</button><button data-m="later">Decide later</button></div>`;
    this.modal(h, k => { if (!['pay', 'talk', 'refuse'].includes(k)) { this.closeModal(); return; } const r = SEC.answerUltimatum(G, u.id, k, secCtx(G)); this.closeModal(); this.toast(r.msg, !r.ok || r.war); this.map.ownersChanged?.(); this.refresh(); });
  }
  commanderHTML() {
    const G = this.G; const S = G.S; const sec = SEC.secOf(G); const U = SEC.ultimatums(G);
    let h = `<div class="sec"><h3>Security commander</h3><p class="note">Handles threats with a deadline when you don't answer in time: it holds fire on an early-warning alarm (never launches on warning) and opens talks to postpone an ultimatum, so the real decision waits for you.</p>`;
    h += `<div class="row"><span>Commander</span><button data-act="secOn">${sec.on ? 'On' : 'Off'}</button></div>`;
    h += `<div class="row"><span>When talks run out</span><button data-act="secFall" title="What the commander does with an ultimatum once the other side will not wait any longer">${sec.fallback === 'cheap' ? 'Pay if under 10% of treasury' : 'Always refuse'}</button></div>`;
    if (S.alarm) h += `<div class="offer"><b style="color:var(--red)">Early warning: ${esc(nm(G, S.alarm.from))}</b> · ${S.alarm.held ? 'on hold by the commander' : 'answer within'} ${this.realLeft(S.alarm.due)}<div class="actions"><button data-act="secAlarm">Decide</button></div></div>`;
    for (const u of U) h += `<div class="offer"><b>${esc(nm(G, u.from))}</b> demands $${fmtB(u.amt)} · ${this.realLeft(u.due)} left${u.talks ? ` · talks ${u.talks}/${SEC.MAX_TALKS}` : ''}<div class="actions"><button data-act="ultOpen" data-id="${u.id}">Decide</button></div></div>`;
    if (sec.log.length) h += `<p class="note">Recent: ${sec.log.slice(-3).reverse().map(l => `${esc(fmtDate(l.t))}: ${esc(l.msg.replace(/^Security commander: /, ''))}`).join('<br>')}</p>`;
    return h + `</div>`;
  }
  alarmModal() {
    const G = this.G; const A = G.S.alarm; if (!A) return;
    const h = `<div class="kick" style="color:var(--red)">Early warning</div><h2 class="ttl">Possible launch from ${esc(nm(G, A.from))}</h2><p>Radar reports ${A.n} missile${A.n > 1 ? 's' : ''} rising from ${esc(nm(G, A.from))}. ${A.sats ? 'Our satellites <b>see no launch plumes</b>.' : 'We have no satellites to confirm it.'}</p><p class="note">Your doctrine: ${esc(DOCTRINES[doctrineOf(G, this.P)].name)}.${doctrineOf(G, this.P) === 'low' ? ' Voice review and confirmation are required. Your forces hold fire if time expires.' : ''} Firing on a false alarm starts a nuclear war. Time to answer: <b>${this.realLeft(A.due)}</b>${A.held ? ' (held by your security commander)' : SEC.secOf(G).on ? '. If you don\'t answer, your security commander holds fire and waits for you' : ''}.</p><div class="actions"><button class="btn-red" data-m="fire">Speak to Defense</button><button class="btn-blue" data-m="wait">Stand down and wait</button></div>`;
    this.modal(h, async k => { if (k !== 'fire' && k !== 'wait') return;
      if(k==='fire' && !await conference(this,{defense:'The warning from '+nm(G,A.from)+' may be false.',valid:()=>G.S.alarm===A}))return;
      const r = resolveAlarm(G, k, nukeCtx(G)); this.closeModal(); this.toast(r.msg, k === 'fire'); this.map.ownersChanged?.(); this.renderTop(); });
  }
  // ---------- modals ----------
  modal(html, onClick) { this.endConference?.(); const m = $('#modal'); $('#modalCard').innerHTML = html; m.classList.remove('hidden'); m.onclick = e => { if (e.target === m) this.closeModal(); const b = e.target.closest('[data-m]'); if (b) onClick?.(b.dataset.m, b, e); }; }
  closeModal() { this.endConference?.(); $('#modal').classList.add('hidden'); $('#modal').onclick = null; }
  confirm(title, body, label, fn) { this.modal(`<h2 class="ttl">${esc(title)}</h2><p>${esc(body)}</p><div class="actions"><button class="btn-red" data-m="ok">${esc(label)}</button><button data-m="no">Cancel</button></div>`, k => { this.closeModal(); if (k === 'ok') fn(); }); }
  aidModal(i) {
    const n = this.me;
    this.modal(`<h2 class="ttl">Send aid to ${esc(nm(this.G, i))}</h2><p class="note">Treasury: $${fmtB(n.money)}. Aid improves their opinion of you, most when it is large relative to their economy.</p><label>Amount in $ billions<input type="number" id="aidAmt" min="0.01" step="0.01" value="${Math.max(0.01, +(n.money * 0.05).toFixed(2))}"></label><div class="actions"><button class="btn-green" data-m="ok">Send</button><button data-m="no">Cancel</button></div>`, k => {
      if (k === 'ok') { const v = +$('#aidAmt').value; if (v > 0) { gift(this.G, this.P, i, v); this.toast('Aid sent'); } } this.closeModal(); this._dh = null; this.renderDrawer(); this.renderTop();
    });
  }
  nukeModal(p) {
    const { S, W } = this.G; const n = this.me; const o = S.prov.o[p]; const tn = S.nations[o];
    const deliv = delivery(this.G, this.P);
    const boats=offshore(this.G,this.P,p,'strategic');
    this.modal(`<div class="kick" style="color:var(--red)">Nuclear release authority</div><h2 class="ttl">Strike ${esc(pn(this.G, p))}, ${esc(nm(this.G, o))}</h2>
      <div class="row"><span>Population at target</span><span>${fmtPop(S.prov.pop[p])}</span></div><div class="row"><span>Their missile defense</span><span>Unknown</span></div><div class="row"><span>Their arsenal</span><span>${tn.warheads ? `${tn.warheads} warheads — retaliation likely` : 'None'}</span></div>
      ${deliv?'<p class="note">'+deliv.platform+' · '+esc(pn(this.G,deliv.from))+' → '+esc(pn(this.G,p))+' · Result shown after release</p>':''}
      ${!deliv ? '<p style="color:var(--red)">You have no delivery system (Ballistic Missiles, SLBMs or bombers).</p>' : ''}
      ${boats.length?'<label>Delivery <select id="releaseSource"><option value="">Automatic</option>'+boats.map(b=>'<option value="'+b.id+'">'+esc(b.platform)+' · '+esc(pn(this.G,b.from))+' · '+b.cells+' ready</option>').join('')+'</select></label>':''}
      <div class="slider"><label for="nw"><span>Warheads</span><span id="nwv">1</span></label><input type="range" id="nw" min="1" max="${Math.max(1, Math.min(50, n.warheads))}" value="1"></div>
      <div class="actions"><label class="chk"><input type="radio" name="ny" value="tactical" checked> Tactical: the forces in ${esc(pn(this.G, p))}</label><label class="chk"><input type="radio" name="ny" value="strategic"> Strategic: the province itself</label></div>
      <div class="row"><span>Escalation ladder</span><span>now: ${esc(RUNGS[escLevel(this.G, this.P, o)])}</span></div>
      <p class="note">A tactical strike is rung 2 (${esc(RUNGS[2])}); a strategic one is rung ${rungOf(this.G, o, p, 'strategic')} (${esc(RUNGS[rungOf(this.G, o, p, 'strategic')])}). ${tn.warheads ? `${esc(nm(this.G, o))}'s doctrine is ${esc(DOCTRINES[doctrineOf(this.G, o)].name.toLowerCase())}, with ${secondStrike(this.G, o)} warheads that would survive. Their advisers expect an answer at the same rung or higher.` : 'They have no nuclear weapons, but their allies may.'} ${claudeState() === 'ready' ? 'Their leaders decide their answer with Claude.' : ''}</p>
      <p class="note">Every nation will see the launch. Expect global condemnation and broken trade ties.</p>
      <div class="actions"><button class="btn-red" data-m="ok" ${deliv && n.warheads ? '' : 'disabled'}>Speak to Defense</button><button data-m="no">Stand down</button></div>`, async k => {
      if (k === 'ok') {
        const w = +$('#nw').value, y = document.querySelector('input[name=ny]:checked')?.value || 'strategic';
        const fleet=+$('#releaseSource')?.value||null;
        const valid=()=>fleet?!!offshore(this.G,this.P,p,'strategic',w,fleet).length:nukeDelivery(this.G,this.P);
        if(!valid())return this.toast('Review platform readiness and salvo size.',true);
        const defense='You requested a '+y+' release over '+pn(this.G,p)+', '+nm(this.G,o)+' with '+w+' warhead'+(w===1?'':'s')+'.';
        if(!await conference(this,{defense,valid:()=>S.prov.o[p]===o && atWar(this.G,this.P,o) && n.warheads>=w && valid()}))return;
        const r = launchNukes(this.G, this.P, p, w, { yield: y,fleet }); if (!r.ok) this.toast(r.msg, true); else {this.openTab(null);this.close();this.map.focus(p,3);this.strikeNotice();}
      }
      if (k === 'ok' || k === 'no') { this.closeModal(); this.renderTop(); }
    });
    $('#nw').oninput = e => { $('#nwv').textContent = e.target.value; };
  }
  findBattle(id) { const S = this.G.S; return Object.values(S.battles || {}).find(b => b.id === id) || (S.battleLog || []).find(b => b.id === id) || null; }
  battleReport(id) {
    const b = this.findBattle(id); if (!b) { this.toast('That battle report is no longer kept', true); return; }
    const { S } = this.G; const P = this.P; const G = this.G;
    const sum = o => Object.values(o || {}).reduce((t, v) => t + v, 0);
    const hrs = (b.t1 ?? S.t) - b.t0; const dur = hrs < 48 ? `${hrs} hour${hrs === 1 ? '' : 's'}` : `${(hrs / 24).toFixed(1)} days`;
    const side = o => o === P || allied(G, o, P) ? 'friend' : atWar(G, o, P) ? 'hostile' : 'neutral';
    const order = Object.keys(b.sides).map(Number).sort((x, y) => (side(x) === 'friend' ? 0 : 1) - (side(y) === 'friend' ? 0 : 1) || (y === P) - (x === P));
    const status = b.res ? { won: 'Victory', lost: 'Defeat', ended: 'Ended' }[b.res] : 'Ongoing';
    let h = `<div class="kick">Battle report · ${esc(fmtDate(b.t0))}</div><h2 class="ttl">Battle of ${esc(pn(G, b.loc))}</h2>`;
    h += `<div><span class="pill ${b.res === 'won' ? 'ally' : b.res === 'lost' ? 'war' : ''}">${status}</span> <span class="pill">${dur}</span></div>`;
    h += `<table class="btab"><thead><tr><th>Side</th><th>Forces</th><th>Lost</th><th>Damage dealt</th></tr></thead><tbody>`;
    for (const o of order) {
      const sd = b.sides[o]; const aff = side(o);
      const forces = Object.entries(sd.peak).sort((x, y) => UNIT_ORDER.indexOf(x[0]) - UNIT_ORDER.indexOf(y[0])).map(([t, n]) => `<span class="uc" title="${esc(UNITS[t].name)}"><img class="sym" src="${symbolURL(t, aff)}" alt="${esc(UNITS[t].name)}">${n}</span>`).join('');
      const lost = Object.entries(sd.lost).map(([t, n]) => `${n} ${esc(UNITS[t].sym)}`).join(', ');
      h += `<tr class="${aff}"><td><b>${esc(nm(G, o))}</b>${o === P ? ' (you)' : ''}</td><td>${forces}</td><td>${sum(sd.lost) ? `<b>${sum(sd.lost)}</b> <small>${lost}</small>` : '0'}</td><td>${Math.round(sd.dealt)}</td></tr>`;
    }
    h += `</tbody></table>`;
    const me = b.sides[P]; const foes = order.filter(o => side(o) === 'hostile');
    const kd = foes.reduce((t, o) => t + sum(b.sides[o].lost), 0);
    h += `<p class="note">${b.res ? '' : 'The battle is still going. '}You${me ? ` lost ${sum(me.lost)} of ${sum(me.peak)} units and dealt ${Math.round(me.dealt)} damage` : ' took no direct part'}; the enemy lost ${kd} unit${kd === 1 ? '' : 's'}. Forces show the most units of each type that took part, including reinforcements.</p>`;
    h += `<div class="actions"><button data-m="go">Show on map</button><button data-m="no">Close</button></div>`;
    this.modal(h, k => { if (k === 'go') { this.closeModal(); this.map.focus(b.loc, 4); this.openProvince(b.loc); } if (k === 'no') this.closeModal(); });
  }
  menu() {
    const S = this.G.S;
    this.modal(`<h2 class="ttl">Menu</h2><p class="note">The date is the real date and US Eastern time. It can't be sped up or paused, and the world keeps running while you are away. A game day (income, research, building) passes every 5 real hours; armies march and fight five times faster than in real life.</p>
      <div class="row"><span>Save</span><span>${esc(this.hooks.saveInfo())}</span></div>
      <div class="slider"><label for="aggr"><span>AI aggression</span><span id="aggrv">${Math.round((S.aggr ?? 1) * 100)}%</span></label><input type="range" id="aggr" min="0" max="200" value="${Math.round((S.aggr ?? 1) * 100)}"><small>How readily computer nations start wars.</small></div>
      <div class="row"><span>Sound</span><span><button data-m="snd">${sound.on ? 'On' : 'Off'}</button></span></div>
      <div class="row"><span>War-room ambience (quiet music, with sound on)</span><span><button data-m="amb">${ambience.on ? 'On' : 'Off'}</button></span></div>
      ${S.scn?.pace === 'session' ? `<div class="row"><span>Session pace: a game day every 5 minutes, paused while you're away</span><span><button data-m="endsess">End session</button></span></div>` : ''}
      ${sound.on ? `<div class="slider"><label for="vol"><span>Volume</span><span id="volv">${Math.round(sound.vol * 100)}%</span></label><input type="range" id="vol" min="0" max="100" value="${Math.round(sound.vol * 100)}"><small>Press M any time to mute or unmute.</small></div>` : ''}
      <div class="row"><span>Map</span><button data-m="mapview" ${this.map.wall?"disabled":""} title="The globe, or a flat map centred on your country that wraps round east–west">${this.map.forceFlat ? 'Flat, centred on you' : 'Globe'}</button></div>
      <div class="row"><span>Satellite terrain · NASA GIBS<br><small>Blue Marble / Landsat WELD · historical</small></span><button data-m="relief">${this.map.showRelief ? 'On' : 'Off'}</button></div>
      <div class="row"><span>Unit markers</span><button data-m="ustyle">${({ figures: 'Figures', token: 'Plates', nato: 'NATO symbols' })[unitStyle()]}</button></div>
      <div class="row"><span>World</span><span>${esc(scenarioLabel(S.scn))}</span></div>
      ${S.scn?.creative ? `<div class="row"><span>Creative: instant building and training</span><button data-m="instant">${S.cre?.instant === false ? 'Off' : 'On'}</button></div><p class="note">Creative world: your treasury, troops, steel, oil, uranium, research points and munitions never run out. Achievements are off.</p>` : ''}
      <div class="actions"><button class="btn-blue" data-m="residence">Executive office</button><button data-m="home">Home</button><button data-m="save">Save now</button><button data-m="slots">Saved worlds…</button><button data-m="tour">Guided tour</button><button data-m="export">Copy save code</button><button data-m="import">Load save code</button><button class="btn-red" data-m="new">New game…</button><button data-m="no">Close</button></div><textarea id="saveCode" class="hidden" aria-label="Save code"></textarea>`, async (k) => {
      if (k === 'snd') { sound.setOn(!sound.on); this.menu(); return; }
      if (k === 'residence') { this.closeModal(); if(this.front?.on) this.front.toggle(false); this.residence.show(); return; }
      if (k === 'home') { this.closeModal(); this.hooks.home(); return; }
      if (k === 'amb') { ambience.set(!ambience.on); this.menu(); return; }
      if (k === 'endsess') { this.closeModal(); this.endSession(); return; }
      if (k === 'mapview') { this.map.setFlat(!this.map.forceFlat); this.menu(); return; }
      if (k === 'instant') { S.cre = { ...(S.cre || {}), instant: S.cre?.instant === false }; this.menu(); return; }
      if (k === 'relief') { const m = this.map; m.showRelief = !m.showRelief; try { localStorage.setItem('im-relief', m.showRelief ? '1' : '0'); } catch { } m.invalidate(); this.menu(); return; }
      if (k === 'save') { await this.hooks.save(true); this.toast('Saved'); this.closeModal(); }
      if (k === 'slots') { this.slotsModal(); return; }
      if (k === 'tour') { this.closeModal(); this.tour(); return; }
      if (k === 'ustyle') { setUnitStyle({ figures: 'token', token: 'nato', nato: 'figures' }[unitStyle()]); this.map.dirty = true; this.menu(); this.refresh?.(); return; }
      if (k === 'export') { const t = $('#saveCode'); t.classList.remove('hidden'); t.value = await this.hooks.exportSave(); t.select(); try { await navigator.clipboard.writeText(t.value); this.toast('Save code copied'); } catch { this.toast('Select the code and copy it'); } }
      if (k === 'import') { const t = $('#saveCode'); if (t.classList.contains('hidden') || !t.value.trim()) { t.classList.remove('hidden'); t.value = ''; t.placeholder = 'Paste a save code, then press Load save code again'; t.focus(); return; } const ok = await this.hooks.importSave(t.value.trim()); if (!ok) this.toast('That save code could not be read', true); else this.closeModal(); }
      if (k === 'new') { this.closeModal(); this.confirm('Start a new game?', 'Your current world stays in its save slot; you can return to it from Menu → Saved worlds.', 'Choose a new world', () => this.hooks.newGame()); }
      if (k === 'no') this.closeModal();
    });
    const vol = $('#vol'); if (vol) vol.oninput = e => { sound.setVol(+e.target.value / 100); $('#volv').textContent = e.target.value + '%'; };
    $('#aggr').oninput = e => { S.aggr = +e.target.value / 100; $('#aggrv').textContent = e.target.value + '%'; };
  }
  // save slots: load, rename, delete, or save this world into a new slot
  slotsModal(msg) {
    const sl = this.hooks.slots(); const W = this.G.W;
    const h = `<h2 class="ttl">Saved worlds</h2><p class="note">Up to ${sl.max} worlds. The world you are playing saves itself every 90 seconds into its own slot. Starting a new game or saving as new takes a fresh slot${sl.list.length >= sl.max ? ', replacing the oldest' : ''}.</p>${msg ? `<p class="note"><b>${esc(msg)}</b></p>` : ''}
      <div class="slots">${sl.list.map(x => `<div class="slot${x.id === sl.active ? ' on' : ''}"><div><b>${esc(x.name)}</b> <small>${esc(W.countries[x.code]?.name || x.code)}</small><br><small>${esc(scenarioLabel(x.scn))} · day ${Math.floor((x.gt || 0) / 24)} · saved ${esc(new Date(x.t).toLocaleString())}</small></div><span class="actions">${x.id === sl.active ? '<small>Playing</small>' : `<button class="mini btn-blue" data-m="load:${esc(x.id)}">Load</button>`}<button class="mini" data-m="ren:${esc(x.id)}">Rename</button><button class="mini btn-red" data-m="del:${esc(x.id)}">Delete</button></span></div>`).join('')}</div>
      <div class="row"><input id="slotName" placeholder="Name (optional)" maxlength="40" aria-label="Slot name"></div>
      <div class="actions"><button class="btn-blue" data-m="saveas">Save as new slot</button><button data-m="no">Close</button></div>`;
    this.modal(h, async k => {
      const nameIn = () => ($('#slotName')?.value || '').trim();
      if (k === 'no') return this.closeModal();
      if (k === 'saveas') { await this.hooks.saveAs(nameIn()); return this.slotsModal('Saved into a new slot. You are now playing in it.'); }
      const [a, id] = k.split(':');
      if (a === 'ren') { const n = nameIn(); if (!n) return this.slotsModal('Type a name in the box below first.'); await this.hooks.renameSlot(id, n); return this.slotsModal(); }
      if (a === 'del') { const open = id === this.hooks.slots().active; this.confirm('Delete this saved world?', open ? 'This is the world you are playing. It will be deleted for good and you will go back to the start screen.' : 'It will be deleted for good.', 'Delete', async () => { await this.hooks.deleteSlot(id); if (!open) this.slotsModal('Deleted.'); }); return; }
      if (a === 'load') { this.closeModal(); const r = await this.hooks.loadSlot(id); if (!r.ok) this.toast(r.reason, true); }
    });
  }
  // the time away told as a short story, from the log
  awayStory(info) {
    const { S } = this.G; const P = this.P; const L = S.log.filter(l => l.t > info.fromT); const me = nm(this.G, this.P); const d = info.delta;
    const cnt = re => L.filter(l => re.test(l.msg)).length; const wars = L.filter(l => l.kind === 'war' && (l.a === P || l.b === P));
    const parts = [];
    parts.push(wars.length ? `It was not a quiet ${info.days === 1 ? 'day' : `${info.days} days`}: ${wars.length === 1 ? 'a new war broke out' : `${wars.length} wars broke out`} involving ${me}.` : info.days >= 7 ? `${info.days} days passed in ${me}.` : `A short stretch passed in ${me}.`);
    if (d.provs > 0) parts.push(`Our forces took ${d.provs} province${d.provs === 1 ? '' : 's'}.`); else if (d.provs < 0) parts.push(`We lost ${-d.provs} province${d.provs === -1 ? '' : 's'}.`);
    const b = L.filter(l => l.kind === 'battle').length; if (b) parts.push(`There ${b === 1 ? 'was a battle' : `were ${b} battles`} on our ground.`);
    const prom = L.filter(l => /promoted/.test(l.msg)).length; if (prom) parts.push(`${prom === 1 ? 'A general was' : `${prom} generals were`} promoted.`);
    const ms = cnt(/^Mission complete/), mf = cnt(/^Mission failed/); if (ms || mf) parts.push(`${ms} mission${ms === 1 ? '' : 's'} completed${mf ? `, ${mf} failed` : ''}.`);
    const dec = L.filter(l => l.kind === 'decision').length; if (dec) parts.push(`Ministers settled ${dec} matter${dec === 1 ? '' : 's'} in your absence.`);
    const sec = L.filter(l => l.kind === 'security').length; if (sec) parts.push(`The security commander acted ${sec} time${sec === 1 ? '' : 's'}.`);
    parts.push(d.money >= 0 ? `The treasury grew by $${fmtB(d.money)}.` : `The treasury shrank by $${fmtB(-d.money)}.`);
    return parts.join(' ');
  }
  briefing(info) {
    const { S } = this.G; const P = this.P;
    const ev = S.log.filter(l => l.t > info.fromT && (l.a === P || l.b === P || ['nuke', 'msg', 'loss', 'capture', 'build'].includes(l.kind) || l.kind === 'war')).slice(-14);
    const d = info.delta;
    this.modal(`<div class="kick">While you were away</div><h2 class="ttl">${esc(info.realLabel)} passed · ${info.days} game day${info.days === 1 ? '' : 's'}</h2>
      <div class="row"><span>Treasury</span><span>${d.money >= 0 ? '+' : ''}$${fmtB(d.money)}</span></div><div class="row"><span>Research points</span><span>${d.rp >= 0 ? '+' : ''}${fmtN(d.rp)}</span></div><div class="row"><span>Provinces</span><span>${d.provs >= 0 ? '+' : ''}${d.provs}</span></div>
      <p class="story">${esc(this.awayStory(info))}</p>
      <div class="sec"><h3>What happened</h3>${ev.length ? `<ul class="brief">${ev.map(l => `<li>${esc(l.msg)}</li>`).join('')}</ul>` : '<p class="note">A quiet stretch. No events involved you.</p>'}</div>
      <div class="actions"><button class="btn-blue" data-m="ok">Continue</button><button data-m="consult">Consult world leaders</button></div>`, k => { this.closeModal(); if (k === 'consult') { this.openTab('diplo'); $('#drawer [data-act=consult]')?.click(); } });
  }
  gameOver() { this.modal(`<h2 class="ttl">Your government has fallen</h2><p>Every province of ${esc(nm(this.G, this.P))} is under foreign control. The world goes on without you.</p><div class="actions"><button class="btn-blue" data-m="new">Start a new game</button><button data-m="no">Watch the world</button></div>`, k => { this.closeModal(); if (k === 'new') this.hooks.newGame(); }); }
}

// ---------- start screen ----------
export function startScreen(W, opts, onPick, onContinue) {
  const featured = [
    { c: 'USA', tag: 'Superpower', blurb: 'The world\'s largest economy, a nuclear triad, global alliances, and commitments on every continent. Hard to beat, harder to manage.' },
    { c: 'HTI', tag: 'From scratch', blurb: 'A tiny economy, no real army, and fragile stability. Build it up through development, trade and diplomacy.' },
  ];
  const o = opts || {}; const saves = o.slots || [];
  let pick = 'USA'; let q = ''; const scn = { ...SCENARIO_DEFAULT };
  const card = $('#modalCard'); const m = $('#modal'); m.classList.remove('hidden'); m.onclick = null;
  const all = W.codes.slice().sort((a, b) => W.countries[a].name.localeCompare(W.countries[b].name));
  const tier = c => ({ '1. High income: OECD': 'Developed', '2. High income: nonOECD': 'Wealthy', '3. Upper middle income': 'Emerging', '4. Lower middle income': 'Developing', '5. Low income': 'Fragile' })[W.countries[c].income] || '';
  const gameDate = x => new Date((x.start || Date.UTC(2026, 11, 3)) + Math.floor((x.gt || 0) / 24) * 86400000).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
  const draw = () => {
    card.innerHTML = `<div class="start"><header class="atlasTitle"><small>Grand strategy &nbsp; / &nbsp; ${scn.year}</small><h1>Iron Meridian</h1><p>${W.codes.length} nations &nbsp; · &nbsp; ${W.P.toLocaleString()} land provinces</p></header>
      ${o.note ? `<p class="note" style="color:var(--red)">${esc(o.note)}</p>` : ''}
      ${saves.length ? `<div class="sec"><h3>Your worlds</h3><div class="slots">${saves.map(x => `<div class="slot${x.id === o.active ? ' on' : ''}"><div><b>${esc(x.name)}</b> <small>${esc(W.countries[x.code]?.name || x.code)}${x.alive === false ? ' (fallen)' : ''}</small><br><small>${esc(gameDate(x))} · ${esc(scenarioLabel(x.scn))} · saved ${esc(new Date(x.t).toLocaleString())}</small></div><span class="actions" style="margin:0;flex-wrap:nowrap">${o.inGame && x.id === o.active ? '<small>Playing</small>' : `<button class="btn-blue" data-slot="${esc(x.id)}">Continue</button>`}<button class="btn-red" data-del="${esc(x.id)}" title="Delete this world" aria-label="Delete ${esc(x.name)}">Delete</button></span></div>`).join('')}</div></div>` : ''}
      <h3 style="margin-top:10px">New world</h3>
      <div class="picks">${featured.map(f => { const C = W.countries[f.c]; return `<button class="pick ${pick === f.c ? 'on' : ''}" data-c="${f.c}"><span class="tag">${f.tag}</span><h2>${esc(C.name)}</h2><p>${esc(f.blurb)}</p><dl><dt>Population</dt><dd>${fmtPop(C.pop)}</dd><dt>GDP</dt><dd>$${fmtB(C.gdp / 1000)}</dd><dt>Provinces</dt><dd>${C.provs}</dd></dl></button>`; }).join('')}</div>
      <div class="sec"><h3>Or lead any nation</h3><input type="search" id="nq" placeholder="Search 186 nations" value="${esc(q)}" aria-label="Search nations"><div class="anylist">${all.filter(c => !q || W.countries[c].name.toLowerCase().includes(q.toLowerCase())).map(c => `<button data-c="${c}" class="${pick === c ? 'on' : ''}"><span>${esc(W.countries[c].name)}</span><small>${tier(c)} · $${fmtB(W.countries[c].gdp / 1000)}</small></button>`).join('')}</div></div>
      <div class="sec scn"><h3>Scenario</h3>
        <div class="row"><label for="scy">Start year</label><select id="scy">${[2026, 2028, 2030, 2033, 2036, 2040].map(y => `<option value="${y}" ${scn.year === y ? 'selected' : ''}>${y}${y === 2026 ? ' (today)' : ' (projected)'}</option>`).join('')}</select></div>
        <div class="row"><label for="scp">Pace</label><select id="scp"><option value="">Live: the real clock, runs while you're away</option><option value="session" ${scn.pace === 'session' ? 'selected' : ''}>Session: a game day every 5 minutes, pauses when you leave</option></select></div>
        <div class="row"><label for="scb">Balance</label><select id="scb"><option value="">Realistic: the real world's strengths</option><option value="1" ${scn.fair ? 'selected' : ''}>Fair: every nation pulled toward a mid-sized power</option></select></div>
        <div class="row"><label for="scc">Challenge</label><select id="scc"><option value="">None: free play</option>${Object.entries(CHALLENGES).map(([k, c]) => `<option value="${k}" ${scn.challenge === k ? 'selected' : ''}>${esc(c.name)} (${esc(W.countries[c.country]?.name || c.country)}, ${c.days} days)</option>`).join('')}</select></div>
        ${scn.challenge ? `<p class="note">${esc(CHALLENGES[scn.challenge].desc)}</p>` : ''}
        <div class="row"><label for="captureMode">Province capture</label><select id="captureMode"><option value="">City fronts · Secure key districts</option><option value="classic" ${scn.classicCapture?'selected':''}>Classic · Weighted control</option></select></div>
        <div class="row"><label for="scm">Mode</label><select id="scm"><option value="">Normal</option><option value="1" ${scn.creative ? 'selected' : ''}>Creative: unlimited resources</option></select></div>
        <div class="row"><label for="sca">AI aggression</label><select id="sca">${AGGR.map(([v, l]) => `<option value="${v}" ${scn.aggr === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="tens">${Object.entries(TENSION).map(([k, t]) => `<button data-ten="${k}" class="${scn.tension === k ? 'on' : ''}"><b>${esc(t.name)}</b><small>${esc(t.desc)}</small></button>`).join('')}</div>
        <p class="note">${scn.year > 2026 ? `A projected ${scn.year}: every economy and population has grown at its own pace for ${scn.year - 2026} years, and every nation has kept researching (no one is handed nuclear weapons). ` : ''}${scn.tension === 'brink' ? 'Wars are already under way between the bitterest rivals.' : ''}</p></div>
      <div class="startbar"><span class="note">Starting as <b>${esc(W.countries[pick].name)}</b> · ${esc(scenarioLabel(scn))}. ${saves.length ? 'A new world gets its own save slot.' : ''}</span>${o.inGame ? '<button data-act="back">Back</button>' : ''}<button data-act="start">Start on map</button><button class="btn-blue go" data-act="deskStart">Take office</button></div></div>`;
    const inp = card.querySelector('#nq'); inp.oninput = () => { q = inp.value; const pos = inp.selectionStart; draw(); const n = card.querySelector('#nq'); n.focus(); n.setSelectionRange(pos, pos); };
    card.querySelector('#scy').onchange = e => { scn.year = +e.target.value; redraw(); };
    card.querySelector('#sca').onchange = e => { scn.aggr = +e.target.value; redraw(); };
    card.querySelector('#scp').onchange = e => { if (e.target.value) scn.pace = 'session'; else delete scn.pace; redraw(); };
    card.querySelector('#scb').onchange = e => { if (e.target.value) scn.fair = true; else delete scn.fair; redraw(); };
    card.querySelector('#scc').onchange = e => { const k = e.target.value; if (k) { scn.challenge = k; pick = CHALLENGES[k].country; scn.pace = 'session'; } else delete scn.challenge; redraw(); };
    card.querySelector('#captureMode').onchange=e=>{scn.classicCapture=e.target.value==='classic';};
    card.querySelector('#scm').onchange = e => { if (e.target.value) scn.creative = true; else delete scn.creative; redraw(); };
  };
  const redraw = () => { const sc = card.querySelector('.anylist')?.scrollTop; const st = card.scrollTop; draw(); const l = card.querySelector('.anylist'); if (l) l.scrollTop = sc; card.scrollTop = st; };
  card.onclick = e => {
    const b = e.target.closest('[data-c],[data-act],[data-ten],[data-slot],[data-del]'); if (!b) return;
    if (b.dataset.del) { const x = saves.find(v => v.id === b.dataset.del); if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Delete for good?'; return; } card.onclick = null; m.classList.add('hidden'); o.onDelete?.(b.dataset.del, x); return; }
    if (b.dataset.c) { pick = b.dataset.c; if (scn.challenge && CHALLENGES[scn.challenge].country !== pick) delete scn.challenge; redraw(); return; }
    if (b.dataset.ten) { scn.tension = b.dataset.ten; redraw(); return; }
    if (b.dataset.slot) { card.onclick = null; m.classList.add('hidden'); onContinue(b.dataset.slot); return; }
    if (['start','deskStart'].includes(b.dataset.act)) { card.onclick = null; m.classList.add('hidden'); onPick(pick, { ...scn },b.dataset.act==='deskStart'); }
    if (b.dataset.act === 'back') { card.onclick = null; m.classList.add('hidden'); }
  };
  draw();
}
