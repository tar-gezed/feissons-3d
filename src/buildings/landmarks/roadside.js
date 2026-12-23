import { addFountainCorner } from "./fountainCorner.js";
import { addCouventKerb } from "./couventKerb.js";
import { BAY_WALL, CAR_PARK_WALL } from "../../world/carPark.js";
import { YARD_WALL } from "../../world/hayBarn.js";
import { BED_WALL, RAIL_WALL, REED_WALL } from "../../world/villardGarden.js";
import { clamp, color, mix, noise, seedRandom } from "../../core/utils.js";
import {
  beam,
  benchAt,
  box,
  facadePanel,
  fixtureBox,
  segment,
  sign,
  topTri,
} from "../primitives.js";
import { copingStones, rock, rubbleWall } from "../stonework.js";
import { bindBuildings, getBuildingContext } from "../context.js";
import { addCellarRuin } from "./cellarRuin.js";
import { addChurch } from "./church.js";
import { addChapels } from "./chapels.js";
import { addCivicCampus, addVillageHall } from "./civic.js";
import { addCoveredBasins, basin, crossPlatform, cupuleStones } from "./heritage.js";
import { addGardenFences } from "./fences.js";
import { addShrubs } from "./planting.js";
import { addLodgingFronts, addPhotoVerifiedBuildings } from "./lodging.js";

