import { clamp, color, mix, noise, seedRandom } from "../../core/utils.js";
import {
  ball,
  beam,
  bottomTri,
  box,
  facadePanel,
  fixtureBox,
  groundPolygon,
  profile,
  segment,
  sign,
  topTri,
} from "../primitives.js";
import { bindBuildings, getBuildingContext } from "../context.js";
import { highlightedHouseId } from "./ids.js";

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
  const timber=color(0xcdb7b0),wall=color(0xfaf6ee),steel=color(0xcad4d5);
  const ext0=5.08,ext1=9.42,extEave=12.72,extPeak=13.98,extU=8.68,ev=(ext0+ext1)*.5;
  const extensionRoof=v=>extPeak-(extPeak-extEave)*Math.abs(v-ev)/((ext1-ext0)*.5);
  const wallRoof=(u,v)=>u>=wRight&&v>=5.45&&v<=9.05?Math.max(height(u,v),extensionRoof(v)):height(u,v);
  const body=[[wLeft,front],[wRight,front],[wRight,5.45],[wRight+1.58,5.45],[wRight+1.58,9.05],[wRight,9.05],[wRight,back],[wLeft,back]];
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
      const floorA=garageWall?10.50:garageSide?7.80:Math.min(sample(...L),5.37)-.09;
      const floorB=garageWall?10.50:garageSide?7.80:Math.min(sample(...R),5.37)-.09;
      const rear=i===6;
      const trim=garageWall?10.50:garageSide?10.66:rear?Math.min(floorA,floorB):11.035;
      if(trim>Math.max(floorA,floorB)+.03){
        facadePanel(e,"homePlaster",0,e.len,floorA,floorB,trim,trim,wall);
      }
      facadePanel(e,"homeTimber",0,e.len,Math.max(floorA,trim),Math.max(floorB,trim),roofA,roofB,timber);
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
      localBeam("homeTimber",[u0,v+.049,height(u0,v)-.18],[u1,v+.049,height(u1,v)-.18],.133,0x99826f,false,.139);
      const inside=v<0?.16:back-.12;
      for(let i=0;i<7;i++){
        const u=mix(u0,u1,(i+.43)/7);
        localBeam("timber",[u,inside,height(u,inside)-.16],[u,v+.08,height(u,v)-.16],.134,0x876142);
      }
    }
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
    batches.homeTimber.quad(ub,ua,ud,uc,color(0x8e6b54),[ru(v0,wRight+1.45),ru(v0,extU),ru(v1,extU),ru(v1,wRight+1.45)]);
    localBeam("zinc",[extU,v0,h0-.045],[extU,v1,h1-.045],.10,0xb8c0bc,false,.070);
    localBeam("paint",[extU-.04,v0,h0-.145],[extU-.04,v1,h1-.145],.095,0xc9c0b2,false,.110);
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
    glazed(f,fval(center),11.02,h1,w,mode);
    for(const side of open)shutter(f,fval(center+side*(w*.5+.39)),(h1+11.02)*.5,.69,h1-11.02,side);
  }
  for(const [name,panels] of [["attic",1],["terraceDoor",2],["terraceWindow",2]]){
    const [[u0,h1],[u1,h0]]=bounds[name];
    const center=(u0+u1)/2,w=u1-u0;
    glazed(f,fval(center),h0,h1,w,panels);
    if(name==="terraceWindow")for(const side of [-1,1])shutter(f,fval(center+side*(w*.5+.34)),(h1+h0)/2,.63,h1-h0+.10,side);
    if(name==="terraceDoor")fixtureBox(f,"paint",fval(center),h1+.104,.20,w+.17,.13,.16,0xd8d4bf);
  }
  // Boulders left showing in the roughcast of the ground floor: width along the façade, height, size.
  for(const [w,y,rw,rh,shade] of [[.53,7.47,.18,.09,0x8d8468],[1.38,7.00,.19,.13,0x6f6a5f],[4.77,7.51,.15,.12,0x8a8050],[6.31,7.27,.19,.14,0x787646],[8.89,7.05,.21,.13,0x6a6350]]){
    const rim=Array.from({length:9},(_,k)=>{
      const a=k/9*Math.PI*2,r=.84+.16*Math.sin(k*2.7+w*5);
      return [w+Math.cos(a)*rw*r,y+Math.sin(a)*rh*r];
    });
    const tint=color(shade),center=f.at(w+rw*.1,y+rh*.12,.036);
    const inner=rim.map(([x,h])=>f.at(w+(x-w)*.72,y+(h-y)*.72,.03));
    const outer=rim.map(([x,h])=>f.at(x,h,-.01));
    for(let k=0;k<9;k++){
      const n=(k+1)%9;
      batches.paint.tri(center,inner[k],inner[n],tint,[[0,0],[1,0],[1,1]]);
      batches.paint.quad(inner[k],outer[k],outer[n],inner[n],tint,[[0,0],[1,0],[1,1],[0,1]]);
    }
  }
  // Wooden bench/chest below the terrace window on the South facade
  localBox("timber",3.82,-.24,8.16,1.52,.44,.52,0x765038);
  for(const [u,width] of [[-.83,1.20],[4.22,1.02]])glazed(f,fval(u),5.53,7.68,width,2);

  // West-South-West terrace facade (side = facades.at(-1), u = wLeft, w=0 at v=back -> w=9.24 at v=front)
  const side=facades.at(-1);
  // Left lower window with open wooden shutters (w = 2.65 -> v = 6.59)
  glazed(side,2.65,8.78,9.92,1.18,2);
  fixtureBox(side,"stone",2.65,8.73,.11,1.32,.08,.22,0xb5ada0);
  for(const sgn of [-1,1])shutter(side,2.65+sgn*.92,9.35,.58,1.16,sgn);
  // Right large sliding bay window (baie vitrée, w = 5.72 -> v = 3.52) with wooden hood (lambrequin) & lantern
  glazed(side,5.72,7.92,10.02,2.26,2);
  fixtureBox(side,"paint",5.72,10.07,.14,2.34,.12,.14,0xd8d4bf);
  fixtureBox(side,"timber",5.72,10.27,.18,2.48,.30,.26,0x6b462e);
  for(let k=0;k<10;k++){
    fixtureBox(side,"timber",4.56+k*.258,10.22,.32,.21,.30,.045,0x7c5338);
  }
  fixtureBox(side,"iron",4.32,10.05,.14,.12,.22,.16,0x2c2e30);
  // Upper timber cladding windows (2 windows with open shutters)
  for(const wu of [2.65,6.55]){
    glazed(side,wu,11.24,12.38,1.16,2);
    for(const sgn of [-1,1])shutter(side,wu+sgn*.89,11.81,.56,1.16,sgn);
  }
  // Wooden sign "Les Hirondelles" centered between upper windows
  fixtureBox(side,"timber",4.60,11.68,.12,1.32,.30,.06,0x9c724c);
  sign(side,4.60,11.68,.155,1.26,.26,(ctx,W,H)=>{
    ctx.fillStyle="#c8a273";ctx.fillRect(0,0,W,H);
    ctx.strokeStyle="#6a452b";ctx.lineWidth=10;ctx.strokeRect(6,6,W-12,H-12);
    ctx.fillStyle="#3a2315";ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.font="italic 600 62px Georgia";
    ctx.fillText("Les Hirondelles",W/2,H/2+4,W-44);
  });
  fixtureBox(side,"hedge",4.60,11.98,.14,.58,.14,.08,0x496534);
  // Slatted wooden bench against West wall between window & bay door
  for(const bv of [4.60,5.70])for(const bu of [wLeft-.38,wLeft-.10])localBox("timber",bu,bv,8.11,.06,.06,.42,0x6e4e34);
  for(const bu of [wLeft-.38,wLeft-.25,wLeft-.12])localBox("timber",bu,5.15,8.33,.10,1.32,.045,0x94704f);
  localBox("timber",wLeft-.07,5.15,8.62,.05,1.32,.24,0x8a6546);

  // East facade (facades[1], u = wRight, v = 0..5.45)
  const east=facades[1];
  if(east){
    glazed(east,east.len*.33,8.54,9.79,1.07,2);
    for(const sgn of [-1,1])shutter(east,east.len*.33+sgn*(1.07*.5+.33),9.16,.56,1.25,sgn);
    for(const sgn of [-1,1])shutter(east,east.len*.73+sgn*.24,11.76,.46,.97,sgn);
    // Entry door on the patio, between the window and the north corner (owner's review): plank door with
    // a small glazed panel, white lintel and a stone sill, standing on the patio slab (7.93 m).
    const du=east.len*.79,dy=7.93;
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
    const gw=garage.len*.50,gWidth=2.46,gBot=10.68,gTop=12.68,gh=gTop-gBot,gy=(gBot+gTop)*.5;
    fixtureBox(garage,"timber",gw-gWidth*.5-.11,gy,.08,.22,gh+.12,.14,0x785135);
    fixtureBox(garage,"timber",gw+gWidth*.5+.11,gy,.08,.22,gh+.12,.14,0x785135);
    fixtureBox(garage,"timber",gw,gTop+.09,.08,gWidth+.44,.18,.16,0x785135);
    fixtureBox(garage,"stone",gw,gBot-.02,.12,gWidth+.40,.06,.24,0xc4bfb4);
    fixtureBox(garage,"timber",gw,gy,.04,gWidth,gh,.06,0x8b6040);
    for(let p=-1.12;p<=1.13;p+=.16){
      fixtureBox(garage,"timber",gw+p,gy,.075,.022,gh-.04,.022,0x52341e);
    }
    fixtureBox(garage,"iron",gw,gy,.082,.028,gh-.04,.025,0x2c2a28);
    fixtureBox(garage,"iron",gw+.16,gy-.10,.095,.04,.16,.03,0x232220);
    // Small decorative trophy plaque under gable peak
    fixtureBox(garage,"timber",gw,13.18,.09,.36,.28,.08,0x4a3122);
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
    const edging=[rear.at(.09,0,.09),rear.at(rear.len-.05,0,.09),rear.at(rear.len-.24,0,.87),rear.at(.13,0,1.06)]
      .map(([x,,z])=>[x,z]);
    groundPolygon(edging,batches.pavers ?? batches.stone,color(0xa5705c),.021,.29);
    const t=rear.len*.33,planters=rear.at(t,0,2.35),floor=ground(planters[0],planters[2]);
    for(const offset of [-.23,.23]){
      const pu=t+offset;
      fixtureBox(rear,"stone",pu,floor+.06,2.35,.40,.12,.42,0xd8d3c6);
      fixtureBox(rear,"paint",pu,floor+.31,2.35,.28,.04,.30,0x46382b);
      for(const sd of [-.17,.17]){
        fixtureBox(rear,"stone",pu,floor+.24,2.35+sd,.40,.32,.06,0xd8d3c6);
        fixtureBox(rear,"stone",pu+sd,floor+.24,2.35,.06,.32,.40,0xd0cbbd);
      }
    }
  }
  function rails(u0,u1,v0,v1,y,planks=3,postTop=1.03){
    const span=Math.hypot(u1-u0,v1-v0);
    const num=Math.max(1,Math.ceil(span/1.18));
    for(let i=0;i<=num;i++){
      const t=i/num,u=mix(u0,u1,t),v=mix(v0,v1,t);
      localBox("timber",u,v,y+postTop*.5,.109,.114,postTop,0x745941);
      localBox("iron",u,v,y+.069,.133,.127,.095,0x534e48);
    }
    const heights=planks===2?[.42,.88]:Array.from({length:planks},(_,i)=>.28+i*.31);
    for(const offset of heights){
      localBeam("timber",[u0,v0,y+offset],[u1,v1,y+offset],.107,0x846a4f,false,.077);
    }
  }
  // Upper balcony (Balcon): aligned with timber/plaster boundary at h = 11.00, 0.90m deep
  const deckLeft=wLeft+1.69,deckRight=wRight-1.75;
  localBox("homeTimber",(deckLeft+deckRight)/2,-.45,10.95,deckRight-deckLeft,.92,.12,0x88674b);
  rails(deckLeft,deckRight,-.87,-.87,11.01,3);
  rails(deckLeft,deckLeft,-.87,-.03,11.01,3);rails(deckRight,deckRight,-.87,-.03,11.01,3);
  for(let i=0;i<6;i++){
    const u=mix(deckLeft+.12,deckRight-.12,i/5);
    localBeam("timber",[u,.05,10.84],[u,-.94,10.84],.14,0x6e4f37);
  }
  // L-shaped concrete terrace slab (South front + West side around to v = 3.22)
  const terraceLeft=wLeft-2.35,terraceRight=wRight+.18,terraceFront=-1.85;
  localBox("stone",(terraceLeft+terraceRight)/2,(terraceFront+.08)/2,7.79,terraceRight-terraceLeft,Math.abs(terraceFront)+.08,.22,0xcac5ba);
  localBox("stone",(terraceLeft+wLeft)/2,(3.22+.08)/2,7.79,wLeft-terraceLeft,3.14,.22,0xcac5ba);
  // Under the west terrace return (drone views DJI_0134 and DJI_0126): the space is open to the south
  // and to the west. At the back a rendered wall continues the house for a good metre, then rough
  // stone holds the garden; the slab corner stands on a slim steel post. There is no pillar or door.
  localBox("homePlaster",wLeft-.62,2.50,6.35,1.24,.24,2.90,0xf3efe6);
  // Same continuous rubble wall and stone scale as the garden retaining wall next to it (owner's review).
  rubbleWall([terraceLeft,2.50],[wLeft-1.24,2.50],(u,v)=>Math.min(sample(u,v),sample(u,v-.3))-.3,7.70,.15,false,0x8f8a80);
  localBeam("iron",[terraceLeft+.09,-1.76,sample(terraceLeft+.09,-1.76)-.1],[terraceLeft+.09,-1.76,7.68],.035,0x6f7473,true);
  // Two white sun loungers (transats) on the West concrete terrace return
  for(const [lu,lv] of [[-4.65,2.05],[-4.55,.85]]){
    localBox("paint",lu,lv,8.08,.62,1.25,.05,0xf4f4f0);
    localBox("paint",lu,lv-.48,8.32,.62,.52,.05,0xf4f4f0);
    for(const dx of [-.27,.27])for(const dy of [-.52,.52])localBox("paint",lu+dx,lv+dy,7.98,.04,.04,.18,0xe6e6e2);
  }
  // West flagstone walkway along side wall (v = 3.22..9.05) + parasol + green BBQ cover
  for(let r=0;r<12;r++){
    const v=3.46+r*.48;
    for(let c=0;c<3;c++){
      const u=wLeft-1.45+c*.54;
      const g=sample(u,v);
      const h=Math.max(7.90,g+.02);
      localBox("stone",u,v,h-.06,.50,.45,.12,0xc7b798);
    }
  }
  // Folded grey parasol on round stone base
  const [px,py0,pz]=position(-4.58,3.85,7.90);
  profile(px,py0,pz,[[0,0],[.26,0],[.26,.06],[.03,.06],[.03,2.20],[0,2.20]],0,"stone",0xbab3a6,14);
  profile(px,py0+1.25,pz,[[0,0],[.11,0],[.14,.45],[.07,.95],[.02,1.02],[0,1.02]],0,"paint",0x464e5a,12);
  // Green BBQ cover near NW corner
  const bbqBase=Math.max(7.90,sample(-3.98,8.10));
  localBox("iron",-3.98,8.10,bbqBase+.08,.48,.68,.16,0x2b2d2e);
  localBox("paint",-3.98,8.10,bbqBase+.46,.56,.78,.68,0x2d6a40);
  localBox("paint",-3.98,8.10,bbqBase+.84,.46,.68,.14,0x337648);

  // West garden grassy terrace: stone retaining wall + olive turf blend + wooden table & 5 white chairs + potager trellis
  const wallStart=[-5.80,2.88],wallEnd=[-10.15,3.92];
  // One continuous wall (owner's review): 11 separate boxes each mapped the stone texture on their own
  // faces, so the joints showed as vertical seams and the stones changed size from box to box. Faces
  // are drawn with world-scaled UVs at about 1.7 times the facade scale (larger stones, as in reality).
  rubbleWall(wallStart,wallEnd,(u,v)=>Math.min(sample(u,v)-.45,sample(u,v-.45)-.25),7.86,.23,true,0xb0a794);
  function rubbleWall(a,b,botFn,topH,half,cap,shade){
    const wallLen=Math.hypot(b[0]-a[0],b[1]-a[1]),stoneShade=color(shade),capShade=color(0xbcb4a3),rubble=batches.masonry ?? batches.stone;
    const P=(t,d,h)=>{const u=mix(a[0],b[0],t),v=mix(a[1],b[1],t);
      const nu=-(b[1]-a[1])/wallLen,nv=(b[0]-a[0])/wallLen;return position(u+nu*d,v+nv*d,h);};
    const botAt=t=>botFn(mix(a[0],b[0],t),mix(a[1],b[1],t));
    const n=Math.max(2,Math.ceil(wallLen/.2)),uv=(s,h)=>[s*.26,h*.23];
    for(let k=0;k<n;k++){
      const t0=k/n,t1=(k+1)/n,s0=t0*wallLen,s1=t1*wallLen,b0=botAt(t0),b1=botAt(t1);
      for(const d of [-half,half]){
        const q=[P(t0,d,b0),P(t1,d,b1),P(t1,d,topH),P(t0,d,topH)],w=[uv(s0,b0),uv(s1,b1),uv(s1,topH),uv(s0,topH)];
        if(d>0)rubble.quad(q[3],q[2],q[1],q[0],stoneShade,[w[3],w[2],w[1],w[0]]);
        else rubble.quad(...q,stoneShade,w);
      }
      if(!cap)continue;
      const c=[P(t0,-half-.03,topH+.07),P(t1,-half-.03,topH+.07),P(t1,half+.03,topH+.07),P(t0,half+.03,topH+.07)];
      batches.stone.quad(...c,capShade,[uv(s0,0),uv(s1,0),uv(s1,.5),uv(s0,.5)]);
      for(const d of [-half-.03,half+.03]){
        const f=[P(t0,d,topH),P(t1,d,topH),P(t1,d,topH+.07),P(t0,d,topH+.07)];
        if(d>0)batches.stone.quad(f[3],f[2],f[1],f[0],capShade);
        else batches.stone.quad(...f,capShade);
      }
    }
    for(const t of [0,1]){
      const b=botAt(t),e=[P(t,-half,b),P(t,half,b),P(t,half,topH),P(t,-half,topH)],w=[uv(0,b),uv(2*half,b),uv(2*half,topH),uv(0,topH)];
      if(t===0)rubble.quad(e[3],e[2],e[1],e[0],stoneShade,[w[3],w[2],w[1],w[0]]);
      else rubble.quad(...e,stoneShade,w);
    }
  }
  // Narrow terrain-blended olive turf fill behind retaining wall where LiDAR terrain drops below 7.86
  for(const [u0,u1] of [[-5.80,-7.15],[-7.15,-8.50],[-8.50,-9.85]]){
    const t0=(u0-wallStart[0])/(wallEnd[0]-wallStart[0]),t1=(u1-wallStart[0])/(wallEnd[0]-wallStart[0]);
    const v0=mix(wallStart[1],wallEnd[1],t0),v1=mix(wallStart[1],wallEnd[1],t1);
    const h0=u0<=-9.80?sample(u0,v0)+.01:7.84,h1=u1<=-9.80?sample(u1,v1)+.01:7.84;
    const pA=position(u0,v0,h0),pB=position(u1,v1,h1),pC=position(u1,4.45,sample(u1,4.45)+.01),pD=position(u0,4.45,sample(u0,4.45)+.01);
    topTri(batches.sedum,pA,pB,pC,color(0x88934b),[[0,0],[1,0],[1,1]]);
    topTri(batches.sedum,pA,pC,pD,color(0x88934b),[[0,0],[1,1],[0,1]]);
  }
  // Wooden table and 5 white chairs on the West grassy terrace
  const tu=-6.70,tv=7.25,th=sample(tu,tv)+.01;
  localBox("timber",tu,tv,th+.74,1.65,.96,.06,0x8c765c);
  for(const du of [-.72,.72])for(const dv of [-.38,.38])localBox("timber",tu+du,tv+dv,th+.36,.07,.07,.72,0x796249);
  function gardenChair(cu,cv,yaw,ch=sample(cu,cv)+.01,tint=0xf2f2ee){
    localBox("paint",cu,cv,ch+.43,.46,.44,.045,tint,yaw);
    localBox("paint",cu+Math.sin(yaw)*.19,cv-Math.cos(yaw)*.19,ch+.64,.44,.045,.42,tint,yaw);
    for(const su of [-.18,.18])for(const sv of [-.18,.18]){
      const lu=cu+su*Math.cos(yaw)+sv*Math.sin(yaw),lv=cv+su*Math.sin(yaw)-sv*Math.cos(yaw);
      localBox("paint",lu,lv,ch+.21,.04,.04,.42,0xe8e8e4,yaw);
    }
  }
  gardenChair(-6.25,6.55,0);
  gardenChair(-7.15,6.52,.12);
  gardenChair(-7.78,7.22,-Math.PI*.5);
  gardenChair(-6.95,7.98,Math.PI);
  gardenChair(-5.65,7.45,Math.PI*.5);
  // Green potager trellis/mesh clearly rising above/behind the 3-rail fence
  for(let i=0;i<=5;i++){
    const t=i/5,gu=mix(-5.80,-10.00,t),gv=mix(3.18,4.02,t);
    localBox("timber",gu,gv,8.52,.075,.075,1.40,0x8b6b49);
    if(i<5){
      const gu2=mix(-5.80,-10.00,(i+.5)/5),gv2=mix(3.18,4.02,(i+.5)/5);
      localBox("hedge",gu2,gv2,8.55,.04,.04,.95,0x3e6e34);
    }
  }
  localBeam("timber",[-5.80,3.18,9.20],[-10.00,4.02,9.20],.055,0xc29958);
  for(const gh of [8.15,8.48,8.80,9.10]){
    localBeam("hedge",[-5.80,3.18,gh],[-10.00,4.02,gh],.028,0x3e6e34);
  }
  // Continuous terrace & garden wooden railings (no gap/divider at v = 0)
  rails(terraceLeft+.06,terraceRight-.04,-1.80,-1.80,7.90,3);
  rails(terraceRight-.04,terraceRight-.04,-1.80,.05,7.90,3);
  rails(terraceLeft+.06,terraceLeft+.06,-1.80,2.88,7.90,3);
  rails(-5.80,-10.10,2.88,3.90,7.86,3);

  // East patio (u = 6.29..9.45, v = 1.6..5.45) + white round table & chairs
  localBox("stone",8.37,3.93,7.83,4.16,3.05,.20,0xd2b3a2);
  localBox("stone",11.02,4.55,7.86,1.25,1.35,.16,0xa9634f);
  const [rtx,rty,rtz]=position(7.75,3.85,7.90);
  profile(rtx,rty,rtz,[[0,0],[.30,0],[.30,.04],[.04,.04],[.04,.72],[.58,.72],[.58,.76],[0,.76]],0,"paint",0xf4f4f0,16);
  gardenChair(8.55,3.60,Math.PI*.65,7.90,0xb55a44);
  gardenChair(7.75,4.65,Math.PI,7.90,0xf2f2ee);

  // Subdivided parking asphalt apron, concrete retaining wall (v = 5.48), 3-rail wooden fence, white lamppost, and 15 stone steps
  const parkOuter=[[5.48,10.85],[5.72,10.87],[6.50,11.50],[7.30,12.10],[8.12,12.73],[9.20,13.05],[10.27,13.37],[11.40,13.60]];
  const uOuterAt=v=>{
    for(let i=0;i<parkOuter.length-1;i++){
      const [v0,u0]=parkOuter[i],[v1,u1]=parkOuter[i+1];
      if(v<=v1)return mix(u0,u1,clamp((v-v0)/(v1-v0)));
    }
    return parkOuter.at(-1)[1];
  };
  const cols=6,rows=8;
  const parkGrid=[];
  for(let r=0;r<=rows;r++){
    const v=mix(5.48,11.40,r/rows),uMax=uOuterAt(v),row=[];
    for(let c=0;c<=cols;c++){
      const u=mix(6.29,uMax,c/cols),flatH=10.68+.012*Math.max(0,u-7.87);
      const h=(v>=6.40&&c===cols)?sample(u,v)+.02:Math.max(flatH,sample(u,v)+.035);
      row.push(position(u,v,h));
    }
    parkGrid.push(row);
  }
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const a=parkGrid[r][c],b=parkGrid[r][c+1],cPt=parkGrid[r+1][c+1],d=parkGrid[r+1][c];
    topTri(batches.asphaltGround,a,b,cPt,color(0xf5f5f5),[[c/cols,r/rows],[(c+1)/cols,r/rows],[(c+1)/cols,(r+1)/rows]]);
    topTri(batches.asphaltGround,a,cPt,d,color(0xf5f5f5),[[c/cols,r/rows],[(c+1)/cols,(r+1)/rows],[c/cols,(r+1)/rows]]);
  }
  // Concrete retaining wall along v = 5.48 + return cheek from [11.42, 5.48] to [12.55, 6.40]
  localBox("homePlaster",(wRight+11.0)*.5,5.61,(7.85+10.72)*.5,11.0-wRight,.26,10.72-7.85,0xc4bfb4);
  const cheekYaw=Math.atan2(6.45-5.52,11.55-10.95);
  localBox("homePlaster",11.25,5.99,(8.30+10.72)*.5,Math.hypot(11.55-10.95,6.45-5.52)+.14,.26,10.72-8.30,0xc4bfb4,cheekYaw);
  localBox("timber",7.35,5.42,9.55,.22,.16,.28,0x7c5a3e);
  localBox("iron",7.95,5.42,10.35,.14,.14,.22,0x343536);
  // 3-rail wooden fence along parking retaining edge
  rails(7.87,10.90,5.52,5.52,10.71,3,.98);
  rails(10.90,11.45,5.52,6.40,10.73,3,.98);
  // Timber kerb along the diagonal edge of the parking, above the planted bank.
  for(let i=0;i<parkOuter.length-3;i++){
    const [v0,u0]=parkOuter[i+1],[v1,u1]=parkOuter[i+2];
    localBeam("timber",[u0+.06,v0,10.75],[u1+.06,v1,10.75],.12,0x8a6f52,false,.12);
  }
  // Small white lamppost (le petit lampadaire blanc) with bracket arm & globe cantilevered toward valley (-v)
  const lu=10.98,lv=5.62,ly=10.72;
  const [lx,ly0,lz]=position(lu,lv,ly);
  profile(lx,ly0,lz,[[0,0],[.095,0],[.085,.24],[.052,.28],[.040,1.92],[.055,1.98],[.020,2.10],[0,2.14]],0,"paint",0xf5f5f0,14);
  localBeam("paint",[lu,lv-.34,ly+1.78],[lu,lv+.16,ly+1.78],.028,0xf5f5f0,true);
  localBeam("paint",[lu,lv,ly+1.56],[lu,lv-.28,ly+1.78],.018,0xf5f5f0,true);
  localBeam("paint",[lu,lv,ly+1.56],[lu,lv+.14,ly+1.78],.018,0xf5f5f0,true);
  const [gx,gy,gz]=position(lu,lv-.32,ly+1.72);
  ball("glass",gx,gy-.04,gz,.11,.12,.11,0,0xfcfbf4);
  profile(gx,gy+.02,gz,[[0,0],[.13,0],[.09,.07],[.02,.12],[0,.15]],0,"paint",0xf5f5f0,12);
  // Seventeen slate slabs climb from the brick landing of the east patio to the road, east of the
  // parking kerb (centres measured on the nadir drone photo DJI_0050). Each one sits on the ramp cut
  // in the terrain (terrainEdits) and forms a step of about 15 cm.
  const slabs=[[11.70,5.06],[12.07,5.45],[12.34,5.75],[12.57,6.06],[12.83,6.40],[13.06,6.73],[13.30,7.07],[13.51,7.39],[13.71,7.68],[13.94,7.97],[14.08,8.33],[14.23,8.66],[14.45,9.02],[14.63,9.31],[14.79,9.64],[14.92,10.08],[14.89,10.47]];
  for(let k=0;k<slabs.length;k++){
    const [su,sv]=slabs[k],[pu,pv]=slabs[Math.max(0,k-1)],[nu,nv]=slabs[Math.min(slabs.length-1,k+1)];
    const stepYaw=Math.atan2(nv-pv,nu-pu);
    localBox("slate",su,sv,sample(su,sv)-.03,.44,.82,.20,k%3===1?0x7c8187:0x70757b,stepYaw);
  }
  // Low plants on the bank between the kerb and the slabs.
  for(let k=1;k<slabs.length-3;k+=2){
    const [su,sv]=slabs[k],[bu,bv]=[su-.78,sv+.30],[x,y,z]=position(bu,bv,sample(bu,bv)+.16);
    ball("hedge",x,y,z,.34,.26,.34,0,k%4===1?0x5d733a:0x6d7a4a);
  }

  // Zinc downpipes at the two north corners; the south-west corner has none (drone view DJI_0126).
  for(const [u,v,hi] of [[wLeft-.14,9.08,12.58],[wRight+.08,9.30,12.68]]){
    const lo=Math.min(hi-.5,sample(u,v)+.14);
    localBeam("zinc",[u,v,lo],[u,v,hi-.15],.061,0x9d9d96,true);
  }
  // Firewood stacks visible below the South terrace
  const random=seedRandom(62281);
  function firewood(u,v,h,r,l,split){
    const count=split?5:8;
    const profile=[];
    for(let k=0;k<count;k++){
      const angle=k/count*Math.PI*2;
      const rr=r*(.76+random()*.32);
      profile.push([Math.cos(angle)*rr,Math.sin(angle)*rr]);
    }
    const ends=[v-l*.48,v+l*.52];
    const q=color(0xffffff).multiplyScalar(.72+random()*.49);
    for(let i=0;i<count;i++){
      const a=profile[i],b=profile[(i+1)%count];
      const p=(r,vv)=>position(u+r[0],vv,h+r[1]);
      batches.homeTimber.quad(p(a,ends[1]),p(b,ends[1]),p(b,ends[0]),p(a,ends[0]),color(0x74604f));
      const mid=position(u,ends[0]-.007,h);
      const uv=(t)=>[.5+t[0]/(r*2.25),.5+t[1]/(r*2.25)];
      batches.logEnd.tri(mid,p(a,ends[0]),p(b,ends[0]),q,[[.5,.5],uv(a),uv(b)]);
    }
  }
  for(const [x0,x1,rows] of [[wLeft+.27,-.23,7],[-.20,2.4,6],[2.5,wRight-.24,7]]){
    for(let row=0;row<rows;row++){
      let u=x0+(row%2)*.08;
      while(u<x1-.08){
        const r=.045+random()*.089;
        // Stacked on the ground under each log (owner's review: the stack floated above the falling
        // ground at a fixed 5.55 m).
        const g=Math.min(sample(u,-1.45-.3),sample(u,-1.45+.3))+.05;
        const h=g+r+row*.166+(random()-.5)*.03;
        firewood(u,-1.45+random()*.11,h,r,.46+random()*.26,random()<.43);
        u+=r*1.79;
      }
    }
  }
  const patio=[[wLeft-1.2,-.42],[wLeft-1.57,-2.63],[wLeft-.83,-3.48],[wRight+.63,-3.54],[wRight+1.04,-2.76],[wRight+.87,-.28]];
  const pavers=patio.map(([u,v])=>{const p=position(u,v,0);return [p[0],p[2]];});
  groundPolygon(pavers,batches.pavers ?? batches.stone,color(0xc7ad9d),.028,.28);
  // Roof antenna on SW gable
  const mastU=wLeft-.30,mastV=-.34,mastY=12.28;
  localBeam("iron",[mastU,mastV,mastY-.34],[mastU,mastV,mastY+.55],.033,0xadaea6,true);
  for(let j=0;j<5;j++)localBeam("iron",[mastU-.78,mastV-.3,mastY-.04+j*.105],[mastU+.06,mastV-.3,mastY-.04+j*.105],.018,0xbcbeb4,true);
  // Clipped hedge curving from rear wall (u=-0.15, v=9.85) around NW corner and along D89B road
  const hedgeNodes=[
    [-0.15, 9.85, 0.66, 12.80],
    [-1.80, 10.20, 0.82, 12.80],
    [-3.65, 10.62, 0.96, 12.72],
    [-5.80, 11.05, 1.00, 12.56],
    [-8.20, 11.40, 1.00, 12.38],
    [-10.80, 11.52, 0.98, 12.20],
    [-13.20, 11.40, 0.94, 12.02],
    [-16.20, 11.00, 0.86, 11.80],
    [-19.30, 10.45, 0.62, 11.50]
  ];
  const hedgeAt=(t)=>{
    const pos=t*(hedgeNodes.length-1),idx=Math.min(hedgeNodes.length-2,Math.floor(pos)),f=pos-idx;
    const p0=hedgeNodes[Math.max(0,idx-1)],p1=hedgeNodes[idx],p2=hedgeNodes[idx+1],p3=hedgeNodes[Math.min(hedgeNodes.length-1,idx+2)];
    const cr=(a,b,c,d)=>.5*((2*b)+(-a+c)*f+(2*a-5*b+4*c-d)*f*f+(-a+3*b-3*c+d)*f*f*f);
    return [cr(p0[0],p1[0],p2[0],p3[0]),cr(p0[1],p1[1],p2[1],p3[1]),mix(p1[2],p2[2],f),mix(p1[3],p2[3],f)];
  };
  const hedgeSegments=72,hedgetint=color(0x5f6a38);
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
  // Small dark conifer/shrub poking above hedge near NW corner & red bricks at hedge start
  const [sx,sy,sz]=position(-3.05,9.55,12.05);
  ball("hedge",sx,sy,sz,.52,.65,.52,0,0x3d4d2a);
  localBox("paint",.22,9.48,10.58,.38,.28,.22,0x8b4a3a);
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
