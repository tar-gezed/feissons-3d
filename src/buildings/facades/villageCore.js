import { addGardenWall } from "../landmarks/gardenCorner.js";
import { addRoadBarn } from "../landmarks/roadBarn.js";
import { addPorchHouse } from "../landmarks/porchHouse.js";
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { beam, facadePanel, fittedBalcony, fixtureBox, openGlazing, polygonSurface, segment, topTri, windowFrame } from "../primitives.js";
import { signBoard } from "../signBoards.js";
import { closedShutters, createFacadeHelpers, glazedShutters, plankGuard } from "./helpers.js";

const HANDLED = new Set([5, 6, 7, 36, 38, 45, 58, 60, 114, 125, 127, 133, 141]);

export function buildVillageCoreFacade(model, _site, _ctx) {
  const number = model.number;
  if (!HANDLED.has(number)) return false;
  const _h = createFacadeHelpers(_site, _ctx.batches);
  switch (number) {
  case 6: {
    addPorchHouse(_site);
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
