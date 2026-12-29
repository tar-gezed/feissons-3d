import { addRoadBarn } from "../landmarks/roadBarn.js";
import { addPorchHouse } from "../landmarks/porchHouse.js";
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { beam, facadePanel, fittedBalcony, fixtureBox, openGlazing, polygonSurface, segment, topTri, windowFrame } from "../primitives.js";
import { closedShutters, createFacadeHelpers, glazedShutters, plankGuard } from "./helpers.js";

const HANDLED = new Set([5, 6, 7, 36, 38, 45, 60, 114, 125, 127, 133]);

export function buildVillageCoreFacade(model, _site, _ctx) {
  const number = model.number;
  if (!HANDLED.has(number)) return false;
  const _h = createFacadeHelpers(_site, _ctx.batches);
  switch (number) {
  case 6: {
    addPorchHouse(_site);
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
            color(row%3===0?0x8a6038:0xa0713f).multiplyScalar(1.45));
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
    const redwood=color(0xa85c38).multiplyScalar(1.6),upper=58.1;
    fittedBalcony(e,4.9,upper,8.9,.92,redwood);
    for(const v of [1.7,4.2,6.6,8.5]){
      openGlazing(e,v,upper+1.02,.72,2.0,0x9c6a40,true);
      glazedShutters(e,v,upper+1.02,.72,2.0,redwood);
    }
    // Terrace of planks over a rendered room; the room leaves an open corner before the lower garden.
    const {batches}=_ctx,deck=55.55,grey=color(0x988a78).multiplyScalar(1.4),white=0xf1ede2,xz=p=>[p[0],p[2]];
    const edge=[[-62.9,39.05],[-61.8,41],[-59.9,41.25],[-55.7,40.25],[-53.6,36.2],[-52.95,34.65]];
    const slab=[...edge,[-54.2,35.1]];
    polygonSurface(slab,batches.timber,color(0x8d8070).multiplyScalar(1.3),()=>deck);
    polygonSurface(slab,batches.plaster,color(0xe9e3d4),()=>deck-.3,true);
    for(let i=1;i<edge.length;i++){
      const s=segment(edge[i-1],edge[i],-1);
      facadePanel(s,"timber",0,s.len,deck-.32,deck-.32,deck+.02,deck+.02,color(0x7d7268).multiplyScalar(1.3));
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
      for(let i=0;i<n;i++)fixtureBox(f,"timber",f.len*(i+.5)/n,low+.46+noise(i*1.3)*.05,0,.1,.86+noise(i*1.3)*.1,.025,color(noise(i*2.9)>.5?0x9a928a:0x857d76).multiplyScalar(1.4));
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
