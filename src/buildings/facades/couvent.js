import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { PORCH_FLOOR } from "../../world/saletteRow.js";
import {
  beam, fixtureBox, segment, setDoor, signedArea,
} from "../primitives.js";
import { addGardenCorner } from "../landmarks/gardenCorner.js";
import { createFacadeHelpers } from "./helpers.js";
import { addCartPorch } from "../landmarks/cartPorch.js";
import { addDoubleHouse } from "../landmarks/doubleHouse.js";
import { addRoadShed } from "../landmarks/roadShed.js";
import { addCouventGarage } from "../landmarks/couventGarage.js";
import { addLimeBarn } from "../landmarks/limeBarn.js";
import { addStoneGable46 } from "../landmarks/sharedPorch.js";
import { addLouvredHouse } from "../landmarks/louvredHouse.js";
import { addStoneHouseGarden } from "../landmarks/stoneHouse.js";

const HANDLED = new Set([16, 17, 46, 47, 48, 52, 53, 59, 78, 144, 146, 150, 154, 173, 174]);

export function buildCouventFacade(model, _site, _ctx) {
  const number = model.number;
  if (!HANDLED.has(number)) return false;
  const _h = createFacadeHelpers(_site, _ctx.batches);
  switch (number) {
  case 144: {
    addLouvredHouse();
    break;
  }
  case 47: {
    addCartPorch();
    break;
  }
  case 17: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { window, door } = _h;
    addLimeBarn(_ctx.geo.reconstructedRoofs.BATIMENT0000000216586893.mesh, edges);
    const front=edges[0];
    const anchor=front.at(front.len*.59,0,.14);
    const groundY=ground(anchor[0],anchor[2]),u=front.len*.59;
    door(front,.59,groundY+.018,1.29,1.72,0x958167);
    const archY=groundY+1.72;
    const frontFlip=front.along[1]*front.normal[0]-front.along[0]*front.normal[1]>0;
    for(let i=0;i<12;i++){
      const a=Math.PI*i/12,b=Math.PI*(i+1)/12;
      const p=(t,r,d)=>front.at(u+r*Math.cos(t),archY+r*.52*Math.sin(t),d);
      if(frontFlip)batches.stone.quad(p(a,.67,.103),p(b,.67,.103),p(b,.84,.121),p(a,.84,.121),color(0xb6a99a),[[0,0],[.4,0],[.4,.42],[0,.42]]);
      else batches.stone.quad(p(b,.67,.103),p(a,.67,.103),p(a,.84,.121),p(b,.84,.121),color(0xb6a99a),[[.4,0],[0,0],[0,.42],[.4,.42]]);
    }
    const shutter=77.28;
    fixtureBox(front,"timber",u,shutter,.036,1.73,1.56,.121,0x8e715a);
    for(const side of [-1,1]){
      const c=u+side*.43;
      fixtureBox(front,"timber",c,shutter,.102,.78,1.46,.077,0x97785e);
      const top=shutter+.61,bottom=shutter-.61;
      beam("timber",front.at(c-.346,side<0?bottom:top,.155),front.at(c+.346,side<0?top:bottom,.155),.078,0xa59375);
    }
    fixtureBox(front,"stone",u,shutter-.86,.146,1.93,.145,.34,0xa9a295);
    window(front,.88,groundY+1.46,.50,.78,0x837360);
    // Boarded door of the porch, in the rubble below the boards.
    const porch=edges[15];
    door(porch,.68,PORCH_FLOOR+.02,2.4,2.2,0xf0c08c);
    break;
  }
  case 48: {
    // Double plank door at the end of the lane side (MMMds5).
    const wall=_site.edges.filter(e=>e.normal[1]<-.7).sort((a,b)=>a.at(0,0)[0]-b.at(0,0)[0])[0],west=wall.at(0,0)[0]<wall.at(wall.len,0)[0],u=west?1:wall.len-1;
    const [x,,z]=wall.at(u,0,.4),foot=ground(x,z)+.03;
    setDoor(wall,u,foot,1.62,1.78,color(0xb39a80));
    break;
  }
  case 150: {
    const { edges } = _site;
    const e=edges[0],w=e.len,[x,,z]=e.at(w*.46,0,.14),low=ground(x,z);
    const floor=low+.052,lintel=Math.min(69.78,floor+2.00),timber=0x72604f;
    fixtureBox(e,"timber",w*.44,(floor+lintel)*.5,.054,1.15,lintel-floor,.146,0x8f765a);
    for(let i=0;i<7;i++)fixtureBox(e,"timber",w*.44+(i-3)*.148,(floor+lintel)*.5,.135,.134,lintel-floor-.046,.036,
      i%2?0x8e755a:0x997e61);
    fixtureBox(e,"timber",w*.44,lintel+.052,.184,1.34,.131,.18,timber);
    const u=w*.54,left=u-.55,right=u+.55,base=70.01,top=72.29;
    fixtureBox(e,"paint",u,(base+top)*.5,.039,1.20,top-base,.067,0x47423b);
    for(const x of [left,right])beam("timber",e.at(x,base,.121),e.at(x,top,.121),.118,timber);
    for(const z of [base,top])beam("timber",e.at(left,z,.122),e.at(right,z,.122),.109,timber);
    beam("timber",e.at(left,base,.136),e.at(right,top,.136),.112,0x8e7256);
    beam("timber",e.at(right,base,.151),e.at(left,top,.151),.102,0x816852);
    break;
  }
  case 174:
    addCouventGarage(_site,_ctx);
    break;
  case 59: {
    const { ring } = _site;
    const { door } = _h;
    const front=segment([-71.8,-32.6],[-66.2,-33.2],Math.sign(signedArea(ring))),w=front.len;
    const [x,,z]=front.at(w*.65,0,.16),base=ground(x,z)+.022;
    door(front,.65,base,.89,1.84,0x8d6e51);
    for(let i=0;i<5;i++)fixtureBox(front,"timber",w*.65+(i-2)*.162,base+.92,.155,.145,1.78,.027,
      [0x8e6e53,0x957456,0x8c6a50][i%3]);
    const ridge=w*.46;
    const y=u=>u<ridge?mix(67.59,68.64,u/ridge):mix(68.64,67.10,(u-ridge)/(w-ridge));
    for(const u of [-.19,w+.16]){
      beam("zinc",front.at(u,y(u)-.015,.28),front.at(ridge,68.63,.28),.087,0x8f9896);
    }
    const fence=segment([-73.81,-35.02],[-67.09,-35.29],1),n=Math.ceil(fence.len/.26);
    const foot=u=>{const [x,,z]=fence.at(u,0);return ground(x,z);};
    for(let j=0;j<n;j++){
      const u=fence.len*(j+.5)/n,y=foot(u),h=.80+.063*noise(j*.42);
      fixtureBox(fence,"timber",u,y+h*.5-.03,.02,.107,h,.071,color(j%4===0?0xa8a28c:0x969078).multiplyScalar(1.6));
    }
    for(const h of [.21,.62])for(let j=1;j<=6;j++){
      const a=fence.len*(j-1)/6,b=fence.len*j/6;
      beam("timber",fence.at(a,foot(a)+h,-.041),fence.at(b,foot(b)+h,-.041),.054,color(0x807966).multiplyScalar(1.6));
    }
    break;
  }
  case 78:
    addGardenCorner(_site);
    addDoubleHouse(_site.edges);
    break;
  case 173:
    addRoadShed(_site.edges);
    break;
  case 46: {
    addStoneGable46(-Math.sign(signedArea(_site.ring)),_ctx);
    addStoneHouseGarden();
    break;
  }
  }
  return true;
}
