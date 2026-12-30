varying vec2 vAlpineShade;
// Declare only what this variant reads: Chrome refuses a shader that declares more than 16 textures, used or not.
uniform sampler2D uLand0,uLand1,uLand2,uRoadCore,uRoadVillage,uMeadowTone;
#ifdef USE_WIDE_PATCHES_TEX
uniform sampler2D uWidePatches;
#endif
#ifndef GROUND_LAYERS
uniform sampler2D uMicroRelief;
#endif
uniform vec4 uBox0,uBox1,uBox2,uRoadCoreBox,uRoadVillageBox,uMeadowBox;
uniform vec2 uRockXz;
float edge(vec2 x,vec4 b){vec2 d=min(x-b.xy,b.zw-x);return min(d.x,d.y);}
vec4 groundMask(sampler2D tex,vec2 x,vec4 b,vec2 dx,vec2 dy){
  vec2 scale=vec2(1.,-1.)/(b.zw-b.xy);
  return textureGrad(tex,(x-b.xy)*scale+vec2(0.,1.),dx*scale,dy*scale);
}
// Share of concrete of the village mask: what its four channels leave.
float slabAt(vec2 xz,vec2 dx,vec2 dy){
  vec4 road=groundMask(uRoadVillage,xz,uRoadVillageBox,dx,dy);
  return max(0.,road.a-dot(road.rgb,vec3(1.)));
}
