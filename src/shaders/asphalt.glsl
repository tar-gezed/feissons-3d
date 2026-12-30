uniform sampler2D uGroundDetail;
#ifdef ROAD_LANES
// Place across the lanes (tools/review/road_lanes.py): metres to the right of the middle, how sure it is, metres along the way.
// `laneRise`: slope of the coat towards x and z, without the waves of the survey; its share in z.
uniform sampler2D uRoadLanes;
uniform vec4 uRoadLanesBox;
vec3 laneRise=vec3(0.);
vec3 roadLaneAt(vec2 xz,vec2 dx,vec2 dy){
  vec2 size=uRoadLanesBox.zw-uRoadLanesBox.xy,at=(xz-uRoadLanesBox.xy)/size;
  if(any(lessThan(at,vec2(0.)))||any(greaterThan(at,vec2(1.))))return vec3(0.);
  // Two maps, one above the other.
  vec2 halved=vec2(1.,.5);
  vec3 lane=textureGrad(uRoadLanes,at*halved,dx/size*halved,dy/size*halved).rgb;
  laneRise=vec3(textureGrad(uRoadLanes,at*halved+vec2(0.,.5),dx/size*halved,dy/size*halved).rg*.8-.4,lane.g);
  return vec3(lane.r*8.-4.,lane.g,lane.b*16.);
}
#else
uniform sampler2D uWearAtlas,uWearIndex;
uniform vec2 uWearGrid,uWearSize;
#endif
vec4 groundGrains(vec2 xz,float wide,float patches){
  return texture2D(uGroundDetail,xz*.42+vec2(wide,patches)*.27)-.5;
}
// Repairs (g) and verges (b) of the first survey of the roads. Its cracks (r), drawn at random with texels of 17 cm, made fat
// stair-stepped lines across the yards and are not read any more: those of ground layer 7 are as fine as real ones.
vec3 roadWearAt(vec2 xz,vec2 dx,vec2 dy){
#ifdef ROAD_LANES
  return vec3(0.);
#else
  vec2 position=(xz+vec2(230.,158.))/16.;
  vec2 cell=floor(position);
  float fade=1.-smoothstep(25.,80.,distance(cameraPosition,vWorld));
  if(fade<=0. || any(lessThan(cell,vec2(0.))) || any(greaterThanEqual(cell,uWearGrid)))return vec3(0.);
  vec3 tile=textureLod(uWearIndex,vec2((cell.x+.5)/uWearGrid.x,1.-(cell.y+.5)/uWearGrid.y),0.).rgb;
  if(tile.b<=.5)return vec3(0.);
  vec2 pixel=round(tile.rg*255.)*112.+8.+fract(position)*96.;
  vec2 axis=vec2(6.,-6.)/uWearSize;
  return textureGrad(uWearAtlas,vec2(pixel.x/uWearSize.x,1.-pixel.y/uWearSize.y),dx*axis,dy*axis).rgb*vec3(0.,fade,fade)
#ifdef GROUND_LAYERS
    // The verges of this atlas follow the older, wider road traces: the fitted mask replaces them.
    *vec3(1.,1.,0.)
#endif
    ;
#endif
}
vec3 roadVerge(float wear,float grain){
  return mix(vec3(.178,.132,.083),vec3(.281,.245,.181),wear)*(1.+grain*2.);
}
#ifdef GROUND_LAYERS
// One leaf at most per 13 cm cell of `q`. Colour, cover; `gold`: freshly fallen rather than brown.
vec4 leafLayer(vec2 q,float amount,float gold,float size){
  vec2 cell=floor(q),f=fract(q)-.5;
  vec4 a=fract(sin(vec4(dot(cell,vec2(127.1,311.7)),dot(cell,vec2(269.5,183.3)),dot(cell,vec2(419.2,371.9)),dot(cell,vec2(83.7,241.3))))*43758.5453);
  if(a.x>amount)return vec4(0.);
  float t=a.y*6.283,c=cos(t),s=sin(t),l=.17+.17*a.z+.10*gold;
  f=mat2(c,s,-s,c)*(f-(a.zw-.5)*.42);
  // Pointed oval; the midrib a little darker.
  float w=l*(.62-.75*abs(f.x)*abs(f.x)/(l*l)*.62),soft=.02+sqrt(size)/.13;
  float cover=(1.-smoothstep(-soft,soft,abs(f.y)-w))*step(abs(f.x),l+soft);
  vec3 tone=mix(mix(vec3(.300,.185,.045),vec3(.150,.078,.032),smoothstep(.25,.6,a.w)),vec3(.215,.205,.060),step(.86,a.w));
  tone=mix(tone,mix(mix(vec3(.345,.198,.028),vec3(.128,.064,.022),smoothstep(.22,.62,a.w)),vec3(.400,.250,.035),step(.84,a.w)),gold);
  return vec4(tone*(.78+.44*a.z)*(1.-.22*smoothstep(.05,.0,abs(f.y))),cover);
}
// Dead leaves on hard ground: more along the edges and in drifts, a carpet of them where a golden tree sheds (`fall`). Colour, cover.
vec4 deadLeaves(vec2 xz,float edge,float fall,vec2 dx,vec2 dy){
  float drift=smoothstep(.52,.86,n2(xz*.093+3.1))*.5+smoothstep(.45,.9,n2(xz*.71))*.3;
  float amount=clamp(edge*(.25+drift)*1.5+drift*drift*.34,0.,.8);
  // Seen at a low angle a pixel is long and narrow: the leaves stay as long as its mean width shows them, about 30 m at eye height.
  float along=max(dot(dx,dx),dot(dy,dy)),size=max(sqrt(along*min(dot(dx,dx),dot(dy,dy))),along*.03),near=1.-smoothstep(.004,.018,size);
  if(fall<.01 && (amount<.004 || near<=0.))return vec4(0.);
  float heap=smoothstep(.16,.80,fall*(.62+.76*n2(xz*1.7))+.30*(n2(xz*6.1)-.5)*smoothstep(.0,.3,fall));
  vec4 leaf=near>0.?leafLayer(xz/.12,max(amount,heap*.8),smoothstep(.0,.3,fall),size):vec4(0.);
  leaf.a*=near;
  if(fall<.01)return leaf;
  if(near>0.)for(int k=1;k<4;k++){
    float t=float(k);
    vec4 next=leafLayer(mat2(.8,.6,-.6,.8)*xz/(.115-.010*t)+t*17.3,heap*.85,1.,size);
    next.a*=near;
    leaf=vec4(mix(leaf.rgb,next.rgb*(.62+.13*t),next.a),max(leaf.a,next.a));
  }
  // From afar, the mean of the carpet, in drifts with ragged edges like the leaves it follows.
  float mottle=.55*n2(xz*3.1+7.)+.45*n2(xz*7.3);
  return mix(vec4(vec3(.170,.096,.030)*(.55+.9*mottle),smoothstep(.10,.62,heap*(.45+1.1*mottle))*.8),leaf,near);
}
// Cover of the joints between irregular plates, one per cell of `q`, `size` metres each; `half` a joint in metres. Below a pixel a joint fades.
float plateJoint(vec2 q,float size,float halfWide,float pixel){
  vec2 cell=floor(q),f=q-cell;
  float a=9.,b=9.;
  vec2 na=vec2(0.),nb=vec2(0.);
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    vec2 g=vec2(i,j),k=cell+g,o=g+.12+.76*fract(sin(vec2(dot(k,vec2(127.1,311.7)),dot(k,vec2(269.5,183.3))))*43758.5453)-f;
    float d=dot(o,o);
    if(d<a){b=a;nb=na;a=d;na=o;}else if(d<b){b=d;nb=o;}
  }
  // Distance to the line halfway between the two nearest centres.
  float away=(b-a)/max(2.*length(nb-na),1e-4)*size,soft=max(pixel*.7,.0015);
  return (1.-smoothstep(halfWide-soft,halfWide+soft,away))*min(1.,2.*halfWide/max(pixel,1e-5));
}
#ifdef ROAD_LANES
// What wears along the way (tCNFEQ, lALM4H, PiPo3R): bands polished by the wheels, streaks, and cracks that follow the lane,
// in runs of ten to twenty metres, down its middle and at the outer side of the wheels, where nets of fine cracks open too.
vec3 alongLane(vec3 c,float stones,vec3 lane,vec2 xz,vec2 dx,vec2 dy,float fresh){
  if(lane.y<.01)return c;
  float pixel=sqrt(max(dot(dx,dx),dot(dy,dy))),sway=n2(xz*.11+2.),slow=n2(xz*.05+3.)*5.;
  float wheel=(abs(lane.x)-.62-.45*sway)/.36,wheels=exp(-wheel*wheel);
  float streaks=.6*n2(vec2(lane.x*2.6+sway*1.5,slow))+.4*n2(vec2(lane.x*8.5+sway*4.,slow*2.));
  c*=1.+lane.y*(.10*(wheels-.4)+.46*(streaks-.5)*(1.-smoothstep(.05,.30,pixel)*.6));
  if(pixel>.12)return c;
  float crack=0.,tired=1.-.85*fresh;
  for(int k=0;k<4;k++){
    float t=float(k),here=smoothstep(.40,.54,n2(xz*.062+t*17.3+4.))*tired;
    if(here<=0.)continue;
    float side=k==0?.05:k==1?1.38:k==2?-1.30:-.55;
    // Set aside by what depends on the way alone: a line, never a loop.
    float jag=(n2(vec2(lane.z*1.7,t*7.))-.5)*.34+(n2(vec2(lane.z*5.3,t*5.+3.))-.5)*.13+(n2(vec2(lane.z*17.,t*3.+7.))-.5)*.035;
    float away=abs(lane.x-side+(n2(xz*.21+t*7.1)-.5)*.5+jag);
    float halfWide=(.0025+.0085*n2(xz*1.3+t*5.))*here,soft=max(pixel*.7,.0015);
    crack=max(crack,(1.-smoothstep(halfWide-soft,halfWide+soft,away))*min(1.,2.*halfWide/pixel)*smoothstep(.0,.25,here));
  }
  float open=smoothstep(.40,.60,n2(xz*.083+31.)+.10*(wheels-.5))*tired;
  if(open>0.&&pixel<.05){
    vec2 q=xz+vec2(n2(xz*2.1)*.2+n2(xz*7.+9.)*.06,n2(xz*2.3+17.)*.2+n2(xz*8.+3.)*.06);
    crack=max(crack,plateJoint(q/.42+1.7,.42,.0036,pixel)*smoothstep(.40,.62,n2(xz*1.9+23.)*.6+n2(xz*.6+7.)*.4)*open*.85);
  }
  return mix(c,vec3(.045,.043,.039)*(.6+.8*stones),crack*lane.y*.82);
}
#endif
// `fresh`: the coat laid again on the main lanes a few years ago, darker and still whole (tools/review/surfaces.py resurfaced()).
// Village asphalt (bake_relief.py asphalt()): grey aggregate, cracks, stains, repairs, and the grit and
// dust that traffic pushes to the edges. Measured on Street View, October 2024.
vec3 asphaltColor(float patches,float wear,vec4 grains,vec3 roadWear,float margin,vec3 verge,vec2 xz,vec2 dx,vec2 dy,float fresh){
  mat2 r=mat2(.92,.39,-.39,.92);
  vec2 p=r*xz,px=r*dx,py=r*dy;
  float stones=groundLayer(7.,p*.83,px*.83,py*.83).r;
  float cracks=groundLayer(7.,p*.154,px*.154,py*.154).g;
  vec4 broad=groundLayer(7.,p*.0476+.3,px*.0476,py*.0476);
  float dust=smoothstep(.45,1.,broad.a*.75+margin*.65);
  vec3 c=mix(vec3(.160,.161,.160),vec3(.236,.233,.226),broad.b*.8+patches*.2);
  c*=(.54+.98*stones)*vec3(1.035,1.01,.965)*mix(vec3(1.07),vec3(.50,.50,.515),fresh);
  c=mix(c,vec3(.262,.242,.206)*(.6+.8*stones),dust*mix(.30,.12,fresh));
  // Cracks in the tired places only: near the edges, and here and there; the panoramas show clean coats elsewhere.
  float tired=smoothstep(.62,.86,n2(xz*.071+7.3)+margin*.22)*(1.-.85*fresh);
  c*=1.-.55*smoothstep(.05,.6,cracks)*(.05+.95*tired);
  // The oldest coats break into plates: a net of fine cracks as wide as a hand, and joints a few feet apart where moss and
  // grass take root. On the most tired lanes, before the church and the Maison du Villard most of all (Street View 8mpWlK, BGK_W6, tCNFEQ).
  float worn=n2(xz*.13+4.7),old=max(smoothstep(.62,.80,n2(xz*.052+19.7)),1.-smoothstep(9.,17.,min(distance(xz,vec2(243.,61.)),distance(xz,vec2(-62.,186.3))+1.5)))*(1.-smoothstep(.1,.5,fresh));
  if(old>0.){
    float pixel=sqrt(max(dot(dx,dx),dot(dy,dy)));
    vec2 q=xz+vec2(n2(xz*2.3),n2(xz*2.3+17.))*.34+vec2(n2(xz*9.+3.),n2(xz*9.+31.))*.07;
    float net=plateJoint(q/.36,.36,.0035,pixel)*smoothstep(.38,.62,worn+(n2(xz*.7)-.5)*.35);
    float wide=.006+.022*smoothstep(.45,.8,n2(xz*.8+4.)),joint=plateJoint(q/2.9+5.3,2.9,wide,pixel);
    vec3 rooted=mix(vec3(.055,.052,.045),vec3(.085,.125,.040),smoothstep(.42,.60,n2(xz*.9+4.)));
    c*=1.-.62*net*old;
    c=mix(c,rooted*(.7+.6*stones),joint*old*.9);
  }
#ifdef ROAD_LANES
  c=alongLane(c,stones,roadLaneAt(xz,dx,dy),xz,dx,dy,fresh);
#endif
  c*=1.-.24*roadWear.g;
  // Greener than neutral, and never even: tyres, oil and washed patches, a stride or two across.
  c*=vec3(.975,1.,.915)*(.92+.16*n2(p*.62+11.))*(.92+.16*n2(p*2.1+5.));
  return mix(c,verge,roadWear.b*.50);
}
#else
vec3 asphaltColor(float patches,float wear,vec4 grains,vec3 roadWear,float margin,vec3 verge,vec2 xz,vec2 dx,vec2 dy,float fresh){
  vec3 asphalt=mix(vec3(.196,.196,.193),vec3(.276,.273,.262),patches)*(.92+.16*wear)*mix(1.05,.54,fresh);
  asphalt=mix(asphalt,vec3(.240,.222,.192),margin*(.20+.22*wear));
  asphalt*=1.-.24*roadWear.g;
  return mix(asphalt,verge,roadWear.b*.50)*(1.+grains.r*.75);
}
#endif
