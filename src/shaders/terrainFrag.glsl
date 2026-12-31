vec2 xz=vWorld.xz;
float altitude=vWorld.y+1200.;
// Sample only the covering land raster except in the narrow bands between resolutions.
vec2 dx=dFdx(xz),dy=dFdy(xz);
float nearCover=smoothstep(0.,8.,edge(xz,uBox2));
float midCover=smoothstep(0.,35.,edge(xz,uBox1));
vec3 mask=vec3(0.);
if(nearCover<1.){
  if(midCover<1.){
    float farCover=smoothstep(0.,290.,edge(xz,uBox0));
    if(farCover>0.)mask=groundMask(uLand0,xz,uBox0,dx,dy).rgb*farCover;
    // This material only covers the core grid (terrain.js), kilometres inside the 11 km land-cover
    // raster: the IGN forest mask beyond it is the far material's (terrainFar.glsl).
  }
  if(midCover>0.)mask=mix(mask,groundMask(uLand1,xz,uBox1,dx,dy).rgb,midCover);
}
if(nearCover>0.)mask=mix(mask,groundMask(uLand2,xz,uBox2,dx,dy).rgb,nearCover);
// Use the smoothed mesh normal so grass banks do not inherit triangle-shaped rock patches.
vec3 vertical=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;
float slope=1.-abs(dot(normalize(vNormal),vertical));
#ifdef GROUND_LAYERS
// Three scales of the tone layer, turned against each other: no visible period.
mat2 turn=mat2(.829,.559,-.559,.829);
vec2 dxT=turn*dx,dyT=turn*dy;
vec4 tones0=groundLayer(1.,xz*.0019,dx*.0019,dy*.0019);
vec4 tones1=groundLayer(1.,turn*xz*.0131+.37,dxT*.0131,dyT*.0131);
vec4 tones2=groundLayer(1.,xz*.083+.71,dx*.083,dy*.083);
float wide=tones0.r*.62+tones1.a*.38,patches=tones1.g*.55+tones2.r*.45;
#elif defined(USE_WIDE_PATCHES_TEX)
float wide=texture2D(uWidePatches,xz*0.0005625).r;
float patches=texture2D(uWidePatches,xz*0.00666667).g;
// Light profiles: tussocks of 7 to 10 m and parcels of 40 m, two more readings of the same small texture.
vec2 tufts=texture2D(uWidePatches,mat2(.829,.559,-.559,.829)*xz*.0041+.37).rg;
float parcel=texture2D(uWidePatches,mat2(.6,-.8,.8,.6)*xz*.0011+.71).g;
#else
float wide=fbm2(xz*.018), patches=fbm2(xz*.16);
// The same two, computed: this profile has no texture unit to spare.
vec2 turned=mat2(.829,.559,-.559,.829)*xz;
vec2 tufts=vec2(n2(turned*.13+7.3),n2(turned*.095+31.7));
float parcel=n2(turned*.026+3.1);
#endif
float forest0=mask.r;
float detail=1.-smoothstep(80.,440.,distance(cameraPosition,vWorld));
float grassCover=smoothstep(.24,.88,mask.g);
float toneEdge=smoothstep(0.,24.,edge(xz,uMeadowBox))*grassCover;
// DataTexture rows run north to south, the same direction as scene z.
vec2 fieldUV=(xz-uMeadowBox.xy)/(uMeadowBox.zw-uMeadowBox.xy);
vec2 fieldSize=uMeadowBox.zw-uMeadowBox.xy;
// Brightness, dryness, share of the drone photograph (scripts/bake_meadow_photo.py).
vec3 fieldTone=vec3(.5,.5,0.);
if(toneEdge>0.){
  fieldTone=mix(fieldTone,textureGrad(uMeadowTone,fieldUV,dx/fieldSize,dy/fieldSize).rgb,toneEdge);
}
// Dryness: slow tones, the sun's side of the slopes, the photographed tone of the village meadows.
vec3 lie=inverseTransformDirection(normalize(vNormal),viewMatrix);
float sunny=dot(lie,uSun);
float dryness=wide*.50+patches*.34+(sunny-.6)*.35+.01;
// Banks too steep for the mower, facing the sun: tall straw-coloured grass, greener at their foot (PiPo3R, vsMMVd, WWUuCk).
float bank=smoothstep(.965,.86,lie.y)*smoothstep(.45,.75,sunny)*(1.-toneEdge);
float lush=0.;
#ifdef GROUND_LAYERS
if(grassCover>0.){
  vec3 parcel=meadowParcels(xz,(tones1.rg-.5)*.16+(tones0.gr-.5)*.5)*mix(vec3(1.),vec3(.45,1.,.4),toneEdge);
  dryness+=(parcel.x-.5)*.46*grassCover;
  lush=smoothstep(.70,.95,1.-parcel.x)*.55*grassCover*(1.-toneEdge*.7);
  // Windrows left by the mower, softened far away.
  dryness+=parcel.y*.055*grassCover*(1.-smoothstep(150.,900.,distance(cameraPosition,vWorld)));
  dryness+=parcel.z*.10*grassCover;
}
dryness+=(tones2.b-.5)*.16;
#else
dryness+=((parcel-.5)*.80+(tufts.g-.5)*.45)*grassCover;
#endif
dryness=mix(dryness,mix(.18+fieldTone.g*.72,fieldTone.g*.92,fieldTone.b)+(patches-.5)*mix(.30,.14,fieldTone.b),toneEdge*mix(.7,.95,fieldTone.b));
dryness=mix(dryness,clamp(dryness+.06,.44,.58),bank*(1.-fieldTone.b));
// Seen from the lanes in October, meadows and banks are green with straw in patches, not fields of straw: the photograph
// from the air shows the dead tops of the grass (_2NmiT9, vsMMVd, uldCWC).
#ifdef GROUND_LAYERS
dryness=dryness*.60+(patches-.5)*.22;
#else
dryness=dryness*.80+(patches-.5)*.10;
#endif
// Gardens and verges between the houses: green in the panoramas of October. The meadows keep the tone of the photograph.
float lawn=(1.-smoothstep(195.,265.,distance(xz*vec2(.9,1.),vec2(0.,60.))+(patches-.5)*40.))*(1.-toneEdge*.8);
dryness=mix(dryness,dryness*.70,lawn);
vec3 grass=meadowColor(dryness,lush)*mix(vec3(1.),vec3(.915,1.03,.75),lawn);
grass*=1.+(fieldTone.r-.5)*.55*toneEdge;
// On a bank facing the sun the long tufts hang and shade one another: it never shines like a flat field.
vec3 hanging=mix(vec3(1.),vec3(.64,.68,.61),smoothstep(.96,.84,lie.y)*smoothstep(.40,.80,sunny)*(1.-lawn*.5));
grass*=hanging;
// The freshest meadows of the photograph are a cooler green.
grass*=mix(vec3(1.),vec3(.86,1.02,1.12),(1.-smoothstep(.10,.55,fieldTone.g))*fieldTone.b*toneEdge);
#ifdef GROUND_LAYERS
// Rough tussocks, molehills and damp hollows, 2 to 15 m across: from the air a meadow is never one even
// tone (DJI_0118, DJI_0144).
float rough=tones2.g*.50+tones1.b*.22+tones2.a*.28;
grass*=mix(vec3(.66,.74,.62),vec3(1.12,1.09,1.08),smoothstep(.30,.62,rough));
#else
grass*=mix(vec3(.72,.79,.68),vec3(1.14,1.10,1.08),smoothstep(.34,.66,tufts.r*.6+patches*.4));
#endif
grass=mix(grass,alpineTurf(patches),smoothstep(1650.,2050.,altitude+(wide-.5)*300.));
// Sward detail (groundGrains, 2.38 m tile): tussocks from the same blades sampled 9x coarser,
// then dead blades. Mipmapping fades both to the mean colour with distance.
vec4 sward=texture2D(uGroundDetail,xz*.047+vec2(patches,wide)*.61)-.5;
float deadBlades=smoothstep(.05,.45,sward.a*.7+(fieldTone.g-.5)*.4+(patches-.5)*.3);
grass=mix(grass,grass*vec3(1.30,1.06,1.05)+vec3(.012,.008,.004),deadBlades*.4);
grass*=1.+sward.g*.34;
#ifdef GROUND_LAYERS
// The sward itself, blade by blade, over a second reading turned and three times larger.
vec2 swardSlope=vec2(0.);
{
  // Everywhere: the gardens and road banks are outside the meadows of the land-cover mask.
  vec4 s0=groundLayer(4.,xz*.47,dx*.47,dy*.47);
  vec2 xr=turn*xz*.151+.23;
  vec4 s1=groundLayer(4.,xr,dxT*.151,dyT*.151);
  float straw=(s0.a-.5)*.62+(s1.a-.5)*.45;
#ifndef TERRAIN_ALBEDO_BAKE
  grass=mix(grass,vec3(.330,.262,.130),clamp(straw*1.15*smoothstep(.10,.55,dryness),0.,.42)*(1.-lawn*.6));
  grass=mix(grass,grass*vec3(.72,1.02,.62),clamp(-straw*.95,0.,.5));
  grass*=(1.+(s0.r-.5)*1.25)*(1.+(s1.r-.5)*.72);
#endif
#ifndef TERRAIN_ALBEDO_BAKE
  float near=1.-smoothstep(40.,260.,distance(cameraPosition,vWorld));
  if(near>0.){
    vec2 clump=swardClump(xz);
    grass*=mix(vec3(1.),mix(vec3(1.20,1.12,.84),vec3(.96,1.,.72),bank),near);
    // Close by, the green foot of the blades hides most of the thatch.
    float foot=1.-smoothstep(12.,70.,distance(cameraPosition,vWorld));
    grass=mix(grass,mix(vec3(.122,.142,.044)*mix(vec3(1.),vec3(.80,.90,.80),lawn),mix(vec3(.205,.190,.084),vec3(.118,.136,.043),lawn),smoothstep(.40,.95,clump.y+smoothstep(.45,1.,dryness)*.65))*(.45+1.1*s0.r)*hanging*hanging,foot*(.70+.10*bank));
    // The blades stand in the sun, the hollows between them do not.
    grass*=mix(1.,.66,foot*(1.-smoothstep(16.,28.,cameraPosition.y-vWorld.y)));
    grass*=mix(vec3(1.),mix(.66,1.14,clump.x)*mix(vec3(.88,1.04,.84),vec3(1.10,1.,1.02),clump.y),near);
  }
#endif
  swardSlope=(s0.gb-.5)*.95+((s1.gb-.5)*.55)*turn;
}
#elif !defined(USE_WIDE_PATCHES_TEX) && !defined(TERRAIN_ALBEDO_BAKE)
{
  // The best phones draw 3D blades over this ground: it takes their green around the camera, as on a PC.
  float away=distance(cameraPosition,vWorld);
  grass*=mix(vec3(1.),vec3(.76,.88,.52),1.-smoothstep(40.,220.,away));
  grass=mix(grass,mix(vec3(.060,.100,.023),vec3(.130,.132,.050),smoothstep(.40,.95,tufts.g+smoothstep(.45,1.,dryness)*.65))*max(.35,1.+sward.g*2.6+sward.a*1.2),(1.-smoothstep(12.,70.,away))*.86);
  // The blades stand in the sun, the hollows between them do not.
  grass*=mix(1.,.78,1.-smoothstep(12.,60.,away));
}
#endif
// Seen from above, the thatch and soil between the blades show: the sward looks olive and paler
// (drone photos). At grazing angles only the blade sides do: deep green (Street View).
float topDown=smoothstep(.10,.80,abs(dot(normalize(vViewPosition),vertical)));
#ifdef TERRAIN_ALBEDO_BAKE
// The 3D grass bake (foliage/grass.js) wants the blades' colour, seen from the side.
topDown=0.;
#endif
grass=mix(grass*vec3(.90,1.03,.62),grass*vec3(1.05,1.02,.86)+vec3(.006,.004,.003),topDown);
#ifndef TERRAIN_ALBEDO_BAKE
// From the lanes the meadows over the way are a full green, not olive (16 panoramas, beyond 80 m); from the air they are not.
grass*=mix(vec3(1.),vec3(.98,1.25,.62),grassCover*(1.-topDown)*smoothstep(35.,90.,distance(cameraPosition,vWorld))*(1.-smoothstep(900.,2500.,distance(cameraPosition,vWorld))));
#endif
// Banks too steep for the mower: dead tussocks and green ones over dark hollows, whichever way they face (MeJbSR, 2fggAM, yZ_GSl).
// The coarse map of the ground leaves the grass of the village out along the roads.
float villageBanks=1.-smoothstep(0.,300.,-edge(xz,uRoadVillageBox));
float unmown=smoothstep(.955,.87,lie.y)*max(grassCover,villageBanks)*(1.-.75*lawn);
#ifdef GROUND_LAYERS
if(unmown>0.){
  float close=1.-smoothstep(60.,220.,distance(cameraPosition,vWorld));
  vec2 tussock=mix(vec2(.62,.50+(patches-.5)*.5),bankTussock(xz),close);
  float hollow=1.;
#ifndef TERRAIN_ALBEDO_BAKE
  // Under the hanging blades: soil and old thatch, in their shade.
  hollow=mix(1.,.24,(1.-smoothstep(14.,60.,distance(cameraPosition,vWorld)))*(1.-smoothstep(16.,28.,cameraPosition.y-vWorld.y)));
#endif
  grass=mix(grass,mix(vec3(.060,.088,.020),vec3(.132,.112,.052),clamp(tussock.y-.12+sward.a*.35,0.,1.))*mix(.55,1.10,tussock.x)*hollow*(1.+sward.g*.6),unmown*.94);
}
#endif
#ifndef GROUND_LAYERS
grass=mix(grass,mix(vec3(.060,.088,.020),vec3(.132,.112,.052),clamp(.32+(patches-.5)*.9+sward.a*.8,0.,1.))*(1.+sward.g*.9),unmown*.7);
#if !defined(USE_WIDE_PATCHES_TEX) && !defined(TERRAIN_ALBEDO_BAKE)
// In the shade of the blades that hang over it (phone-ultra).
grass*=mix(1.,.58,unmown*(1.-smoothstep(12.,60.,distance(cameraPosition,vWorld))));
#endif
// The simple ground keeps the warm green that the detailed one takes from its dead blades.
grass*=vec3(1.04,1.,.74);
#endif
float forest=smoothstep(.12,.64,mask.r);
// Forest floor. The IGN forest polygons also take in clearings, edges and open larch woods, where
// the photos show grass between the trees (the canopy and its baked shadows darken the rest): a
// mossier, darker sward of the same green as the meadows, with patches of needle litter. Further
// away the trunks and crowns hide the floor between the trees: the woods darken to the deep green
// of the drone photos (terrainFar.glsl takes the far end).
float needles=smoothstep(.40,.90,patches)*.5;
float woodsAway=smoothstep(120.,900.,distance(cameraPosition,vWorld));
vec3 forestFloor=mix(grass*mix(vec3(.66,.74,.56),vec3(.34,.40,.28),woodsAway),mix(vec3(.128,.092,.050),vec3(.045,.042,.022),woodsAway),needles);
vec3 surface=mix(grass,forestFloor,forest*.92);
float strata=sin(vWorld.y*.61+xz.x*.072+xz.y*.034+(wide-.5)*7.)*.5+.5;
vec3 rock=rockColor(patches*.54+strata*.28);
float rockThreshold=mix(.165,.34,villageBanks);
float cliffs=smoothstep(rockThreshold,rockThreshold+.345,slope+patches*.105)
  *(1.-forest*.61)*(1.-villageBanks*.46);