export function addMainRoadEdges(ctx = null) {
  const { batches, ground } = ctx ? bindBuildings(ctx) : getBuildingContext();
  // Local Lambert-93 coordinates of the road-facing edge. Keep the full
  // structure behind that edge and leave gaps at access roads and trails.
  const runs=[
    {style:"concrete",height:.23,depth:.36,side:1,
     line:[[86.2,366],[92.8,373],[97.4,381],[100.9,389],[102.9,398],
           [104.9,410],[107.1,421],[110.9,433],[115.7,446]]},
    {style:"riprap",height:1.18,depth:.75,side:-1,
     line:[[92.0,361.0],[97.0,366.5],[102.0,372.8],[104.8,378.5],[106.2,382.2]]},
    {style:"riprap",height:.88,depth:.72,side:-1,
     line:[[110.2,399.7],[111.2,405],[112.2,410],[113.8,415.2]]},
    {style:"mountain",height:.68,depth:.46,side:-1,
     line:[[-30.7,275.9],[-29.0,280.2],[-27.1,284.0],[-26.8,285.4],[-24.4,292.1],[-23.2,296.0]]},
    {style:"stone",height:.56,depth:.37,side:1,
     line:[[-41.0,276.0],[-44.4,272.6],[-47.2,271.7]],rail:"garden"},
    {style:"stone",height:.78,depth:.40,side:1,
     line:[[-117.4,250.7],[-119.1,249.2],[-122.0,245.6],[-125.0,241.6],[-128.1,238.2],[-130.2,235.4]]},
    {rail:"wood",height:.68,side:-1,
     line:[[-123.6,253.2],[-125.5,250.5],[-128.9,246.5],[-132.5,242.4],[-134.5,240.3]]},
    {rail:"steel",height:.64,
     line:[[-219.7,102.5],[-220.6,105.0],[-219.6,107.5],[-217.6,110.3],[-214.3,113.8]]},
    {style:"stone",height:.55,depth:.37,side:-1,
     line:[[-42.4,2.7],[-39.2,1.5],[-36.3,.55],[-32.9,-.45],[-29.5,-1.5],[-27.0,-2.0]]},
    {style:"concrete",height:.16,depth:.25,side:1,
     line:[[11.8,-.72],[15.4,-.63],[19.0,-.55],[21.6,-.42]],rail:"wire"},
    {style:"stone",height:.53,depth:.35,side:1,
     line:[[85.3,-30.7],[82.8,-33.0],[80,-36.2],[77.4,-37.9]]},
    {rail:"wood",height:.58,side:-1,
     line:[[-153.9,-76.6],[-150.9,-75.2],[-148.1,-73.1],[-145.2,-70.3],[-142.7,-67.5]]},
    {style:"stone",height:.36,depth:.29,side:1,
     line:[[-108.1,-79.7],[-108.3,-82.0],[-108.5,-84.1]]}
  ];
  const palette={
    concrete:["aged",0xaeada6,0xb6b5ad],
    stone:["stone",0xa9a391,0xb0a793], mountain:["stone",0x9d9d91,0x97968b],
    riprap:["stone",0xc2c1b7,0xb0ada0]
  };
  const railStyle={
    wood:["timber",0x96836b,.13,2.35], steel:["zinc",0x929b9d,.22,2.05],
    garden:["iron",0x51534e,.043,1.65], wire:["iron",0x727c64,.018,2.1]
  };
  const random=seedRandom(98601);
  // Two transverse drains at the thresholds visible in the Salette panoramas.
  const drains=[
    [[-111.65,-75.75],[-109.00,-75.94]],
    [[-112.42,-99.38],[-109.80,-99.57]]
  ];
  for(const [start,end] of drains){
    const e=segment(start,end,1);
    const n=Math.ceil(e.len/.14);
    const grateWidth=.14;
    for(let i=0;i<n;i++){
      const a=i*e.len/n,b=(i+1)*e.len/n;
      const corner=(u,d)=>{
        const [x,,z]=e.at(u,0,d);
        return [x,ground(x,z)+.026,z];
      };
      const p=corner(a,-grateWidth*.5),q=corner(b,-grateWidth*.5);
      const r=corner(b,grateWidth*.5),s=corner(a,grateWidth*.5);
      const shade=color(i%2?0x5d5e59:0x40413d);
      topTri(batches.iron,p,q,r,shade,[[0,0],[1,0],[1,1]]);
      topTri(batches.iron,p,r,s,shade,[[0,0],[1,1],[0,1]]);
    }
  }
  for(const run of runs){
    const {line,style,height,depth=.1,side=1,rail}=run;
    const material=palette[style];
    const railInfo=railStyle[rail];
    for(let i=1;i<line.length;i++){
      const e=segment(line[i-1],line[i],side);
      const foot=(u)=>{
        const [x,,z]=e.at(u,0,0);
        return ground(x,z);
      };
      const wallTop=(u)=>foot(u)+height;
      const batter=style==="mountain"?.18:0;
      if(style==="riprap"){
        const columns=Math.max(2,Math.ceil(e.len/.55));
        for(let course=0;course<4;course++){
          for(let j=0;j<columns;j++){
            if(course>1&&random()<.23)continue;
            const stagger=course%2?.18:0;
            const u=(j+mix(.22,.65,random())+stagger)*e.len/columns;
            const size=mix(.63,1.26,random());
            const [x,,z]=e.at(u,0,-.45-course*.22-mix(0,.18,random()));
            const bank=ground(x,z);
            const heightOffset=height*mix(-.13,.025,random());
            const y=Math.min(bank+heightOffset,foot(u)+height*(.08+course*.23));
            const shade=color(material[1]).multiplyScalar(mix(.82,1.17,random()));
            rock(x,y,z,.38*size,height*.22*size,.35*size,
              e.yaw+mix(-.85,.85,random()),shade);
          }
        }
      }else if(material){
        const [mat,wall,cap]=material;
        const n=Math.ceil(e.len/.68);
        for(let j=0;j<n;j++){
          const a=j*e.len/n,b=(j+1)*e.len/n,ya=wallTop(a),yb=wallTop(b);
          const shade=color(wall).multiplyScalar(mix(.92,1.06,random()));
          const p=e.at(a,ya,-batter),q=e.at(b,yb,-batter),r=e.at(b,yb,-depth),s=e.at(a,ya,-depth);
          const lowA=e.at(a,ya-height-.30),lowB=e.at(b,yb-height-.30);
          const wallUV=[[a*.52,lowA[1]*.58],[b*.52,lowB[1]*.58],[b*.52,yb*.58],[a*.52,ya*.58]];
          if(side===1)batches[mat].quad(lowB,lowA,p,q,shade,[wallUV[1],wallUV[0],wallUV[3],wallUV[2]]);
          else batches[mat].quad(lowA,lowB,q,p,shade,wallUV);
          const backA=e.at(a,ya-height-.30,-depth),backB=e.at(b,yb-height-.30,-depth);
          const backUV=[[a*.52,backA[1]*.58],[b*.52,backB[1]*.58],[b*.52,yb*.58],[a*.52,ya*.58]];
          if(side===-1)batches[mat].quad(backB,backA,s,r,shade,[backUV[1],backUV[0],backUV[3],backUV[2]]);
          else batches[mat].quad(backA,backB,r,s,shade,backUV);
          if((i===1&&j===0)||(i===line.length-1&&j===n-1)){
            const isStart=j===0&&i===1;
            const [u,y,top,back,bottom]=isStart?[a,ya,p,s,lowA]:[b,yb,q,r,lowB];
            const backBot=e.at(u,y-height-.30,-depth);
            if(isStart?side===1:side===-1)batches[mat].quad(top,back,backBot,bottom,shade);
            else batches[mat].quad(bottom,backBot,back,top,shade);
          }
          const uv=[[a*.65,0],[b*.65,0],[b*.65,.25],[a*.65,.25]];
          topTri(batches.aged,p,q,r,color(cap),uv.slice(0,3));
          topTri(batches.aged,p,r,s,color(cap),[uv[0],uv[2],uv[3]]);
        }
      }
      // Dry-stone walls end on uneven flat stones, never on a straight edge.
      if(style==="stone"||style==="mountain")copingStones(e,-.04,e.len+.04,wallTop,-depth*.5-batter*.5,depth+batter*.6,0xaca698,9860+i*7+Math.round(Math.abs(line[0][0])));
      if(!railInfo)continue;
      const [mat,shade,width,spacing]=railInfo;
      const base=(u)=>foot(u)+(material?height:0);
      const h=material?(rail==="wire"?.70:.59):height;
      const at=(u,y)=>e.at(u,base(u)+y,-depth*.48);
      const n=Math.ceil(e.len/spacing);
      for(let j=0;j<n;j++){
        const a=j*e.len/n,b=(j+1)*e.len/n;
        const post=rail==="steel"?.086:rail==="wood"?.12:.037;
        beam(rail==="steel"?"iron":mat,at(a,-.14),at(a,h+.035),post,shade);
        if(i===line.length-1&&j===n-1)beam(mat,at(b,-.14),at(b,h+.035),post,shade);
        if(rail==="steel"){
          const [x,,z]=at((a+b)*.5,h);
          const angle=Math.atan2(-(line[i][1]-line[i-1][1]),line[i][0]-line[i-1][0]);
          // Two rounded folds and a recessed strip suggest the profile of the galvanised rail.
          beam(mat,at(a,h),at(b,h),width,shade,false,.055);
          for(const lift of [-.068,.071]){
            beam(mat,at(a,h+lift),at(b,h+lift),.058,0xb1b8b6,false,.068);
          }
          box("iron",x,base((a+b)*.5)+h,z,.05,.04,.08,angle,0x687475);
        }else{
          beam(mat,at(a,h),at(b,h),width,shade);
          if(rail==="garden"||rail==="wire"){
            beam(mat,at(a,h*.15),at(b,h*.15),width*.65,shade);
            const bars=Math.ceil((b-a)/(rail==="wire"?.26:.17));
            for(let k=1;k<bars;k++){
              const u=mix(a,b,k/bars);
              beam(mat,at(u,h*.15),at(u,h),rail==="wire"?.008:.012,shade);
            }
            if(rail==="wire")for(const level of [.38,.58,.77])beam(mat,at(a,h*level),at(b,h*level),.009,shade);
          }
        }
      }
    }
  }
}

