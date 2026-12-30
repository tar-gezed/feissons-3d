import { addVirageBasin } from "./virageBasin.js";
import { addRoadFountain } from "./roadFountain.js";
import { addFountainCorner } from "./fountainCorner.js";
import { addTrackCross } from "./trackCross.js";
import { addCouventKerb } from "./couventKerb.js";
import { addSouthRoad } from "./southRoad.js";
import { addChurchYard } from "./churchYard.js";
import { addStreetIron } from "./streetIron.js";
import { BAY_WALL } from "../../world/carPark.js";
import { BANK_WALL, LANE_EDGE } from "../../world/chaletDrive.js";
import { YARD_WALL } from "../../world/hayBarn.js";
import { LANE_WALL } from "../../world/lowerLane.js";
import { wireMesh } from "../wireMesh.js";
import { BED_WALL, RAIL_WALL, REED_WALL } from "../../world/villardGarden.js";
import { color, mix } from "../../core/utils.js";
import { boulder } from "../stonework.js";
import { beam, benchAt, box, facadePanel, fixtureBox, segment, topTri } from "../primitives.js";
import { flowerBed } from "../flowerBeds.js";
import { logPile } from "../logPile.js";
import { signBoard } from "../signBoards.js";
import { bindBuildings, getBuildingContext } from "../context.js";
import { addCivicCampus } from "./civic.js";
import { addVillageHall } from "./villageHall.js";
import { addBelvedere } from "./belvedere.js";
import { addMissionCross } from "./missionCross.js";
import { addWayside } from "./wayside.js";
import { basin, cupuleSign } from "./heritage.js";
import { addCoveredBasins } from "./coveredBasins.js";
import { addGardenFences } from "./fences.js";
import { addLodgingFronts } from "./lodging.js";
import { DRAINS } from "../../world/roadIron.js";

