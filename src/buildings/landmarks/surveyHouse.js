import { clamp, color, mix, noise } from "../../core/utils.js";
import {
  ball,
  beam,
  bottomTri,
  box,
  facadePanel,
  fixtureBox,
  segment,
  topTri,
} from "../primitives.js";
import { bindBuildings, getBuildingContext } from "../context.js";
import { highlightedHouseId } from "./ids.js";
import { addBareBoulders } from "./bareBoulders.js";
import { addHirondelles } from "./hirondelles.js";
import { concreteChimney, downpipe, eavesGutter, ribbedSlope, ridgeCover, roadSidePavers } from "./villardRoof.js";
import { addVillardEntrance } from "./villardEntrance.js";
import { guard } from "./villardFrame.js";
import { addVillardYard, plankGarage } from "./villardYard.js";

export { highlightedHouseId };

export function addSurveyHouse(ctx = null) {
  const { geo, batches, ground } = ctx ? bindBuildings(ctx) : getBuildingContext();
  const s=geo.targetHouse;
  const [ox,oz]=s.origin,[ax,az]=s.across,[bx,bz]=s.back;
  const [ridge,crown,slopeLeft,slopeRight,along]=s.plane;
  const position=(u,v,h)=>[ox+ax*u+bx*v,h,oz+az*u+bz*v];
  const sample=(u,v)=>{const p=position(u,v,0);return ground(p[0],p[2]);};
  const houseYaw=-Math.atan2(az,ax);
  const localBox=(mat,u,v,h,w,d,hh,shade,extraYaw=0)=>{
    const [x,y,z]=position(u,v,h);box(mat,x,y,z,w,hh,d,houseYaw+extraYaw,shade);
  };
  const localBeam=(mat,a,b,r,shade,round=false,depth=r)=>beam(mat,position(...a),position(...b),r,shade,round,depth);
  const height=(u,v)=>ridge-slopeLeft*Math.max(0,crown-u)-slopeRight*Math.max(0,u-crown)+along*v;
  const wLeft=crown-4.9,wRight=crown+4.9,front=0,back=9.24;
  const timber=color(0xc87c48).multiplyScalar(2.15),timberNorth=color(0xc08c4a).multiplyScalar(2.3),wall=color(0xfaf6ee),STEEL=0x8c8c77,steel=color(STEEL),RAFTER=color(0xd8864f).multiplyScalar(1.8);
  const ext0=4.90,ext1=10.50,extEave=12.50,extPeak=13.87,extU=9.42,wingU=8.28,wing0=5.96,wing1=9.50,ev=(ext0+ext1)*.5;
  const extensionRoof=v=>extPeak-(extPeak-extEave)*Math.abs(v-ev)/((ext1-ext0)*.5);
  const wallRoof=(u,v)=>u>=wRight&&v>=wing0&&v<=wing1?extensionRoof(v):height(u,v);
  const body=[[wLeft,front],[wRight,front],[wRight,wing0],[wingU,wing0],[wingU,wing1],[wRight,wing1],[wRight,back],[wLeft,back]];
  function edge(a,b){
    const P=position(a[0],a[1],0),Q=position(b[0],b[1],0);
    return segment([P[0],P[2],0],[Q[0],Q[2],0],-1);
  }
  const facades=[];
  for(let i=0;i<body.length;i++){
    const a=body[i],b=body[(i+1)%body.length],e=edge(a,b);
    facades.push(e);
    const centerSplit=(a[0]-crown)*(b[0]-crown)<0;
    const wingSplit=a[0]===b[0]&&a[0]>wRight&&(a[1]-ev)*(b[1]-ev)<0;
    const mid=centerSplit?[crown,a[1]]:wingSplit?[a[0],ev]:null;
    const pieces=mid?[[a,mid],[mid,b]]:[[a,b]];
    for(const [L,R] of pieces){
      const e=edge(L,R);
      const mainEave=L[0]===wRight&&R[0]===wRight;
      const sampleRoof=mainEave?height:wallRoof;
      const roofA=sampleRoof(...L)-.102,roofB=sampleRoof(...R)-.102;
      const garageWall=i>=3&&i<=5;
      const garageSide=i===2;
      const floorA=garageSide?7.6:garageWall?10.50:Math.min(sample(...L),5.37)-.09;
      const floorB=garageSide?7.6:garageWall?10.50:Math.min(sample(...R),5.37)-.09;
      const rear=i===6;
      const trim=garageWall?10.50:garageSide?11.06:rear?Math.min(floorA,floorB):11.06;
      if(trim>Math.max(floorA,floorB)+.03){
        facadePanel(e,"homePlaster",0,e.len,floorA,floorB,trim,trim,wall);
      }
      facadePanel(e,"homeTimber",0,e.len,Math.max(floorA,trim),Math.max(floorB,trim),roofA,roofB,rear?timberNorth:timber);
    }
  }
  /** Carved board under the edge of the roof: `a` and `b` its upper corners, its lower edge in festoons. */
  function scallops(a,b,drop=.17,tone=0x8d6e55){
    const len=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=Math.round(len/.27)*4,shade=color(tone);
    const at=(t,low)=>position(mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)-low);
    for(let i=0;i<n;i++){
      const t0=i/n,t1=(i+1)/n,l0=drop+.05*Math.sin((i%4)*Math.PI/4),l1=drop+.05*Math.sin(((i%4)+1)*Math.PI/4);
      batches.freshTimber.quad(at(t0,l0),at(t1,l1),at(t1,0),at(t0,0),shade,[[t0*len*.4,0],[t1*len*.4,0],[t1*len*.4,.08],[t0*len*.4,.08]]);
    }
  }
  const roofNear=-1.57,roofFar=10.42;
  const roofLeft=-4.72,roofRight=7.50;
  /** Lengths of an eave left free by the roof of the garage, which buries the rest. */
  const eaveRuns=(e)=>{
    if(e<crown)return [[roofNear,roofFar]];
    let v0=ext0,v1=roofFar;
    while(v0<ev&&extensionRoof(v0)<height(e,v0)-.05)v0+=.02;
    while(v1>ev&&extensionRoof(v1)<height(e,v1)-.05)v1-=.02;
    return [[roofNear,v0],[v1,roofFar]].filter(([a,b])=>b-a>.1);
  };
  const roofCoord=(u,v)=>position(u,v,height(u,v));
  const ru=(u,v)=>[u*.37,v*.39];
  for(const [u0,u1] of [[roofLeft,crown],[crown,roofRight]]){
    const a=roofCoord(u0,roofNear),b=roofCoord(u1,roofNear),c=roofCoord(u1,roofFar),d=roofCoord(u0,roofFar);
    topTri(batches.zinc,a,b,c,steel,[ru(u0,roofNear),ru(u1,roofNear),ru(u1,roofFar)]);
    topTri(batches.zinc,a,c,d,steel,[ru(u0,roofNear),ru(u1,roofFar),ru(u0,roofFar)]);
    {
      const under=(u,v)=>position(u,v,height(u,v)-.078);
      const p=under(u0,roofNear),q=under(u1,roofNear),r=under(u1,roofFar),t=under(u0,roofFar);
      const shade=color(0xc09372);
      bottomTri(batches.homeTimber,p,q,r,shade,[ru(u0,roofNear),ru(u1,roofNear),ru(u1,roofFar)]);
      bottomTri(batches.homeTimber,p,r,t,shade,[ru(u0,roofNear),ru(u1,roofFar),ru(u0,roofFar)]);
    }
    for(const v of [roofNear,roofFar]){
      localBeam("zinc",[u0,v,height(u0,v)-.058],[u1,v,height(u1,v)-.058],.132,0xb8c0bc,false,.083);
      scallops([u0,v+(v<0?-.02:.02),height(u0,v)-.09],[u1,v+(v<0?-.02:.02),height(u1,v)-.09],.17,v<0?0x7d5138:color(0xb3a488).multiplyScalar(1.8));
    }
    // Eave: festooned board, half-round gutter in front of it, rafters under the soffit.
    const eave=u0<crown?u0:u1,out=eave<crown?-1:1,wallU=eave<crown?wLeft:wRight;
    for(const [v0,v1] of eaveRuns(eave)){
      scallops([eave-out*.03,v0,height(eave,v0)-.08],[eave-out*.03,v1,height(eave,v1)-.08],.12,0x7d5138);
      eavesGutter([eave+out*.005,v0,height(eave,v0)-.035],[eave+out*.005,v1,height(eave,v1)-.035],[out,0]);
      const n=Math.max(1,Math.round((v1-v0)/.8));
      for(let i=0;i<n;i++){
        const v=mix(v0,v1,(i+.5)/n),h=u=>height(u,v)-.135;
        localBeam("homeTimber",[wallU-out*.02,v,h(wallU)],[eave-out*.05,v,h(eave-out*.05)],.085,RAFTER,false,.11);
      }
    }
  }
  // The garage roof covers the main one inside their valleys.
  const underWing=(u,v)=>v>ext0&&v<ext1&&u>crown&&extensionRoof(v)>height(u,v)-.02;
  ribbedSlope([roofLeft,crown-.05,roofNear,roofFar],[-slopeLeft,-along],height,()=>true,STEEL);
  ribbedSlope([crown+.05,roofRight,roofNear,roofFar],[slopeRight,-along],height,(u,v)=>!underWing(u,v),STEEL);
  for(const [v0,v1,way] of [[ext0,ev-.04,-1],[ev+.04,ext1,1]])ribbedSlope([wRight-3,extU,v0,v1],[0,way],(u,v)=>extensionRoof(v),(u,v)=>extensionRoof(v)>height(u,v)+.02,STEEL,.9);
  ridgeCover([crown,roofNear],[crown,roofFar],[1,0],height,.25,0x949da0);
  ridgeCover([crown+(ridge+along*ev-extPeak)/slopeRight,ev],[extU,ev],[0,1],(u,v)=>extensionRoof(v),.2,0x879093);
  for(const c of s.chimneys)concreteChimney(c.u,c.v,height(c.u,c.v)-.25,c.height,c.height>16.1?.66:.58,.62);
  // Seven purlins carry each gable overhang, propped by struts on the wall (DJI_0134).
  for(const [wallV,endV] of [[0,roofNear+.14],[back,roofFar-.14]])for(const off of [-4.62,-3.12,-1.6,0,1.6,3.12,4.62]){
    const u=crown+off,h=v=>height(u,v)-.21,foot=wallV+(endV<0?-.02:.02);
    localBeam("homeTimber",[u,foot,h(foot)],[u,endV,h(endV)],.17,0xa06a48,false,.22);
    localBeam("homeTimber",[u,foot,h(foot)-.62],[u,mix(foot,endV,.62),h(endV)-.13],.12,0x946043,false,.13);
  }
  // Garage extension roof with true main-roof V-valley seam, standing seams, soffit, fascia, gutters, and snow guards
  const uValley=(v,h)=>Math.min(wRight+1.45,crown+(ridge+along*v-h)/slopeRight);
  for(const [v0,v1,h0,h1] of [[ext0,ev,extEave,extPeak],[ev,ext1,extPeak,extEave]]){
    const u0a=uValley(v0,h0),u1a=uValley(v1,h1);
    const a=position(u0a,v0,h0),b=position(extU,v0,h0),c=position(extU,v1,h1),d=position(u1a,v1,h1);
    topTri(batches.zinc,a,b,c,steel,[ru(v0,u0a),ru(v0,extU),ru(v1,extU)]);
    topTri(batches.zinc,a,c,d,steel,[ru(v0,u0a),ru(v1,extU),ru(v1,u1a)]);
    const under=(u,v,h)=>position(u,v,h-.078);
    const ua=under(u0a,v0,h0),ub=under(extU,v0,h0),uc=under(extU,v1,h1),ud=under(u1a,v1,h1);
    batches.homeTimber.quad(ub,ua,ud,uc,color(0xb08562),[ru(v0,u0a),ru(v0,extU),ru(v1,extU),ru(v1,u1a)]);
    localBeam("zinc",[extU,v0,h0-.045],[extU,v1,h1-.045],.10,0xb8c0bc,false,.070);
    scallops([extU+.02,v0,h0-.09],[extU+.02,v1,h1-.09]);
  }
  for(const [v,out,wallV] of [[ext0,-1,wing0],[ext1,1,wing1]]){
    const from=uValley(v,extEave);
    eavesGutter([from-.02,v+out*.005,extEave-.035],[extU,v+out*.005,extEave-.035],[0,out]);
    scallops([from,v-out*.03,extEave-.08],[extU,v-out*.03,extEave-.08],.12,0x7d5138);
    for(let i=0;i<4;i++){
      const u=mix(from+.2,extU-.3,i/3),h=q=>extensionRoof(q)-.135;
      localBeam("homeTimber",[u,wallV,h(wallV)],[u,v-out*.05,h(v-out*.05)],.085,RAFTER,false,.11);
    }
  }
  // Three purlins and their struts under the gable of the garage.
  for(const v of [wing0+.12,ev,wing1-.12]){
    const h=extensionRoof(v)-.2;
    localBeam("homeTimber",[wingU-.02,v,h],[extU-.12,v,h],.16,RAFTER,false,.2);
    localBeam("homeTimber",[wingU+.02,v,h-.62],[mix(wingU,extU,.62),v,h-.1],.11,RAFTER,false,.12);
  }
  // Swan neck from the back gutter of the garage to its wall (tCNFEQ, wOhI7n).
  downpipe([[6.95,ext1,extEave-.1],[6.95,ext1-.02,extEave-.26],[6.95,9.6,11.82],[6.95,9.6,11.7]]);
  const f=facades[0],fval=u=>u-wLeft;
  // Drone photo DJI_0134: varnished orange frames, shutters stained like the cladding.
  const woodFrame=0xd08a54,shutterWood=0x8a5038;
  function glazed(e,center,h0,h1,width,pairs=1){
    const y=(h0+h1)/2,ht=h1-h0;
    fixtureBox(e,"timber",center,y,.044,width+.135,ht+.12,.135,woodFrame);
    fixtureBox(e,"homeGlass",center,y,.125,width,ht,.028,h0>10.55?0xa7b9c7:0x3a4045);
    for(const t of [-.5,.5])fixtureBox(e,"timber",center+width*t,y,.153,.053,ht,.054,0xc8a377);
    for(let j=1;j<pairs;j++)fixtureBox(e,"timber",center-width/2+width*j/pairs,y,.15,.054,ht,.061,woodFrame);
  }
  function shutter(e,center,y,ww,hh,side){
    fixtureBox(e,"timber",center,y,.15,ww,hh,.108,0x9c6248);
    for(const q of [-.26,-.08,.11,.29])fixtureBox(e,"timber",center+ww*q,y,.21,.019,hh*.97,.019,0x846047);
    for(const t of [-.36,.34])fixtureBox(e,"timber",center,y+t*hh,.191,ww,.081,.065,shutterWood);
    beam("timber",e.at(center-ww*.43,y-hh*side*.38,.193),e.at(center+ww*.43,y+hh*side*.38,.193),.069,shutterWood,false,.049);
    for(const t of [-.37,.35])fixtureBox(e,"iron",center+side*ww*.34,y+t*hh,.23,.101,.024,.026,0x57534b);
  }
  const bounds=s.frontFeatureBounds;
  for(const [name,mode,open] of [["upperLeft",1,[1]],["upperCenter",2,[-1,1]],["upperRight",1,[-1]]]){
    const [[u0,h1],[u1]]=bounds[name];
    const w=u1-u0,center=(u1+u0)*.5;
    glazed(f,fval(center),10.70,h1,w,mode);
    for(const side of open)shutter(f,fval(center+side*(w*.5+.39)),(h1+10.72)*.5,.69,h1-10.72,side);
  }
  for(const [name,panels] of [["attic",1],["terraceDoor",2],["terraceWindow",2]]){
    const [[u0,h1],[u1,h0]]=bounds[name];
    const center=(u0+u1)/2,w=u1-u0;
    glazed(f,fval(center),h0,h1,w,panels);
    if(name==="terraceWindow")for(const side of [-1,1])shutter(f,fval(center+side*(w*.5+.38)),(h1+h0)/2,.70,h1-h0+.10,side);
    if(name==="terraceDoor")fixtureBox(f,"paint",fval(center),h1+.104,.20,w+.17,.13,.16,0xd8d4bf);
  }
  addBareBoulders(f,batches);
  // Wooden bench/chest below the terrace window on the South facade
  localBox("timber",3.82,-.24,8.16,1.52,.44,.52,0x765038);
  for(const [u,width] of [[-.83,1.20],[4.22,1.02]])glazed(f,fval(u),5.53,7.68,width,2);

  // West-South-West terrace facade (side = facades.at(-1), u = wLeft, w=0 at v=back -> w=9.24 at v=front)
  const side=facades.at(-1);
  // Left lower window with open wooden shutters (w = 2.65 -> v = 6.59)
  glazed(side,2.54,8.86,9.95,1.24,2);
  fixtureBox(side,"stone",2.54,8.80,.11,1.36,.07,.22,0xb5ada0);
  for(const sgn of [-1,1])shutter(side,2.54+sgn*1.02,9.42,.70,1.12,sgn);
  // Right large sliding bay window (baie vitrée, w = 5.72 -> v = 3.52) with wooden hood (lambrequin) & lantern
  glazed(side,5.86,7.95,9.95,2.24,2);
  fixtureBox(side,"paint",5.86,9.99,.10,2.30,.07,.10,0xd8d4bf);
  fixtureBox(side,"timber",5.86,10.18,.17,2.52,.28,.24,0x5d3b28);
  for(let k=0;k<10;k++){
    fixtureBox(side,"timber",4.735+k*.25,10.15,.315,.225,.34,.04,k%2?0x7c4f35:0x6d4430);
  }
  // Wrought lantern on its bracket.
  beam("iron",side.at(4.62,10.12,.02),side.at(4.42,10.16,.26),.012,0x1d1f20,true);
  fixtureBox(side,"iron",4.42,9.90,.26,.10,.20,.10,0x24292b);
  fixtureBox(side,"iron",4.42,10.03,.26,.17,.05,.17,0x1d1f20);
  // Upper timber cladding windows (2 windows with open shutters)
  for(const wu of [2.57,7.24]){
    glazed(side,wu,11.62,12.62,wu<5?1.20:1.02,2);
    for(const sgn of [-1,1])shutter(side,wu+sgn*(wu<5?1.0:.89),12.12,wu<5?.70:.64,1.06,sgn);
  }
  addHirondelles(side,5.05,11.60,1.46);

  addVillardEntrance(facades[1],facades[2]);

  // Garage door on East-North-East gable extension (facades[3], u = wRight + 1.58, v = 5.45..9.05)
  const garage=facades[3];
  if(garage){
    const gw=garage.len*.51,gWidth=2.42,gBot=10.70,gTop=12.86;
    plankGarage(garage,gw-gWidth/2,gw+gWidth/2,gBot,gTop,26,color(0xa06f4c).multiplyScalar(1.4),color(0xa06a48).multiplyScalar(1.3));
    fixtureBox(garage,"iron",gw+.16,(gBot+gTop)/2-.10,.085,.04,.16,.03,0x232220);
    // Small decorative trophy plaque under gable peak
    fixtureBox(garage,"timber",gw,13.2,.09,.30,.24,.08,0x4a3122);
  }

  // Rear route-facing facade (facades[6], v = back = 9.24)
  const rear=facades[6];
  if(rear){
    const u=rear.len*.315,y=12.08;
    fixtureBox(rear,"homeTimber",u,y,.074,1.23,1.35,.11,color(0xc2986e).multiplyScalar(1.7));
    for(const d of [-1,1]){
      fixtureBox(rear,"timber",u+d*.282,y,.144,.55,1.19,.059,color(0xc0905a).multiplyScalar(1.9));
      for(let i=0;i<5;i++)fixtureBox(rear,"timber",u+d*.282-.211+i*.103,y,.181,.015,1.14,.019,0x876240);
      for(const h of [y-.36,y+.36])fixtureBox(rear,"iron",u+d*.282,h,.191,.47,.034,.022,0x3d3932);
    }
    fixtureBox(rear,"timber",u,y-.65,.193,1.29,.079,.21,0x997a58);
    fixtureBox(rear,"timber",rear.len*.71,12.92,.055,rear.len*.56,.12,.066,0x806048);
    // Attic vent & ridge pipe near peak (u = rear.len * 0.50)
    fixtureBox(rear,"timber",rear.len*.50,14.20,.08,.24,.24,.06,0xba8b5e);
    fixtureBox(rear,"iron",rear.len*.50,14.20,.115,.14,.14,.02,0x433b33);
    // Wooden mailbox near NE corner
    const mail=rear.len*.155,y0=11.35;
    fixtureBox(rear,"timber",mail,y0,.13,.39,.24,.17,0x87644a);
    fixtureBox(rear,"iron",mail,y0+.042,.229,.22,.028,.025,0x555344);
    beam("zinc",rear.at(mail-.24,y0+.112,.23),rear.at(mail,y0+.229,.23),.049,0xa4a7a0);
    beam("zinc",rear.at(mail,y0+.229,.23),rear.at(mail+.24,y0+.112,.23),.049,0xa4a7a0);
  }
  if(rear)roadSidePavers(rear);
  // Upper balcony, its planks screwed outside the posts (DJI_0134, DJI_0126)
  const deckLeft=-2.15,deckRight=4.86,deck=10.67;
  localBox("homeTimber",(deckLeft+deckRight)/2,-.45,deck-.05,deckRight-deckLeft,.92,.10,0x6f4433);
  guard([deckLeft,-.85],[deckRight,-.85],deck,1,{shade:0x7a4c33,posts:6});
  guard([deckLeft,-.85],[deckLeft,-.10],deck,-1,{shade:0x7a4c33,posts:1});
  guard([deckRight,-.85],[deckRight,-.10],deck,1,{shade:0x7a4c33,posts:1});
  for(let i=0;i<6;i++){
    const u=mix(deckLeft+.12,deckRight-.12,i/5);
    localBeam("timber",[u,.05,deck-.18],[u,-.94,deck-.18],.13,0x5c3d2b,false,.16);
  }
  addVillardYard(f,facades.at(-1));
  // Zinc downpipe at the north-west corner; the south-west corner has none (drone view DJI_0126).
  for(const [u,v,hi] of [[wLeft-.14,9.08,12.58]]){
    const lo=Math.min(hi-.5,sample(u,v)+.14);
    localBeam("zinc",[u,v,lo],[u,v,hi-.15],.061,0x9d9d96,true);
  }
  // Roof antenna on SW gable
  const mastU=wLeft-.30,mastV=-.34,mastY=12.28;
  localBeam("iron",[mastU,mastV,mastY-.34],[mastU,mastV,mastY+.55],.033,0xadaea6,true);
  for(let j=0;j<5;j++)localBeam("iron",[mastU-.78,mastV-.3,mastY-.04+j*.105],[mastU+.06,mastV-.3,mastY-.04+j*.105],.018,0xbcbeb4,true);
  // Clipped hedge curving from rear wall (u=-0.15, v=9.85) around NW corner and along D89B road
  const hedgeNodes=[
    [-0.95, 11.30, 0.70, 12.80],
    [-2.60, 11.75, 0.90, 12.80],
    [-5.40, 12.00, 0.98, 12.62],
    [-8.60, 12.02, 1.02, 12.38],
    [-11.80, 11.80, 1.00, 12.14],
    [-14.40, 11.25, 0.96, 11.94],
    [-16.90, 10.30, 0.90, 11.72],
    [-18.60, 9.30, 0.70, 11.55]
  ];
  const hedgeAt=(t)=>{
    const pos=t*(hedgeNodes.length-1),idx=Math.min(hedgeNodes.length-2,Math.floor(pos)),f=pos-idx;
    const p0=hedgeNodes[Math.max(0,idx-1)],p1=hedgeNodes[idx],p2=hedgeNodes[idx+1],p3=hedgeNodes[Math.min(hedgeNodes.length-1,idx+2)];
    const cr=(a,b,c,d)=>.5*((2*b)+(-a+c)*f+(2*a-5*b+4*c-d)*f*f+(-a+3*b-3*c+d)*f*f*f);
    return [cr(p0[0],p1[0],p2[0],p3[0]),cr(p0[1],p1[1],p2[1],p3[1]),mix(p1[2],p2[2],f),mix(p1[3],p2[3],f)];
  };
  const hedgeSegments=72,hedgeGreen=color(0x414f2c),hedgeCopper=color(0x6e6831);
  // Hornbeam in October: green by the house, at the foot and inside, copper at the top and along the road (PcHbzs, Upavv7).
  const hedgetint=(i,low,side)=>{
    const road=clamp((i-6)/22,0,1),drift=.5+.25*Math.sin(i*.61+side*2.1+low*3.1)+.25*Math.sin(i*.23-low*5.3+side);
    return hedgeGreen.clone().lerp(hedgeCopper,clamp(.36*road+.36*low+.45*drift*drift,0,1));
  };
  const hedgeSamples=[];
  for(let i=0;i<=hedgeSegments;i++){
    const [hu,hv,hw,htop]=hedgeAt(i/hedgeSegments);
    const [hu0,hv0]=hedgeAt(Math.max(0,(i-.5)/hedgeSegments));
    const [hu1,hv1]=hedgeAt(Math.min(1,(i+.5)/hedgeSegments));
    const du=hu1-hu0,dv=hv1-hv0,nl=Math.hypot(du,dv)||1;
    const nu=-dv/nl,nv=du/nl;
    const endRound=Math.sin(Math.min(1,Math.min(i/5,(hedgeSegments-i)/5))*Math.PI*.5);
    const w=hw*(.45+.55*endRound)+noise(hu*9.7)*.02;
    const g=sample(hu,hv);
    const topH=Math.max(g+1.25,htop)-.95*(1-endRound)+Math.sin(hu*2.1)*.045+noise(hu*8.9)*.018;
    const botH=g-.18;
    hedgeSamples.push({hu,hv,nu,nv,w,botH,topH});
  }
  const hedgePt=(s,side,frac)=>{
    const taper=frac>.7?1-.55*((frac-.7)/.3)**2:1;
    const u=s.hu+s.nu*side*s.w*taper,v=s.hv+s.nv*side*s.w*taper;
    return position(u,v,mix(s.botH,s.topH,frac));
  };
  for(let i=0;i<hedgeSegments;i++){
    const A=hedgeSamples[i],B=hedgeSamples[i+1];
    for(const side of [-1,1]){
      for(const [bottom,high] of [[0,.38],[.38,.7],[.7,.86],[.86,.95],[.95,1]]){
        // The tint runs from corner to corner: no band where the leaves are only painted (light profiles).
        const [[S,s],[E,t]]=side<0?[[A,i],[B,i+1]]:[[B,i+1],[A,i]];
        batches.hedge.blend([hedgePt(S,side,bottom),hedgePt(E,side,bottom),hedgePt(E,side,high),hedgePt(S,side,high)],
          [hedgetint(s,bottom,side),hedgetint(t,bottom,side),hedgetint(t,high,side),hedgetint(s,high,side)],[[0,0],[1,0],[1,1],[0,1]]);
      }
    }
    batches.hedge.blend([hedgePt(A,-1,1),hedgePt(B,-1,1),hedgePt(B,1,1),hedgePt(A,1,1)],
      [hedgetint(i,1,-1),hedgetint(i+1,1,-1),hedgetint(i+1,1,1),hedgetint(i,1,1)],[[0,0],[1,0],[1,1],[0,1]]);
  }
  for(const [idx,S] of [[0,hedgeSamples[0]],[1,hedgeSamples[hedgeSegments]]]){
    if(idx===0)batches.hedge.quad(hedgePt(S,1,0),hedgePt(S,-1,0),hedgePt(S,-1,1),hedgePt(S,1,1),hedgetint(0,.6,0));
    else batches.hedge.quad(hedgePt(S,-1,0),hedgePt(S,1,0),hedgePt(S,1,1),hedgePt(S,-1,1),hedgetint(hedgeSegments,.6,0));
  }
  // Dark fir against the hedge, by the corner of the house
  const [sx,sy,sz]=position(-2.55,10.55,11.3);
  ball("hedge",sx,sy,sz,.52,.65,.52,0,0x3d4d2a);
  // Translucent sheet near the north-west corner of the roof (2020 drone view).
  {
    const p=(u,v)=>position(u,v,height(u,v)+.028);
    const q=[p(-4.45,9.25),p(-3.20,9.25),p(-3.20,10.15),p(-4.45,10.15)];
    const col=color(0xb7d0e2);
    topTri(batches.paintThin,q[0],q[1],q[2],col,[[0,0],[1,0],[1,1]]);
    topTri(batches.paintThin,q[0],q[2],q[3],col,[[0,0],[1,1],[0,1]]);
  }
}
