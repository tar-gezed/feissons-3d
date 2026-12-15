vec2 xz=vWorld.xz;
float altitude=vWorld.y+1200.;
vec2 dx=dFdx(xz),dy=dFdy(xz);
float farCover=smoothstep(0.,290.,edge(xz,uBox0));
vec3 mask=vec3(0.);
if(farCover>0.)mask=groundMask(uLand0,xz,uBox0,dx,dy).rgb*farCover;
if(farCover<1.)mask.r+=groundMask(uLandFar,xz,uBoxFar,dx,dy).r*(1.-farCover);
vec3 vertical=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;
float slope=1.-abs(dot(normalize(vNormal),vertical));
#ifdef USE_WIDE_PATCHES_TEX
float wide=texture2D(uWidePatches,xz*0.0005625).r;
float patches=texture2D(uWidePatches,xz*0.00666667).g;
#else
float wide=fbm2(xz*.018), patches=fbm2(xz*.16);
#endif
vec3 grass=mix(vec3(.088,.158,.038),vec3(.178,.240,.070),smoothstep(.23,.77,wide*.65+patches*.35));
float grassCover=smoothstep(.24,.88,mask.g);
float meadowWet=smoothstep(.22,.77,wide*.59+patches*.41);
vec3 meadow=mix(vec3(.080,.164,.036),vec3(.160,.230,.060),meadowWet);
meadow=mix(meadow,vec3(.226,.226,.082),0.055);
grass=mix(grass,meadow,grassCover*.96);
// Same view-angle tint as the near terrain (terrainFrag.glsl).
float topDown=smoothstep(.10,.80,abs(dot(normalize(vViewPosition),vertical)));
grass=mix(grass,mix(vec3(dot(grass,vec3(.30,.59,.11))),grass,.5)*vec3(1.10,1.,.95)+vec3(.010,.008,.010),topDown*.75);
float forest=smoothstep(.12,.64,mask.r);
// Forest floor: the far end of the near terrain's (terrainFrag.glsl), the floor between the trees
// mostly hidden by their trunks and crowns.
float needles=smoothstep(.40,.90,patches)*.2;
vec3 forestFloor=mix(grass*vec3(.50,.58,.44),vec3(.118,.104,.058),needles);
vec3 surface=mix(grass,forestFloor,forest*.92);
float strata=sin(vWorld.y*.61+xz.x*.072+xz.y*.034+(wide-.5)*7.)*.5+.5;
vec3 rock=mix(vec3(.172,.161,.142),vec3(.319,.301,.266),patches*.54+strata*.28);
float cliffs=smoothstep(.165,.510,slope+patches*.105)*(1.-forest*.61);
surface=mix(surface,rock,cliffs);
float alpine=smoothstep(1810.,2760.,altitude)*smoothstep(.27,.69,wide);
surface=mix(surface,rock,alpine*.83);
float snow=smoothstep(2550.,3060.,altitude)*(1.-smoothstep(.27,.62,slope))*smoothstep(.22,.72,wide);
surface=mix(surface,vec3(.71,.75,.75),snow*.78);
float remoteRoad=smoothstep(.12,.39,mask.b);
if(remoteRoad>0.){
  float remotePaved=smoothstep(.51,.79,mask.b);
  float margin=4.*remoteRoad*(1.-remoteRoad);
  float wear=.5;
  #ifndef USE_WIDE_PATCHES_TEX
  wear=n2(xz*1.15);
  #endif
  vec3 asphalt=mix(vec3(.276,.276,.268),vec3(.376,.372,.352),patches)*(.92+.16*wear);
  asphalt=mix(asphalt,vec3(.318,.296,.258),margin*(.20+.22*wear));
  vec3 trail=mix(vec3(.205,.168,.118),vec3(.330,.290,.222),patches*.65+wear*.35);
  trail=mix(trail,surface,margin*(.18+.35*wear));
  surface=surface*(1.-remoteRoad)+remoteRoad*(remotePaved*asphalt+(1.-remotePaved)*trail);
}
diffuseColor.rgb=surface;
vec2 tAlpineShade=farCover>0.?mix(sampleAlpine(uAlpineFar,xz,uBoxFar),sampleAlpine(uAlpineMid,xz,uBox0),farCover):sampleAlpine(uAlpineFar,xz,uBoxFar);
float tAlpineFarSlope=max(cliffs,alpine);
