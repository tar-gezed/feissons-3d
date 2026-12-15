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
#ifdef USE_WIDE_PATCHES_TEX
float wide=texture2D(uWidePatches,xz*0.0005625).r;
float patches=texture2D(uWidePatches,xz*0.00666667).g;
#else
float wide=fbm2(xz*.018), patches=fbm2(xz*.16);
#endif
float detail=1.-smoothstep(80.,440.,distance(cameraPosition,vWorld));
vec3 grass=mix(vec3(.088,.158,.038),vec3(.178,.240,.070),smoothstep(.23,.77,wide*.65+patches*.35));
float grassCover=smoothstep(.24,.88,mask.g);
float toneEdge=smoothstep(0.,24.,edge(xz,uMeadowBox))*grassCover;
// DataTexture rows run north to south, the same direction as scene z.
vec2 fieldUV=(xz-uMeadowBox.xy)/(uMeadowBox.zw-uMeadowBox.xy);
vec2 fieldSize=uMeadowBox.zw-uMeadowBox.xy;
vec2 fieldTone=vec2(.5);
if(toneEdge>0.){
  fieldTone=mix(fieldTone,textureGrad(uMeadowTone,fieldUV,dx/fieldSize,dy/fieldSize).rg,toneEdge);
}
float meadowWet=smoothstep(.22,.77,wide*.59+patches*.41);
vec3 meadow=mix(vec3(.080,.164,.036),vec3(.160,.230,.060),meadowWet);
meadow=mix(meadow,vec3(.226,.226,.082),smoothstep(.38,.86,fieldTone.g)*.35);
meadow*=1.+(fieldTone.r-.5)*.45;
grass=mix(grass,meadow,grassCover*.96);
// Sward detail (groundGrains, 2.38 m tile): tussocks from the same blades sampled 9x coarser,
// then dead blades. Mipmapping fades both to the mean colour with distance.
vec4 sward=texture2D(uGroundDetail,xz*.047+vec2(patches,wide)*.61)-.5;
float deadBlades=smoothstep(.05,.45,sward.a*.7+(fieldTone.g-.5)*.4+(patches-.5)*.3);
grass=mix(grass,grass*vec3(1.30,1.06,1.05)+vec3(.012,.008,.004),deadBlades*.4);
grass*=1.+sward.g*.34;
// Seen from above, the thatch and soil between the blades show: the sward looks olive and paler
// (drone photos). At grazing angles only the blade sides do: deep green (Street View).
float topDown=smoothstep(.10,.80,abs(dot(normalize(vViewPosition),vertical)));
#ifdef TERRAIN_ALBEDO_BAKE
// The 3D grass bake (foliage/grass.js) wants the blades' colour, seen from the side.
topDown=0.;
#endif
grass=mix(grass,mix(vec3(dot(grass,vec3(.30,.59,.11))),grass,.5)*vec3(1.10,1.,.95)+vec3(.010,.008,.010),topDown*.75);
float forest=smoothstep(.12,.64,mask.r);
// Forest floor. The IGN forest polygons also take in clearings, edges and open larch woods, where
// the photos show grass between the trees (the canopy and its baked shadows darken the rest): a
// mossier, darker sward of the same green as the meadows, with patches of needle litter. Further
// away the trunks and crowns hide the floor between the trees: the woods darken to the deep green
// of the drone photos (terrainFar.glsl takes the far end).
float needles=smoothstep(.40,.90,patches)*.5;
float woodsAway=smoothstep(120.,900.,distance(cameraPosition,vWorld));
vec3 forestFloor=mix(grass*mix(vec3(.84,.90,.78),vec3(.50,.58,.44),woodsAway),vec3(.118,.104,.058),needles*(1.-woodsAway*.6));
vec3 surface=mix(grass,forestFloor,forest*.92);
float strata=sin(vWorld.y*.61+xz.x*.072+xz.y*.034+(wide-.5)*7.)*.5+.5;
vec3 rock=mix(vec3(.172,.161,.142),vec3(.319,.301,.266),patches*.54+strata*.28);
float villageBanks=1.-smoothstep(0.,300.,-edge(xz,uRoadVillageBox));
float rockThreshold=mix(.165,.34,villageBanks);
float cliffs=smoothstep(rockThreshold,rockThreshold+.345,slope+patches*.105)
  *(1.-forest*.61)*(1.-villageBanks*.46);
