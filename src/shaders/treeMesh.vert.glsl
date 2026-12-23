// Real-time tree (foliage/bakedTrees.js): replaces <begin_vertex>'s position and normal.
int species = int(aTraitA.x * 255. / 17. + .5);
vTreeSpecies = species;
float tH = aPlace.w, tW = tH * aTraitA.y * 2.55;
vec3 tBase = (modelMatrix * vec4(aPlace.xyz, 1.)).xyz;
float tDist = distance(uTreeEye, tBase + vec3(0., tH * .5, 0.));
mat3 tAxes = treeAxes(aTraitA.z, aTraitB.w);
vec3 tPoint = position * TREE_UNIT;
// The grove of the cupule stone is walked under: its lower branches are gone up to 5 m, the trunks stay.
float tPruned = (1. - smoothstep(18., 26., distance(tBase.xz, uGrove))) * (1. - smoothstep(4.2, 6.5, tPoint.y * tH));
if (tPruned > 0.) tPoint.xz *= mix(1., color.z > .9 ? min(1., .30 / max(length(tPoint.xz) * tW, .01)) : 0., tPruned);
// A breath of wind: branches sway from the trunk, leaves flutter.
vec2 tWind = vec2(.83, .55) * (sin(uTreeTime * 1.1 + tBase.x * .13 + tBase.z * .09) * .5 + .5);
vec3 tFlutter = vec3(sin(uTreeTime * 2.7 + position.y * 21. + tBase.x), cos(uTreeTime * 3.1 + position.x * 17.) * .5, sin(uTreeTime * 2.3 + position.z * 19. + tBase.z));
transformed = tAxes * (tPoint * vec3(tW, tH, tW)) + aPlace.xyz;
transformed += (vec3(tWind.x, 0., tWind.y) * tPoint.y * tPoint.y * .10 + tFlutter * .018) * color.y;
vec3 tNormal = normalize(tAxes * (normal / vec3(tW, tH, tW)));
#ifdef TREE_ORCHARD
// A shoot thinner than a pixel is drawn one pixel wide, and covers only its share of it: it neither breaks up nor twinkles.
vTreeWood = vec2(color.w, 1.);
if (color.z > .9) {
  float tPixel = max(tDist * uPixelAngle, 1e-4) * .5, tRadius = treeWood * treeWood * TREE_WOOD_MAX * tH;
#ifndef TREE_SHADOW
  if (tRadius < tPixel) {
    transformed += tNormal * (tPixel - tRadius);
    vTreeWood.y = max(tRadius / tPixel, .04);
  }
#endif
}
#endif
#ifndef TREE_SHADOW
vNormal = normalize(normalMatrix * tNormal);
#endif
vTreeUv = uv;
vTreeCard = vec3(color.x, tDist, color.z);
vTreeLod = vec2(treeNearRange(tH), treeMeshRange(tH));
vTreeTint = vec4(treeTint(species), aTraitB.z * 1.2);
vTreeLight = vec4(treeValleyLight(tBase.xz), aTraitB.y * 1.2, tPoint.y);
