vec2 xz=vWorld.xz;
float altitude=vWorld.y+1200.;
vec2 dx=dFdx(xz),dy=dFdy(xz);
float farCover=smoothstep(0.,290.,edge(xz,uBox0));
vec3 mask=vec3(0.);
if(farCover>0.)mask=groundMask(uLand0,xz,uBox0,dx,dy).rgb*farCover;
if(farCover<1.)mask.r+=groundMask(uLandFar,xz,uBoxFar,dx,dy).r*(1.-farCover);
vec3 vertical=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;
float slope=1.-abs(dot(normalize(vNormal),vertical));
float away=distance(cameraPosition,vWorld);
vec3 worldN=inverseTransformDirection(normalize(vNormal),viewMatrix);
#ifdef GROUND_LAYERS
// Crests and gullies the 14 m and 90 m meshes cannot hold (scripts/bake_relief.py), with their shade.
vec3 carved=vec3(.5,.5,1.);
float carvedFar=smoothstep(0.,2500.,edge(xz,uOrthoFarBox));
vec2 farUV=(xz-uOrthoFarBox.xy)/(uOrthoFarBox.zw-uOrthoFarBox.xy),midUV=(xz-uBox0.xy)/(uBox0.zw-uBox0.xy);
vec2 farSize=uOrthoFarBox.zw-uOrthoFarBox.xy,midSize=uBox0.zw-uBox0.xy;
if(farCover<1.)carved=textureGrad(uReliefFar,farUV,dx/farSize,dy/farSize).rgb;
if(farCover>0.)carved=mix(carved,textureGrad(uReliefMid,midUV,dx/midSize,dy/midSize).rgb,farCover);
vec2 carve=(carved.rg-.5)*1.6*carvedFar;
worldN=normalize(worldN-vec3(carve.x,0.,carve.y)*max(worldN.y,.3));
slope=1.-worldN.y;
mat2 turn=mat2(.829,.559,-.559,.829);
vec2 dxT=turn*dx,dyT=turn*dy;
vec4 tones0=groundLayer(1.,xz*.00061,dx*.00061,dy*.00061);
vec4 tones1=groundLayer(1.,turn*xz*.0043+.37,dxT*.0043,dyT*.0043);
vec4 tones2=groundLayer(1.,xz*.0310+.71,dx*.0310,dy*.0310);
float wide=tones0.r*.62+tones1.a*.38,patches=tones1.g*.55+tones2.r*.45;
#elif defined(USE_WIDE_PATCHES_TEX)
float wide=texture2D(uWidePatches,xz*0.0005625).r;
float patches=texture2D(uWidePatches,xz*0.00666667).g;
#else
float wide=fbm2(xz*.018), patches=fbm2(xz*.16);
#endif
float grassCover=smoothstep(.24,.88,mask.g);
float dryness=wide*.50+patches*.34+(dot(worldN,uSun)-.6)*.35+.06;
float lush=0.;
#ifdef GROUND_LAYERS
if(grassCover>0.&&away<6000.){
  vec3 parcel=meadowParcels(xz,(tones1.rg-.5)*.5);
  dryness+=(parcel.x-.5)*.46*grassCover;
  lush=smoothstep(.70,.95,1.-parcel.x)*.55*grassCover;
}
#endif
vec3 grass=meadowColor(dryness*.78,lush);
float forest=smoothstep(.12,.64,mask.r);
// The mask reaches higher than the trees do.
forest*=1.-smoothstep(1950.,2250.,altitude+(patches-.5)*260.);
grass=mix(grass,alpineTurf(patches),smoothstep(1650.,2050.,altitude+(wide-.5)*300.));
// Forest floor between the trees; further than the trees are drawn, their canopy seen from above.
vec3 forestFloor=mix(grass*vec3(.34,.40,.28),vec3(.045,.042,.022),smoothstep(.40,.90,patches)*.5);
float conifers=smoothstep(.25,.75,(altitude-760.)/620.+(wide-.5)*.9);
vec3 canopy=mix(mix(vec3(.088,.102,.034),vec3(.170,.116,.036),smoothstep(.45,.8,patches)*.7),mix(vec3(.034,.048,.023),vec3(.052,.062,.027),patches),conifers);
#ifdef GROUND_LAYERS
vec2 crownSlope=vec2(0.);
if(forest>0.){
  vec4 crowns=groundLayer(3.,xz*.0031,dx*.0031,dy*.0031);
  canopy*=mix(.55,1.45,crowns.a)*mix(.78,1.24,crowns.r);
  crownSlope=(crowns.gb-.5)*1.5;
}
#endif
float canopyShown=smoothstep(350.,1700.,away);
vec3 surface=mix(grass,mix(forestFloor,canopy,canopyShown),forest*.95);
float strata=sin(vWorld.y*.61+xz.x*.072+xz.y*.034+(wide-.5)*7.)*.5+.5;
vec3 rock=rockColor(patches*.62+strata*.24*(1.-smoothstep(2000.,9000.,away)));
#ifdef GROUND_LAYERS
{
  vec2 rp=vec2(xz.x*.7+xz.y*.7,vWorld.y*1.15)*.0085;
  vec4 r1=groundLayer(2.,rp,dFdx(rp),dFdy(rp));
  rock*=mix(.62,1.14,r1.a);
}
#endif
float cliffs=smoothstep(.27,.46,slope+(patches-.5)*.16)*(1.-forest*.72);
surface=mix(surface,rock,cliffs);
float alpine=smoothstep(2150.,2700.,altitude+(patches-.5)*500.);
surface=mix(surface,rock,alpine*.83);
// The real slopes, from the air (scripts/bake_ortho.py): woods, clearings, pastures, screes.
vec4 mb=uOrthoMidBox,fb=uOrthoFarBox;
float photoFar=smoothstep(0.,2500.,edge(xz,fb)),photoMid=smoothstep(0.,700.,edge(xz,mb));
float photoShown=photoFar*smoothstep(0.,700.,-edge(xz,uNearBox));
if(photoShown>0.){
  vec3 photo=vec3(0.);
  if(photoMid<1.)photo=textureGrad(uOrthoFar,(xz-fb.xy)/(fb.zw-fb.xy),dx/(fb.zw-fb.xy),dy/(fb.zw-fb.xy)).rgb;
  if(photoMid>0.)photo=mix(photo,textureGrad(uOrthoMid,(xz-mb.xy)/(mb.zw-mb.xy),dx/(mb.zw-mb.xy),dy/(mb.zw-mb.xy)).rgb,photoMid);
  // Cliffs are nearly vertical: from the air they are only a few stretched pixels.
  surface=mix(surface,mix(photo,rock,cliffs*.35),photoShown);
}
float snow=snowCover(altitude,slope,-worldN.z,wide*.5+patches*.5);
surface=mix(surface,vec3(.80,.83,.87),snow);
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
#ifdef GROUND_LAYERS
tAlpineShade.r=mix(tAlpineShade.r,carved.b,smoothstep(600.,1500.,away)*carvedFar);
#endif
