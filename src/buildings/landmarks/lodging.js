import { clamp, color, mix, seedRandom } from "../../core/utils.js";
import {
  archFace,
  ball,
  beam,
  box,
  faceToward,
  fittedBalcony,
  fixtureBox,
  object,
  openGlazing,
  piercedBaluster,
  segment,
  sphereGeometry,
  windowFrame,
} from "../primitives.js";
import { carpentryWorkshopId } from "../roofs.js";
import { basin } from "./heritage.js";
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
  const nw=sites.get("schoolNorthwest");
  if(nw){
    const e=faceToward(nw,[.2,.99]),w=e.len;
    // South front from Street View n21lflZk (2024): columns projected on the wall, heights scaled on the
    // ground-to-apex span. Low cellar storey with an arched door and a woodpile, a gallery at 2.85 m with
    // outside stairs at both ends, a shorter balcony at 5.1 m, brown plank shutters, white render.
    {
      const F=segment([-31.9,-14.2],[-50.3,-9.0],1),g=u=>{const [x,,z]=F.at(u,0,.5);return ground(x,z);},gStair=u=>{const [x,,z]=F.at(u,0,1.25);return ground(x,z);};
      const y0=58.5,rail=0x8a7a68,sh=0x8b6448;
      const shutterPair=(u,yc,ww,hh)=>{
        fixtureBox(F,"timber",u,yc,.045,ww+.12,hh+.12,.06,0x5a402c);
        fixtureBox(F,"glass",u,yc,.08,ww,hh,.04,0x2e3842);
        fixtureBox(F,"timber",u,yc,.105,.045,hh,.03,0x5a402c);
        for(const s of [-1,1])fixtureBox(F,"timber",u+s*(ww*.72),yc,.09,ww*.44,hh,.05,sh);
      };
      fittedBalcony(F,6.3,y0+2.85,4.6,1.15,rail);
      fittedBalcony(F,6.35,y0+5.1,3.7,1.0,rail);
      fittedBalcony(F,9.2,y0+2.75,1.6,.9,0xe8e4da);
      fittedBalcony(F,9.2,y0+5.0,1.6,.9,0xe8e4da);
      openGlazing(F,9.2,y0+2.75+.98,.88,1.96,0x5c4636,true);
      openGlazing(F,9.2,y0+5.0+.98,.88,1.96,0x5c4636,true);
      shutterPair(6.6,y0+5.95,.9,1.8);shutterPair(6.6,y0+3.6,.9,1.5);
      shutterPair(4.0,y0+3.75,.85,1.8);shutterPair(2.0,y0+3.95,1.0,1.1);
      shutterPair(3.9,y0+6.55,.9,.95);shutterPair(11.4,y0+8.4,.6,.7);shutterPair(10.0,y0+8.4,.6,.7);
      const ad=6.2,ab=g(ad);
      fixtureBox(F,"timber",ad,ab+.6,.05,.9,1.2,.08,0x8a5e3e);
      for(let k=0;k<=6;k++){const t=Math.PI*k/6;fixtureBox(F,"plaster",ad+Math.cos(t)*.52,ab+1.2+Math.sin(t)*.42,.06,.2,.16,.1,0xd8d2c4);}
      for(let r=0;r<6;r++)for(let c=0;c<5;c++){
        const [x,,z]=F.at(4.25+c*.3,0,.45);
        object(sphereGeometry,"timber",x,g(4.8)+.15+r*.27,z,.14,.13,.4,F.yaw+Math.PI/2,color(0x9a7652).multiplyScalar(.85+.3*((r*7+c*3)%5)/5));
      }
      fixtureBox(F,"timber",3.5,g(3.5)+.975,.06,.95,1.95,.10,0x6b4a33);
      const flight=(u0,u1,top)=>{
        const g0=gStair(u0),n=Math.max(4,Math.round((top-g0)/.19));
        for(let i=0;i<=n;i++){
          const u=mix(u0,u1,i/n),yy=mix(g0,top,i/n);
          fixtureBox(F,"timber",u,yy-.03,1.25,Math.abs(u1-u0)/n+.04,.05,.95,0x8f7b63);
        }
        for(const d of [.85,1.65]){
          beam("timber",F.at(u0,g0-.06,d),F.at(u1,top-.06,d),.10,0x6e553f);
          const [px,,pz]=F.at(u1,0,d);
          beam("timber",[px,ground(px,pz)-.05,pz],F.at(u1,top-.03,d),.09,0x6e553f);
        }
        beam("timber",F.at(u0,g0+.95,1.7),F.at(u1,top+.95,1.7),.04,rail);
        for(let i=0;i<=4;i++){const u=mix(u0,u1,i/4),yy=mix(g0,top,i/4);beam("timber",F.at(u,yy,1.7),F.at(u,yy+.95,1.7),.035,rail);}
      };
      flight(1.2,3.9,y0+2.85);flight(11.2,8.6,y0+2.75);
      // West half, hidden by the bush in n21lfl, from UvUQ2P (columns projected, u 13.4-18.3 m).
      fittedBalcony(F,15.85,y0+5.1,4.9,1.15,rail);
      fittedBalcony(F,15.9,y0+2.85,4.8,1.15,rail);
      fixtureBox(F,"timber",14.0,y0+6.05,.06,.9,1.9,.10,0x7b5134);
      shutterPair(16.4,y0+6.2,.8,1.2);shutterPair(15.4,y0+3.8,.7,1.0);shutterPair(13.2,y0+8.4,.6,.7);
      fixtureBox(F,"timber",17.6,y0+3.85,.06,.85,1.9,.10,0x7b5134);
      flight(18.7,16.6,y0+2.85);
    }
    const p=e.at(w*.5,0,.13);ground(p[0],p[2]);
    const projection=([x,z])=>(x-e.a[0])*e.along[0]+(z-e.a[1])*e.along[1];
    const front=nw.edges.filter(q=>q.normal[0]*e.normal[0]+q.normal[1]*e.normal[1]>.995);
    const bands=front.map(q=>[projection(q.a),projection(q.b),q.a[2],q.b[2]])
      .map(([a,b,ha,hb])=>a<=b?[a,b,ha,hb]:[b,a,hb,ha]);
    const roofAt=(u)=>{
      const span=bands.find(([a,b])=>u>=a-.025&&u<=b+.025);
      return span?mix(span[2],span[3],clamp((u-span[0])/(span[1]-span[0]))):nw.roofTop-3.9;
    };
    const peak=bands.flatMap(([a,b,ha,hb])=>[[a,ha],[b,hb]]).sort((a,b)=>b[1]-a[1])[0];
    const bottom=peak[1]-2.61;
    const u=peak[0];
    for(const [offset,width] of [[-1.35,.65],[0,.79],[1.30,.64]]){
      const w=u+offset;
      const h=Math.min(peak[1]-1.55,roofAt(w-width*.5)-.53,roofAt(w+width*.5)-.53);
      if(h>bottom+.42)windowFrame(e,w,h,width,.68,color(0x937457),false);
    }
    for(const d of [-2.06,-.60,.66,2.08]){
      const w=u+d,top=Math.min(roofAt(w-.10),roofAt(w+.10))-.17;
      if(top>bottom+.14)fixtureBox(e,"timber",w,(top+bottom)*.5,.092,.12,top-bottom,.13,0xa17c54);
    }
    const left=Math.max(.17,u-2.37),right=Math.min(e.len-.17,u+2.37);
    beam("timber",e.at(left,bottom,.084),e.at(right,bottom,.084),.10,0xa38057);
    beam("timber",e.at(u,bottom,.105),e.at(u,roofAt(u)-.15,.105),.14,0x99704f);
  }
  const workshop=sites.get("schoolSoutheast");
  if(workshop)addWorkshop(workshop,geo.reconstructedRoofs[carpentryWorkshopId].trim);
}

