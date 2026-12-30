// One blade of grass from its number alone (gl_VertexID): no vertex attributes. The object's matrix places its sector.
{
#ifdef GRASS_NEAR
  int bladeId = gl_VertexID / 7, corner = gl_VertexID % 7;
  vec2 aVert = vec2(corner == 6 ? 0. : float(corner & 1) * 2. - 1., float(corner / 2) / 3.);
#else
  int bladeId = gl_VertexID / 3, corner = gl_VertexID % 3;
  vec2 aVert = corner == 2 ? vec2(0., 1.) : vec2(float(corner) * 2. - 1., 0.);
#endif
  vec2 origin = modelMatrix[3].xz;
  uvec2 sector = uvec2(ivec2(round(origin / GRASS_SECTOR)) + 4096);
  uint salt = sector.x * 8192u + sector.y;
  vec3 r0 = grassRandom(uvec3(uint(bladeId), salt, 1u)), r1 = grassRandom(uvec3(uint(bladeId), salt, 2u));
  // Most blades gather in tufts, whose height, tone and lean they share; the others fill in between.
  uint tuftId = uint(r1.x * GRASS_SECTOR * GRASS_SECTOR * 11.);
  vec3 tuft = grassRandom(uvec3(tuftId, salt, 3u)), tuftLook = grassRandom(uvec3(tuftId, salt, 4u));
  bool gathered = r1.y < .55;
  float around = r0.y * 6.2832;
  vec2 outward = vec2(cos(around), sin(around));
  vec2 local = gathered ? tuft.xy * GRASS_SECTOR + outward * sqrt(r0.x) * .17 : r0.xy * GRASS_SECTOR;
  vec2 xz = origin + local;
  float h0 = r0.z, h1 = r1.z, h2 = fract(r1.y * 41.7);
  float dist = distance(xz, cameraPosition.xz);
  // Blades kept: all up to GRASS_FULL metres, then as a power (GRASS_FALL) of the distance. A blade fades in and out by its height.
  float density = min(1., pow(GRASS_FULL / max(dist, .01), GRASS_FALL)), rank = (float(bladeId) + .5) / GRASS_COUNT;
  float keep = clamp((density - rank) / (density * .25), 0., 1.) * uGrassShown;
  float radial = 1. - smoothstep(GRASS_RADIUS * .72, GRASS_RADIUS, dist);
  // Bake lookups: ground colour and cover, height and normal, blockers.
  vec2 uv = vec2(xz.x - uGrassBake.x, uGrassBake.y + uGrassBake.z - xz.y) / uGrassBake.z;
  vec4 albedo = textureLod(uGrassAlbedo, uv, 0.);
  vec4 surface = textureLod(uGrassHeight, uv, 0.);
  vec4 blocker = textureLod(uGrassBlock, vec2(1. - uv.x, uv.y), 0.);
  float inside = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
  float free = 1. - blocker.g * step(blocker.r, surface.r + GRASS_BLOCK_HEIGHT);
  // The baked cover is the share of blades kept: full in meadows, thinner on the forest floor and
  // at the road edges, none on roads, rock or snow.
  float amount = albedo.a;
  float grown = step(fract(h1 * 17.3), amount) * smoothstep(.12, .3, amount) * step(.99, surface.a) * free * inside * keep * radial;
  vec2 clump = swardClump(xz);
  // The grass is highest along the roads, tracks and thickets, where the baked cover, averaged over a metre or two,
  // falls. The lawns of the owner's house are cut, up to their edges; the slope
  // round the chapel of La Salette and the strip between the church and the presbytery are kept short,
  // the lawn of the village hall is mown, the orchard behind the town hall and the garden east of its car park are cut short,
  // so are the lawns of chalets 74 and 164.
  float away = smoothstep(26., 36., distance(xz, vec2(-62., 197.))) * mix(.5, 1., smoothstep(12., 22., distance(xz, vec2(90., -58.)))) * mix(.55, 1., smoothstep(8., 19., distance(xz, vec2(-43., -519.))))
    * mix(.12, 1., smoothstep(10., 14., distance(xz, vec2(269., 86.5))))
    * mix(.10, 1., smoothstep(14., 17., distance(xz, vec2(248.5, 33.5))))
    * mix(.22, 1., smoothstep(10., 15., distance(xz, vec2(-26., -23.))))
    * mix(.30, 1., smoothstep(6., 9., distance(xz, vec2(14.8, 7.5))))
    * mix(.20, 1., smoothstep(9., 12., distance(xz, vec2(122., 131.5))))
    * mix(.30, 1., smoothstep(17., 21., distance(xz, vec2(133., 152.))))
    * mix(.26, 1., smoothstep(8.5, 11., distance(xz, vec2(141.3, 94.))));
  float verge = smoothstep(.97, .74, textureLod(uGrassAlbedo, uv, 3.6).a) * away;
  float height = GRASS_HEIGHT * mix(mix(.24, .72, h0 * h0), mix(.26, .86, h0), verge) * (gathered ? mix(.70, 1.35, tuftLook.x) : .85);
  height = mix(mix(.045, .085, h0), height, away) * mix(.86, 1.26, clump.x) * mix(.75, 1., amount) * grown;
  // Between the houses the grass is cut or grazed: short and green up to the lanes, as the panoramas of October show it.
  float village = smoothstep(265., 195., distance(xz * vec2(.9, 1.), vec2(0., 60.)));
  height *= mix(1., mix(.72, .50, verge), village);
  // Unmown patches: tall straw-coloured stems above the green, as along the lanes in October.
  vec2 patchP = xz * .19, patchI = floor(patchP), patchF = smoothstep(0., 1., fract(patchP));
  float wild = mix(mix(gHash(patchI), gHash(patchI + vec2(1., 0.)), patchF.x), mix(gHash(patchI + vec2(0., 1.)), gHash(patchI + 1.), patchF.x), patchF.y);
  // Dry banks above the roads: straw on most of them, green only in the hollows and at their foot.
  float straw = smoothstep(.80, .98, albedo.r / max(albedo.g, 1e-3)) * (1. - verge) * away;
  wild = max(max(smoothstep(.80, .96, wild), smoothstep(.55, .85, wild) * verge), straw * smoothstep(.15, .60, wild) * .8) * away;
  float stem = wild * step(.48, h2) * (1. - .85 * village);
  height += stem * (.10 + .18 * h1) * grown;
  // Banks too steep for the mower: long tufts that hang down the slope, with dark hollows between them (_2NmiT9).
  vec3 terrainN = normalize(vec3(surface.g, sqrt(max(.04, 1. - dot(surface.gb, surface.gb))), surface.b));
  // So does the edge of a meadow cut by a lane just below it.
  vec2 down = terrainN.xz / max(length(terrainN.xz), 1e-3);
  float brow = smoothstep(.88, .45, textureLod(uGrassAlbedo, uv + vec2(down.x, -down.y) * 1.5 / uGrassBake.z, 3.2).a) * smoothstep(.10, .24, length(terrainN.xz)) * away;
  float steep = max(smoothstep(.955, .87, terrainN.y) * away * (1. - .6 * village), brow * .8);
  // There the blades gather in mops, one per cell of MOP metres: they spring from its crown, arch over and hang down the slope.
  const float MOP = .27;
  vec2 mopCell = floor(xz / MOP), mopHeart = (mopCell + .5) * MOP;
  float mopKind = gHash(mopCell * 1.7 + 2.3), mopSize = gHash(mopCell * 2.9 + 8.1);
  float mop = step(.08 + .36 * gHash(mopCell * 3.1 + 5.9), steep);
  vec2 mopOut = (xz - mopHeart) / MOP;
  float dead = clamp(bankTussock(xz).y * .75 + (mopKind - .5) * .7 + (h2 - .5) * .8 - .30, 0., 1.);
  // Fewer blades far away, but wider: about two pixels each, so that the meadow keeps its grain to the end.
  float width = GRASS_BROAD * mix(.0050, .0098, h1) * pow(max(1., dist / GRASS_FULL), .72 + .62 * (GRASS_FALL - 1.));
  float facing = h1 * 40.;
  vec2 side = vec2(cos(facing), sin(facing));
  // Far blades turn towards the eye: seen on edge, they would vanish between two pixels.
  vec2 seen = normalize(xz - cameraPosition.xz + 1e-3);
  float far = smoothstep(12., 26., dist);
  side = normalize(mix(side, vec2(-seen.y, seen.x) * (dot(side, vec2(-seen.y, seen.x)) < 0. ? -1. : 1.), far * .75) + 1e-4);
  vec2 lean = (gathered ? outward * .30 + (tuftLook.yz - .5) * .7 : vec2(-side.y, side.x) * (h2 - .5) * .9);
  // Wind: a slow gust front crossing the meadow and a quicker flutter per blade. The far blades stand still: the
  // temporal anti-aliasing can settle on them.
  vec2 windDir = normalize(vec2(.83, .55));
  float gust = sin(dot(xz, windDir) * .11 - uGrassTime * 1.3) * .5 + .5;
  float flutter = sin(uGrassTime * (2.3 + h0 * 1.4) + h1 * 40.);
  vec2 bend = lean + windDir * mix(gust * gust * .55 + .08 + flutter * (.022 + gust * .05), .24, far);
  vec2 fall = down * steep * mix(.7, 1.25, h2);
  bend += fall;
  float t = aVert.y, bendT = t * t;
  vec3 root = vec3(xz.x, surface.r + uGrassBake.w - .02, xz.y), at;
  // Broad at the foot and curved close by, a plain triangle far away: the two meshes meet unseen.
  float taper = mix((1. - t * t * .75) * step(t, .99), (1. - t) * 1.35, far);
  at = root + vec3(side * aVert.x * width * taper, 0.).xzy + vec3(bend * mix(bendT, t, far) * height, 0.).xzy
    + vec3(0., height * t * (1. - min(.35 * dot(bend, bend), .8) * bendT), 0.);
  if (mop > .5) {
    vec2 heart = mopHeart + (vec2(mopSize, gHash(mopCell * 4.3 + 1.1)) - .5) * MOP * .9;
    root.xz = heart + mopOut * MOP * .75;
    root.y -= dot(root.xz - xz, terrainN.xz) / terrainN.y;
    vec3 out3 = vec3(mopOut * 1.5 + (r0.yz - .5) * 1.5 + down * (.35 + .55 * steep), 0.).xzy;
    out3 = normalize(out3 - terrainN * dot(out3, terrainN) + 1e-4);
    float reach = (.15 + .22 * h0 * h0) * mix(.70, 1.30, mopSize) * step(1e-4, height) * min(1., height * 12.);
    // Up from the crown, over, and down onto the slope.
    float arch = mix(3.0 * t * (1. - t) + .12 * t, .55 * t, far);
    width *= .55;
    side = normalize(vec2(-out3.z, out3.x) + side * .35);
    at = root + terrainN * (.05 + reach * arch * mix(.35, .85, h2)) + out3 * reach * t * 1.15 + vec3(side * aVert.x * width * taper, 0.).xzy;
    bend = out3.xz * .9;
  }
  float leafy = 0., fallen = 0., ownTone = 0., gold = 0., russet = 0.;
#ifdef GRASS_NEAR
  // Dandelions, plantains, clover: the blades of some 15 cm cells become the broad leaves of one plant.
  vec2 cell = floor(xz / .15), along = vec2(-side.y, side.x);
  float c0 = gHash(cell * 1.9 + .7), c1 = gHash(cell * 2.3 + 5.1);
  ownTone = gHash(cell + 9.3);
  leafy = step(1. - mix(.05 + .14 * smoothstep(.40, .80, clump.y), .17, verge), c0) * (1. - stem) * step(dist, 20.);
  // Dead leaves lying in the sward, in drifts and along the edges.
  float drift = smoothstep(.46, .80, scNoise(xz * .11 + 3.1)) * away;
  vec2 bed = leafFall(xz);
  gold = bed.x;
  russet = bed.y;
  fallen = step(1. - (.004 + .025 * drift + .12 * verge * (.3 + drift) + .95 * gold + .10 * steep * (.3 + drift)), fract(h2 * 23.1 + h0)) * step(dist, gold > .05 ? 60. : 20.);
  leafy *= 1. - fallen;
  float oval = t < .1 ? .22 : t < .5 ? 1. : t < .9 ? .82 : 0., shrink = (1. - smoothstep(14., 20., gold > .05 && fallen > .5 ? dist / 3. : dist)) * step(1e-4, height);
  if (leafy > .5) {
    float size = (.028 + .032 * c1 + .012 * verge) * (.65 + .7 * h2) * shrink;
    vec2 heart = ((cell + .5 + (c1 - .5) * .5) * .15 - xz) * .85 + along * .012;
    float rise = mix(.25, 1.1, h0) + .4 * verge * h0;
    at = root + vec3(heart.x, .03 - dot(heart, terrainN.xz) / terrainN.y, heart.y) * shrink
      + vec3(side * aVert.x * size * mix(.17, .26, c1) * oval, 0.).xzy
      + vec3(along * t * size * cos(rise), 0.).xzy
      + vec3(0., t * size * (sin(rise) + .30 * (1. - t)) - dot(along, terrainN.xz) / terrainN.y * t * size * cos(rise), 0.);
  } else if (fallen > .5) {
    float size = mix(.028, .048, h1) * (1. + .8 * gold) * shrink;
    at = root + vec3(0., .05 + .04 * h0 + .05 * gold + (t - .5) * (h2 - .5) * size, 0.)
      + vec3(side * aVert.x * size * .30 * oval + along * (t - .5) * size, 0.).xzy;
  }
#endif
  transformed = at - modelMatrix[3].xyz;
  // Normal: the ground's, tilted towards each face of the blade for some roundness.
  vec3 bladeN = normalize(vec3(-side.y, 0., side.x));
  vNormal = normalize(normalMatrix * normalize(terrainN + bladeN * (aVert.x * .35 * (1. - far) + (h2 - .5) * 1.4 * (1. - .5 * far) * (1. - fallen)) + vec3(bend.x, 0., bend.y) * .3 * (1. - fallen)));
  // Colour of the ground under the blade, greener than the thatch it averages in; tufts differ, some dry and pale.
  // On the edge of a road the picture of the ground is grey: no blade takes the colour of the asphalt or of the gravel.
  float bare = smoothstep(.48, .74, albedo.b / max(albedo.g, 1e-3));
  vec3 green = mix(albedo.rgb, vec3(.082, .112, .030), max(verge * .75, bare));
  float dry = smoothstep(.72 - .30 * clump.y, 1., gathered ? tuftLook.z : h2) * mix(.55, .28, verge) * (1. - .5 * village);
  vGrassColor = green * mix(vec3(1.18, 1.13, .82), vec3(1.34, 1.20, .98), straw) * (.60 + .92 * h0) * mix(vec3(1.), vec3(1.60, 1.24, 1.05), dry)
    * mix(.74, 1.12, clump.x) * (gathered ? mix(.80, 1.18, tuftLook.y) : .95)
    * mix(vec3(.78, 1.05, .74), vec3(1.08, 1.04, .96), smoothstep(.2, .8, clump.y + (h2 - .5) * .5));
  vGrassColor *= mix(vec3(1.), vec3(.98, 1.05, .84), village);
  vGrassColor = mix(vGrassColor, vec3(.140, .130, .055) * (.65 + .6 * h0), stem * mix(.75, .45, verge));
  if (leafy > .5) vGrassColor = green * mix(vec3(.62, 1.02, .38), vec3(1.0, 1.36, .54), ownTone) * (.66 + .60 * h2);
  if (fallen > .5) vGrassColor = mix(mix(vec3(.30, .185, .045), vec3(.15, .078, .032), smoothstep(.2, .6, h2)), vec3(.26, .22, .05), step(.86, h0)) * (.45 + .5 * h1) * mix(vec3(1.), vec3(1.75, 1.45, .8), gold) * mix(vec3(1.), vec3(.46, .32, .5), russet);
  // A far blade stands for ten: their tones average out, or the slopes across the valley would sparkle.
  vGrassColor = mix(vGrassColor, green * mix(vec3(1.0, 1.05, .86), vec3(1.28, 1.14, 1.02), straw) * mix(vec3(1.), vec3(.94, 1.03, .90), village) * mix(.86, 1.06, clump.x), smoothstep(18., 60., dist) * .50 * (1. - stem));
  vGrassColor *= mix(vec3(1.12, 1.17, .52), vec3(1.), max(fallen, stem));
  // Dead mops among the green ones; the blades near the crown of the next one down stand in its shade.
  if (max(leafy, fallen) < .5) vGrassColor = mix(vGrassColor, mix(vec3(.086, .150, .018), vec3(.215, .180, .080), dead) * (.42 + 1.0 * h1) * mix(.62, 1.35, gHash(mopCell * 5.3 + 3.7)), max(mop, steep * .8) * .94);
  // The last metres melt into the ground.
  float melt = 1. - radial;
  vGrassColor = mix(vGrassColor, green * vec3(.84, .86, .92), melt);
  vGrassT = max(mix(mix(t, .30 + .56 * t, smoothstep(18., 60., dist)), 1., melt), max(leafy * (.35 + .65 * t), fallen));
}
