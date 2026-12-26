// Garden of the chalet « Le Trédard » (24), from the orthophotograph: solar panels below the drive, hedge of the parking yard and the
// timber fence along the lower edge of the drive.
import { mix, seedRandom } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { ball, beam, box } from "../primitives.js";

export function addTredardGarden() {
  for(let k=0;k<5;k++){
    const x=-238.6+k*1.3,z=-94.2,g=ground(x,z);
    // Tilted about 30 degrees towards the south on a low timber frame.
    for(const dz of [.55,-.55])box("timber",x,g+(dz>0?.2:.5),z+dz,.08,dz>0?.4:1.0,.08,-.04,0x55493c);
    beam("paint",[x,g+.36,z+.69],[x,g+1.16,z-.69],1.2,0x263142,false,.05);
  }
  // PCRS: a clipped hedge closes the parking yard from the drive.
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