export function addMaterialStacks(ctx = null) {
  const { ground } = getBuildingContext(ctx);
  // Stored materials around shed 104 (Savoie PCRS 5 cm): two piles of rusted corrugated sheets, a pile
  // laid crosswise to the west, sawn planks on bearers, a stack of pale sheets and a small plank pile.
  const pile=(x,z,len,wid,h,yaw,mat,shade,layers)=>{
    const g=Math.min(ground(x-len/2,z),ground(x+len/2,z),ground(x,z-wid/2),ground(x,z+wid/2));
    for(let k=0;k<layers;k++){
      const s=color(shade).multiplyScalar(.9+.18*noise(x*3+k));
      box(mat,x,g+.08+h*(k+.5)/layers,z,len*(1-.02*k),h/layers*.9,wid*(1-.03*k),yaw,s.getHex());
    }
    for(const f of [-.35,0,.35])box("timber",x+Math.cos(-yaw)*len*f,g+.04,z+Math.sin(-yaw)*len*f,.12,.08,wid*1.05,yaw,0x6b5038);
  };
  pile(-208.3,-192.6,6.0,1.25,.45,.03,"rustedZinc",0x9c6a4b,5);
  pile(-207.8,-190.1,6.2,1.3,.4,.03,"rustedZinc",0x8f6450,4);
  pile(-213.0,-187.9,2.6,5.2,.5,-.06,"rustedZinc",0x946a52,5);
  pile(-201.2,-191.9,6.0,2.3,.55,.03,"timber",0xb89b74,6);
  pile(-196.4,-192.4,3.6,1.3,.5,.03,"zinc",0xc9cccc,4);
  pile(-202.5,-184.6,2.0,1.4,.35,.03,"timber",0xa98a64,3);
}

