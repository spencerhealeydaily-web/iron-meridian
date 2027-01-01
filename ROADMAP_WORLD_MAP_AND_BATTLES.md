# Iron Meridian — World Map & Interactive Battle Roadmap

[Offline HTML edition](docs/world-map/Iron-Meridian-Roadmap.html)
[Campaign validation and remaining checks](docs/world-map/Campaign-validation.md) · [Observer guide](docs/world-map/Study-guide.md) · [Province review list](docs/world-map/province-review.csv)


**Approved art direction  ·  Implementation planned  ·  2,788 provinces**

## Complete graphics overhaul

**The illustrated world is the game's visual identity at every zoom level.** The original South Texas concept below is the primary visual benchmark for the whole scene. Carry their sculpted terrain, warm light, distinctive local colors, miniature settlements and restrained green-and-brass interface from the battlefield to the entire globe. The globe should feel like the same handcrafted world seen from farther away.

![Approved South Texas concept with sculpted terrain, integrated cities, an active crossing and miniature formations.](docs/world-map/South-Texas-Art-Target.png)

**Match the whole scene.** A similar background alone fails review. Replace the old Field Atlas settlement and vehicle sprites, generic unit icons, road strokes, bridge blocks, outlined rivers and stepped coastal bands. Exclude these assets from every production view, including loading and low-detail modes. Use this concept to judge scale, perspective, materials, light and composition. Keep the game layers interactive and adapt geography and architecture to each region.

| Look closely at | Required replacement |
|---|---|
| San Antonio, Laredo and Corpus Christi | Build settlements from local blocks that follow the ground. Streets must join approach roads, and docks must meet the water. Eliminate rectangular bases, floating cutouts and uniform shadow halos. |
| Armor and infantry | Create fresh miniatures with readable silhouettes, road-aligned headings, grounded wheels or tracks and shadows cast in the same direction as trees and buildings. Give infantry its own symbol. |
| Roads and the Laredo crossing | Shape road shoulders into the ground. Connect both approaches to a dimensional bridge with visible supports and a shadow on the river. |
| Rio Grande and Gulf coast | Vary river width, bank vegetation, shallow water, foam and reflections. Remove hard outlines, repeated scallops and concentric color strips. |
| Orders and interface | Redraw the unit and command icons. Keep warm route arrows, a faint local hex grid, readable ivory labels and a restrained dark green command bar. |

**Retire satellite imagery throughout the map.** Remove NASA GIBS, Blue Marble, Landsat and all other photographic satellite layers from the planned renderer, including bundled textures, cached imagery, loading screens, transitions, offline mode and low-detail fallbacks. Skip photorealistic Earth-from-space effects. This decision supersedes previous satellite rendering instructions. The live renderer remains unchanged until implementation.

**Preserve geographic accuracy through shape and placement.** Use elevation, land-cover classifications, coastlines and vector features to guide the artwork. Render the visible surface with the game's own materials. Keep the outlines of continents, the positions of cities and the paths of rivers recognizable even where relief and color are stylized for clarity.