// Around the houses the steep banks are turf: rock painted over it was a pale grey haze (NEwsxm, 2fggAM).
cliffs*=1.-villageBanks;
float alpine=smoothstep(2150.,2700.,altitude+(patches-.5)*500.);
#ifdef GROUND_LAYERS
// Fractured beds on the steep faces, mapped along the two vertical planes.
vec3 rockSlope=vec3(0.);
if(cliffs+alpine>.01){
  vec3 wn=abs(inverseTransformDirection(normalize(vNormal),viewMatrix));
  float side=smoothstep(.35,.65,wn.x/(wn.x+wn.z+1e-4));
  vec2 ru=mix(xz.xy,xz.yx,step(.5,side));
  vec2 rp=vec2(ru.x,vWorld.y*1.15+ru.y*.35)*.055;
  vec4 r0=groundLayer(2.,rp,dFdx(rp),dFdy(rp));
  vec4 r1=groundLayer(2.,rp*.173+.31,dFdx(rp)*.173,dFdy(rp)*.173);
  rock=rockColor(r0.r*.42+r1.r*.38+strata*.12)*mix(.52,1.12,r0.a)*mix(.74,1.08,r1.a);
  // Lichen and turf hold on to the ledges.
  rock=mix(rock,grass*.72,smoothstep(.52,.85,tones1.g+r0.a*.18)*.45*(1.-alpine*.6));
  rockSlope=vec3((r0.gb-.5)*1.3+(r1.gb-.5)*1.1,1.);
}
#endif
surface=mix(surface,rock,cliffs);
surface=mix(surface,rock,alpine*.83);
float snow=snowCover(altitude,slope,-inverseTransformDirection(normalize(vNormal),viewMatrix).z,wide*.5+patches*.5);
surface=mix(surface,vec3(.80,.83,.87),snow);
// BD TOPO carriageway widths at landscape scale; photo-traced margins near the village.
// Alpha stores total coverage. Subtract the three visible channels for concrete.
float coreRoadCover=smoothstep(0.,24.,edge(xz,uRoadCoreBox));
float villageRoadCover=smoothstep(0.,12.,edge(xz,uRoadVillageBox));
vec4 roadData=vec4(0.);
if(coreRoadCover>0. && villageRoadCover<1.){
  roadData=groundMask(uRoadCore,xz,uRoadCoreBox,dx,dy);
}
if(villageRoadCover>0.){
  roadData=mix(roadData,groundMask(uRoadVillage,xz,uRoadVillageBox,dx,dy),villageRoadCover);
}
float remoteRoad=smoothstep(.12,.39,mask.b)*(1.-coreRoadCover);
float remotePaved=smoothstep(.51,.79,mask.b);
vec4 weights=vec4(roadData.r,roadData.b,roadData.g,max(0.,roadData.a-dot(roadData.rgb,vec3(1.))))*coreRoadCover;
weights.xy+=remoteRoad*vec2(remotePaved,1.-remotePaved);
weights/=max(1.,dot(weights,vec4(1.)));
// The age of the asphalt is written as up to one fifth of concrete mixed into it. A border between asphalt and concrete goes
// through that mix too, and drew a black snake there: on such a slope the age is read half a metre away, on the side of the asphalt.
float fresh=roadData.a>.02?weights.w/max(weights.x+weights.w,1e-4):0.;
if(fresh>.012 && fresh<.70 && villageRoadCover>.5){
  vec2 rise=vec2(slabAt(xz+vec2(.12,0.),dx,dy)-slabAt(xz-vec2(.12,0.),dx,dy),slabAt(xz+vec2(0.,.12),dx,dy)-slabAt(xz-vec2(0.,.12),dx,dy));
  float steep=length(rise);
  if(steep>.2){
    fresh=min(fresh,slabAt(xz-rise/steep*.45,dx,dy));
  }
}
// Half way between both, where a slanting border runs straight; nearer to one side it follows the texels of the mask.
float share=weights.w/max(weights.x+weights.w,1e-4);
float mixed=1.-smoothstep(.54,.66,share);
fresh=clamp((fresh-.012)/.17,0.,1.)*mixed;
weights.xw+=vec2(1.,-1.)*weights.w*mixed;
// The masks are 0.25-1 m per texel: threshold them into a crisp carriageway edge, frayed by the
// tussocks of the sward so the grass reaches unevenly over it. fwidth keeps distant edges smooth.
float rawCover=dot(weights,vec4(1.));
float edgeWidth=.10+fwidth(rawCover)*.9;
float crisp=smoothstep(.44-edgeWidth,.44+edgeWidth,rawCover+sward.g*.16);
weights*=crisp/max(rawCover,1e-4);
// Tilled earth of the kitchen gardens is coded by the three channels at once.
float tilled=min(weights.x,min(weights.y,weights.z));
weights.xyz-=tilled;
tilled*=3.;
float roadCover=dot(weights,vec4(1.))+tilled;
// Soft dusty edges track the footprint; there is no second road mesh to flicker against it.
float margin=4.*roadCover*(1.-roadCover);
vec3 roadWear=roadWearAt(xz,dx,dy);
// Shoulder of the lanes: the coarser levels of the mask tell how far the edge is. Grit and dead leaves gather on the last half
// metre of the asphalt, bare earth shows on the first of the grass; ragged, wide here and missing there (VlOQLu, hBElfF, Qy_pkq).
float rim=0.,lip=0.;
#ifdef GROUND_LAYERS
if(villageRoadCover>0.){
  float near=1.-smoothstep(60.,140.,distance(cameraPosition,vWorld));
  if(near>0.){
    vec2 at=(xz-uRoadVillageBox.xy)/(uRoadVillageBox.zw-uRoadVillageBox.xy);
    float soft=textureLod(uRoadVillage,vec2(at.x,1.-at.y),1.9).a,ragged=(n2(xz*.83+2.)-.5)*.50+(n2(xz*3.1)-.5)*.26;
    near*=villageRoadCover;
    rim=(1.-smoothstep(.62,.92,soft+ragged))*smoothstep(.10,.40,soft)*near;
    lip=(1.-smoothstep(.04,.34,abs(soft-.47+ragged*.45)))*near;
  }
}
#endif
// Road materials and worn verges only contribute where they have
// weight; elsewhere they are multiplied by exactly zero, so their noise and colours are
// skipped. The grain lookup stays unconditional to keep its implicit mip selection.
bool roads=roadCover>0.,verges=roadWear.b>0.;
float wear=0.;
if(roads||verges)wear=n2(xz*1.15);
// One mipmapped sample gives each surface a different grain at the same metre scale.
vec4 grains=groundGrains(xz,wide,patches);
// Lawn between the church and the presbytery: short, half burnt by the summer, bald in places.
float yard=1.-smoothstep(9.,13.,distance(xz,vec2(269.,86.5))),burnt=yard;
if(yard>0.)burnt*=.35+.65*smoothstep(.35,.75,n2(xz*1.7)*.6+n2(xz*.45)*.4);
surface=mix(surface,vec3(.270,.240,.128)*(.8+.4*sward.g),burnt*.78);
vec3 roadSurface=surface;
#ifdef GROUND_LAYERS
vec2 stoneSlope=vec2(0.);
#endif
vec3 verge=roadVerge(wear,grains.b);
if(verges)surface=mix(surface,verge,roadWear.b*.69);
if(roads||lip>.01){
  vec3 asphalt=asphaltColor(patches,wear,grains,roadWear,margin,verge,xz,dx,dy,fresh);
  vec3 trail=mix(vec3(.205,.168,.118),vec3(.330,.290,.222),patches*.65+wear*.35);
  trail=mix(trail,roadSurface,margin*(.18+.35*wear));
  vec3 gravel=mix(vec3(.205,.190,.160),vec3(.310,.292,.250),patches*.65+wear*.35);
  vec3 concrete=mix(vec3(.195,.193,.178),vec3(.268,.261,.238),patches*.65+wear*.35);
#ifdef GROUND_LAYERS
  // Crushed stone at two scales, with fines and weeds between the stones; tracks have more earth.
  vec4 g0=groundLayer(8.,xz*1.25,dx*1.25,dy*1.25);
  vec4 g1=groundLayer(8.,turn*xz*.41+.4,dxT*.41,dyT*.41);
  float fines=smoothstep(.30,.85,tones2.g*.6+patches*.4);
  vec3 stone=mix(vec3(.105,.106,.104),vec3(.335,.328,.308),g0.r)*(.46+.60*g0.a)*(.66+.48*g1.a)*mix(vec3(1.),vec3(1.07,.98,.86),smoothstep(.45,.75,g1.r));
  vec3 dirt=mix(vec3(.140,.122,.098),vec3(.222,.200,.165),g1.r)*(.72+.36*g0.a);
  // Loose stones of 1 to 4 cm, some of 8, from slate to white, each beside its shadow; sharper lookups than the pixel asks for, as gravel glints from afar.
  // Swept into thin and thick drifts, grey where the stones are, brown where the fines show, with weeds where nobody walks.
  vec4 c0=groundLayer(8.,xz*1.13+.21,dx*.62,dy*.62),c1=groundLayer(8.,turn*xz*.53+.7,dxT*.32,dyT*.32);
  float drift=n2(xz*.9+7.)*.5+n2(xz*2.7)*.3+patches*.2,big=smoothstep(.70,.85,c1.a)*smoothstep(.55,.65,n2(xz*9.));
  float chip=clamp((mix(c0.r,c1.r,big)-.455)*1.9+.38,0.,1.),seat=mix(c0.a,c1.a,big);
  vec3 chips=mix(vec3(.060,.064,.062),vec3(.440,.430,.385),chip*chip*(1.5-.5*chip))*(.26+1.04*seat)*(.74+.52*drift);
  gravel=mix(chips,dirt*vec3(1.02,1.,.92)*(.55+.62*c0.r+.3*seat),smoothstep(.52,.30,drift)*.62+margin*.3);
  float sprung=smoothstep(.50,.66,n2(xz*1.35+3.)*.62+tones2.r*.38)*smoothstep(1.,.35,c0.a*.6+drift*.5);
  gravel=mix(gravel,grass*(.62+.5*c0.r),max(sprung*.8,smoothstep(.35,.95,margin+.5*(tones2.r-.5))*smoothstep(.75,.25,g0.a)*.75));
  // Grey broken stone above the south road, between the blocks of world/scree.js.
  gravel=mix(gravel,vec3(.092,.094,.096)*(.45+.75*g0.a),step(16.,xz.x)*step(xz.x,106.)*step(324.,xz.y)*step(xz.y,376.)*.9);
  // Pale sand along the wall of the church.
  gravel=mix(gravel,vec3(.405,.360,.292)*(.62+.42*g1.a)*(.80+.26*g0.a),yard*.8);
  // Dark gravel and stony earth of the yard before the pale chalet, « Montée de la Salette ».
  float quarry=smoothstep(-93.,-90.5,xz.x)*smoothstep(-70.,-71.5,xz.x)*smoothstep(-86.,-84.,xz.y)*smoothstep(-51.,-53.,xz.y);
  gravel=mix(gravel,mix(vec3(.052,.050,.047),vec3(.215,.210,.198),g0.r*g0.r)*(.42+.62*g0.a)*(.70+.45*g1.a)*(.74+.60*patches),quarry*.92);
  // Farm tracks: broken grey stone rolled into brown earth, darker and damp along the turf (nklP1u, 8OSBMf).
  trail=mix(stone*vec3(.72,.73,.70),dirt*vec3(.61,.67,.66),smoothstep(.15,.85,fines*.4+patches*.2+g1.r*.4)*.55)*(.72+.5*g0.r);
  // Beaten ochre earth of the yard between houses 65 and 57 of the Villard (DhfYwb).
  float beaten=smoothstep(-62.,-60.5,xz.x)*smoothstep(-43.,-44.5,xz.x)*smoothstep(222.,223.5,xz.y)*smoothstep(237.,235.5,xz.y);
  trail=mix(trail,mix(vec3(.150,.118,.081),vec3(.300,.243,.172),g1.r*.55+patches*.45)*(.58+.55*g0.a),beaten*(.92-.55*smoothstep(.35,.95,tones2.g*.5+g1.r*.5)));
  trail=mix(trail*(1.-.35*margin),roadSurface,margin*(.18+.35*wear));
  vec3 soil=mix(vec3(.098,.074,.050),vec3(.205,.158,.108),g1.r*.55+wear*.25+g0.r*.2)*(.50+.62*g0.a)*(.80+.34*patches);
  soil=mix(soil,mix(vec3(.082,.071,.056),vec3(.205,.190,.162),g0.r*g1.r)*(.45+.70*g0.a),quarry*.85);
  concrete*=.80+.40*groundLayer(7.,xz*.6,dx*.6,dy*.6).r;
  concrete*=(1.-.4*smoothstep(.3,.9,groundLayer(7.,xz*.12,dx*.12,dy*.12).g))*.86;
  vec3 grit=mix(stone*vec3(1.72,1.66,1.50),dirt*vec3(1.22,1.16,1.02),.30+.5*wear);
  asphalt=mix(asphalt,grit,rim*(.40+.60*g0.a));
  vec3 earth=mix(dirt*vec3(.74,.69,.55),stone*vec3(1.08,1.02,.88),g0.r*.6);
  // Seen from further than a leaf shows, their drifts still brown the edge.
  earth=mix(earth,vec3(.116,.088,.050)*(.40+1.1*g0.r),.70*smoothstep(.34,.66,n2(xz*.71)));
  // Broken up by the stones and by small drifts: never a soft smear along the lane.
  float strewn=smoothstep(.34,.64,lip*.80+(g0.a-.5)*.45+(n2(xz*5.3)-.5)*.55);
  asphalt=mix(asphalt,earth,strewn*.92);
  surface=mix(surface,earth,strewn*.88*(1.-roadCover));
  surface=surface*(1.-roadCover)+weights.x*asphalt+weights.y*trail+weights.z*gravel+weights.w*concrete+tilled*soil;
  vec2 bed=leafFall(xz);
  float fall=bed.x;
  vec4 leaves=deadLeaves(xz,max(margin,max(rim*.45,lip*1.5))*(1.-tilled),fall,dx,dy);
  leaves.rgb*=mix(vec3(1.),vec3(.62,.46,.9),bed.y*step(.01,fall));
  // Under the carpet, the damp earth of old leaves.
  surface=mix(surface,vec3(.098,.074,.046)*(.6+.8*g0.r),smoothstep(.25,.75,fall)*.6*step(.25,roadCover));
  surface=mix(surface,leaves.rgb,leaves.a*max(max(step(.25,roadCover),step(.01,fall)),lip)*(1.-tilled));
  stoneSlope=((g0.gb-.5)*.95+((g1.gb-.5)*.5)*turn)*(weights.y*.45+tilled*1.15)+((c0.gb-.5)*1.5+((c1.gb-.5)*.6)*turn)*weights.z;
#else
  surface=surface*(1.-roadCover)+(weights.x*asphalt+weights.y*trail*(1.+grains.r*.9)+
    weights.z*gravel*(1.+grains.b*1.42)+weights.w*concrete*(1.+grains.r*.40)+
    tilled*mix(vec3(.102,.083,.064),vec3(.196,.161,.124),patches*.5+wear*.5)*(1.+grains.b*1.2))*.74;
#endif
}
float grove=(1.-smoothstep(4.5,11.5,distance(xz,uRockXz)))*(1.-roadCover);
if(grove>0.){
  float grit=n2(xz*14.6)*.35+n2(xz*2.9)*.65;
  vec3 litter=mix(vec3(.040,.023,.013),vec3(.125,.070,.036),grit);
  vec3 ivy=mix(vec3(.036,.064,.028),vec3(.137,.203,.081),grit);
  float moss=smoothstep(.58,.78,fbm2(xz*2.1));
  surface=mix(surface,mix(litter,ivy,moss*.52),grove*.96);
}
// Blades and dead blades of the sward at full resolution; pebbles on rock.
float naturalGrain=mix(grains.g*.80,grains.b*.65,cliffs);
float fineDry=smoothstep(.04,.36,grains.a)*grassCover*(1.-cliffs)*(1.-forest)*detail*(1.-roadCover);
diffuseColor.rgb=surface*mix(vec3(1.),vec3(1.13,1.05,.90),fineDry*.5)*(1.+naturalGrain*detail*(1.-roadCover));
// Baked terrain sun visibility and valley occlusion (8 m texels), sampled per vertex.
vec2 tAlpineShade=vAlpineShade;
float tMicroRoad=roadCover;
float tMicroCliff=max(cliffs,alpine);
float tMicroDetail=detail;
float tMicroAO=1.;
#ifdef TERRAIN_ALBEDO_BAKE
// 3D grass bake (foliage/grass.js): the ground colour under the blades and where they grow.
float bladeCover=(1.-burnt*.55)*(1.-forest*.55)*(1.-cliffs)*(1.-roadCover)*(1.-alpine)*(1.-snow)*(1.-grove);
if(verges)bladeCover*=1.-roadWear.b*.69;
bladeCover*=1.-.80*lip;
gl_FragColor=vec4(diffuseColor.rgb,bladeCover);
return;
#endif