export function addRoadsideWalls(ctx = null) {
  const { batches, ground, terrainGrids } = ctx ? bindBuildings(ctx) : getBuildingContext();
  addMaterialStacks(ctx);
  addCellarRuin(ctx);
  addCouventKerb();
  addFountainCorner();
  // Cross-drain at the north end of the old Villard street.
  const drain=segment([-103.25,285.62],[-97.46,284.43],1);
  // Use the same vertex heights and diagonal as the 2 m village terrain mesh.
  const village=terrainGrids.get("village"),[xMin,zMin,xMax,zMax]=village.box;
  const dx=(xMax-xMin)/Math.ceil((xMax-xMin)/2),dz=(zMax-zMin)/Math.ceil((zMax-zMin)/2);
  const grate=(u,v,lift)=>{
    const [x,,z]=drain.at(u,0,v);
    const x0=xMin+Math.floor((x-xMin)/dx)*dx,z0=zMin+Math.floor((z-zMin)/dz)*dz;
    const f=(x-x0)/dx,g=(z-z0)/dz;
    const a=ground(x0,z0),b=ground(x0,z0+dz),c=ground(x0+dx,z0+dz),d=ground(x0+dx,z0);
    const height=Math.abs(a-c)<Math.abs(b-d)
      ? a+(c-a)*Math.min(f,g)+(f<g?(b-a)*(g-f):(d-a)*(f-g))
      : f+g<=1?a+(d-a)*f+(b-a)*g:c+(b-c)*(1-f)+(d-c)*(1-g);
    return [x,height+lift,z];
  };
  const slots=Math.ceil(drain.len/.080);
  for(let i=0;i<slots;i++){
    const a=drain.len*i/slots,b=drain.len*(i+1)/slots;
    const p=grate(a,-.096,.018),q=grate(b,-.096,.018),r=grate(b,.096,.018),s=grate(a,.096,.018);
    topTri(batches.paint,p,q,r,color(0x302f2b),[[0,0],[1,0],[1,1]]);
    topTri(batches.paint,p,r,s,color(0x302f2b),[[0,0],[1,1],[0,1]]);
    const m=(a+b)*.5;
    beam("iron",grate(a,-.087,.026),grate(m,0,.029),.021,0x828783);
    beam("iron",grate(m,0,.029),grate(a,.087,.026),.021,0x828783);
    if(i%4===0){
      const end=drain.len*Math.min(i+4,slots)/slots;
      for(const v of [-.098,.098])beam("iron",grate(a,v,.026),grate(end,v,.026),.022,0x868984);
    }
  }
  const walls=[
    {material:"stone",body:0xb6b1a4,cap:0xaaa597,thickness:.34,
     line:[[-63.4,303.6,-24.75],[-61.4,301.4,-24.75],[-59.4,298.9,-24.85],[-56.8,296.6,-24.95],
       [-54.4,295.6,-24.98],[-51.8,294.3,-25.0],[-49.9,293.4,-25.05]]},
    {material:"aged",body:0xa8a294,cap:0xaea899,thickness:.24,line:YARD_WALL}, // lawn of the hay barn 136
    // Gardens of house 41 at Le Villard (world/villardGarden.js).
    {material:"stone",body:0xa9a8a2,cap:0x9a978f,thickness:.34,line:REED_WALL},
    {material:"stone",body:0x959590,cap:0x85827b,thickness:.34,line:RAIL_WALL},
    {material:"stone",body:0xa3a29c,cap:0x94918a,thickness:.3,line:BED_WALL},
    // Terrace of 7, landing of the stair, low wall of the car park (8E_SH6, cBqVvC, Oct. 2024).
    {material:"plaster",body:0xefece2,cap:0xcfcabd,thickness:.3,line:[[-55.65,40.35,53.05],[-51.25,38.2,53.0]]},
    {material:"aged",body:0xc6c5be,cap:0xb8b7af,thickness:.3,line:[[-51.25,38.2,52.7],[-49.8,37.3,52.65],[-48.4,36.45,52.6]]},
    {material:"stone",body:0xe6e1d6,cap:0xcfcabd,thickness:.38,line:CAR_PARK_WALL},
    {material:"aged",body:0xc9c5b9,cap:0xd6d3c8,thickness:.32,line:BAY_WALL},
    {material:"stone",body:0xe6e1d6,cap:0xcfcabd,thickness:.36,line:[[-48.85,35.35,52.7],[-43.45,33.85,51.95]]},
    {material:"stone",body:0xe6e1d6,cap:0xcfcabd,thickness:.36,line:[[-43.6,34.95,51.95],[-43.45,33.85,51.95]]},
    {material:"stone",body:0x9d978b,cap:0xb9b4a6,thickness:.36,fence:true,
     line:[[51.2,115.6,35.26],[55,117.9,35.27],[59,120.35,35.32],[64,123.12,35.26],
       [69,126.1,35.12],[74.8,129.43,34.81],[77.4,131.12,34.62]]},
    {material:"aged",body:0x9f9e98,cap:0x97968f,thickness:.30,
     line:[[-151.36,187.35,-7.65],[-150.61,189.62,-7.55],[-149.36,191.67,-7.45],
       [-147.93,193.7,-7.38],[-145.55,196.13,-7.46],[-143.4,198.1,-7.61]]}
  ];
  for(const {material,body,cap,thickness,line,fence,railFrom,openings} of walls){
    for(let i=1;i<line.length;i++){
      const [ax,az,ha]=line[i-1],[bx,bz,hb]=line[i];
      const e=segment([ax,az],[bx,bz],-1);
      const top=(u)=>mix(ha,hb,u/e.len);
      const bottom=(u)=>{
        const [x,,z]=e.at(u,0,.21);
        return Math.min(ground(x,z)-.25,top(u)-.27);
      };
      const n=Math.ceil(e.len/.44),shade=color(body);
      const recesses=(openings||[]).filter(([left,right])=>left>=ax&&right<=bx)
        .map(([left,right,low,high])=>[(left-ax)/e.along[0],(right-ax)/e.along[0],low,high]);
      const points=[...Array.from({length:n+1},(_,i)=>e.len*i/n),...recesses.flatMap(([a,b])=>[a,b])].sort((a,b)=>a-b);
      for(let j=1;j<points.length;j++){
        const a=points[j-1],b=points[j],ya=top(a),yb=top(b);
        const opening=recesses.find(([l,r])=>(a+b)*.5>=l&&(a+b)*.5<=r);
        if(opening){
          const [,,sill,lintel]=opening;
          facadePanel(e,material,a,b,Math.min(bottom(a),sill),Math.min(bottom(b),sill),sill,sill,shade,.03);
          facadePanel(e,material,a,b,lintel,lintel,ya,yb,shade,.03);
        }else facadePanel(e,material,a,b,bottom(a),bottom(b),ya,yb,shade,.03);
        const eBack=segment([bx,bz],[ax,az],-1);
        facadePanel(eBack,material,e.len-b,e.len-a,bottom(b),bottom(a),yb,ya,shade,thickness);
      }
      for(const [l,r,sill,lintel] of recesses){
        const back=-.155;
        facadePanel(e,"paint",l,r,sill,sill,lintel,lintel,color(0x3b3a32),back);
        batches.stone.quad(e.at(l,sill,.034),e.at(l,sill,back),e.at(l,lintel,back),e.at(l,lintel,.034),shade);
        batches.stone.quad(e.at(r,lintel,.034),e.at(r,lintel,back),e.at(r,sill,back),e.at(r,sill,.034),shade);
        batches.stone.quad(e.at(l,lintel,back),e.at(r,lintel,back),e.at(r,lintel,.034),e.at(l,lintel,.034),shade);
        fixtureBox(e,"timber",(l+r)*.5,lintel+.045,.028,r-l+.11,.09,.16,0x827669);
        if(r-l>.7)fixtureBox(e,"timber",l+.025,(sill+lintel)*.5,.038,.064,lintel-sill,.089,0x807364);
      }
      const a=e.at(-.03,ha,.08),b=e.at(e.len+.03,hb,.08);
      const c=e.at(e.len+.03,hb,-thickness-.06),d=e.at(-.03,ha,-thickness-.06);
      topTri(batches.aged,a,b,c,color(cap),[[0,0],[e.len,0],[e.len,1]]);
      topTri(batches.aged,a,c,d,color(cap),[[0,0],[e.len,1],[0,1]]);
      facadePanel(e,"aged",0,e.len,ha-.11,hb-.11,ha,hb,color(cap),.08);
      // The wall is closed at its two ends.
      for(const [open,u,side] of [[i===1,0,1],[i===line.length-1,e.len,-1]]){
        if(!open)continue;
        const p=e.at(u,0,.03),q=e.at(u,0,-thickness),end=segment([p[0],p[2]],[q[0],q[2]],side);
        facadePanel(end,material,0,end.len,bottom(u),bottom(u),top(u),top(u),shade);
        facadePanel(end,"aged",-.05,end.len+.06,top(u)-.11,top(u)-.11,top(u),top(u),color(cap),.03);
      }
      if(fence){
        const d=-.16,mesh=0x77776c;
        for(const h of [.12,.94])beam("iron",e.at(0,ha+h,d),e.at(e.len,hb+h,d),.018,mesh);
        const posts=Math.ceil(e.len/1.8);
        for(let j=0;j<=posts;j++){
          const u=e.len*j/posts,y=top(u);
          beam("iron",e.at(u,y,d),e.at(u,y+1.01,d),.032,0x746455);
        }
        const grid=Math.ceil(e.len/.17);
        for(let j=0;j<=grid;j++){
          const u=e.len*j/grid,y=top(u);
          beam("iron",e.at(u,y+.12,d),e.at(u,y+.93,d),.009,mesh);
        }
        for(const h of [.32,.52,.72])beam("iron",e.at(0,ha+h,d),e.at(e.len,hb+h,d),.009,mesh);
      }
      if(railFrom!==undefined&&i>=railFrom){
        const height=.90,railDepth=-.17;
        beam("iron",e.at(0,ha+height,railDepth),e.at(e.len,hb+height,railDepth),.036,0x73786a);
        beam("iron",e.at(0,ha+.11,railDepth),e.at(e.len,hb+.11,railDepth),.021,0x73786a);
        const bars=Math.ceil(e.len/.19);
        for(let j=0;j<bars;j++){
          const u=j*e.len/bars,y=top(u);
          beam("iron",e.at(u,y+.08,railDepth),e.at(u,y+.91,railDepth),j===0?.028:.011,0x73786a);
        }
        if(i===line.length-1)beam("iron",e.at(e.len,hb,railDepth),e.at(e.len,hb+.91,railDepth),.026,0x73786a);
      }
    }
  }
}

