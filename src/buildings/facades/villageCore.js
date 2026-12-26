import { addGardenWall } from "../landmarks/gardenCorner.js";
import { addBankFence, addHayBarn, addHayWing, addYardWicket } from "../landmarks/hayBarn.js";
import { addRoadBarn } from "../landmarks/roadBarn.js";
import { addPorchHouse } from "../landmarks/porchHouse.js";
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { beam, box, facadePanel, fittedBalcony, fixtureBox, openGlazing, polygonSurface, segment, signedArea, topTri, windowFrame } from "../primitives.js";
import { signBoard } from "../signBoards.js";
import { roofHeightAt } from "../roofs.js";
import { boardWall, closedShutters, createFacadeHelpers, glazedShutters, plankGuard } from "./helpers.js";

const HANDLED = new Set([4, 5, 6, 7, 9, 34, 36, 38, 45, 58, 60, 63, 114, 125, 127, 133, 136, 141]);

export function buildVillageCoreFacade(model, _site, _ctx) {
  const number = model.number;
  if (!HANDLED.has(number)) return false;
  const _h = createFacadeHelpers(_site, _ctx.batches);
  switch (number) {
  case 6: {
    addPorchHouse(_site);
    break;
  }
  case 34: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { window, door, sheet, rail } = _h;
    const front=segment([38.7,51.4],[48,57],-1),w=front.len;
    const side=edges[4], oak=0x9e754f,deck=47.77, groundFloor=45.12;
    const verge=[[-.39,52.27],[5.63,54.14],[11.23,52.40]];
    for(let i=0;i<verge.length-1;i++){
      const [a,ha]=verge[i],[b,hb]=verge[i+1];
      const point=(u,d,lift)=>front.at(u,mix(ha,hb,(u-a)/(b-a))+lift,d);
      const p=point(a,.35,.023),q=point(b,.35,.023),r=point(b,.93,.021),t=point(a,.93,.021);
      const uv=([x,y,z])=>[(x*.856+z*.516)*.29,(x*.516-z*.856)*.28+y*.13];
      const tint=color(0x838d8e);
      topTri(batches.zinc,p,q,r,tint,[uv(p),uv(q),uv(r)]);
      topTri(batches.zinc,p,r,t,tint,[uv(p),uv(r),uv(t)]);
      sheet("timber",point(a,.036,-.108),point(b,.036,-.108),
        point(b,.88,-.108),point(a,.88,-.108),0x765742,"bottom");
      beam("zinc",point(a,.923,-.039),point(b,.923,-.039),.103,0x8f9691);
      beam("timber",point(a,.875,-.136),point(b,.875,-.136),.13,0x8e694b);
      for(let u=a+.29;u<b-.05;u+=.57){
        beam("timber",point(u,.88,-.155),point(u,.035,-.173),.104,0x977457);
      }
    }
    const l=-.30,r=w+1.04,d=1.09;
    fixtureBox(front,"plaster",(l+r)*.5,deck-.116,d*.49,r-l,.226,d,0xc7c1ae);
    rail(front,l,r,deck,d-.047,oak);
    const corner=[front.at(w,deck,0),front.at(r,deck,d),side.at(2.60,deck,1.10),side.at(2.60,deck,0)];
    sheet("plaster",...corner,0xc2bba9);
    sheet("plaster",...corner.map(([x,y,z])=>[x,y-.226,z]),0xb2ab9a,"bottom");
    const [,outer,far,backWall]=corner;
    for(const [a,b] of [[outer,far],[far,backWall]])beam("plaster",[a[0],deck-.118,a[2]],[b[0],deck-.118,b[2]],.21,0xc4bdac);
    const a=front.at(r,deck,d-.04),b=side.at(2.60,deck,1.22);
    const end=segment([a[0],a[2]],[b[0],b[2]],1);
    rail(end,0,end.len,deck,.009,oak);
    for(const f of [.19,.49,.792]){
      const u=w*f,y=deck+1.02;
      openGlazing(front,u,y,1.09,1.91,0xc48e58,true);
      fixtureBox(front,"timber",u,y+.38,.169,1.07,.053,.041,0x8e6a50);
      fixtureBox(front,"timber",u,y+1.025,.087,1.38,.135,.145,0x997253);
    }
    for(const f of [.425,.668]){
      const u=w*f;
      openGlazing(front,u,51.86,.75,.76,0x937653);
      for(const lift of [-.20,0,.20]){
        fixtureBox(front,"timber",u,51.86+lift,.177,.735,.053,.039,0x997654);
      }
    }
    facadePanel(front,"plaster",.02,w-.035,44.94,45.06,46.15,46.16,color(0xe4decc),.019);
    door(front,.20,groundFloor,2.38,2.17,0xa57550,.139);
    for(let i=1;i<5;i++){
      fixtureBox(front,"timber",w*.20,groundFloor+.43*i,.214,2.34,.035,.026,0x946649);
    }
    fixtureBox(front,"plaster",w*.20,groundFloor+2.24,.133,2.57,.13,.144,0xbaaf9a);
    for(const f of [.52,.797]){
      const u=w*f;
      openGlazing(front,u,46.55,.99,.88,0xc48e58);
      fixtureBox(front,"plaster",u,46.04,.14,1.19,.106,.21,0xc8bdac);
    }
    const leaf=w*.20+.12,leafW=.79,leafH=1.76;
    for(const u of [leaf-leafW*.5,leaf+leafW*.5]){
      fixtureBox(front,"timber",u,groundFloor+leafH*.51,.215,.023,leafH,.027,0x624c3b);
    }
    fixtureBox(front,"timber",leaf,groundFloor+leafH,.216,leafW,.023,.027,0x624c3b);
    fixtureBox(front,"iron",leaf+leafW*.40,groundFloor+.94,.228,.105,.025,.052,0xa4a49a);
    const hoopCenter=w*.22;
    fixtureBox(front,"plaster",hoopCenter,deck+.12,d+.061,.52,.341,.047,0xdedbd0);
    const ring=(a,r,y)=>front.at(hoopCenter+Math.cos(a)*r,y,d+.296+Math.sin(a)*r);
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,b=(i+1)*Math.PI/8;
      beam("iron",ring(a,.168,deck-.043),ring(b,.168,deck-.043),.022,0x9c7763,true);
      beam("paint",ring(a,.165,deck-.046),ring(b,.087,deck-.249),.013,0xbdb6a6,true);
    }
    beam("iron",front.at(hoopCenter,deck-.039,d+.08),front.at(hoopCenter,deck-.039,d+.192),.032,0x847367);
    fixtureBox(front,"timber",w*.35,46.56,.105,.21,.32,.121,0xa58362);
    window(side,.56,49.13,.69,.76,0x967554,true);
    const low=segment([52.1,52.9],[54.0,50.0],-1);
    for(const f of [.08,.94]){
      const u=f*low.len, p=low.at(u,0,.10);
      beam("timber",low.at(u,ground(p[0],p[2])+.04,.10),low.at(u,50.99,.10),.143,0x87654a);
    }
    const back=segment([51.33,52.34],[53.10,49.50],-1);
    facadePanel(back,"timber",0,back.len,47.42,47.67,50.42,50.72,color(0x74634d));
    const west=segment([38.7,51.4],[43.6,43.6],1);
    const sideGrade=(u,d)=>{const [x,,z]=west.at(u,0,d);return ground(x,z);};
    const from=.34,to=3.01,stairOffset=.63;
    const bottom=sideGrade(from,stairOffset)+.064,top=sideGrade(to,stairOffset)+.18;
    const steps=Math.max(5,Math.round((top-bottom)/.164)),run=(to-from)/steps;
    for(let k=0;k<steps;k++){
      const u=from+(k+.5)*run,level=mix(bottom,top,(k+1)/steps);
      const base=Math.min(sideGrade(u,stairOffset)-.14,level-.22);
      fixtureBox(west,"stone",u,(base+level)*.5,stairOffset,run+.018,level-base,.99,0xb9b09f);
      fixtureBox(west,"plaster",u,level-.03,stairOffset,run+.025,.065,1.01,0xc8beac);
    }
    for(let k=0;k<5;k++){
      const a=from+(to-from)*k/5,b=from+(to-from)*(k+1)/5,d=1.22;
      const y=sideGrade(a,d),h=sideGrade(b,d);
      facadePanel(west,"stone",a,b,y-.22,h-.22,y+.26,h+.26,color(0xb3a795),d);
      beam("stone",west.at(a,y+.27,d),west.at(b,h+.27,d),.15,0xbbaf9c);
    }
    box("plaster",47.8,54.30,50.93,.37,1.02,.39,-.53,0xb6af9c);
    box("zinc",47.8,54.81,50.93,.48,.08,.50,-.53,0x74756b);
    break;
  }
  case 63: {
    const { edges } = _site;
    const front=segment([-17.0,43.0],[-6.9,42.1],1),w=front.len,top=50.07;
    const floor=u=>{const [x,,z]=front.at(u,0,.16);return ground(x,z)+.06;};
    // Lane side: weathered grey planks between posts.
    for(let j=0;j<4;j++){
      const a=w*(.035+.923*j/4),b=w*(.035+.923*(j+1)/4);
      boardWall(front,a+.025,b-.024,floor,()=>top,0x8c8a86,{width:.19,depth:.05,seed:j*9,spread:.45});
      for(const d of [.22,.48,.77])beam("timber",front.at(a+.035,mix(floor(a),top,d),.097),front.at(b-.026,mix(floor(b),top,d),.10),.052,0x82796b);
      beam("timber",front.at(a+.028,floor(a),.097),front.at(a+.028,top,.097),.067,0x81776b);
      if(j%2===1)fixtureBox(front,"iron",a+.19,floor((a+b)*.5)+.98,.12,.068,.16,.054,0x6c675e);
    }
    beam("timber",front.at(.04,50.13,.086),front.at(w-.04,50.13,.086),.075,0x82766a);
    // Gable walls: red-brown boards, black towards the ground, rusted sheets at the foot.
    for(const [e,ya,yb] of [[edges[1],51.28,50.45],[edges[3],50.47,51.28],[edges[4],51.28,50.88],[edges[0],51.04,51.28]]){
      const low=u=>{const [x,,z]=e.at(u,0,.16);return ground(x,z)+.05;};
      facadePanel(e,"timber",0,e.len,low(0)-.2,low(e.len)-.2,low(0)+.95,low(e.len)+.95,color(0x6a3b30),.03);
      boardWall(e,.02,e.len-.02,u=>low(u)+.85,u=>mix(ya,yb,u/e.len)-.06,0x6a4a40,{width:.17,depth:.04,seed:e.len*7|0,spread:.55});
    }
    break;
  }
  case 9:
    addHayBarn();
    addYardWicket();
    addBankFence();
    break;
  case 136:
    addHayWing();
    break;
  case 4: {
    const { edges } = _site;
    const { batches } = _ctx;
    // Garage and workshop (btpzFr, tD2nWT, taBQjS, 2024): planed horizontal boards, corner boards, two
    // sectional doors to the east, an open concrete shelter under the south end.
    const board=0xe2ba84,dark=0xb08a68,side=segment([-50.05,47.75],[-58.5,48.8],-1);
    const roofAt=(x,z)=>roofHeightAt(_ctx.geo.reconstructedRoofs.BATIMENT0000000216583890.mesh,x,z)??53.5;
    for(const [e,i] of edges.map((e,i)=>[e,i])){
      const low=[49.85,50.55,50.55,50.45,50.95,50.95][i],[x,,z]=e.at(.06,0);
      const top=roofAt(x,z)-.12;
      fixtureBox(e,"timber",.07,(low+top)/2,.02,.15,top-low,.05,board);
      fixtureBox(e,"timber",e.len-.07,(low+roofAt(...(p=>[p[0],p[2]])(e.at(e.len-.06,0)))-.12)/2,.02,.15,roofAt(...(p=>[p[0],p[2]])(e.at(e.len-.06,0)))-.12-low,.05,board);
    }
    fixtureBox(edges[0],"timber",5.1,51.55,.02,.15,3.4,.05,board);
    // Purlins under both verges, and the barge boards.
    for(const [e,a,b] of [[side,-1,side.len+.95],[segment([-56.35,56.75],[-48.25,54.8],-1),-.8,9.3]]){
      const out=e===side?.95:1.45;
      for(const f of [.1,.32,.5,.72,.92]){
        const u=mix(a,b,f),p=e.at(u,0,.3),h=roofAt(p[0],p[2])-.26;
        beam("timber",e.at(u,h,-.1),e.at(u,h,out-.12),.17,0x9a7a60);
      }
    }
    const south=segment([-56.35,56.75],[-48.25,54.8],-1);
    for(const u of [2.6,4.75])openGlazing(south,u,52.2,1.5,.78,0x4a4038,true);
    // The slab, its posts and the wall at the back of the shelter.
    const slab=[[-56.5,56.72],[-48.25,54.8],[-49.2,51.05],[-57.35,53.05]],white=color(0xdcd9d2);
    polygonSurface(slab,batches.plaster,color(0xb6b9bb),()=>50.5,true);
    for(let k=0;k<2;k++){
      const e=segment(slab[k],slab[(k+1)%4],signedArea(slab)>0?1:-1);
      facadePanel(e,"plaster",0,e.len,50.32,50.32,50.6,50.6,white,.012);
    }
    const foot=(x,z)=>ground(x,z)-.2;
    for(const [x,z] of [[-56.1,56.5],[-52.7,55.7],[-48.5,54.7],[-49.3,51.3]]){
      const e=segment([x-.14,z+.034],[x+.14,z-.034],-1);
      fixtureBox(e,"plaster",.14,(foot(x,z)+50.4)/2,-.12,.28,50.4-foot(x,z),.28,0xd9d6cf);
    }
    const back=segment([-57.35,53.05],[-49.2,51.05],1),toward=back.normal[1]>0?1:-1;
    for(let k=0;k<6;k++){
      const a=back.len*k/6,b=back.len*(k+1)/6,g=u=>{const [x,,z]=back.at(u,0);return foot(x,z);};
      facadePanel(back,"aged",a,b,Math.min(g(a),50.3),Math.min(g(b),50.3),50.45,50.45,color(0xbdb7a8),toward*.02);
    }
    for(const u of [2.2,5.4])fixtureBox(back,"glass",u,49.75,toward*.03,.8,.55,.03,0x2c3136);
    // Terracotta sectional doors on the drive.
    const doors=edges[3],d=doors.len;
    for(const [l,r] of [[d-2.95,d-.4],[d-5.85,d-3.3]]){
      const u=(l+r)*.5,base=50.55,top=52.95;
      fixtureBox(doors,"paint",u,(base+top)*.5,.0,r-l,top-base,.05,0xb4683e);
      for(let j=1;j<5;j++)fixtureBox(doors,"paint",u,mix(base,top,j/5),.028,r-l,.02,.012,0x6e3418);
    }
    for(const u of [d-.2,d-3.12,d-6.05])fixtureBox(doors,"timber",u,51.75,.06,.26,2.6,.24,dark);
    fixtureBox(doors,"timber",d-3.1,53.03,.05,6.1,.16,.16,dark);
    // Drive in pale concrete, then the garden fence of dark boards on its low wall, and the steel gate.
    {
      const lane=[[-55.75,57.4],[-54.6,59.9],[-53.4,62.4]];
      for(let k=1;k<lane.length;k++){
        const e=segment(lane[k-1],lane[k],1),n=Math.round(e.len/.15),g=u=>{const [x,,z]=e.at(u,0,-.1);return ground(x,z);};
        for(let m=0;m<6;m++){
          const a=e.len*m/6,b=e.len*(m+1)/6;
          for(const s of [-.09,.09])facadePanel(e,"aged",a,b,g(a)-.4,g(b)-.4,g(a)+.42,g(b)+.42,color(0xa9a59a),s);
          beam("aged",e.at(a,g(a)+.42),e.at(b,g(b)+.42),.2,0x9a968b);
        }
        for(let m=0;m<n;m++){
          const u=e.len*(m+.5)/n;
          fixtureBox(e,"timber",u,g(u)+1.12,.03*(m%2),.135,1.36+.05*((m*7)%3),.028,[0x8f877d,0x7d756c,0x9d958a,0x857d74][(m*5)%4]);
        }
      }
      const gate=segment([-56.0,57.3],[-57.1,55.9],-1),gy=ground(-57,57.5);
      for(let u=.06;u<gate.len;u+=.1)fixtureBox(gate,"paint",u,gy+.95,0,.085,1.7,.03,0x34363c);
      for(const h of [.2,1.72])fixtureBox(gate,"iron",gate.len/2,gy+h,0,gate.len,.06,.05,0x24262b);
    }
    break;
  }
  case 141: {
    const { edges } = _site;
    const road=edges[0],w=road.len;
    const xz=u=>{const [x,,z]=road.at(u,0,.23);return ground(x,z)+.013;};
    const a=w*.21,b=w*.81,y0=Math.min(xz(a),xz(b))-.02,lintel=65.57;
    const doorW=b-a,center=(a+b)*.5;
    fixtureBox(road,"timber",center,(y0+lintel)*.5,.047,doorW,lintel-y0,.093,0x675647);
    const n=Math.max(8,Math.ceil(doorW/.167));
    for(let i=0;i<n;i++){
      const u=mix(a,b,(i+.5)/n),p=xz(u);
      fixtureBox(road,"timber",u,(p+lintel)*.5,.100,doorW/n-.013,lintel-p,.069,
        [0x84755f,0x776a57,0x8e7963,0x716658][i%4]);
    }
    fixtureBox(road,"timber",center,lintel+.052,.128,doorW+.15,.124,.16,0x61594d);
    for(const d of [-1,1]){
      const u=center+d*.25;
      fixtureBox(road,"timber",u,lintel-.70,.139,.27,.75,.032,0x615646);
      for(let r=0;r<12;r++)fixtureBox(road,"timber",u,lintel-1.024+r*.054,.163,.247,.024,.024,0x8e7c62);
      fixtureBox(road,"iron",center+d*doorW*.43,lintel-1.28,.141,.127,.047,.041,0x53574c);
    }
    const east=edges[3];
    const start=east.at(east.len*.95,65.91,.14),bend=east.at(east.len*.93,65.54,.107);
    beam("zinc",start,bend,.069,0x8b8d80,true);
    beam("zinc",bend,east.at(east.len*.93,xz(w*.13)-.04,.107),.067,0x828576,true);
    addGardenWall();
    break;
  }
  case 58: {
    const { edges } = _site;
    const { window, door } = _h;
    const front=segment([-66.50,7.90],[-72.30,10.20],1),w=front.len;
    const ridge=w*.37,floor=59.18,cross=61.71,cap=63.56;
    const oak=0xc08a64,board=0xc48c66;
    door(front,.68,floor,.91,1.88,0xb08d71);
    fixtureBox(front,"timber",w*.68,floor+1.98,.106,1.26,.11,.15,0xc2a48b);
    window(front,.29,60.58,.67,.83,0xb8906a);
    const roofAt=u=>u<ridge?mix(62.48,cap,u/ridge):mix(cap,61.97,(u-ridge)/(w-ridge));
    for(const dir of [-1,1]){
      const outer=ridge+dir*(dir<0?ridge*.67:(w-ridge)*.71);
      const inner=ridge+dir*.145;
      const l=Math.min(inner,outer),r=Math.max(inner,outer);
      const glassY=u=>Math.max(cross+.095,roofAt(u)-.30);
      facadePanel(front,"glass",l,r,cross+.09,cross+.09,glassY(l),glassY(r),color(0x526168),.095);
      beam("timber",front.at(outer,cross+.087,.132),front.at(inner,glassY(inner),.132),.104,oak);
      const corner=dir<0?.17:w-.17;
      beam("timber",front.at(corner,floor+.31,.145),front.at(corner+dir*-.60,cross,.145),.102,board);
      const outside=dir<0?-.13:w+.13;
      beam("timber",front.at(outside,roofAt(outside)-.12,.31),front.at(ridge,cap-.16,.31),.115,oak);
    }
    beam("timber",front.at(.08,cross,.126),front.at(w-.08,cross,.126),.18,oak);
    beam("timber",front.at(ridge,cross,.142),front.at(ridge,cap-.18,.142),.159,oak);
    for(let j=0;j<9;j++){
      const u=mix(.19,w-.16,j/8),y=roofAt(u)-.26;
      beam("timber",front.at(u,y,-.08),front.at(u,y,.44),.106,board);
    }
    const ridgeLine=[[-71.688,63.805,.363],[-68.766,63.737,9.208]];
    const eaveLine=[[-75.269,62.044,1.556],[-72.546,61.842,10.707]];
    const roofPoint=(f,r)=>ridgeLine[0].map((v,j)=>mix(mix(v,ridgeLine[1][j],f),
      mix(eaveLine[0][j],eaveLine[1][j],f),r)+(j===1?.058:0));
    for(const r of [.35,.66,.82]){
      for(let j=0;j<15;j++){
        const f=.061+j*.062+(r===.66?.018:0);
        beam("iron",roofPoint(f-.008,r),roofPoint(f+.008,r),.058,0x51575b);
      }
    }
    const signEdge=segment([-64.79,10.85],[-65.52,11.08],1);
    const signY=ground(-65.15,10.97);
    beam("iron",signEdge.at(.38,signY-.06),signEdge.at(.38,signY+1.21),.048,0x8c8b83,true);
    signBoard("monteeCossaire",signEdge,.38,signY+1.00,.095,{thick:.02,rear:0x6b3a26});
    const garage=edges[5],g=garage.len;
    const apronBase=59.78,head=61.82;
    for(const [f1,f2] of [[.19,.475],[.5,.765]]){
      const a=g*f1,b=g*f2,u=(a+b)*.5;
      facadePanel(garage,"timber",a,b,apronBase,apronBase,head,head,color(0x4a3a2e),.035,true);
      for(let j=1;j<6;j++)fixtureBox(garage,"timber",u,mix(apronBase,head,j/6),.067,b-a,.022,.036,0x3a2e25);
      for(const p of [a,b])fixtureBox(garage,"timber",p,(head+apronBase)*.5,.083,.124,head-apronBase,.18,oak);
    }
    fixtureBox(garage,"timber",g*.46,head+.049,.087,g*.605,.163,.21,oak);
    // High rendered wall that holds the bank left of the yard, with its log rail (LazO7P, 2024).
    const bank=segment([-83,2.6],[-73.9,.24],1),out=bank.normal[1]>0?1:-1,bankBack=segment([-73.9,.24],[-83,2.6],1);
    for(let j=0;j<10;j++){
      const a=bank.len*j/10,b=bank.len*(j+1)/10;
      const foot=u=>{const [x,,z]=bank.at(u,0,out*.35);return ground(x,z)-.25;},top=u=>mix(62.45,62.95,u/bank.len);
      for(const [face,x0,x1] of [[bank,a,b],[bankBack,bank.len-b,bank.len-a]]){
        const at=u=>face===bank?u:bank.len-u;
        facadePanel(face,"aged",x0,x1,foot(at(x0)),foot(at(x1)),top(at(x0)),top(at(x1)),color(0xc6c1b1),.12);
      }
      beam("aged",bank.at(a,top(a)+.03),bank.at(b,top(b)+.03),.34,0xa9a598,false,.09);
      if(j%2===0)beam("timber",bank.at(a+.1,top(a)),bank.at(a+.1,top(a)+.78),.1,0x8a8176);
      for(const h of [.32,.68])beam("timber",bank.at(a,top(a)+h),bank.at(b,top(b)+h),.045,0x978c7f,false,.13);
    }
    const ledge=[[-76.66,11.50],[-74.12,10.95],[-72.27,10.29],[-66.40,8.03]];
    for(let k=1;k<ledge.length;k++){
      const e=segment(ledge[k-1],ledge[k],-1),l=e.len;
      const y=u=>{const [x,,z]=e.at(u,0,-.32);return ground(x,z)+.26;};
      const N=Math.max(2,Math.ceil(l/.65));
      for(let j=0;j<N;j++){
        const a=l*j/N,b=l*(j+1)/N;
        facadePanel(e,"stone",a,b,y(a)-.67,y(b)-.67,y(a),y(b),color(0xb6ad9b),.025);
        beam("stone",e.at(a,y(a),-.03),e.at(b,y(b),-.03),.084,0xbfb9aa);
      }
      if(k>2)continue;
      for(const f of [0,.5,1])beam("timber",e.at(l*f,y(l*f)-.02),e.at(l*f,y(l*f)+.76),.095,0x817765);
      for(const h of [.34,.72])beam("timber",e.at(0,y(0)+h),e.at(l,y(l)+h),.092,0xa9a28e);
    }
    break;
  }
  case 45: {
    const { edges } = _site;
    // Shallow projecting ends of the stacked horizontal timbers.
    for(const e of edges){
      const corners=[e.a,e.b];
      for(const [end,p] of corners.entries()){
        const u=end?e.len:0;
        const up=edges.find(other=>other!==e&&(other.a===p||other.b===p));
        if(!up||Math.abs(up.along[0]*e.along[0]+up.along[1]*e.along[1])>.5)continue;
        for(let row=0;62.68+row*.194<p[2]-.22;row++){
          if(row%2===end)continue;
          fixtureBox(e,"timber",u+(end?.018:-.018),62.68+row*.194,.019,.222,.177,.188,
            row%3===0?0x6f6050:0x79664e);
        }
      }
    }
    const fence=[[188.87,36.66],[191.71,36.58],[194.77,37.16],[196.63,37.59],[198.88,38.17]];
    const rails=fence.map(([x,z],i)=>{
      const y=ground(x,z);
      const lean=i%2===0?.105:-.066;
      beam("timber",[x,y-.12,z],[x+lean,y+1.02,z+.075],.056,0xa8a38f,true);
      return [x+lean*.61,y+.60,z+.053];
    });
    for(let i=0;i<rails.length-1;i++)beam("timber",rails[i],rails[i+1],.048,0x96927d,true);
    break;
  }
  case 7: {
    const { center, roofTop } = _site;
    const { face, window, chimney } = _h;
    const e=face(.41,.91),rear=face(-.40,-.92),gable=face(.92,-.39);
    const wood=0x86725f;
    // Street View taBQjS / tD2nWT / cBqVvC (2024): the south front is white render under the balconies,
    // the three other walls grey roughcast with a darker plinth (MKbOq9, l5l04W, 49FxC9).
    for(const s of [rear,gable]){
      const g=u=>{const [x,,z]=s.at(u,0,.3);return ground(x,z);};
      facadePanel(s,"plaster",.02,s.len-.02,g(.02)-.2,g(s.len-.02)-.2,g(.02)+1.25,g(s.len-.02)+1.25,color(0x64676a),.025);
    }
    window(e,.08,56.9,.62,.9,0x7a6a58,true);
    // Upper balcony: red-brown boards on brackets, glazed doors with their shutters (8E_SH6).
    const redwood=0x8a5038,upper=58.1;
    fittedBalcony(e,4.9,upper,8.9,.92,redwood);
    for(const v of [1.7,4.2,6.6,8.5]){
      openGlazing(e,v,upper+1.02,.72,2.0,0x9c6a40,true);
      glazedShutters(e,v,upper+1.02,.72,2.0,redwood);
    }
    // Terrace of planks over a rendered room; the room leaves an open corner before the lower garden.
    const {batches}=_ctx,deck=55.55,grey=0x8b7c6c,white=0xf1ede2,xz=p=>[p[0],p[2]];
    const edge=[[-62.9,39.05],[-61.8,41],[-59.9,41.25],[-55.7,40.25],[-53.6,36.2],[-52.95,34.65]];
    const slab=[...edge,[-54.2,35.1]];
    polygonSurface(slab,batches.timber,color(0x7d7062),()=>deck);
    polygonSurface(slab,batches.plaster,color(0xe9e3d4),()=>deck-.3,true);
    for(let i=1;i<edge.length;i++){
      const s=segment(edge[i-1],edge[i],-1);
      facadePanel(s,"timber",0,s.len,deck-.32,deck-.32,deck+.02,deck+.02,color(0x6d6259));
      plankGuard(s,0,s.len,deck+.02,.03,grey,{seed:i*3,height:.98});
      if(i>3)continue;
      const g=u=>{const [x,,z]=s.at(u,0,.2);return ground(x,z)-.3;};
      facadePanel(s,"plaster",0,s.len,g(0),g(s.len),deck-.3,deck-.3,color(white),-.06);
      if(i===3)closedShutters(s,1.35,54.3,1.12,1.1,0xb49a7b,{leaves:2});
    }
    const side=segment(edge[3],[-59.2,37.4],-1);
    facadePanel(side,"plaster",0,side.len,52.6,52.6,deck-.3,deck-.3,color(white));
    // Openings of the ground floor under the terrace, orange wood.
    openGlazing(e,3.55,54.02,.9,2.12,0xb8743c,true);
    openGlazing(e,4.75,54.6,.75,1.0,0xb8743c,true);
    windowFrame(e,1.9,54.62,.4,.45,color(0xb8743c),false);
    // Pickets of the garden on the white wall, then down to the house.
    for(const [a,b,low] of [[[-55.55,40.2],[-51.3,38.15],53.05],[[-51.3,38.1],[-52.75,35.05],52.9]]){
      const f=segment(a,b,-1),n=Math.round(f.len/.19);
      for(const h of [.2,.68])fixtureBox(f,"timber",f.len/2,low+h,-.03,f.len,.07,.04,0x77706a);
      for(let i=0;i<n;i++)fixtureBox(f,"timber",f.len*(i+.5)/n,low+.46+noise(i*1.3)*.05,0,.1,.86+noise(i*1.3)*.1,.025,noise(i*2.9)>.5?0x9a928a:0x857d76);
    }
    // Outer stair along the gable, from the terrace to the lane.
    const flight=segment([-52.95,34.65],[-54.6,30.05],-1),low=ground(-54.7,30.2),steps=13;
    // Treads and risers from the guard to the wall of the house.
    for(let i=0;i<=steps;i++){
      const y=mix(deck,low,(i+1)/(steps+1)),u0=flight.len*i/steps,u1=flight.len*(i+1)/steps,tone=color(0xc9c5ba).multiplyScalar(.95+.1*noise(i*1.7));
      const rise=segment(xz(flight.at(u0,0,0)),xz(flight.at(u0,0,-1.42)),1);
      facadePanel(rise,"aged",0,rise.len,y,y,mix(deck,low,i/(steps+1)),mix(deck,low,i/(steps+1)),tone);
      if(i===steps)break;
      const [p,q,r,s]=[[u0,0],[u1,0],[u1,-1.42],[u0,-1.42]].map(([u,d])=>flight.at(u,y,d));
      topTri(batches.aged,p,q,r,tone,[[0,0],[.15,0],[.15,.6]]);
      topTri(batches.aged,p,r,s,tone,[[0,0],[.15,.6],[0,.6]]);
    }
    const slope=u=>mix(deck,low,(u/flight.len*steps+1)/(steps+1));
    facadePanel(flight,"plaster",0,flight.len,low-.3,low-.3,slope(0)+.12,slope(flight.len)+.12,color(white),.03);
    for(const h of [.25,.95])beam("timber",flight.at(0,slope(0)+h,.05),flight.at(flight.len,slope(flight.len)+h,.05),.06,grey);
    for(let i=0,n=Math.round(flight.len/.17);i<n;i++){
      const u=flight.len*(i+.5)/n;
      fixtureBox(flight,"timber",u,slope(u)+.55,.09,.1,.86,.025,color(grey).multiplyScalar(.82+.3*(i*7%5)/4));
    }
    beam("zinc",e.at(e.len-.1,60.3,.12),e.at(e.len-.1,ground(-64.1,39.7),.12),.05,0xb9c0c2,true);
    // 7:0 (Oct. 2024): one small window high in the bare wall.
    window(rear,.26,57.35,.86,.6,0x87715c);
    window(gable,.52,61.18,.55,.45,wood);
    chimney(center[0]+1.34,center[1]-.54,roofTop-.46,0x8c7d6c);
    break;
  }
  case 38:
    addRoadBarn(_site);
    break;
  }
  return true;
}
