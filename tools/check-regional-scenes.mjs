// Target file: tools/check-regional-scenes.mjs
// Dependencies: Node.js built-ins only (node:fs, node:path, node:url)
// Usage:
//   node tools/check-regional-scenes.mjs --self-test
//   node tools/check-regional-scenes.mjs --world game/data/world.json --scenes path/to/scenes.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
/**
 * Validate regional scene definitions against a world object.
 * Expected world shape: { provinces: Array<{ id: number, nb?: number[] }> }
 * Expected scene shape: {
 *   id: string,
 *   provinceId: number,
 *   links?: Array<{ fromProvinceId?: number, toProvinceId: number, label?: string }>
 * }
 */
export function checkRegionalScenes(world, scenes) {
  const errors = [];
  const warnings = [];
  if (!world || !Array.isArray(world.provinces)) {
    return {
      ok: false,
      errors: [{ code: 'INVALID_WORLD', message: 'world.provinces must be an array' }],
      warnings,
      stats: { provinces: 0, scenes: 0, linksChecked: 0 }
    };
  }
  if (!Array.isArray(scenes)) {
    return {
      ok: false,
      errors: [{ code: 'INVALID_SCENES', message: 'scenes must be an array' }],
      warnings,
      stats: { provinces: world.provinces.length, scenes: 0, linksChecked: 0 }
    };
  }
  const provinceMap = new Map();
  for (const prov of world.provinces) {
    if (prov && Number.isInteger(prov.id)) {
      const nbSet = new Set(Array.isArray(prov.nb) ? prov.nb.filter(Number.isInteger) : []);
      provinceMap.set(prov.id, nbSet);
    }
  }
  const seenSceneIds = new Set();
  let linksChecked = 0;
  for (let i = 0; i < scenes.length; i += 1) {
    const scene = scenes[i];
    const sceneRef = scene && typeof scene.id === 'string' && scene.id.trim() ? scene.id.trim() : `index:${i}`;
    if (!scene || typeof scene.id !== 'string' || !scene.id.trim()) {
      errors.push({
        code: 'MISSING_SCENE_ID',
        sceneId: sceneRef,
        message: `Scene at index ${i} is missing a non-empty string id.`
      });
    } else if (seenSceneIds.has(sceneRef)) {
      errors.push({
        code: 'DUPLICATE_SCENE_ID',
        sceneId: sceneRef,
        message: `Duplicate scene id "${sceneRef}".`
      });
    } else {
      seenSceneIds.add(sceneRef);
    }
    if (!scene || !Number.isInteger(scene.provinceId) || !provinceMap.has(scene.provinceId)) {
      errors.push({
        code: 'UNKNOWN_PROVINCE',
        sceneId: sceneRef,
        provinceId: scene ? scene.provinceId : undefined,
        message: `Scene "${sceneRef}" references unknown provinceId ${scene ? scene.provinceId : 'undefined'}.`
      });
      continue;
    }
    if (scene.links !== undefined && !Array.isArray(scene.links)) {
      errors.push({code:'INVALID_LINKS', sceneId:sceneRef, message:'links must be an array'});
      continue;
    }
    const links = scene.links ?? [];
    for (const link of links) {
      linksChecked += 1;
      const fromId = link?.fromProvinceId === undefined ? scene.provinceId : link.fromProvinceId;
      const toId = link?.toProvinceId;
      if (!provinceMap.has(fromId)) {
        errors.push({
          code: 'UNKNOWN_PROVINCE',
          sceneId: sceneRef,
          provinceId: fromId,
          message: `Scene "${sceneRef}" link references unknown fromProvinceId ${fromId}.`
        });
        continue;
      }
      if (!Number.isInteger(toId) || !provinceMap.has(toId)) {
        errors.push({
          code: 'UNKNOWN_PROVINCE',
          sceneId: sceneRef,
          provinceId: toId,
          message: `Scene "${sceneRef}" link references unknown toProvinceId ${toId}.`
        });
        continue;
      }
      if (fromId === toId) {
        errors.push({
          code: 'SELF_LINK',
          sceneId: sceneRef,
          fromProvinceId: fromId,
          toProvinceId: toId,
          message: `Scene "${sceneRef}" has a self-link on province ${fromId}.`
        });
        continue;
      }
      const fromNeighbors = provinceMap.get(fromId);
      const toNeighbors = provinceMap.get(toId);
      if (!fromNeighbors.has(toId)) {
        errors.push({
          code: 'MISSING_LAND_LINK',
          sceneId: sceneRef,
          fromProvinceId: fromId,
          toProvinceId: toId,
          label: link.label || '',
          message: `Scene "${sceneRef}" declares link ${fromId} -> ${toId}${link.label ? ` (${link.label})` : ''}, but ${toId} is not in province ${fromId}.nb.`
        });
      } else if (!toNeighbors.has(fromId)) {
        warnings.push({
          code: 'ASYMMETRIC_LAND_LINK',
          sceneId: sceneRef,
          fromProvinceId: fromId,
          toProvinceId: toId,
          message: `World link ${fromId} -> ${toId} exists, but reverse link ${toId} -> ${fromId} is missing.`
        });
      }
    }
  }
  return {
    ok: errors.length === 0,
    errors,
    warnings,
    stats: {
      provinces: provinceMap.size,
      scenes: scenes.length,
      linksChecked
    }
  };
}
// Fictional fixture for offline verification (no world.json required)
export const FICTIONAL_WORLD = {
  provinces: [
    { id: 101, n: 'Northland', nb: [102] },
    { id: 102, n: 'Riverbend', nb: [101, 103] },
    { id: 103, n: 'Southreach', nb: [102] },
    { id: 104, n: 'LoneIsle', nb: [] }
  ]
};
export const PASSING_SCENES = [
  {
    id: 'riverbend-bridge',
    provinceId: 102,
    links: [
      { fromProvinceId: 102, toProvinceId: 101, label: 'North Highway' },
      { fromProvinceId: 102, toProvinceId: 103, label: 'South Bridge' }
    ]
  },
  {
    id: 'lone-isle-harbor',
    provinceId: 104,
    links: [] // Island with zero land links is valid
  }
];
export const FAILING_SCENES = [
  {
    id: 'dup-scene',
    provinceId: 101,
    links: [
      { fromProvinceId: 101, toProvinceId: 103, label: 'Non-neighbor jump' } // MISSING_LAND_LINK
    ]
  },
  {
    id: 'dup-scene', // DUPLICATE_SCENE_ID
    provinceId: 999, // UNKNOWN_PROVINCE
    links: []
  },
  {
    id: 'isle-fake-bridge',
    provinceId: 104,
    links: [
      { fromProvinceId: 104, toProvinceId: 102, label: 'Imaginary causeway' } // MISSING_LAND_LINK
    ]
  }
];
export function runSelfTest() {
  const passResult = checkRegionalScenes(FICTIONAL_WORLD, PASSING_SCENES);
  const failResult = checkRegionalScenes(FICTIONAL_WORLD, FAILING_SCENES);
  const failCodes = new Set(failResult.errors.map(e => e.code));
  const assertions = [
    passResult.ok === true,
    passResult.errors.length === 0,
    failResult.ok === false,
    failCodes.has('DUPLICATE_SCENE_ID'),
    failCodes.has('UNKNOWN_PROVINCE'),
    failCodes.has('MISSING_LAND_LINK')
  ];
  const passed = assertions.every(Boolean);
  return { passed, passResult, failResult };
}
function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--self-test') opts.selfTest = true;
    if (argv[i] === '--world' && argv[i + 1]) opts.world = argv[++i];
    if (argv[i] === '--scenes' && argv[i + 1]) opts.scenes = argv[++i];
  }
  return opts;
}
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.selfTest || process.argv.length === 2) {
    const res = runSelfTest();
    console.log(JSON.stringify(res, null, 2));
    process.exit(res.passed ? 0 : 1);
  }
  if (!opts.world || !opts.scenes) {
    console.error('Supply --world FILE --scenes FILE or --self-test');
    process.exit(2);
  }
  const world = JSON.parse(fs.readFileSync(opts.world, 'utf8'));
  const scenes = JSON.parse(fs.readFileSync(opts.scenes, 'utf8'));
  const report = checkRegionalScenes(world, scenes?.scenes ?? scenes);
  console.log(JSON.stringify(report, null, 2));
  process.exit(report.ok ? 0 : 1);
}