export function addPhotoVerifiedBuildings(sites, ctx = null) {
  const { ground } = getBuildingContext(ctx);
  const presbytery=sites.get("presbytery");
  if(presbytery){
    const north=faceToward(presbytery,[-.39,-.92]);
    const south=faceToward(presbytery,[.39,.92]);
    const west=faceToward(presbytery,[-.92,.39]);
    const base=presbytery.base;
    const wood=color(0x493a31);
    if(north){
      for(const f of [.25,.50,.75])windowFrame(north,north.len*f,base+5.25,.87,1.21,wood,true);
      archFace(north,north.len*.38,base+.14,.94,2.02,"timber",0xa5a08e,.18);
      const p=north.at(north.len*.76,0,1.23);basin(p[0], p[2], "water", ctx);
    }
    if(west){
      for(let row=0;row<2;row++)for(const f of [.12,.28,.47,.65,.86]){
        const y=base+2.83+row*2.55;
        windowFrame(west,west.len*f,y,.69,1.08,wood,row===1||f<.8);
      }
      for(const f of [.08,.40,.74,.93]){
        const p=west.at(west.len*f,0,.08);const low=ground(p[0],p[2]);
        if(low+.66<base+1.95)windowFrame(west,west.len*f,low+.62,.83,.79,wood,false);
      }
    }
    if(south){
      for(const f of [.25,.74])for(const h of [base+2.77,base+5.25])windowFrame(south,south.len*f,h,.74,1.13,wood,true);
    }
    for(const [dx,dz] of [[-.31,-.24],[.30,-.10],[.31,.27]]){
      const x=presbytery.center[0]+dx*10,z=presbytery.center[1]+dz*12;
      box("plaster",x,presbytery.roofTop+.195,z,.68,2,.68,-Math.atan2(presbytery.axis[1],presbytery.axis[0]),0xe8e6dc);
      box("slate",x,presbytery.roofTop+1.24,z,.82,.10,.82,-Math.atan2(presbytery.axis[1],presbytery.axis[0]),0x686764);
    }
  }
}
