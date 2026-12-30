// Real-time tree (foliage/bakedTrees.js): replaces <begin_vertex>'s position and normal.
int species = int(aTraitA.x * 255. / 8. + .5);
float tH = aPlace.w, tW = tH * aTraitA.y * 2.55;
vec3 tBase = (modelMatrix * vec4(aPlace.xyz, 1.)).xyz;
float tDist = distance(uTreeEye, tBase + vec3(0., tH * .5, 0.));
mat3 tAxes = treeAxes(aTraitA.z, aTraitB.w);
vec3 tPoint = position * TREE_UNIT;
// A tree pruned over a lane: its lowest branches start higher on the trunk (BOLE_STEP of forestLayout.js), those above close up.
float tBole = (aTraitA.x * 255. - float(species) * 8.) * .1;
if (tBole > .05 && tPoint.y < tBole + .35 && !(color.z > .9 && treeWood * treeWood * TREE_WOOD_MAX > (length(tPoint.xz) < .035 ? .0075 : .0095)))
  tPoint.y = tBole + tPoint.y * .35 / (tBole + .35);
// A breath of wind: branches sway from the trunk, leaves flutter.
vec2 tWind = vec2(.83, .55) * (sin(uTreeTime * 1.1 + tBase.x * .13 + tBase.z * .09) * .5 + .5);
vec3 tFlutter = vec3(sin(uTreeTime * 2.7 + position.y * 21. + tBase.x), cos(uTreeTime * 3.1 + position.x * 17.) * .5, sin(uTreeTime * 2.3 + position.z * 19. + tBase.z));
transformed = tAxes * (tPoint * vec3(tW, tH, tW)) + aPlace.xyz;
transformed += (vec3(tWind.x, 0., tWind.y) * tPoint.y * tPoint.y * .10 + tFlutter * .018) * color.y;
vec3 tNormal = normalize(tAxes * (normal / vec3(tW, tH, tW)));
// A shoot thinner than a pixel is drawn one pixel wide, and covers only its share of it: it neither breaks up nor twinkles.
vTreeWood = vec2(color.w, 1.);
if (color.z > .9) {
  float tPixel = max(tDist * uPixelAngle, 1e-4) * .5, tRadius = treeWood * treeWood * TREE_WOOD_MAX * tH;
#ifndef TREE_SHADOW
  if (tRadius < tPixel) {
    transformed += tNormal * (tPixel - tRadius);
    // Below TREE_WOOD_LOST it is not drawn at all (sortWood() of bakedTrees.js): it fades out before.
    float tShare = tRadius / tPixel;
    vTreeWood.y = tShare * smoothstep(TREE_WOOD_LOST, 2. * TREE_WOOD_LOST, tShare);
  } else {
    // Above 1: how thin the shoot is. Scales of bark larger than the shoot itself striped it like a barrier.
    vTreeWood.y = 2. - smoothstep(.007, .030, tRadius);
  }
#endif
}
#ifndef TREE_SHADOW
vNormal = normalize(normalMatrix * tNormal);
#endif
vTreeUv = uv;
vTreeLeaf = vec3(color.x, color.z, tPoint.y);
#ifndef TREE_SHADOW
{
  // Shares of the pixels this level takes over from the one before, and gives to the one after (TREE_FROM, TREE_TO: reach
  // of the levels, in metres; 0: nothing before it).
  float tSize = clamp(tH * .055 + .12, .3, 1.12);
  float tFrom = TREE_FROM * tSize, tTo = TREE_TO * tSize;
  float tIn = tFrom > 0. ? smoothstep(tFrom * .86, tFrom, tDist) : 1.;
  vec3 tTint = treeTint(species);
  vTreeWhole = uvec3(
    treePack(vec4(tTint * .5, aTraitB.z)),
    treePack(vec4(treeValleyLight(tBase.xz), aTraitB.y, tBright * .5)),
    treePack(vec4(tIn, smoothstep(tTo * TREE_LEAVE, tTo, tDist), 0., 0.)));
}
#endif