export function addVillardBendFixtures(ctx = null) {
  const { ground } = getBuildingContext(ctx);
  // Self-contained oriented edge helper (normal=[nx,nz] facing road & junction camera)
  const mkEdge=(cx,cz,len,nx,nz)=>{const l=Math.hypot(nx,nz)||1,ux=nx/l,uz=nz/l;return segment([cx+uz*len*.5,cz-ux*len*.5],[cx-uz*len*.5,cz+ux*len*.5],1);};

  // Municipal gable-roofed wooden notice board [5.4, 155.8] with red trail arrow & wood slat on upper post
  const yb=ground(5.4,155.8),eb=mkEdge(5.4,155.8,1.50,-.74,.67);
  fixtureBox(eb,"timber",.75,yb+1.005,-.02,.10,2.56,.10,0x5a402b);
  fixtureBox(eb,"timber",.75,yb+1.16,0,1.38,.78,.08,0x6a462f);
  sign(eb,.75,yb+1.16,.044,1.30,.70,(ctx,w,h)=>{
    ctx.fillStyle="#6c4930";ctx.fillRect(0,0,w,h);
    ctx.fillStyle="#4b3220";ctx.fillRect(10,10,w-20,h-20);
    // Left top white sheet with small dark header badge
    ctx.fillStyle="#f1eee6";ctx.fillRect(26,24,108,118);
    ctx.fillStyle="#35383d";ctx.fillRect(36,34,26,22);
    // Bottom-left blue poster
    ctx.fillStyle="#3b6ec2";ctx.fillRect(72,118,96,114);
    ctx.fillStyle="#dbe8ff";ctx.fillRect(84,132,72,22);
    // Center white multi-photo sheet
    ctx.fillStyle="#f3f1ea";ctx.fillRect(178,22,126,158);
    ctx.fillStyle="#3a4552";ctx.fillRect(192,36,42,34);ctx.fillRect(246,36,42,34);
    ctx.fillStyle="#555f6b";ctx.fillRect(192,80,42,34);ctx.fillRect(246,80,42,34);
    // Right white sheet
    ctx.fillStyle="#f4efdb";ctx.fillRect(334,28,120,162);
    ctx.fillStyle="#444b54";ctx.fillRect(350,44,88,10);ctx.fillRect(350,64,74,7);ctx.fillRect(350,78,82,7);
  });
  const rL=eb.at(-.08,yb+1.52,0),rM=eb.at(.75,yb+1.84,0),rR=eb.at(1.58,yb+1.52,0);
  beam("timber",[rL[0],rL[1],rL[2]],[rM[0],rM[1],rM[2]],.09,0x4e3422,false,.22);
  beam("timber",[rM[0],rM[1],rM[2]],[rR[0],rR[1],rR[2]],.09,0x4e3422,false,.22);
  // Red square marker with white right-pointing chevron arrow + upper weathered wood slat
  fixtureBox(eb,"paint",.75,yb+2.05,.040,.24,.24,.02,0xd6382b);
  sign(eb,.75,yb+2.05,.052,.23,.23,(ctx,w,h)=>{
    ctx.fillStyle="#d6382b";ctx.fillRect(0,0,w,h);
    ctx.fillStyle="#ffffff";ctx.beginPath();
    ctx.moveTo(w*.28,h*.28);ctx.lineTo(w*.78,h*.50);ctx.lineTo(w*.28,h*.72);
    ctx.lineTo(w*.44,h*.50);ctx.closePath();ctx.fill();
  });
  fixtureBox(eb,"timber",.75,yb+2.28,.025,.52,.13,.025,0x8c7a60);
  sign(eb,.75,yb+2.28,.040,.51,.12,(ctx,w,h)=>{
    ctx.fillStyle="#8c7a60";ctx.fillRect(0,0,w,h);
    ctx.fillStyle="#4a3e2e";ctx.font="bold 26px sans-serif";ctx.textAlign="center";
    ctx.fillText("LE VILLARD",w*.5,h*.62);
  });

  // Grey "VENTE DE FROMAGE A LA FERME" sign at [7.6, 156.3]. It hangs on an electricity pole in
  // reality; the owner asked for the poles and overhead lines to be left out, so the sign keeps a
  // short timber post of its own and the pole, its crossarm and the three lines are not drawn.
  const yp=ground(7.6,156.3),ep=mkEdge(7.6,156.3,.40,-.74,.67);
  fixtureBox(ep,"timber",.20,yp+1.08,0,.16,2.30,.16,0x73563c);
  fixtureBox(ep,"iron",.20,yp+1.68,.01,.24,.035,.23,0x9aa0a6);
  fixtureBox(ep,"iron",.20,yp+1.44,.01,.24,.035,.23,0x9aa0a6);
  fixtureBox(ep,"iron",.20,yp+1.48,.115,1.12,.72,.03,0x787e84);
  sign(ep,.20,yp+1.48,.134,1.08,.68,(ctx,w,h)=>{
    ctx.fillStyle="#848b90";ctx.fillRect(0,0,w,h);
    ctx.strokeStyle="#cfd5d8";ctx.lineWidth=4;ctx.strokeRect(4,4,w-8,h-8);
    ctx.fillStyle="#e8c32a";ctx.beginPath();ctx.arc(w*.90,h*.14,18,0,6.283);ctx.fill();
    ctx.fillStyle="#ffffff";ctx.textAlign="center";
    ctx.font="bold 30px sans-serif";ctx.fillText("VENTE DE FROMAGE",w*.50,h*.30);
    ctx.font="bold 28px sans-serif";ctx.fillText("\u00C0 LA FERME",w*.50,h*.48);
    // Yellow left-pointing arrow
    ctx.fillStyle="#ebd028";ctx.beginPath();
    ctx.moveTo(w*.09,h*.67);ctx.lineTo(w*.22,h*.55);ctx.lineTo(w*.22,h*.63);
    ctx.lineTo(w*.34,h*.63);ctx.lineTo(w*.34,h*.71);ctx.lineTo(w*.22,h*.71);
    ctx.lineTo(w*.22,h*.79);ctx.closePath();ctx.fill();
    ctx.fillStyle="#ffffff";ctx.font="bold 20px sans-serif";ctx.fillText("MAGASIN \u00C0 100 M",w*.62,h*.70);
    ctx.fillStyle="#ebd028";ctx.font="bold 13px sans-serif";ctx.fillText("FROMAGE FERMIER",w*.50,h*.84);
    ctx.fillText("BEAUFORT, TOMME, RACLETTE",w*.50,h*.94);
  });

  // Small brown street sign "Rue / Prairie de la Ville" at [10.8, 157.2]
  const ym=ground(10.8,157.2),em=mkEdge(10.8,157.2,.56,-.80,.60);
  fixtureBox(em,"iron",.28,ym+.72,-.02,.045,1.62,.045,0x2f3134);
  fixtureBox(em,"iron",.28,ym+1.28,.02,.28,.34,.02,0x3a3d40);
  fixtureBox(em,"timber",.28,ym+.92,.015,.60,.30,.025,0x5a3c28);
  sign(em,.28,ym+.92,.032,.58,.28,(ctx,w,h)=>{
    ctx.fillStyle="#5a3c28";ctx.fillRect(0,0,w,h);
    ctx.strokeStyle="#cbb499";ctx.lineWidth=6;ctx.strokeRect(8,8,w-16,h-16);
    ctx.fillStyle="#f4f0e6";ctx.textAlign="center";
    ctx.font="bold 44px sans-serif";ctx.fillText("Rue",w*.5,h*.42);
    ctx.font="bold 42px sans-serif";ctx.fillText("Prairie de la Ville",w*.5,h*.76);
  });
}