surface=mix(surface,rock,cliffs);
float alpine=smoothstep(1810.,2760.,altitude)*smoothstep(.27,.69,wide);
surface=mix(surface,rock,alpine*.83);
float snow=smoothstep(2550.,3060.,altitude)*(1.-smoothstep(.27,.62,slope))*smoothstep(.22,.72,wide);
surface=mix(surface,vec3(.71,.75,.75),snow*.78);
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
// The masks are 0.25-1 m per texel: threshold them into a crisp carriageway edge, frayed by the
// tussocks of the sward so the grass reaches unevenly over it. fwidth keeps distant edges smooth.
float rawCover=dot(weights,vec4(1.));
float edgeWidth=.10+fwidth(rawCover)*.9;
float crisp=smoothstep(.32-edgeWidth,.32+edgeWidth,rawCover+sward.g*.16);
weights*=crisp/max(rawCover,1e-4);
float roadCover=dot(weights,vec4(1.));
// Soft dusty edges track the footprint; there is no second road mesh to flicker against it.
float margin=4.*roadCover*(1.-roadCover);
vec3 roadWear=roadWearAt(xz,dx,dy);
// Road materials, worn verges and the aggregate bank only contribute where they have
// weight; elsewhere they are multiplied by exactly zero, so their noise and colours are
// skipped. The grain lookup stays unconditional to keep its implicit mip selection.
bool roads=roadCover>0.,verges=roadWear.b>0.;
bool screeArea=xz.x>89. && xz.x<119. && xz.y>360. && xz.y<416.;
float wear=0.;
if(roads||verges||screeArea)wear=n2(xz*1.15);
// One mipmapped sample gives each surface a different grain at the same metre scale.
vec4 grains=groundGrains(xz,wide,patches);
vec3 roadSurface=surface;
vec3 verge=roadVerge(wear,grains.b);
if(verges)surface=mix(surface,verge,roadWear.b*.69);
// Exposed aggregate behind the embedded retaining blocks at the village entrance.
// The fade keeps the uphill edge irregular and the paved road is composited over it.
if(screeArea){
  float northToe=106.2-.30*(382.2-xz.y)-.017*pow(max(0.,378.5-xz.y),2.);
  float southToe=110.2+.25*(xz.y-399.7);
  float northBank=smoothstep(361.,365.,xz.y)*(1.-smoothstep(379.,382.4,xz.y));
  float southBank=smoothstep(399.7,402.,xz.y)*(1.-smoothstep(412.5,415.5,xz.y));
  float bank=max(northBank,southBank);
  float toe=mix(southToe,northToe,northBank/(northBank+southBank+.0001));
  float inland=xz.x-toe;
  float scree=smoothstep(.20,.85,inland)*
    (1.-smoothstep(1.05,2.75+wear*.70,inland))*bank;
  vec3 mineral=mix(vec3(.245,.232,.202),vec3(.360,.348,.308),wear);
  surface=mix(surface,mineral*(1.+grains.b*1.6),scree*.91);
}
if(roads){
  vec3 asphalt=asphaltColor(patches,wear,grains,roadWear,margin,verge);
  vec3 trail=mix(vec3(.205,.168,.118),vec3(.330,.290,.222),patches*.65+wear*.35);
  trail=mix(trail,roadSurface,margin*(.18+.35*wear));
  vec3 gravel=mix(vec3(.262,.246,.210),vec3(.400,.380,.330),patches*.65+wear*.35);
  vec3 concrete=mix(vec3(.244,.242,.221),vec3(.333,.324,.296),patches*.65+wear*.35);
  surface=surface*(1.-roadCover)+weights.x*asphalt+weights.y*trail*(1.+grains.r*.9)+
    weights.z*gravel*(1.+grains.b*1.42)+weights.w*concrete*(1.+grains.r*.40);
}
float grove=(1.-smoothstep(4.5,11.5,distance(xz,uRockXz)))*(1.-roadCover);
if(grove>0.){
  float grit=n2(xz*14.6)*.35+n2(xz*2.9)*.65;
  vec3 litter=mix(vec3(.080,.047,.022),vec3(.244,.147,.071),grit);
  vec3 ivy=mix(vec3(.036,.064,.028),vec3(.137,.203,.081),grit);
  float moss=smoothstep(.58,.78,fbm2(xz*2.1));
  surface=mix(surface,mix(litter,ivy,moss*.52),grove*.96);
}
// Blades and dead blades of the sward at full resolution; pebbles on rock.
float naturalGrain=mix(grains.g*.80,grains.b*.65,cliffs);
float fineDry=smoothstep(.04,.36,grains.a)*grassCover*(1.-cliffs)*(1.-forest)*detail*(1.-roadCover);
diffuseColor.rgb=surface*mix(vec3(1.),vec3(1.24,1.05,.94),fineDry*.5)*(1.+naturalGrain*detail*(1.-roadCover));
// Baked terrain sun visibility and valley occlusion (8 m texels), sampled per vertex.
vec2 tAlpineShade=vAlpineShade;
float tMicroRoad=roadCover;
float tMicroCliff=max(cliffs,alpine);
float tMicroDetail=detail;
float tMicroAO=1.;
#ifdef TERRAIN_ALBEDO_BAKE
// 3D grass bake (foliage/grass.js): the ground colour under the blades and where they grow.
float bladeCover=(1.-forest*.55)*(1.-cliffs)*(1.-roadCover)*(1.-alpine)*(1.-snow)*(1.-grove);
if(verges)bladeCover*=1.-roadWear.b*.69;
gl_FragColor=vec4(diffuseColor.rgb,bladeCover);
return;
#endif
