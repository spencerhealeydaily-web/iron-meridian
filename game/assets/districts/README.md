# District art

These original WebP assets were generated with OpenAI ImageGen for Iron Meridian and cut from four transparent sprite sheets. The separate terrain atlas contains field, woodland, rock and sand tiles. The renderer mirrors their edges and caches each tile. The older Blender renders and hand-drawn SVG fallbacks are retained in the game.

The unprefixed set includes the three construction tiers, transport works, and North American civic and rural assets. Regional prefixes customize homes, halls, civic landmarks, farms, workshops and local stations. Modern technical facilities use common models. The country and province defaults in `js/architecture.js` are visual approximations. They describe neither residents nor military control. An occupied town keeps its original buildings. More local variants can be added by extending the family table and six corresponding sprites.

Run `node tests/architecture.test.mjs` from the repository root to verify geographic coverage and asset resolution.

At map scale, each objective has one footprint and one hit target. The renderer in `js/architecture.js` layers local streetfronts with the current facility model. Settlements grow with infrastructure and city population. Upgraded facilities keep their regional buildings even when the center model uses a shared industrial design. An active front stores its site tiers alongside the weighted control values. Older saves without tiers derive them from province data.

The 16 regional clinic sprites are original AI-generated artwork for Iron Meridian. A clinic retains its local facade as larger hospital wings appear. Shared styles are approximations for Korea (Japan set), the steppe (eastern set) and Persia (Maghreb set).

The steel mill and munitions factory each use three new AI-generated, transparent WebP sprites. At close range the renderer adds the local architectural frontage. The geographic overview uses the public-domain Natural Earth II 1:50m shaded relief dataset, projected by tools/build_basemap.sh to match the province polygons.