export function addFixtures(sites, ctx = null) {
  const { geo, ground } = ctx ? bindBuildings(ctx) : getBuildingContext();
  addChurch(sites.get("church"), ctx);
  addChapels(sites.get("chapel"), sites.get("villardChapel"), ctx);
  addCivicCampus(ctx);
  addVillageHall(ctx);
  addPhotoVerifiedBuildings(sites, ctx);
  addLodgingFronts(sites, ctx);
  addCoveredBasins(ctx);
  addShrubs(ctx);
  addGardenFences(ctx);
  // Dry-stone wall holding the bank of barn 57 along the ruelle de la Chapelle.
  rubbleWall([[-83.1, 234.95], [-80.5, 233.5], [-77.0, 230.75], [-75.2, 230.0], [-74.9, 229.2]], { topAt: (x) => -6.2 + clamp((x + 83.1) / 8.2) * 0.75, width: 0.44, shade: 0xb9b4a8, cap: 0xb3aea2, seed: 57 });
  for (const [x, z, s] of [[-83.4, 235.5, 0.75], [-82.5, 235.35, 0.5], [-83.9, 235.9, 0.45]]) rock(x, ground(x, z) + s * 0.25, z, s, s * 0.7, s * 0.8, x * 3.1, 0xb9b2a4);
  crossPlatform(ctx);
  cupuleStones(ctx);
  // Basins of the survey that another function draws from photos: covered basins and the trunk of Le Villard.
  const drawnBasins=[[-70.44,20.45,.45],[-42.14,262.06,.45],[-96.95,261.5,2]];
  for(const [kind,x,z] of geo.fixtures){
    const y=ground(x,z);
    if(kind==="water"&&!drawnBasins.some(([px,pz,r])=>Math.hypot(x-px,z-pz)<=r))basin(x, z, kind, ctx);
    if(kind==="bench")benchAt(x,z,.34,y);
    if(kind==="guide"){
      box("timber",x,y+.90,z,.123,1.90,.126,.3,0x785c38);
      box("paint",x+.20,y+1.76,z,.62,.14,.064,.3,0xd7aa4c);
      box("paint",x-.18,y+1.54,z,.58,.15,.064,-.8,0xd7aa4c);
    }
    if(kind==="wayside"){
      box("stone",x,y+.22,z,.54,.46,.44,.20,0x9b9582);
      box("iron",x,y+1.07,z,.10,1.36,.10,.20,0x544c3c);
      box("iron",x,y+1.35,z,.61,.087,.084,.20,0x544c3c);
    }
    // The OSM "memorial" point in front of the mairie is the 1914-1918 plaque already modelled on the
    // facade (Street View n21lfl, LqfyHs): no free-standing monument stands on the pavement.
    if(kind==="memorial"&&Math.hypot(x+21.13,z-4.88)>3){
      box("stone",x,y+.15,z,1.38,.29,.94,-.27,0xc1b6a1);
      box("stone",x,y+.96,z,.73,1.52,.46,-.27,0xc6b9a4);
      box("iron",x-.09,y+1.08,z+.24,.52,.65,.057,-.27,0x554941);
    }
  }
  addVillardBendFixtures(ctx);
  // No parked cars: they are transient, low-poly boxes that read as glitches in close views.
}
