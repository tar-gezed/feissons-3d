uniform sampler2D uGroundDetail,uWearAtlas,uWearIndex;
uniform vec2 uWearGrid,uWearSize;
vec4 groundGrains(vec2 xz,float wide,float patches){
  return texture2D(uGroundDetail,xz*.42+vec2(wide,patches)*.27)-.5;
}
vec3 roadWearAt(vec2 xz,vec2 dx,vec2 dy){
  vec2 position=(xz+vec2(230.,158.))/16.;
  vec2 cell=floor(position);
  float fade=1.-smoothstep(25.,80.,distance(cameraPosition,vWorld));
  if(fade<=0. || any(lessThan(cell,vec2(0.))) || any(greaterThanEqual(cell,uWearGrid)))return vec3(0.);
  vec3 tile=textureLod(uWearIndex,vec2((cell.x+.5)/uWearGrid.x,1.-(cell.y+.5)/uWearGrid.y),0.).rgb;
  if(tile.b<=.5)return vec3(0.);
  vec2 pixel=round(tile.rg*255.)*112.+8.+fract(position)*96.;
  vec2 axis=vec2(6.,-6.)/uWearSize;
  return textureGrad(uWearAtlas,vec2(pixel.x/uWearSize.x,1.-pixel.y/uWearSize.y),dx*axis,dy*axis).rgb*fade
#ifdef GROUND_LAYERS
    // The verges of this atlas follow the older, wider road traces: the fitted mask replaces them.
    *vec3(1.,1.,0.)
#endif
    ;
}
vec3 roadVerge(float wear,float grain){
  return mix(vec3(.178,.132,.083),vec3(.281,.245,.181),wear)*(1.+grain*2.);
}
#ifdef GROUND_LAYERS
// Village asphalt (bake_relief.py asphalt()): grey aggregate, cracks, stains, repairs, and the grit and
// dust that traffic pushes to the edges. Measured on Street View, October 2024.
vec3 asphaltColor(float patches,float wear,vec4 grains,vec3 roadWear,float margin,vec3 verge,vec2 xz,vec2 dx,vec2 dy){
  mat2 r=mat2(.92,.39,-.39,.92);
  vec2 p=r*xz,px=r*dx,py=r*dy;
  float stones=groundLayer(7.,p*.83,px*.83,py*.83).r;
  float cracks=groundLayer(7.,p*.154,px*.154,py*.154).g;
  vec4 broad=groundLayer(7.,p*.0476+.3,px*.0476,py*.0476);
  float dust=smoothstep(.45,1.,broad.a*.75+margin*.65);
  vec3 c=mix(vec3(.112,.115,.117),vec3(.190,.191,.190),broad.b*.8+patches*.2);
  c*=.62+.80*stones;
  c=mix(c,vec3(.205,.188,.158)*(.6+.8*stones),dust*.30);
  c*=1.-.72*smoothstep(.12,.7,cracks);
  c*=1.-.32*smoothstep(.075,.56,roadWear.r)-.24*roadWear.g;
  return mix(c,verge,roadWear.b*.50);
}
#else
vec3 asphaltColor(float patches,float wear,vec4 grains,vec3 roadWear,float margin,vec3 verge,vec2 xz,vec2 dx,vec2 dy){
  vec3 asphalt=mix(vec3(.196,.196,.193),vec3(.276,.273,.262),patches)*(.92+.16*wear);
  asphalt=mix(asphalt,vec3(.240,.222,.192),margin*(.20+.22*wear));
  asphalt*=1.-.32*smoothstep(.075,.56,roadWear.r)-.24*roadWear.g;
  return mix(asphalt,verge,roadWear.b*.50)*(1.+grains.r*.75);
}
#endif
