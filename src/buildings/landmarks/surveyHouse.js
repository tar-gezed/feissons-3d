import { color, mix, noise, seedRandom } from "../../core/utils.js";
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
import { addVillardYard, guard, plankGarage } from "./villardYard.js";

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
  const timber=color(0xb8674c).multiplyScalar(1.4),wall=color(0xfaf6ee),steel=color(0xcad4d5);
  const ext0=4.90,ext1=10.50,extEave=12.50,extPeak=13.87,extU=9.42,wingU=8.60,wing0=5.96,wing1=9.50,ev=(ext0+ext1)*.5;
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
      const floorA=garageWall||garageSide?10.50:Math.min(sample(...L),5.37)-.09;
      const floorB=garageWall||garageSide?10.50:Math.min(sample(...R),5.37)-.09;
      const rear=i===6;
      const trim=garageWall?10.50:garageSide?10.66:rear?Math.min(floorA,floorB):11.035;
      if(trim>Math.max(floorA,floorB)+.03){
        facadePanel(e,"homePlaster",0,e.len,floorA,floorB,trim,trim,wall);
      }
      facadePanel(e,"homeTimber",0,e.len,Math.max(floorA,trim),Math.max(floorB,trim),roofA,roofB,timber);
    }
  }
  /** Carved board under the edge of the roof: `a` and `b` its upper corners, its lower edge in festoons. */
  function scallops(a,b,drop=.17){
    const len=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=Math.round(len/.27)*4,shade=color(0x74503c);
    const at=(t,low)=>position(mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)-low);
    for(let i=0;i<n;i++){
      const t0=i/n,t1=(i+1)/n,l0=drop+.05*Math.sin((i%4)*Math.PI/4),l1=drop+.05*Math.sin(((i%4)+1)*Math.PI/4);
      batches.homeTimber.quad(at(t0,l0),at(t1,l1),at(t1,0),at(t0,0),shade,[[t0*len*.4,0],[t1*len*.4,0],[t1*len*.4,.08],[t0*len*.4,.08]]);
    }
  }
  const roofNear=-1.57,roofFar=10.42;
  const roofLeft=-4.72,roofRight=7.50;
  const roofCoord=(u,v)=>position(u,v,height(u,v));
  const ru=(u,v)=>[u*.37,v*.39];
  for(const [u0,u1] of [[roofLeft,crown],[crown,roofRight]]){
    const a=roofCoord(u0,roofNear),b=roofCoord(u1,roofNear),c=roofCoord(u1,roofFar),d=roofCoord(u0,roofFar);
    topTri(batches.zinc,a,b,c,steel,[ru(u0,roofNear),ru(u1,roofNear),ru(u1,roofFar)]);
    topTri(batches.zinc,a,c,d,steel,[ru(u0,roofNear),ru(u1,roofFar),ru(u0,roofFar)]);
    {
      const under=(u,v)=>position(u,v,height(u,v)-.078);
      const p=under(u0,roofNear),q=under(u1,roofNear),r=under(u1,roofFar),t=under(u0,roofFar);
      const shade=color(0x9d7961);
      bottomTri(batches.homeTimber,p,q,r,shade,[ru(u0,roofNear),ru(u1,roofNear),ru(u1,roofFar)]);
      bottomTri(batches.homeTimber,p,r,t,shade,[ru(u0,roofNear),ru(u1,roofFar),ru(u0,roofFar)]);
    }
    for(const v of [roofNear,roofFar]){
      localBeam("zinc",[u0,v,height(u0,v)-.058],[u1,v,height(u1,v)-.058],.132,0xb8c0bc,false,.083);
      scallops([u0,v+(v<0?-.02:.02),height(u0,v)-.09],[u1,v+(v<0?-.02:.02),height(u1,v)-.09]);
    }
    const eave=u0<crown?u0:u1;
    scallops([eave+(eave<crown?.03:-.03),roofNear,height(eave,roofNear)-.1],[eave+(eave<crown?.03:-.03),roofFar,height(eave,roofFar)-.1],.13);
    for(let v=roofNear+.55;v<roofFar-.3;v+=.70){
      localBeam("zinc",[u0,v,height(u0,v)+.013],[u1,v,height(u1,v)+.013],.025,0xbfc5c3);
    }
  }
  for(const e of [roofLeft,roofRight]){
    const hp=height(e,roofNear)-.078,hq=height(e,roofFar)-.078;
    localBeam("zinc",[e,roofNear,hp],[e,roofFar,hq],.072,0x999e9b,true);
  }
  localBeam("zinc",[crown,roofNear,height(crown,roofNear)+.065],[crown,roofFar,height(crown,roofFar)+.065],.145,0xa6afae,true);
  for(const c of s.chimneys){
    const h=height(c.u,c.v),width=c.height>16.1?.67:.58;
    localBox("plaster",c.u,c.v,(h+c.height-.17)/2,width,.64,c.height-h-.17,0xebe7dc);
    localBox("stone",c.u,c.v,c.height-.22,width+.12,.74,.11,0x9f968a);
    localBox("plaster",c.u,c.v,c.height-.018,width+.19,.83,.095,0xdedad0);
  }
  // Seven purlins carry each gable overhang, propped by struts on the wall (DJI_0134).
  for(const [wallV,endV] of [[0,roofNear+.14],[back,roofFar-.14]])for(const off of [-4.62,-3.12,-1.6,0,1.6,3.12,4.62]){
    const u=crown+off,h=v=>height(u,v)-.21,foot=wallV+(endV<0?-.02:.02);
    localBeam("homeTimber",[u,foot,h(foot)],[u,endV,h(endV)],.17,0x6a4030,false,.22);
    localBeam("homeTimber",[u,foot,h(foot)-.62],[u,mix(foot,endV,.62),h(endV)-.13],.12,0x5e392b,false,.13);
  }
  // Garage extension roof with true main-roof V-valley seam, standing seams, soffit, fascia, gutters, and snow guards
  const uValley=(v,h)=>Math.min(wRight+1.45,crown+(ridge+along*v-h)/slopeRight);
  const uPeakV=uValley(ev,extPeak);
  for(const [v0,v1,h0,h1] of [[ext0,ev,extEave,extPeak],[ev,ext1,extPeak,extEave]]){
    const u0a=uValley(v0,h0),u1a=uValley(v1,h1);
    const a=position(u0a,v0,h0),b=position(extU,v0,h0),c=position(extU,v1,h1),d=position(u1a,v1,h1);
    topTri(batches.zinc,a,b,c,steel,[ru(v0,u0a),ru(v0,extU),ru(v1,extU)]);
    topTri(batches.zinc,a,c,d,steel,[ru(v0,u0a),ru(v1,extU),ru(v1,u1a)]);
    const under=(u,v,h)=>position(u,v,h-.078);
    const ua=under(wRight+1.45,v0,h0),ub=under(extU,v0,h0),uc=under(extU,v1,h1),ud=under(wRight+1.45,v1,h1);
    batches.homeTimber.quad(ub,ua,ud,uc,color(0x6a4636),[ru(v0,wRight+1.45),ru(v0,extU),ru(v1,extU),ru(v1,wRight+1.45)]);
    localBeam("zinc",[extU,v0,h0-.045],[extU,v1,h1-.045],.10,0xb8c0bc,false,.070);
    scallops([extU+.02,v0,h0-.09],[extU+.02,v1,h1-.09]);
    const isFirstPeak=v0===ev;
    const vPk=isFirstPeak?v0:v1,hPk=isFirstPeak?h0:h1,vEv=isFirstPeak?v1:v0,hEv=isFirstPeak?h1:h0;
    const uEaveV=uValley(vEv,hEv);
    for(let uu=uPeakV+.32;uu<extU-.22;uu+=.62){
      const tCut=Math.min(1,Math.max(0,(uu-uPeakV)/Math.max(.01,uEaveV-uPeakV)));
      const vCut=mix(vPk,vEv,tCut),hCut=mix(hPk,hEv,tCut);
      localBeam("zinc",[uu,vPk,hPk+.013],[uu,vCut,hCut+.013],.023,0xbfc5c3);
    }
  }
  localBeam("zinc",[uPeakV,ev,extPeak+.035],[extU,ev,extPeak+.035],.085,0xa6afae,true);
  for(const v of [ext0,ext1]){
    localBeam("zinc",[uValley(v,extEave)-.06,v,extEave-.072],[extU,v,extEave-.072],.065,0x999e9b,true);
    if(v===ext1){
      for(let i=1;i<=3;i++){
        const vh=mix(ev+.32,ext1-.32,i/4);
        const uBound=mix(uPeakV,uValley(ext1,extEave),(vh-ev)/(ext1-ev));
        const hLo=extensionRoof(vh-.055)+.028,hHi=extensionRoof(vh+.055)+.028;
        for(let uu=Math.ceil((uBound+.18)/.62)*.62;uu<extU-.28;uu+=.62){
          if(uu<uBound+.18)continue;
          localBeam("iron",[uu,vh-.055,hLo],[uu,vh+.055,hHi],.023,0x7e878a,false,.058);
        }
      }
    }
  }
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

  // East facade (facades[1], u = wRight, v = 0..5.45)
  const east=facades[1];
  if(east){
    glazed(east,1.30,8.95,10.02,1.14,2);
    for(const sgn of [-1,1])shutter(east,1.30+sgn*.93,9.48,.62,1.12,sgn);
    for(const sgn of [-1,1])shutter(east,1.70+sgn*.32,12.02,.62,1.12,sgn);
    glazed(east,4.66,10.62,11.44,.56,1);
    shutter(east,4.13,11.03,.46,.86,-1);
    // Entry door on the patio, between the window and the north corner (owner's review): plank door with
    // a small glazed panel, white lintel and a stone sill, standing on the patio slab (7.93 m).
    const du=4.45,dy=7.93;
    fixtureBox(east,"timber",du,dy+1.03,.06,.95,2.06,.1,0x7a5236);
    for(let k=1;k<6;k++)fixtureBox(east,"timber",du-.475+k*.158,dy+1.03,.115,.012,2.02,.012,0x5a3b24);
    fixtureBox(east,"glass",du,dy+1.62,.12,.42,.42,.02,0x404a50);
    fixtureBox(east,"paint",du,dy+2.13,.08,1.15,.12,.14,0xe6e2d6);
    fixtureBox(east,"stone",du,dy+.03,.18,1.15,.06,.3,0xbab3a6);
    fixtureBox(east,"iron",du+.33,dy+1.0,.13,.1,.03,.05,0x2a2a2a);
  }

  // Garage door on East-North-East gable extension (facades[3], u = wRight + 1.58, v = 5.45..9.05)
  const garage=facades[3];
  if(garage){
    const gw=garage.len*.51,gWidth=2.42,gBot=10.70,gTop=12.58;
    plankGarage(garage,gw-gWidth/2,gw+gWidth/2,gBot,gTop,20,0x946243,0x74492f);
    fixtureBox(garage,"iron",gw+.16,(gBot+gTop)/2-.10,.085,.04,.16,.03,0x232220);
    // Small decorative trophy plaque under gable peak
    fixtureBox(garage,"timber",gw,12.98,.09,.30,.24,.08,0x4a3122);
  }

  // Rear route-facing facade (facades[6], v = back = 9.24)
  const rear=facades[6];
  if(rear){
    const u=rear.len*.315,y=12.08;
    fixtureBox(rear,"homeTimber",u,y,.074,1.23,1.35,.11,0xc2986e);
    for(const d of [-1,1]){
      fixtureBox(rear,"timber",u+d*.282,y,.144,.55,1.19,.059,0xb4885e);
      for(let i=0;i<5;i++)fixtureBox(rear,"timber",u+d*.282-.211+i*.103,y,.181,.015,1.14,.019,0x876240);
      for(const h of [y-.36,y+.36])fixtureBox(rear,"iron",u+d*.282,h,.191,.47,.034,.022,0x3d3932);
    }
    fixtureBox(rear,"timber",u,y-.65,.193,1.29,.079,.21,0x997a58);
    fixtureBox(rear,"timber",rear.len*.5,13.02,.055,rear.len-.28,.094,.066,0x806048);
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
  // Zinc downpipes at the two north corners; the south-west corner has none (drone view DJI_0126).
  for(const [u,v,hi] of [[wLeft-.14,9.08,12.58],[wRight+.08,9.30,12.68]]){
    const lo=Math.min(hi-.5,sample(u,v)+.14);
    localBeam("zinc",[u,v,lo],[u,v,hi-.15],.061,0x9d9d96,true);
  }
  // Roof antenna on SW gable
  const mastU=wLeft-.30,mastV=-.34,mastY=12.28;
  localBeam("iron",[mastU,mastV,mastY-.34],[mastU,mastV,mastY+.55],.033,0xadaea6,true);
  for(let j=0;j<5;j++)localBeam("iron",[mastU-.78,mastV-.3,mastY-.04+j*.105],[mastU+.06,mastV-.3,mastY-.04+j*.105],.018,0xbcbeb4,true);
  // Clipped hedge curving from rear wall (u=-0.15, v=9.85) around NW corner and along D89B road
  const random=seedRandom(62281);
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
  const hedgeSegments=72,hedgetint=color(0x4c5a30);
  const hedgeSamples=[];
  for(let i=0;i<=hedgeSegments;i++){
    const [hu,hv,hw,htop]=hedgeAt(i/hedgeSegments);
    const [hu0,hv0]=hedgeAt(Math.max(0,(i-.5)/hedgeSegments));
    const [hu1,hv1]=hedgeAt(Math.min(1,(i+.5)/hedgeSegments));
    const du=hu1-hu0,dv=hv1-hv0,nl=Math.hypot(du,dv)||1;
    const nu=-dv/nl,nv=du/nl;
    const endRound=Math.sin(Math.min(1,Math.min(i/3,(hedgeSegments-i)/3))*Math.PI*.5);
    const w=hw*(.45+.55*endRound)+noise(hu*9.7)*.05;
    const g=sample(hu,hv);
    const topH=Math.max(g+1.25,htop)+Math.sin(hu*2.1)*.045+noise(hu*8.9)*.06;
    const botH=g-.18;
    hedgeSamples.push({hu,hv,nu,nv,w,botH,topH});
  }
  const hedgePt=(s,side,frac)=>{
    const taper=frac>.76?(1-.22*(frac-.76)/.24):1;
    const u=s.hu+s.nu*side*s.w*taper,v=s.hv+s.nv*side*s.w*taper;
    return position(u,v,mix(s.botH,s.topH,frac));
  };
  for(let i=0;i<hedgeSegments;i++){
    const A=hedgeSamples[i],B=hedgeSamples[i+1];
    for(const side of [-1,1]){
      for(const [bottom,high] of [[0,.38],[.38,.74],[.74,.94],[.94,1]]){
        if(side<0)batches.hedge.quad(hedgePt(A,side,bottom),hedgePt(B,side,bottom),hedgePt(B,side,high),hedgePt(A,side,high),hedgetint);
        else batches.hedge.quad(hedgePt(B,side,bottom),hedgePt(A,side,bottom),hedgePt(A,side,high),hedgePt(B,side,high),hedgetint);
      }
    }
    batches.hedge.quad(hedgePt(A,-1,1),hedgePt(B,-1,1),hedgePt(B,1,1),hedgePt(A,1,1),hedgetint);
    for(let j=0;j<15;j++){
      const s=random()<.5?A:B,side=j%2===0?-1:1,f=.18+.82*random();
      const [x,y,z]=hedgePt(s,side,f);
      const blade=.022+random()*.038;
      const stem=position(s.hu+s.nu*side*(s.w+.045),s.hv+s.nv*side*(s.w+.045),y+.014);
      const hue=hedgetint.clone().multiplyScalar(.74+random()*.62);
      if(!batches.leafCards)batches.hedgeLeaves.tri([x-ax*blade,y-.025,z-az*blade],stem,[x+ax*blade,y+.035,z+az*blade],hue,[[0,0],[.5,1],[1,0]]);
    }
  }
  for(const [idx,S] of [[0,hedgeSamples[0]],[1,hedgeSamples[hedgeSegments]]]){
    if(idx===0)batches.hedge.quad(hedgePt(S,1,0),hedgePt(S,-1,0),hedgePt(S,-1,1),hedgePt(S,1,1),hedgetint);
    else batches.hedge.quad(hedgePt(S,-1,0),hedgePt(S,1,0),hedgePt(S,1,1),hedgePt(S,-1,1),hedgetint);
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
  // Roof snow guards on main roof
  for(const [u0,u1] of [[roofLeft+.27,crown-.18],[crown+.18,roofRight-.26]]){
    for(let i=1;i<=5;i++)for(let v=roofNear+.42;v<roofFar-.42;v+=.66){
      const u=mix(u0,u1,i/6),h=height(u,v)+.030;
      localBeam("iron",[u-.051,v,h],[u+.051,v,h],.023,0x8c9699,false,.063);
    }
  }
}
