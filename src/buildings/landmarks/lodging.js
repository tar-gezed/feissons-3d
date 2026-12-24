import { mix, seedRandom } from "../../core/utils.js";
import {
  ball,
  beam,
  box,
  faceToward,
  fittedBalcony,
  fixtureBox,
  openGlazing,
  piercedBaluster,
} from "../primitives.js";
import { carpentryWorkshopId } from "../roofs.js";
import { addMunicipalHouse } from "./municipalHouse.js";
import { addTerraceChalet } from "./terraceChalet.js";
import { addWorkshop } from "./workshop.js";
import { getBuildingContext } from "../context.js";
import { lodgingIds, lodgingById } from "./ids.js";

export { lodgingIds, lodgingById };

export function addLodgingFronts(sites, ctx = null) {
  const { geo, ground } = getBuildingContext(ctx);
  if(sites.get("next"))addTerraceChalet();
  const tredard=sites.get("tredard");
  if(tredard){
    const e=faceToward(tredard,[.12,.99]),w=e.len,m=w*.50;
    // Listing photos: honey-orange balconies with heart-cut balusters, raspberry shutters on a pale
    // gneiss ground storey, two long balconies on the south gable.
    const base=tredard.base,dark=0xc27a44,stone=0xd8d5cd;
    const carving=piercedBaluster();
    fittedBalcony(e,m,base+3.00,w*.93,1.45,dark,carving);
    fittedBalcony(e,m+.20,base+5.25,w*.71,1.30,dark,carving);
    for(const [f,door] of [[.16,true],[.39,false],[.61,true],[.82,false]]){
      const u=w*f;
      openGlazing(e,u,base+1.33,door?.92:1.14,door?2.08:1.38,0xa67b53,door);
      if(!door)for(const q of [-1,1]){
        fixtureBox(e,"timber",u+q*.83,base+1.33,.16,.47,1.40,.083,0x903f58);
        beam("timber",e.at(u+q*.83-.22,base+.79,.216),e.at(u+q*.83+.21,base+1.89,.216),.04,0x8e4e62);
      }
    }
    for(const [h,pts] of [[base+4.0,[.26,.51,.74]],[base+6.08,[.37,.60]]])for(const f of pts)openGlazing(e,w*f,h,.96,1.61,dark,true);
    // Savoie PCRS 5 cm: the red-roofed timber lean-to at the east end of the south front and the five
    // ground-mounted solar panels below the drive.
    {
      const y=ground(-224.5,-105.5);
      box("timber",-224.5,y+1.05,-105.5,2.8,2.1,5.8,-.08,0x6d5038);
      box("zinc",-224.5,y+2.28,-105.5,3.2,.12,6.2,-.08,0xa33a2e);
      for(let k=0;k<5;k++){
        const x=-238.6+k*1.3,z=-94.2,g=ground(x,z);
        // Tilted about 30 degrees towards the south on a low timber frame.
        for(const dz of [.55,-.55])box("timber",x,g+(dz>0?.2:.5),z+dz,.08,dz>0?.4:1.0,.08,-.04,0x55493c);
        beam("paint",[x,g+.36,z+.69],[x,g+1.16,z-.69],1.2,0x263142,false,.05);
      }
      // PCRS: a clipped hedge closes the parking yard from the drive, and a row of shrubs separates the
      // lawn south of the chalet from the loop.
      {
        const shrub=seedRandom(2417);
        const row=(pts,step,r0,r1)=>{
          for(let s=0;s<pts.length-1;s++){
            const [ax,az]=pts[s],[bx,bz]=pts[s+1],n=Math.max(1,Math.round(Math.hypot(bx-ax,bz-az)/step));
            for(let k=0;k<n;k++){
              const t=(k+shrub()*.5)/n,x=mix(ax,bx,t)+(shrub()-.5)*.2,z=mix(az,bz,t)+(shrub()-.5)*.2,r=r0+shrub()*(r1-r0);
              ball("hedge",x,ground(x,z)+r*.75,z,r,r*.95,r,0,[0x3f5a31,0x4f6a36,0x46603a][k%3]);
            }
          }
        };
        row([[-253.8,-112.2],[-250.6,-113.6],[-246,-114.2],[-242.9,-114.2]],.55,.42,.55);
        row([[-240.6,-102.2],[-233,-101.9],[-226.2,-101.6]],1.45,.45,.7);
      }
      // PCRS: a dark timber post-and-board fence follows the downhill (south) edge of the drive loop,
      // from the west curve to the lean-to, closing the garden from the meadow below.
      const line=[[-262,-102.4],[-256.1,-101.0],[-250,-99.0],[-243.8,-97.1],[-236,-95.9],[-228,-95.1],[-225.5,-94.95]];
      for(let s=0;s<line.length-1;s++){
        const [ax,az]=line[s],[bx,bz]=line[s+1],len=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.round(len/2.1));
        const yaw=-Math.atan2(bz-az,bx-ax);
        for(let k=0;k<=n;k++){
          const x=ax+(bx-ax)*k/n,z=az+(bz-az)*k/n,g=ground(x,z);
          if(k>0||s===0)box("timber",x,g+.5,z,.11,1.15,.11,yaw,0x4a3f33);
          if(k===n)continue;
          const x1=ax+(bx-ax)*(k+1)/n,z1=az+(bz-az)*(k+1)/n,g1=ground(x1,z1);
          for(const h of [.32,.62,.92])beam("timber",[x,g+h,z],[x1,g1+h,z1],.09,0x54473a);
        }
      }
    }
    const side=faceToward(tredard,[-.99,.12]);
    fittedBalcony(side,side.len*.51,base+3.01,side.len*.84,1.09,dark,carving);
    for(const f of [.24,.51,.77])openGlazing(side,side.len*f,base+4.02,.98,1.57,dark,true);
    fixtureBox(side,"timber",side.len*.33,base+.91,.105,2.48,2.0,.146,0x564b40);
    fixtureBox(side,"stone",side.len*.15,base+.98,.17,.46,2.05,.35,stone);
    fixtureBox(side,"stone",side.len*.51,base+.98,.17,.41,2.05,.35,stone);
    carving.dispose();
  }
  if(sites.has("schoolWest"))addMunicipalHouse();
  const workshop=sites.get("schoolSoutheast");
  if(workshop)addWorkshop(workshop,geo.reconstructedRoofs[carpentryWorkshopId].trim);
}
