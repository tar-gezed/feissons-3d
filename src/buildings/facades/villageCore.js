import { addRoadBarn } from "../landmarks/roadBarn.js";
import { addPorchHouse } from "../landmarks/porchHouse.js";
import { color } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { beam, fixtureBox } from "../primitives.js";
import { createFacadeHelpers } from "./helpers.js";

const HANDLED = new Set([5, 6, 36, 38, 45, 60, 114, 125, 127, 133]);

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
  case 38:
    addRoadBarn(_site);
    break;
  }
  return true;
}
