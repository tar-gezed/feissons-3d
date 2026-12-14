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
  return textureGrad(uWearAtlas,vec2(pixel.x/uWearSize.x,1.-pixel.y/uWearSize.y),dx*axis,dy*axis).rgb*fade;
}
vec3 roadVerge(float wear,float grain){
  return mix(vec3(.178,.132,.083),vec3(.281,.245,.181),wear)*(1.+grain*2.);
}
vec3 asphaltColor(float patches,float wear,vec4 grains,vec3 roadWear,float margin,vec3 verge){
  vec3 asphalt=mix(vec3(.276,.276,.268),vec3(.376,.372,.352),patches)*(.92+.16*wear);
  asphalt=mix(asphalt,vec3(.318,.296,.258),margin*(.20+.22*wear));
  asphalt*=1.-.32*smoothstep(.075,.56,roadWear.r)-.24*roadWear.g;
  return mix(asphalt,verge,roadWear.b*.50)*(1.+grains.r*.75);
}
