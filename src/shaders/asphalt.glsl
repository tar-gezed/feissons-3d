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
// Dead leaves on hard ground: one leaf at most per 13 cm cell, more along the edges and in drifts. Colour, cover.
vec4 deadLeaves(vec2 xz,float edge,vec2 dx,vec2 dy){
  float drift=smoothstep(.52,.86,n2(xz*.093+3.1))*.5+smoothstep(.45,.9,n2(xz*.71))*.3;
  float amount=clamp(edge*(.25+drift)*1.5+drift*drift*.34,0.,.8);
  float size=max(dot(dx,dx),dot(dy,dy));
  if(amount<.004 || size>.0036)return vec4(0.);
  vec2 q=xz/.13,cell=floor(q),f=fract(q)-.5;
  vec4 a=fract(sin(vec4(dot(cell,vec2(127.1,311.7)),dot(cell,vec2(269.5,183.3)),dot(cell,vec2(419.2,371.9)),dot(cell,vec2(83.7,241.3))))*43758.5453);
  if(a.x>amount)return vec4(0.);
  float t=a.y*6.283,c=cos(t),s=sin(t),l=.17+.17*a.z;
  f=mat2(c,s,-s,c)*(f-(a.zw-.5)*.42);
  // Pointed oval; the midrib a little darker.
  float w=l*(.62-.75*abs(f.x)*abs(f.x)/(l*l)*.62),soft=.02+sqrt(size)/.13;
  float cover=(1.-smoothstep(-soft,soft,abs(f.y)-w))*step(abs(f.x),l+soft);
  vec3 tone=mix(mix(vec3(.300,.185,.045),vec3(.150,.078,.032),smoothstep(.25,.6,a.w)),vec3(.215,.205,.060),step(.86,a.w));
  return vec4(tone*(.78+.44*a.z)*(1.-.22*smoothstep(.05,.0,abs(f.y))),cover*(1.-smoothstep(.0012,.0036,size)));
}
// Village asphalt (bake_relief.py asphalt()): grey aggregate, cracks, stains, repairs, and the grit and
// dust that traffic pushes to the edges. Measured on Street View, October 2024.
vec3 asphaltColor(float patches,float wear,vec4 grains,vec3 roadWear,float margin,vec3 verge,vec2 xz,vec2 dx,vec2 dy){
  mat2 r=mat2(.92,.39,-.39,.92);
  vec2 p=r*xz,px=r*dx,py=r*dy;
  float stones=groundLayer(7.,p*.83,px*.83,py*.83).r;
  float cracks=groundLayer(7.,p*.154,px*.154,py*.154).g;
  vec4 broad=groundLayer(7.,p*.0476+.3,px*.0476,py*.0476);
  float dust=smoothstep(.45,1.,broad.a*.75+margin*.65);
  vec3 c=mix(vec3(.150,.151,.150),vec3(.246,.243,.236),broad.b*.8+patches*.2);
  c*=(.54+.98*stones)*vec3(1.035,1.01,.965);
  c=mix(c,vec3(.262,.242,.206)*(.6+.8*stones),dust*.30);
  // Cracks in the tired places only: near the edges, and here and there; the panoramas show clean coats elsewhere.
  float tired=smoothstep(.62,.86,n2(xz*.071+7.3)+margin*.22);
  c*=1.-.55*smoothstep(.05,.6,cracks)*(.05+.95*tired);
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