export function addMainRoadEdges(ctx = null) {
  const { batches, ground } = ctx ? bindBuildings(ctx) : getBuildingContext();
  // Local Lambert-93 coordinates of the road-facing edge. Keep the full
  // structure behind that edge and leave gaps at access roads and trails.
  const runs=[
    {height:1.12,depth:.40,side:1,shade:[0x93928e,0x9a988f],
     line:[[-120.6,246.75],[-122.0,245.1],[-125.0,241.6],[-128.1,238.2],[-130.2,235.4]]},
    {rail:"wood",height:.68,side:-1,
     line:[[-123.6,253.2],[-125.5,250.5],[-128.9,246.5],[-132.5,242.4],[-134.5,240.3]]},
    {rail:"steel",height:.64,
     line:[[-219.7,102.5],[-220.6,105.0],[-219.6,107.5],[-217.6,110.3],[-214.3,113.8]]},
    {rail:"wood",height:.58,side:-1,
     line:[[-153.9,-76.6],[-150.9,-75.2],[-148.1,-73.1],[-145.2,-70.3],[-142.7,-67.5]]}
  ];
  const railStyle={
    wood:["timber",0x96836b,.13,2.35], steel:["zinc",0x929b9d,.22,2.05],
    garden:["iron",0x51534e,.043,1.65], wire:["iron",0x727c64,.018,2.1]
  };
  // Two transverse drains at the thresholds visible in the Salette panoramas.
  const drains=[DRAINS.saletteSouth,DRAINS.saletteNorth];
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
    const {line,height,depth=.1,side=1,rail,shade:tones}=run;
    const material=tones&&["stone",...tones];
    const railInfo=railStyle[rail];
    for(let i=1;i<line.length;i++){
      const e=segment(line[i-1],line[i],side);
      const foot=(u)=>{
        const [x,,z]=e.at(u,0,0);
        return ground(x,z);
      };
      const wallTop=(u)=>foot(u)+height;
      if(material){
        const [mat,wall,cap]=material,shade=color(wall); // one tone: each piece with its own drew a grid on the wall
        const n=Math.ceil(e.len/.68);
        for(let j=0;j<n;j++){
          const a=j*e.len/n,b=(j+1)*e.len/n,ya=wallTop(a),yb=wallTop(b);
          const p=e.at(a,ya),q=e.at(b,yb),r=e.at(b,yb,-depth),s=e.at(a,ya,-depth);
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

export function addRoadsideWalls(ctx = null) {
  const { batches, ground, terrainGrids } = ctx ? bindBuildings(ctx) : getBuildingContext();
  addCouventKerb();
  addSouthRoad();
  addFountainCorner();
  addTrackCross();
  // Cross-drain at the north end of the old Villard street.
  const drain=segment(...DRAINS.villardStreet,1);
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
    // Terrace of 7, landing of the stair (8E_SH6, cBqVvC, Oct. 2024); the rubble beyond them is in carPark.js.
    {material:"plaster",body:0xefece2,cap:0xcfcabd,thickness:.3,line:[[-55.65,40.35,53.05],[-51.25,38.2,53.0]]},
    {material:"aged",body:0xe0dac8,cap:0xcdc8ba,thickness:.3,line:[[-51.25,38.2,52.7],[-49.8,37.3,52.65],[-48.4,36.45,52.6]]},
    {material:"aged",body:0xc9c5b9,cap:0xd6d3c8,thickness:.32,line:BAY_WALL},
    {material:"stone",body:0xbdbbb4,cap:0xb3b1aa,thickness:.36,fence:true,firewood:[0,1,2],line:LANE_WALL},
    // Both sides of the lane of farm 160: old concrete, black below the top (JEnTYS, 32Yj2K, Oct. 2024).
    {material:"aged",body:0x747b70,cap:0x6b7064,thickness:.3,line:BANK_WALL},
    {material:"aged",body:0x747b70,cap:0x6b7064,thickness:.3,line:LANE_EDGE}
  ];
  for(const {material,body,cap,thickness,line,fence,firewood=[],railFrom,openings} of walls){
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
      // Split logs piled behind the mesh, their ends to the lane and to the yard.
      if(firewood.includes(i-1)){
        const foot=u=>top(u)-.02,head=u=>top(u)+.86+.07*Math.sin(u*1.7+i),rear=segment([bx,bz],[ax,az],-1);
        logPile(e,.12,e.len-.12,foot,head,-.27,1240+i,0x9b9a97,.5);
        logPile(rear,.12,e.len-.12,u=>foot(e.len-u),u=>head(e.len-u),.8,1250+i,0x9b9a97);
      }
      if(fence){
        // Square wire mesh on rusted angle irons, its wires looped over the last line (Wqyzg3, l6HRuz).
        const d=-.16,at=(u,h)=>e.at(u,top(u)+h,d),posts=Math.ceil(e.len/2.4),mesh=[0,1].map(k=>[at(e.len*k,.03),at(e.len*k,1.22)]);
        wireMesh(mesh.map(([low,high])=>[low[0],low[1],high[1],low[2]]),0xa9a9a0);
        for(let j=i===1?0:1;j<=posts;j++)beam("paint",at(e.len*j/posts,-.02),at(e.len*j/posts,1.3),.026,0x6a4a40);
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
  const { ground, batches } = getBuildingContext(ctx);
  // Self-contained oriented edge helper (normal=[nx,nz] facing road & junction camera)
  const mkEdge=(cx,cz,len,nx,nz)=>{const l=Math.hypot(nx,nz)||1,ux=nx/l,uz=nz/l;return segment([cx+uz*len*.5,cz-ux*len*.5],[cx-uz*len*.5,cz+ux*len*.5],1);};

  // All of it stands in the bank between the gravel lane and the road, never on them (R4YwA, J7e8L, PCRS).
  // Notice board under its little roof, with the red trail arrow and the wood slat on the top of its post.
  const board=[9.15,152.55],yb=ground(...board)+.02,eb=mkEdge(...board,1.04,-.36,.93),mid=.52;
  fixtureBox(eb,"timber",mid,yb+.85,-.05,.09,2.3,.09,color(0x8a7862).multiplyScalar(1.3));
  fixtureBox(eb,"timber",mid,yb+1.0,0,1.04,.56,.06,0x7a4630);
  signBoard("villardNotices",eb,mid,yb+1.0,.034,{scale:.74});
  // Gable of boards, closed up to the roof, and two sheets of wood that fall outwards.
  const gable=yb+1.28,apex=yb+1.52;
  for(const [d,flip] of [[.03,false],[-.03,true]]){
    const corners=[eb.at(0,gable,d),eb.at(1.04,gable,d),eb.at(mid,apex,d)],w=color(0x7a4630).multiplyScalar(1.7);
    batches.timber.tri(...(flip?corners.reverse():corners),w,[[.3,0],[.3,1],[.5,.5]]);
  }
  for(const s of [-1,1])beam("timber",eb.at(mid,apex+.035,.02),eb.at(mid+s*.66,gable-.035,.02),.032,color(0x9a8166).multiplyScalar(1.25),false,.26);
  signBoard("chevronRight",eb,mid,yb+1.72,.004,{thick:.008,rear:0x8f9596,scale:.92});
  fixtureBox(eb,"timber",mid,yb+1.93,.01,.5,.12,.025,color(0x8c7a60).multiplyScalar(1.3));
  signBoard("leVillard",eb,mid,yb+1.93,.026);

  // Brown street sign of the lane behind it, on a white post.
  const plans=[7.95,151.0],yl=ground(...plans),el=mkEdge(...plans,.5,-.36,.93);
  beam("paint",el.at(.25,yl-.3,-.03),el.at(.25,yl+1.2,-.03),.03,0xb9bbb6,true);
  signBoard("cheminPlans",el,.25,yl+1.1,.01,{thick:.017,rear:0x6b3a26});

  // "VENTE DE FROMAGE A LA FERME". It hangs on an electricity pole in reality; the owner asked for the poles and
  // overhead lines to be left out, so the sign keeps a short timber post of its own.
  const farm=[10.7,153.75],yp=ground(...farm),ep=mkEdge(...farm,.4,-.36,.93);
  fixtureBox(ep,"timber",.20,yp+.45,-.04,.1,1.6,.1,color(0x9a7a58).multiplyScalar(1.3));
  for(const y of [.88,1.12])fixtureBox(ep,"zinc",.20,yp+y,-.036,.13,.03,.12,0x9aa0a6);
  signBoard("farmCheese",ep,.20,yp+1,.045,{thick:.014,rear:0x787e84,scale:.64});

  boulder(9.75,ground(9.75,154.6)+.02,154.6,.36,.28,.27,.5,color(0xb3ab98));
  // Stop of the bus and, under it, "Rue Prairie de la Ville", on the same dark green post.
  const stop=[12.75,155.45],ym=ground(...stop),es=mkEdge(...stop,.5,.3,.95),em=mkEdge(...stop,.5,-.45,.89);
  beam("paint",[stop[0],ym-.3,stop[1]],[stop[0],ym+2.3,stop[1]],.03,0x2c3b33,true);
  signBoard("busStop",es,.25,ym+2.02,.04,{thick:.012,rear:0x8f9596});
  signBoard("ruePrairie",em,.25,ym+1.42,.045,{thick:.017,rear:0x6b3a26});
}

export function addFixtures(sites, ctx = null) {
  const { geo, ground, batches } = ctx ? bindBuildings(ctx) : getBuildingContext();
  addChurchYard();
  addCivicCampus(ctx);
  addVillageHall(ctx);
  addWayside();
  addStreetIron(batches);
  addLodgingFronts(sites);
  addCoveredBasins(ctx);
  addGardenFences(ctx);
  // Hollyhocks at the end of their season above it, dry iris behind them (_gWUoN, J2ej4F).
  flowerBed("hollyhock", [[-77.3, 229.5], [-76.6, 228.9, 0.85]], [0xb05a92, 0xd08ab4]);
  flowerBed("dry", [[-79.2, 228.4, 1.5], [-79.6, 228.0, 1.7], [-79.0, 227.9, 1.4]], [0xffffff, 0xffffff]);
  addBelvedere();
  cupuleSign(ctx);
  // Basins of the survey that another function draws from photos.
  addVirageBasin();
  addRoadFountain();
  addMissionCross();
  const drawnBasins=[[84.08,-31.06,1],[-48.17,-54.59,1],[-70.44,20.45,.45],[-42.14,262.06,.45],[-96.95,261.5,2]];
  for(const [kind,x,z] of geo.fixtures){
    const y=ground(x,z);
    if(kind==="water"&&!drawnBasins.some(([px,pz,r])=>Math.hypot(x-px,z-pz)<=r))basin(x, z, ctx);
    if(kind==="bench")benchAt(x,z,.34,y);
    if(kind==="guide"){
      box("timber",x,y+.90,z,.123,1.90,.126,.3,0x785c38);
      box("paint",x+.20,y+1.76,z,.62,.14,.064,.3,0xd7aa4c);
      box("paint",x-.18,y+1.54,z,.58,.15,.064,-.8,0xd7aa4c);
    }
    if(kind==="wayside"&&Math.hypot(x+118.06,z+155.22)>1){ // that one: trackCross.js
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