**[Jump to the battle redesign](#battle)** · [Play through the example](#crossing) · [See the production plan](#delivery)

**The design goal.** Let players draw a maneuver, change the ground to make it possible, and react when the other commander interferes. The same map supports quick orders and hands-on battles. All combat rules and numbers below are proposals for testing.

For the illustration pilot, start with **40 reusable art assets across six test regions**. Only expand production if those scenes match the South Texas reference in motion, hold up on a phone, and preserve real geography. Reserve **372 assets** for the full first release, including **128 terrain illustrations across 24 environments**. These are proposed production targets, subject to a review after the pilot.

## 1. What the player should experience

From the globe, follow a formation down to a river crossing without opening an Inside view. At a distance, see the shape of the coastline, mountain belts and major cities. Closer in, distinguish farms from scrubland and spot the roads approaching a bridge. Select a unit to reveal a small, subdued hex grid and a readable route. Pan across a provincial border and the river, road, lighting and unit positions continue uninterrupted.

The same ground should be recognizable every time the player returns. A captured city changes ownership, flags and defensive works. Its streets, skyline and surroundings stay put. Keep office features and building upgrades out of scope. Sections 9–15 explain how battle damage, field defenses and engineering change the playable ground.

## 2. What we have and what is missing

The existing Field Atlas assigns one primary environment to each province. It has 18 land looks, a sea texture, six settlement sprites and three vehicle sprites. South Texas has a hand-composed shoreline and river. The rest use simplified game geometry and illustrative terrain, roads and sample orders. The atlas documents coverage and layout experiments only. Its old art is retired. Full-scene images with shadows, baked-in rivers or a fixed camera may need replacing for seamless zoom.

| Finding from the current atlas | Why it matters |
|---|---|
| 1,337 of 2,788 provinces have a second cover type at or above 20% | Nearly half are strong candidates for mixed terrain. Smaller features matter in the rest too. |
| 351 farmland and forest, 302 farmland and steppe, 290 farmland and jungle | These three pairs cover 943 of the 1,337 records. Test these edges first. |
| 166 desert and steppe | Test broad changes in soil, scrub and grass density before adding more dune scenes. |
| 1,206 provinces carry a coastal flag | Shorelines, ports, islands and estuaries need a shared system early. |
| Texas records 43% farmland and 35% steppe | Those are statewide shares. They cannot locate a field near Laredo. |

Counts come from the existing atlas.json snapshot. Mixed-pair counts use each record's two largest cover classes, in either order. They estimate demand for artwork. They do not prove that those classes touch. Province assignments are provisional and should be recalculated after spatial data is available.

## 3. How much art to plan for

Count one independently reusable, approved visual element as one asset. A sheet with four usable panels counts as four. An automatically generated color variation, resolution, shadow pass, or rotated copy adds no asset. The totals exclude engineering, licenses, source-data processing, rejected drafts, localized labels and QA screenshots.

| Library | Pilot | Regional beta | World target | Contents at world target |
|---|---:|---:|---:|---|
| Terrain illustrations | 8 | 60 | 128 | 104 variations of existing looks and 24 for six additional environments |
| Transition masks | 6 | 18 | 36 | 12 boundary types with three edge patterns each |
| Terrain details | 8 | 36 | 72 | 24 vegetation clusters, 16 rock forms, 12 field details, 12 ground patches, 8 snow or ice details |
| Water and shores | 4 | 12 | 24 | 6 water surfaces, 8 bank or beach details, 6 surf patterns, 4 delta details |
| Transport | 4 | 8 | 16 | 4 road surfaces, 4 junction details, 4 bridges, 2 rail and 2 tunnel elements |
| Settlement pieces | 4 | 24 | 48 | 8 architectural families with 6 pieces each |
| Regional landmarks | 1 | 8 | 24 | 8 natural features, 8 skyline silhouettes, 8 distinctive crossings or ports |
| Defensive works | 2 | 6 | 12 | 6 types, each intact and damaged |
| Formation models | 3 | 6 | 12 | 12 silhouettes mapped to confirmed game roles |
| **Cumulative total** | **40** | **178** | **372** | **40 initially, then 138, then 194** |

**How many new illustrations?** Plan for all 372 world assets, including 128 new terrain illustrations. The existing previews count as zero production assets. Use the environment categories for planning. Budget the 48 battle additions separately as described in section 14.

### Terrain allocation

Use eight variants for each existing look assigned to at least 250 provinces, six for 100–249, and four for smaller groups. This starting rule favors commonly seen landscapes. Review actual screen time, shared borders, geographic diversity and repetitive views after the beta. Reassign unused slots before increasing the budget.

| Existing look | Current provinces | Target variants | What should change between variants |
|---|---:|---:|---|
| Golden farmland | 382 | 8 | Crop strips, harvested fields, rolling grain, dry pasture |
| Mediterranean hills | 300 | 8 | Olive terraces, vineyards, limestone, dry coastal scrub |
| Green farmland | 291 | 8 | Hedgerows, broad plains, pasture, small irregular fields |
| Tropical highlands | 266 | 8 | Volcanic ridges, cloud forest, cultivated slopes |
| Sand desert | 249 | 6 | Dune orientation, gravel plains, dry washes |
| Open steppe | 248 | 6 | Prairie, sparse grass, shallow valleys |
| Savanna | 217 | 6 | Grass height, tree spacing, outcrops |
| Rocky plateau | 154 | 6 | Scree, high basins, eroded escarpments |
| Alpine valley | 150 | 6 | Foothills, passes, steep slopes, broad valleys |
| Rainforest wetlands | 125 | 6 | Floodplain canopy, swamp, seasonal wet meadow |
| Rice terraces | 116 | 6 | Flat paddies, hillside terraces, flooded plots |
| Metropolis | 111 | 6 | Street blocks, low-rise neighborhoods, industrial districts |
| Boreal forest | 78 | 4 | Dense spruce, mixed woodland, bog clearings |
| Wooded hills | 34 | 4 | Oak scrub, mixed ridges, dry gullies |
| Arctic tundra | 32 | 4 | Moss, exposed bedrock, thaw ponds |
| Snow forest | 25 | 4 | Fir shadows, sheltered clearings, snow depth |
| Glacial peaks | 6 | 4 | Icefields, crevasses, exposed ridges |
| Red rock desert | 4 | 4 | Mesa walls, canyon floors, broken sandstone |
| **Total** | **2,788** | **104** | |

### Six additions worth commissioning

Each receives four variants, for 24 more. These can occupy part of a province. They need no new political boundaries.

| Addition | Where to test | Reason |
|---|---|---|
| Temperate broadleaf forest | Appalachian foothills and central Europe | Distinguish deciduous canopy from northern conifers. |
| Lowland rainforest | Amazon and Congo basins | Separate upland forest from swamp and mountainous jungle. |
| Mangrove and tidal marsh | Gulf Coast and Southeast Asian deltas | Create low wet edges with channels and tidal flats. |
| Dry thorn scrub | South Texas and northern Mexico | Replace overly lush slopes with mesquite, exposed soil and brush. |
| Volcanic terrain | Hawaiʻi and Iceland | Represent basalt, lava fields and vegetated volcanic slopes with local palettes. |
| Alluvial plains and irrigated ground | Nile Valley and Indus basin | Let green cultivation follow water through dry country. |

[Archived environment inventory](docs/world-map/Environment-gallery.jpg) · Consult only for the list of landscapes. Its prototype assets are retired.

## 4. How to mix environments accurately

1. **Build a source register.** Separate numeric and vector inputs from visible art. Only illustrated materials may supply the visible ground and ocean colors. Record provider, coverage, date, license, attribution, redistribution rights, resolution and known gaps. Evaluate ESA WorldCover for land cover, Copernicus DEM for relief, Natural Earth for distant geography, and suitable licensed hydrography, roads and settlement data for close views. Confirm permissions and attribution before inclusion. Check OpenStreetMap database obligations separately if used.
2. **Choose a single coordinate system for the world.** Convert game coordinates to geographic anchors and verify them against known towns and coastlines. Keep game ownership polygons independent of the physical terrain. Handle longitude wrap, polar regions and islands explicitly.
3. **Make spatial layers.** On a common grid, align elevation, slope, water, tree cover, crops, soil, built-up areas and roads. Start with roughly 30–100 m source cells where available and aggregate for wider views. Preserve narrow rivers, bridges and road connections as lines and points. Mark unknown areas and confidence levels. Use province averages only as fallback guidance.
4. **Choose the ground at each location.** Water outlines take priority. Relief determines the shape of the terrain. Cover and local climate choose materials. Add vegetation, fields and buildings using density masks. Anchor variation to world coordinates and a stable seed so it survives zoom, loading and save restoration.
5. **Blend only where appropriate.** Start with 2–5 source cells for a gradual vegetation boundary. Broaden dry grass transitions where evidence supports it. Keep cliffs, wharves, field boundaries and canals sharp. Use irregular masks and scattered edge details. Avoid blending whole scenes together, which doubles shadows and skylines.
6. **Assemble continuous tiles.** Give each tile a shared border from its neighbors. Sample the same coordinates on both sides, trim after filtering and verify at every zoom level. Reuse one tile across political borders. Reject mirrored mountains, repeated landmarks and visible texture seams.
7. **Tie visuals to game rules.** Use the same validated water and crossing geometry for painting and movement previews. If a rule is unavailable, hide the implied bonus. Decorative vegetation alone must never change movement cost, cover or visibility.
8. **Provide a correction layer.** Record overrides by location, reason, source, reviewer and date. Preserve them on reimport and flag conflicts. A low-confidence region can use simplified ground and verified anchors while it awaits review.

### The 12 transition types

Produce three distinct masks for each family, with soft, broken and sharply defined edges. Reuse them in either direction. Where several meet, use normalized weights so the ground remains opaque.

| Group | Four transition types |
|---|---|
| Cultivated | Farm to forest, farm to grassland, farm to tropical canopy, farm to settlement |
| Climate and relief | Desert to grassland, savanna to woodland, rock to vegetation, snow to rock |
| Water and development | Wet ground to dry ground, riverbank to land, tidal shore to land, settlement to open ground |

For unlisted combinations, begin with the closest physical boundary and log poor results. A library covering every pair of 24 environments would require 276 pairs before variants. Commission a new edge only when the shared masks repeatedly fail.

## 5. Art direction and production checklist

**Keep the South Texas qualities.** Warm low-angle side light, tactile relief, small detailed settlements, restrained dark green and brass interface, ivory friendly units and orange threats. Use a consistent world-space sun and realistic local color. The same lighting should read across pale tundra, dark rainforest and dense city blocks.

| Layer | Production specification | Reject when |
|---|---|---|
| Terrain | Start with 2,048 px square seamless masters, editable layers, clean color and separate relief or normal information. Test a repeat grid and oblique view. | A permanent shadow fights the light, a road is painted into the ground or a distinctive mountain repeats. |
| Edge and detail art | Start with 1,024 px grayscale masks and transparent 512–1,024 px clusters. Keep consistent scale, ground contact and color space. | Halos appear, tree lines cross channels or transitions form straight tile seams. |
| Settlements | Each family gets a village, town center, low-rise block, dense core, industry and transport node. Choose by documented local architecture, density and era. | A port has no navigable water, a village becomes a metropolis or a skyline repeats nearby. |
| Landmarks | Use verified coordinates, footprint, scale and one unique placement. Prioritize features players use to navigate. | A landmark is visible in multiple locations or obscures a crossing. |
| Units and defenses | Prefer rotation-ready models or consistent directional sprites. Match contact shadows and keep ownership colors separate. Test trenches, berms, bunkers, wire, obstacles and traps. | Silhouettes merge, hostile and friendly units depend on color alone, or concealed defenses leak information. |
| Interface | Draw labels, routes, objectives and hexes independently. Use selection priority, collision checks and a visible route outline. | Labels cover the target, arrows disappear over snow or hexes dominate the landscape. |

For every asset, record an ID, environment, region, scale, permissible slope, palette, variants, creation method, rights, source file, reviewer, test scene and approval status. Keep layered originals separate from compressed runtime files. Measure download size, texture memory and visual quality on actual devices before fixing export resolutions.

## 6. Zoom and tactical readability

| View | What appears | What stays hidden |
|---|---|---|
| Globe | Illustrated oceans, shaped coastlines, broad forest and desert colors, raised mountain chains and national context | Small roads, individual buildings and hexes |
| Regional | The same ridges resolve into valleys, forest masses into woodland and city symbols into settlement markers. Major rivers and routes appear. | Fine clutter and local defenses |
| Operational | Towns, bridges, ports, formation markers, route choices | Individual foliage and unselected hexes |
| Tactical | Miniature units, terrain details, visible defenses, selected movement and flanking previews | Unrelated labels and undiscovered threats |

Blend levels over a short overlapping zoom range. Keep the point under the cursor or fingers fixed. Build the globe from simplified versions of the same illustrated terrain and water materials. Keep land colors, shadow direction and shoreline style consistent across the curved globe and close map. On a slow connection, draw a small bundled illustrated globe first. On lower-end devices, reduce detail density and shadow cost while preserving the art style. Stream nearby detail first and retain the previous level until the replacement is ready. Limit camera rotation if the pilot uses directional painted sprites. Free rotation requires geometry or a complete set of directional views.

**Zoom-out example.** Start on the Laredo bridge. As the camera pulls back, individual trees merge into patches of brush, farm plots become broad gold and green shapes, and the bridge gives way to the line of the Rio Grande. At globe scale, the Gulf retains its illustrated water and coastline. Zooming back in reveals the same crossing in the same place.

**Illustration test for flanking.** At the Laredo crossing, the direct approach and a wider approach should be distinct at a glance. Preview only routes permitted by the game. A second force cannot cross the river merely because a decorative road reaches it. Hold should clear movement arrows. Keep projected orders visually distinct from confirmed orders.

## 7. Production sequence and stopping points

| Phase | Lead and deliverable | Exit test |
|---|---|---|
| 0 · Audit | Art lead and geography lead inventory the retired assets and their replacements, document rights and select hardware and reference cameras. | Every legacy visual has a replacement assigned. Approve a four-view comparison of one location at globe, regional, operational and tactical scale. Inventory every existing satellite dependency and plan its removal. |
| 1 · Geographic foundation | Map engineer and geography lead assemble one continuous corridor across South Texas and northern Mexico. | The illustrated globe loads offline. River, border, road, settlement and bridge stay aligned as each becomes visible. Retire legacy tile requests and replace satellite-loading tests with illustrated coverage tests. |
| 2 · Pilot, 40 cumulative | Artists and rendering engineer deliver the six scenes below and a camera recording on desktop and mobile. | All six pass the art and gameplay review. Measure effort per approved asset, revision rates and memory. Pause bulk art if the approach fails. |
| 3 · Regional beta, 178 cumulative | Art team builds the remaining 138 beta items. Map team samples 72 provinces, three per target environment wherever supported. | Review ordinary land, difficult terrain and a boundary for each environment. All 12 edge types work. Resolve obvious repeats before scaling up. |
| 4 · World coverage, 372 cumulative | Art team completes 194 more items. Geography team produces the per-province review list and exception log. | All 2,788 provinces render, all critical errors closed, every opening view reviewed. |
| 5 · Release candidate | QA and game lead test campaign compatibility in an isolated build, compare before and after recordings, and document rollback. | Explicit release decision after review. Retain the current live renderer until then. |

### Six pilot scenes and the exact 40-item order

Use eight ground masters covering cultivated fields, broadleaf forest, dry scrub, open grass, tropical canopy, rice paddies, bare rock and dense city blocks. Use two masks each for farm–forest, farm–grass and farm–tropical canopy. Use neutral shapes for unfinished work in rules tests. Require fresh art in every visual review.

| Scene | Question that must be answered |
|---|---|
| South Texas and northern Mexico | Can dry scrub, farmland, grass and a verified crossing carry the reference's depth without adding fictitious mountains? |
| Bavaria | Do actual fields give way to woodland without a visible edge in the artwork? |
| Bali | Can rice paddies and tropical canopy follow slopes and coastlines without losing the island at opening zoom? |
| East Kazakhstan | Does a long pan through grassland and exposed rock avoid obvious repeats? |
| Greater London | Can the Thames, a bridge, dense blocks and unit labels stay readable together? |
| Amazon near Manaus | Do shoreline and canopy reflect the river network without duplicate rivers or cities? |

Complete the order with eight detail clusters, four water items, four transport items, four settlement pieces, one landmark crossing, two defense illustrations and three formation shapes. Count the landmark separately from generic bridge pieces. The pilot tests visual composition. It does not include every climate or a full combat implementation.

### Estimating cost and time

Use the pilot to measure hours by category, including rejected drafts, revisions, integration and QA. Multiply each category's remaining quantities by its observed hours per approved item. Add engineering and geography work separately. Divide by actual weekly team capacity and check dependencies before committing to dates.

For scale, **332 assets remain after the pilot**. At an illustrative 10, 20 or 30 accepted assets per week, artwork alone takes about 34, 17 or 12 more weeks respectively, rounded up. Heavy models and landmarks can slow later batches. Reviewing every province for two minutes each takes roughly 93 reviewer-hours before fixes. These are planning scenarios, not delivery promises.

## 8. Acceptance and maintenance

- **Whole-scene review.** Compare a playable South Texas frame with the original concept side by side at the same framing. Inspect the five rows above separately. Repeat with the interface hidden and with formations moving through the crossing. Reject any surviving legacy assets, pasted-on edges, drifting shadows or inconsistent scale before expanding to more provinces.
- **Graphics release gate.** Record uninterrupted zoom out and back in for all six pilot regions on desktop and mobile. Repeat on a cold cache, with missing detail tiles, with a legacy cache and offline. Require zero satellite imagery requests or displayed photographic layers, including the first frame. Reject abrupt palette changes, swapped shorelines, lighting jumps or a switch to a realistic globe. Compare each recording with the approved four-view reference.
- **Automated coverage.** Capture each province at four zoom levels on desktop and mobile, for 22,304 baseline images. Check empty frames, corrupt tiles, missing names, invalid centers, duplicate landmarks, disconnected roads, units on water, label collisions and gaps at tile edges. Add separate camera paths that cross borders and the date line.
- **Human art review.** Review every opening view and the 72 beta locations in motion. Score geographic credibility, depth, variation, tactical legibility and zoom continuity from 1 to 5. Require at least 4 on every dimension and no critical defects. Keep a screenshot and explanation for every failure.
- **Geographic verification.** Compare each pilot against independent licensed references. Check coast, water connectivity, primary settlement and road crossing positions. At operational zoom, aim for agreement within one source cell or the documented source uncertainty, whichever is larger. Flag simplifications at closer zoom.
- **Performance.** Proposed targets are 60 fps on the chosen desktop and 30 fps on the chosen phone during a repeatable pan, measured after warmup. Log frame spikes, peak memory, first usable frame and cold-load transfer. Fix numeric memory and download budgets from the pilot before the beta. Test slow connections and missing tiles.
- **Gameplay safety.** Verify ownership, fog of war, orders, map picking and save restoration. Confirm zero fictional passable bridges, exposed hidden traps or units displaced by cosmetic art. Make the old renderer selectable for rollback in the test build.
- **Ongoing maintenance.** Version the source registry, artwork, geographic masks and corrections separately. Regenerate only affected tiles after changes and rerun coverage checks for the region and its neighbors. Log repeated player reports and prioritize geographically incorrect navigation before decorative variety.

**Art dependency.** Prove the battle rules on a simple map before commissioning damage variations. Use the South Texas crossing as the shared visual and gameplay test. Keep the other five art pilots for geographic coverage.

<a id="battle"></a>

## 9. Battle redesign · Draw the maneuver

**The signature move is a route with conditions.** Drag a formation along a road, point to a blocked section and continue drawing to a ridge. The map shows the break in the line. Tap it to ask the engineers for a temporary track, choose which convoy gets priority, then tell the formation to move only when the track opens. If the engineers pull back, the column waits at the last safe junction. The player can redirect it without rebuilding the entire plan.

The defending player sees only what their scouts can observe. They might spot machinery at the tree line, turn to cover the new approach, send a reserve, or leave early while the exit road is open. The best moment is when **both commanders realize the road everyone ignored has become the most important part of the map.**

### One battle, two levels of control

| | Quick command | Direct command |
|---|---|---|
| Player chooses | Objective, cautious or urgent pace, reserve and withdrawal policy | Routes, waypoints, facing, formation timing, engineering and support |
| Game handles | Routine movement, spacing, resupply and legal reroutes within the stated limits | Vehicle spacing, collision avoidance and carrying out confirmed orders |
| Player gets interrupted | An exit is threatened, the plan becomes impossible or a reserved ability needs permission | A selected condition fires, an order fails or new information changes the forecast |
| Switching views | Zoom into the live situation and edit the existing orders | Hand units back with their current routes and remaining resources |

Use identical visibility, travel times, support budgets and battle outcomes for the same orders. Quick command never ignites terrain or spends a protected reserve without permission. Give the player a **delegate this front** control so another battle can continue while they focus on one crossing.

### A hybrid map worth testing

Use a quiet hex grid for terrain, occupancy, facing and adjacency. Overlay a connected road network that follows real bends and junctions. The player draws along the landscape. The game highlights only relevant cells, crossings and road slots. A road can curve through a cell without connecting to another road that passes overhead.

- **Select a formation** to see reachable ground, travel time, supply connection and current facing. A shaded band marks uncertain information.
- **Drag a route** to compare fastest arrival, lowest known exposure and strongest supply connection. Pin waypoints to preserve the chosen approach. Show the first blocking reason and an available remedy.
- **Tap any visible cell or road segment** to inspect surface, cover, sight, traffic, fire, controller, last observation and eligible actions. Even an empty field can be a rally point, observation position or reserve destination.
- **Drag the final arrow** to face a direction. Link a second formation with “arrive together,” “wait for crossing,” or “move if spotted.” Start with one trigger and one fallback per order. Reject circular dependencies.
- **Confirm or cancel** before the next commitment window. Solid lines show active orders, dashed lines show proposals, and striped sections need work. Use symbols and text as well as color. On touchscreens, tap successive points and use a large confirm button.

**Timing proposal.** Try simultaneous 12-second execution windows. Both sides can plan while the last orders run. A halt can stop the next segment, but cannot reverse a completed move. Allow solo pause for planning. In shared play use a common clock, a reconnect grace policy and the last legal order on timeout. Test against continuous real time with queued orders. Choose the version in which players can read an opponent’s response and still manage a second front.

## 10. Roads, flanks and the fight for an exit

### Give each formation a different relationship with roads

| Formation | Where it can go | Meaningful decision |
|---|---|---|
| Scouts and infantry | Trails, open cells, passable woods and supported crossings | Take a slower concealed approach or ride with the road column. |
| Armor | Roads, rated temporary tracks and short moves over firm open ground | Spend fuel leaving the road for a flank or preserve mobility for pursuit. |
| Supply, heavy artillery and transport | Connected roads and crossings rated for their weight | Queue behind armor, take another road or let supplies through first. |
| Engineers | Travel with their equipment by road, then work on reachable neighboring ground | Repair the main crossing, open a side route, remove obstacles or contain a fire. |
| Helicopters | Timed missions from a ready base with a return path | Commit to a limited patrol now or remain available for evacuation or interception. |

Start a narrow road at **one heavy formation per window**. Give wider roads more capacity and damaged roads less. Preview queues, direction conflicts and the last point at which a column can turn around. A player can reserve the next slot for supplies, casualties or retreat. Ordinary congestion slows movement. It never deletes a unit or strands two columns in a permanent deadlock.

### Earn a flank by arriving in position

Divide a formation’s facing into front, side and rear sectors using the six neighboring directions. A flank requires a second formation to reach a side or rear sector while the defender is committed elsewhere. Check actual sight, terrain and timing. Two arrows through the same bottleneck count as one approach.

The defender can pivot, give up ground, screen a side with reserves or hold behind a protected edge. Turning takes time and changes which approach is exposed. An earned flank first reduces the defender’s ability to hold position and maintain cohesion. Avoid stacking automatic damage multipliers. Show a short explanation such as **“Side pressure ended when the reserve occupied the orchard.”**

### Make withdrawal playable

Before committing, mark a rally point and a preferred exit. A withdrawing force can split, rejoin, abandon heavy equipment for speed or spend its last reserve to cover a slower column. The pursuer chooses between securing the objective and chasing the retreat. A threatened exit can delay or redirect a withdrawal. Encirclement requires sustained loss of all legal supply and movement paths. Give an isolated formation time to break out, await relief or surrender.

**Victory trial.** Control the crossing and maintain an open supply connection for three windows. The defender can win a delay objective by evacuating a designated convoy before that happens. An attacker can take the bridge while the defender saves the convoy. Report both outcomes, territory, equipment losses and the remaining condition of the route.

## 11. Make the ground change during battle

Keep permanent geography separate from temporary conditions. Each cell stores base ground, vegetation, debris, visibility and any active hazard. Each road edge stores condition, capacity, weight limit, work progress and remaining service life. One change updates the picture, pathfinding, line of sight, retreat options and AI together.

### The forest becomes a decision

| Change | What the player sees and can do | Cost or counterplay |
|---|---|---|
| Artillery damages trees | Canopy opens in patches. Fallen trees and craters may block vehicles. Inspect the resulting ground before committing. | Both sides lose concealment. A newly visible corridor may still be impassable. |
| Engineers clear debris | Assign a work crew. A progress outline marks the next usable segment. | Time and equipment are tied up. Withdrawing pauses work and preserves completed sections. |
| Engineers lay temporary road | Draw a short track from a connected road across cleared, suitable cells. See grade, material cost, allowed units and expiry before approval. | Limited capacity. Traffic wears it down. Either side can use a captured track. It cannot cross deep water or cliffs. |
| Player starts a controlled burn | Choose an eligible unoccupied vegetation cell. The fire grows in stages, with a forecast zone and a chance of spreading beyond the intended area. | Smoke obscures both sides. Fire can close the player's own route, destroy cover or damage an objective. Exclude populated and protected cells from deliberate ignition. |
| Defender contains a fire | Assign a crew to protect a boundary, suppress a burning cell or reopen a section after it cools. | That crew cannot also repair the bridge. Weather or fuel exhaustion can end the fire without intervention. |
| An obstacle is discovered | A known trap or barrier displays a warning, bypass time and clearance option. | Hidden obstacles remain hidden until detected. Scouting takes time, and a detour can expose the column. |

**First playable engineering rule.** Give one crew three track sections. Clearing one obstructed cell and laying one section each take one window. A section supports three heavy passages before maintenance. Preview the weakest section across the whole route. If a convoy is already crossing, finish its passage safely, mark the section closed and notify waiting units. Players may repair, reroute or recover unused materials. These values are tuning experiments.

**First playable fire rule.** Test four states, unburned → burning → smoldering → scarred. At each window evaluate eligible neighboring cells using a shared, reproducible game seed, terrain moisture and a simple weather modifier. Give one warning window before a newly threatened route closes. Bound the number of active fronts per encounter. Smoke fades sooner than damage. Burning cannot create an immediately drivable shortcut. Disable the feature in quick play unless the player opts in.

### Remember what happened

Keep craters, cleared patches, damaged crossings and temporary works in a campaign change log keyed to world coordinates. Timers advance consistently while zoomed out. A repair or recovery job can restore a crossing. Scars fade on a longer campaign clock. Reloading a save preserves work, fire state and commitments. A returning player sees a short list of changes since their last visit.

## 12. Call support and keep a reserve

The support tray shows **Ready, Assigned, Arriving, On station, Returning, Rearming** and a reason for each unavailable action. Show the cost, timing, uncertainty, threatened friendly units and cancellation deadline before commitment. The same aircraft cannot serve two fronts at once.

| Order | Player interaction | Opponent response and limitation |
|---|---|---|
| Reconnaissance | Draw a search area. Contacts show a timestamp and confidence. | Move under cover, use decoys or leave before the report arrives. Contacts age. |
| Artillery | Pick a visible area and choose suppression, smoke or terrain damage. Show the expected change to cover and roads. | Relocate during the warning, take cover or let the damage obstruct the attacker. Ammunition and reload time matter. |
| Airstrike | Request a pass over a confirmed game target. The preview shows arrival, effect area and friendly risk. Abort before final commitment. | A moving target may leave the area. Air defense, lost observation or bad weather may delay or cancel the pass. Charge a stated return cost. |
| Helicopter reserve | Stage a flight, mark an exit zone and choose “respond to observed withdrawal.” Reserve a second use for evacuation only if capacity permits. | A decoy can draw the flight away. A screened exit, alternate route, air defense or weather can defeat the patrol. Fuel limits time on station. |
| Recovery | Assign a free flight or available road transport to recover a stranded group. | This consumes a support slot and can cost the opportunity to pursue. Heavy equipment may remain behind. |

**Helicopter interception trial.** A ready flight needs a confirmed retreat report, then spends one window arriving and up to two on station. If it reaches the chosen zone in time, a withdrawing group may wait, divert or spend escort readiness to continue. One flight can contest one exit. It cannot seal an entire region or automatically eliminate a retreating force. If the convoy is already clear, show **“Missed contact”** and begin the return trip.

**Make support a choice.** In the pilot give each commander one shared air assignment at a time. Committing to a strike risks missing a later withdrawal. Holding helicopters back risks letting the bridge stay contested. Compare this rule with separate flight availability during the beta.

<a id="crossing"></a>

## 13. A playable example · The Laredo crossing

[Open the standalone B0 exercise](docs/world-map/Laredo.html) · [Test results and art inventory](docs/world-map/Laredo-review.md)

A fictional encounter using the existing South Texas visual reference. The supply depot, orchard, tracks and escape routes below are scenario elements. Validate real geography separately.

| Moment | Attacker | Defender | What the map communicates |
|---|---|---|---|
| 1 · Read the ground | Select the bridge objective. Trace the paved approach and send scouts toward an orchard. | Place a reserve facing the road and mark two exit routes. | The road is fast but narrow. A strip of trees breaks sight. |
| 2 · Create an opening | Artillery breaks the canopy. The armor route still ends at debris. | Spot the opening and turn one formation toward it. | The route changes from hidden to visible and blocked. A work estimate appears. |
| 3 · Make a commitment | Send engineers to start the track. Link armor to “move when open.” | Choose between contesting the crew and starting the convoy withdrawal. | The clock shows estimated completion and the units waiting behind the crew. |
| 4 · Change the plan | Use infantry to hold the near road. Decide whether to keep building if smoke drifts across the exit. | Place a screen or withdraw behind the bridge. | Flank status appears only if the second approach actually becomes active. |
| 5 · Spend the reserve | Choose a strike on a confirmed position or hold the flight for a reported retreat. | Send a decoy, take a slower exit or protect the convoy with an escort. | The forecast shows which exit the flight can reach and when it must leave. |
| 6 · Live with the outcome | Secure the bridge and repair the road, or pursue and risk losing the supply link. | Regroup survivors or use the unguarded approach to contest the bridge again. | The report separates bridge control, convoy survival, damage and recovery time. |

**Replay the same opening three ways.** Win with a fast road push and no support. Try a slower engineering flank that preserves the bridge. Then defend with a staged withdrawal that saves the convoy even if the crossing falls. If one opening always wins, revisit timing, information and road capacity before adding more abilities.

### Regional encounters within the campaign · USA-50

Use the 50 US state sketches as a library of local scenery and player choices. Keep all 55 starting US provinces, including D.C., Guam, Puerto Rico, Saint Croix and Tinian. Apply the same selection rules worldwide. No province requires a custom arena or extra art allocation.

Geography · Follow the actual route. Traffic from Oklahoma enters northern Texas. Use Laredo only when the route reaches that crossing. A peaceful convoy can pass the same landmark without starting a battle. Fit the view to the terrain across the four zoom levels. Verify coordinates, permissions, connections and movement class before promoting a sketch. If evidence is missing, keep existing routes. A drawn bridge never creates access.

Campaign · Allow any number of legal approaches, including none. Preserve ownership, supply, movement costs, fog, campaign time and save continuity. Keep current city capture rules and legacy saves intact. Scenic points confer no control. Players can delegate and return without a mandatory timed match.

B0 and B4 · Compare three openings at Laredo from both sides. Close a route, check the preview, delegate, save and resume. Quick and direct command must agree for identical orders and knowledge. Check that an ordinary delegated encounter needs at most two required interventions.

M04, M06 and M08 · Contrast a northern Texas entry, a peaceful crossing and an island with no land link. Repeat the selection check in Bavaria, Bali, East Kazakhstan, Greater London and the Amazon near Manaus. Record a failure if an unrelated landmark appears, a route is invented or campaign state changes solely from zooming. Work within the existing 40-asset pilot and 372-asset world budget.

## 14. What the battle system adds to the illustration plan

The original **372** covers the world art library, including basic formation and defense silhouettes. Use those newly commissioned pieces first. Budget **48 additional battle visuals** for the full proposal, giving a provisional combined ceiling of **420** if all are needed. These counts cover reusable visual elements. Animation, effects programming, audio, interaction design and networking require separate estimates.

| Additional visual set | Pilot | Full | Contents |
|---|---:|---:|---|
| Vegetation damage | 3 | 12 | Broken canopy, debris and scarred ground across four vegetation families |
| Engineering | 3 | 8 | Work site, cleared bed, track, worn track, closed track, repair site, material stack and road-end marker |
| Fire and smoke | 2 | 8 | Ignition, active front, embers, cooling, two smoke densities, forecast edge and containment line |
| Support and recovery | 2 | 8 | Recon area, incoming pass, aircraft shadow, rotor wash, patrol zone, pickup zone, abort and missed-contact cues |
| Order and traffic symbols | 4 | 12 | Facing, flank, wait, fallback, queue, capacity, supply, rally, contested exit, hidden contact, expiry and broken link |
| **Additional assets** | **14** | **48** | **54 combined pilot assets if all 40 art pilot assets are used, then 34 more battle visuals after the pilot** |

Use simple shapes and text for the first rules test. Spend the 14 pilot slots only after players can explain the outcome. Distinguish hazard warnings from orange enemy markings with patterned edges, icons and short labels. Provide reduced motion, scalable type, and captions for important audio. Prioritize warnings about interrupted orders over ambient vehicle, wind and distant combat sounds.

<a id="delivery"></a>

## 15. Battle production roadmap

Each stage below is proposed future work. No phase authorizes a live release. The first milestone is a playable rules experiment on paper.

| Stage | Owner and deliverable | Test before moving on |
|---|---|---|
| B0 · Paper encounter | Game designer draws one 12 × 9 encounter with two roads, one bridge, a wood, two exits and a contested objective. Use counters, order cards and a shared clock. | Run both sides with at least three openings. Each player can explain why a route, flank or retreat succeeded. |
| B1 · Movement | Gameplay engineer and UX designer prototype the road graph, hidden grid, facing, queues, route preview and simultaneous orders. Compare with a visible grid. | Two opposing convoys resolve a bottleneck. An overpass cannot be entered from below. A legal flank works without a special damage button. |
| B2 · Changing terrain | Simulation engineer connects canopy loss, debris, work crews, temporary roads, controlled fire and recovery to movement and visibility. | One action changes the map and every affected route. Fire is bounded. Closing a track never erases a unit. Save and reload produce the same next state. |
| B3 · Support and retreat | Systems designer adds recon, artillery, strike approval, helicopter reserve, escorts, withdrawal and evacuation. | Test late arrival, lost contact, canceled strike, false alarm, alternate exit and rescue. Every powerful order has a visible cost and at least one response. |
| B4 · Command and AI | AI and interface teams add delegation, conditional orders, multiple fronts, alert priorities and shared-play timing. | Quick and direct command use identical rules. AI cannot read hidden orders. Switching control preserves commitments and cannot duplicate a flight. |
| B5 · Illustrated pilot | Art and map teams connect the South Texas scene to the rules, then test the five other pilot landscapes. | Every changed tile is readable at tactical zoom and summarized at regional zoom. All six scenes pass mobile, color, motion and label checks. |
| B6 · Campaign beta | QA and campaign teams test persistence, border crossings, replays, load, old saves, accessibility and rollback in isolation. | No hidden-state leaks, duplicated resources, impossible paths or divergent replays. Review evidence before deciding whether to ship. |

### Technical decisions to settle before scaling

- Use one authoritative battle state for orders, unit positions, support availability and terrain changes. Keep world geography read-only. Store changes sparsely and update only affected routes and nearby visibility.
- Resolve each window in a documented order. Lock orders and resources, apply due changes, recheck paths, resolve simultaneous movement, evaluate contact and objectives, then issue new reports. Test ties with a repeatable, side-neutral rule. Hide information each player has not observed.
- Keep a timestamped event history for replay and short explanations. Verify that identical inputs and seeds produce identical outcomes after reconnect, zoom changes and switching between command modes.
- Start with one active battle and one delegated front. Measure simulation time, network traffic and memory at larger counts before setting a campaign concurrency limit. Treat mobile performance and save migration as release criteria.
- Estimate work after B1 and again after B3. Track design, engineering, AI, art, sound, QA and infrastructure separately. The illustration throughput estimates in section 7 cover artwork only.

### How to know whether the battle is fun

Run an early test with 8–12 players split between newcomers and strategy players. Treat the results as guidance. Repeat with a larger group before making balance claims.

- **Clarity.** At least 8 in 10 can identify a blocked road, queue a repair and explain why a flank did or did not activate without coaching.
- **Agency.** In a replay, players can point to at least two decisions that changed the outcome. Test whether defenders enjoy saving a convoy as much as attackers enjoy taking the bridge.
- **Counterplay.** Run paired matches with sides reversed. Flag any opening that wins more than 65% of at least 30 comparable trials. Investigate map layout and player experience before changing numbers.
- **Workload.** Observe whether quick command can complete an ordinary encounter with one objective and at most two required interventions. Direct command should reward better decisions without demanding constant tapping.
- **Trust.** Every failed order has a reason consistent with what the player could see. No map preview promises an impossible crossing. No single support call guarantees a trapped retreat.

**Recommended first experiment.** Put the Laredo crossing on paper. Give the attacker one engineer crew and a choice between an airstrike and a helicopter reserve. Give the defender two exits and a convoy worth saving. Play twice with the same terrain and swap sides. If changing one road changes both players’ plans, the core idea is worth prototyping.
