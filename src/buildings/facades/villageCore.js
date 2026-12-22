import { clamp, color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { ROCK_WALL, ROCK_WALL_FENCE } from "../../world/rockWall.js";
import {
  archFace, balcony, ball, beam, bottomTri, box, facadePanel, fittedBalcony, fixtureBox, flowerBox, groundPolygon, object, openGlazing, piercedBaluster, polygonSurface, segment, shapedBaluster, sign, signedArea, textSign, topTri, windowFrame,
} from "../primitives.js";
import { roofHeightAt } from "../roofs.js";
import { curvedEdge, ripRap } from "../stonework.js";
import { boardWall, closedShutters, createFacadeHelpers, plankGuard } from "./helpers.js";

const HANDLED = new Set([4, 5, 6, 7, 8, 9, 10, 29, 31, 32, 34, 35, 36, 38, 45, 58, 60, 63, 72, 74, 76, 81, 89, 99, 114, 115, 116, 120, 121, 122, 125, 126, 127, 133, 136, 137, 141, 151, 157, 169]);

export function buildVillageCoreFacade(model, _site, _ctx) {
  const number = model.number;
  if (!HANDLED.has(number)) return false;
  const _h = createFacadeHelpers(_site, _ctx.batches);
  switch (number) {
  case 74: {
    const { batches } = _ctx;
    const { face, window, door, metalRail } = _h;
    const front=face(-.63,.78),side=face(-.75,-.66),w=front.len,deck=40.65;
    const d=1.72,wood=0x947355;
    facadePanel(front,"stone",0,w,37.0,37.0,deck-.14,deck-.14,color(0xc1b8a5),.024);
    fixtureBox(front,"plaster",w*.49,deck-.13,d*.45,w*.99,.25,d,0xc3b7a4);
    metalRail(front,.09,w-.18,deck,d-.13,0x6c6659);
    fixtureBox(side,"plaster",side.len*.20,deck-.13,.57,side.len*.35,.25,1.12,0xc3b7a4);
    metalRail(side,.12,side.len*.37,deck,1.11,0x6c6659);
    const join=side.at(0,deck,0);
    const a=front.at(w-.18,deck,d-.13),b=side.at(.12,deck,1.11);
    const corner=[a[0]+b[0]-join[0],deck,a[2]+b[2]-join[2]];
    polygonSurface([a,corner,b,join].map(([x,,z])=>[x,z]),batches.plaster,color(0xc3b7a4),()=>deck-.008);
    for(const [p,q] of [[a,corner],[corner,b]]){
      for(const h of [.09,.87])beam("iron",[p[0],p[1]+h,p[2]],[q[0],q[1]+h,q[2]],.043,0x68635a);
      const length=Math.hypot(q[0]-p[0],q[2]-p[2]),n=Math.max(2,Math.ceil(length/.17));
      for(let k=0;k<n;k++){
        const x=mix(p[0],q[0],k/n),z=mix(p[2],q[2],k/n);
        beam("iron",[x,deck+.08,z],[x,deck+.88,z],.025,0x68635a);
      }
    }
    const lowerTimber=0x94694e,gray=0x666f69;
    for(let k=0;k<7;k++){
      const u=mix(w*.12,w*.87,k/6);
      fixtureBox(front,"iron",u,deck+.47,d-.105,.065,.99,.071,gray);
    }
    for(const f of [.28,.68])openGlazing(front,w*f,deck+.94,1.02,1.77,wood,true);
    const from=w*.265,to=w*.765;
    facadePanel(front,"timber",from,to,42.82,42.72,44.82,44.82,color(lowerTimber),.041,true);
    const roofHeight=u=>44.65+2.92*(1-Math.abs(2*u/w-1));
    for(let k=0;k<9;k++){
      const u=mix(.29,w-.27,k/8),h=roofHeight(u)-.36;
      beam("timber",front.at(u,h,-.05),front.at(u,h-.046,.46),.141,0x9f7352);
    }
    for(const f of [.36,.64]){
      fittedBalcony(front,w*f,43.29,2.52,.83,0x89684f);
      openGlazing(front,w*f,44.24,.92,1.70,wood,true);
      for(const dir of [-1,1]){
        const u=w*f+dir*.74;
        fixtureBox(front,"timber",u,44.26,.104,.47,1.56,.09,0xa87955);
        for(const h of [43.77,44.75])fixtureBox(front,"timber",u,h,.158,.47,.075,.052,0x94684a);
      }
      window(front,f*.31+.34,45.88,.55,.42,0x785c49);
    }
    door(front,.79,37.50,2.63,2.19,0x92775c);
    const entry=w*.51;
    fixtureBox(front,"timber",entry,38.85,.115,1.22,2.02,.163,0x8b654a);
    for(const u of [entry-.235,entry+.235]){
      fixtureBox(front,"glass",u,39.05,.218,.42,1.38,.046,0x6e8a92);
    }
    window(side,.36,42.0,.70,.95,wood,true);
    window(side,.68,42.0,.67,.90,wood,true);
    const curb=[[114.14,135.89],[116.87,136.62],[119.56,136.74],[121.10,136.47],[123.33,134.06],[125.21,132.15],[127.04,131.01]];
    for(let i=0;i<curb.length-1;i++){
      const edge=segment(curb[i],curb[i+1],1),count=Math.ceil(edge.len/.49);
      for(let k=0;k<count;k++){
        const a=edge.len*k/count,b=edge.len*(k+1)/count;
        const surface=u=>{const [x,,z]=edge.at(u,0);return ground(x,z);};
        const y=surface(a),h=surface(b);
        const edgeBack=segment(curb[i+1],curb[i],1);
        facadePanel(edge,"aged",a,b,y-.12,h-.12,y+.24,h+.24,color(0xdbd4c6),.068);
        facadePanel(edgeBack,"aged",edge.len-b,edge.len-a,h-.12,y-.12,h+.24,y+.24,color(0xcac6b7),.095);
        beam("plaster",edge.at(a,y+.245,-.015),edge.at(b,h+.245,-.015),.165,0xd8d5cb,false,.071);
      }
    }
    break;
  }
  case 76: {
    const { face, window, sheet } = _h;
    const front=face(-.34,.94),side=face(-.94,-.33),w=front.len,deck=41.20;
    const depth=1.47,wood=0x997454;
    fixtureBox(front,"plaster",w*.48,deck-.14,depth*.48,w*.92,.26,depth,0xc8bbab);
    const plankRail=(left,right,y,depth,shade)=>{
      const count=Math.ceil((right-left)/.123);
      for(let i=0;i<count;i++){
        fixtureBox(front,"timber",mix(left,right,(i+.5)/count),y+.40,depth,.084,.77,.03,color(shade).multiplyScalar(.8+.34*(((i*11+3)%7)/6)));
      }
      fixtureBox(front,"iron",(left+right)*.5,y+.805,depth,right-left,.045,.068,0x5f6059);
    };
    plankRail(.30,w*.93,deck,depth-.09,0xb08055);
    for(const f of [.20,.40,.65]){
      const u=w*f;
      openGlazing(front,u,deck+.93,1.24,1.71,wood,true);
      for(const dir of [-1,1]){
        const center=u+dir*.90;
        fixtureBox(front,"timber",center,deck+.97,.111,.48,1.63,.112,0x8b775e);
        for(const h of [.44,1.42]){
          fixtureBox(front,"timber",center,deck+h,.176,.48,.063,.045,0x746350);
        }
      }
    }
    const upper=44.21,mid=w*.365,span=4.70,loftDepth=1.02;
    fixtureBox(front,"plaster",mid,upper-.1,loftDepth*.48,span,.18,loftDepth,0xdad0c1);
    plankRail(mid-span*.49,mid+span*.49,upper,loftDepth-.073,0xa67c5a);
    for(const sign of [-1,1]){
      fixtureBox(front,"iron",mid+sign*span*.48,upper+.81,loftDepth*.5,.057,.055,loftDepth,0x60615a);
    }
    for(const f of [.18,.365,.575]){
      fixtureBox(front,"timber",w*f,45.00,.084,1.08,1.08,.122,0xa29076);
      fixtureBox(front,"iron",w*f,45.00,.158,.023,1.03,.028,0x686257);
    }
    const floor=38.43;
    for(const [f,span] of [[.22,2.15],[.62,2.35]]){
      // Sectional doors: horizontal wood-grained panels, a row of small panes near the top.
      fixtureBox(front,"plaster",w*f,floor+1.14,.04,span+.16,2.36,.05,0xd8cdbd);
      for(let i=0;i<6;i++)fixtureBox(front,"timber",w*f,floor+.02+(i+.5)*.375,.1,span,.366,.05,color(0xa87545).multiplyScalar(.93+.1*(i%3)));
      for(let i=0;i<4;i++){
        fixtureBox(front,"glass",w*f+span*(i-1.5)*.192,floor+2.08,.128,.3,.2,.02,0x66808e);
      }
    }
    const entrance=w*.070;
    openGlazing(front,entrance,39.53,.74,1.93,wood,true);
    for(const h of [39.03,39.43,39.83,40.23]){
      fixtureBox(front,"timber",entrance,h,.172,.72,.043,.042,0x9d785a);
    }
    const local=x=>(x-front.a[0])/front.along[0];
    const stairs=local(106.96),entry=local(108.50);
    fixtureBox(front,"timber",entry,floor+1.09,.061,1.09,2.16,.128,0xa87545);
    for(const v of [-.245,.245]){
      fixtureBox(front,"glass",entry+v,floor+1.80,.143,.32,.43,.037,0x6a7c7e);
      fixtureBox(front,"timber",entry+v,floor+.67,.145,.33,1.22,.039,0x94643e);
    }
    fixtureBox(front,"plaster",entry+.59,39.59,-.05,.23,2.41,.34,0xc9bdab);
    fixtureBox(front,"plaster",entry,39.59,-.46,1.11,2.43,.19,0xa59786);
    const steps=15,run=3.53;
    for(let i=0;i<steps;i++){
      const d=-.16-run*(i+.5)/steps,top=floor+(deck-floor)*(i+1)/steps;
      fixtureBox(front,"stone",stairs,top-.104,d,1.08,.212,run/steps+.044,0xa69a88);
    }
    const stairWall=segment([front.at(stairs-.56,0,-.19)[0],front.at(stairs-.56,0,-.19)[2]],
      [front.at(stairs-.56,0,-3.66)[0],front.at(stairs-.56,0,-3.66)[2]],1);
    facadePanel(stairWall,"plaster",0,stairWall.len,floor-.14,floor-.14,41.1,41.1,color(0xb7a991));
    const pierLeft=stairs+.56,pierRight=entry-.54;
    fixtureBox(front,"plaster",(pierLeft+pierRight)*.5,39.63,.006,pierRight-pierLeft,2.48,.20,0xcbbb9f);
    fixtureBox(front,"stone",stairs,floor-.026,.083,1.09,.13,.42,0xb6aa97);
    const bay=local(101.55);
    const slab=[front.at(bay-1.17,floor+.043,.22),front.at(bay+1.18,floor+.043,.22),
      front.at(bay+1.18,floor+.043,-3.42),front.at(bay-1.17,floor+.043,-3.42)];
    sheet("plaster",...slab,0x9d9281,"double");
    fixtureBox(front,"paint",bay,39.54,-3.51,2.41,2.38,.12,0x3b3831);
    for(const k of [-1.16,1.16]){
      fixtureBox(front,"stone",bay+k,39.57,-1.74,.13,2.35,3.57,0x999080);
    }
    const beamBase=43.91,post=local(107.65);
    const roofEdge=local(109.42);
    beam("timber",front.at(roofEdge,deck,.17),front.at(roofEdge,45.19,.17),.228,0x8d6346);
    beam("timber",front.at(roofEdge,44.44,.16),front.at(roofEdge-.86,45.42,.16),.145,0x8d6346);
    fixtureBox(front,"timber",post+1.07,44.63,-.91,2.68,1.51,.10,0x675749);
    beam("timber",front.at(post-.07,beamBase,-.06),front.at(post-.07,46.13,-.06),.18,0x8d7156);
    beam("timber",front.at(post+1.65,beamBase,-.06),front.at(post+1.65,45.45,-.06),.16,0x80664e);
    beam("timber",front.at(post-.07,45.35,-.08),front.at(post+.62,46.00,-.08),.12,0x80664e);
    window(side,.66,42.78,.67,.98,0x8b6f58,true);
    fixtureBox(side,"timber",side.len*.57,44.78,.087,.82,.50,.14,0x675746);
    const from=front.at(.10,46.23,.22),knee=front.at(.12,45.70,.07);
    const [x,,z]=front.at(.12,0,.07);
    beam("zinc",from,knee,.10,0x63726d,true);
    beam("zinc",knee,[x,ground(x,z)+.14,z],.094,0x63726d,true);
    break;
  }
  case 89: {
    const { edges } = _site;
    const { window, door, sheet, metalRail } = _h;
    const front=edges[4],west=edges[8],lowerSide=edges[7],service=edges[0];
    const w=front.len,wood=0x886b53;
    const first=39.36,second=42.26;
    facadePanel(front,"stone",0,w,35.43,36.43,first-.13,first-.13,color(0xc5bbab),.018);
    for(const [height,depth] of [[first,1.57],[second,.93]]){
      fixtureBox(front,"plaster",w*.50,height-.11,depth*.46,w*.99,.21,depth,0xbcb4a7);
      metalRail(front,.17,w-.17,height,depth-.075,0x686862);
      for(const u of (height===first?[.18]:[.18,w-.18])){
        const returnEdge=segment(
          [front.at(u,0,.09)[0],front.at(u,0,.09)[2]],
          [front.at(u,0,depth-.075)[0],front.at(u,0,depth-.075)[2]],1);
        metalRail(returnEdge,0,returnEdge.len,height,0,0x686862);
      }
      for(const [f,width] of [[.22,1.07],[.54,1.01],[.86,.76]]){
        openGlazing(front,w*f,height+.98,width,1.92,wood,true);
        const u=w*f;
        fixtureBox(front,"timber",u,height+1.51,.183,width,.056,.055,wood);
      }
    }
    const [tx,,tz]=front.at(w-.08,0,.99);
    const flight=segment([tx-2.90,tz+2.50],[tx,tz],1);
    const lower=ground(flight.a[0],flight.a[1])+.073;
    const steps=Math.max(8,Math.round((first-lower)/.185));
    for(let i=0;i<steps;i++){
      const u=(i+.5)*flight.len/steps,top=mix(lower,first,(i+1)/steps);
      const bottom=Math.max(lower-.21,top-.35);
      fixtureBox(flight,"stone",u,(bottom+top)*.5,0,flight.len/steps+.019,top-bottom,.96,0xc1b6a4);
      fixtureBox(flight,"plaster",u,top-.031,0,flight.len/steps+.022,.061,.99,0xc6beb1);
    }
    for(const side of [-.46,.46]){
      beam("stone",flight.at(0,lower-.24,side),flight.at(flight.len,first-.24,side),.18,0xb4a999);
      beam("iron",flight.at(0,lower+.83,side),flight.at(flight.len,first+.83,side),.046,0x666766);
      for(let j=0;j<=9;j++){
        const f=j/9,u=f*flight.len,y=mix(lower,first,f);
        beam("iron",flight.at(u,y+.04,side),flight.at(u,y+.82,side),.029,0x676966);
      }
    }
    const roofAt=(x,z)=>Math.min(
      46.7064+.2699*(x-71)+.1327*(z-111),
      50.0146-.2656*(x-71)-.1323*(z-111));
    const grille=(e,f,y,ww,hh,lattice=false)=>{
      const u=e.len*f;
      const [ax,,az]=e.at(u-ww/2,0),[bx,,bz]=e.at(u+ww/2,0);
      if(y+hh*.5+.17>Math.min(roofAt(ax,az),roofAt(bx,bz)))return;
      fixtureBox(e,"paint",u,y,.030,ww,hh,.063,0x383731);
      if(lattice){
        for(const side of [-1,1])for(let k=-3;k<=3;k++){
          const shift=k*.20,a=Math.max(-ww/2,-hh/2-shift),b=Math.min(ww/2,hh/2-shift);
          if(b-a>.02)beam("iron",e.at(u+a,y+side*(a+shift),.080),
            e.at(u+b,y+side*(b+shift),.080),.022,0x837361);
        }
      }else{
        for(let k=1;k<=4;k++)fixtureBox(e,"timber",u+(k/5-.5)*ww,y,.074,.067,hh,.046,wood);
      }
    };
    for(const f of [.26,.59,.84])grille(front,f,45.05,1.00,.54);
    door(front,.22,36.37,2.96,2.60,0x746253);
    for(let k=0;k<5;k++)fixtureBox(front,"glass",w*.22+(k-2)*.53,38.61,.145,.40,.38,.032,0x575f62);
    openGlazing(front,w*.60,37.43,.96,1.97,0x72634f,true);
    door(front,.87,36.67,1.25,2.05,0x81634c);
    for(const e of [west,lowerSide]){
      for(const [f,y] of [[.20,38.97],[.52,39.68],[.80,39.68],[.21,41.15],[.52,41.80],[.79,41.80],[.21,43.18],[.51,43.43],[.78,43.15]]){
        grille(e,f,y,.79,.70,true);
      }
      for(const f of [.27,.70]){
        const [x,,z]=e.at(e.len*f,0,.33);
        door(e,f,ground(x,z)+.06,1.46,2.04,0x7b624d);
      }
    }
    // vKrYay1e (2024), sized against the three-window group beside it: the east door is a 2.4 x 2.75 m
    // weathered plank barn door under a sheet hood as wide as the door.
    for(const [f,width,height,shade] of [[.16,2.78,2.85,0x767673],[.647,2.4,2.75,0x8a7d6b]]){
      const [x,,z]=service.at(service.len*f,0,.36);
      door(service,f,ground(x,z)+.08,width,height,shade);
    }
    for(const y of [40.25,42.53,44.74]){
      for(const f of [.849,.889,.929]){
        const u=service.len*f,[x,,z]=service.at(u,0);
        if(y+.51<roofAt(x,z))openGlazing(service,u,y,.32,.78,0xb9b2a0);
      }
    }
    const hoodU=service.len*.647;
    const [hx,,hz]=service.at(hoodU,0,.33),hood=ground(hx,hz)+2.98;
    // Hayloft hatch over the door, between two rails (vKrYay1e).
    fixtureBox(service,"timber",hoodU-.55,hood+2.05,.05,2.5,1.85,.08,0x6f675d);
    for(let k=1;k<12;k++)fixtureBox(service,"timber",hoodU-1.8+k*.208,hood+2.05,.095,.016,1.83,.012,0x3d3832);
    fixtureBox(service,"iron",hoodU-1.6,hood+.12,.12,4.6,.07,.07,0x3b3a39);
    fixtureBox(service,"iron",service.len*.33,hood+.85,.12,3.6,.07,.07,0x3b3a39);
    sheet("zinc",service.at(hoodU-1.4,hood+.21,.01),service.at(hoodU+1.4,hood+.21,.01),
      service.at(hoodU+1.4,hood,.65),service.at(hoodU-1.4,hood,.65),0x777a78,"double");
    const east=edges[1];
    window(east,.63,42.17,.67,.75,0x8c8478);
    break;
  }
  case 36: {
    const { edges } = _site;
    const { window, door, sheet } = _h;
    // The west service gable is boarded to the concrete plinth; Street View veTC5O
    // resolves a single narrow high opening and a sheltered timber service door.
    const north=edges[0],slide=north.len*.84;
    fixtureBox(north,"timber",slide,38.08,.095,1.72,2.35,.084,0x877e69);
    for(let j=-3;j<=3;j++)fixtureBox(north,"timber",slide+j*.231,38.08,.149,.023,2.25,.025,0xb6a68b);
    for(const h of [37.14,39.00])fixtureBox(north,"timber",slide,h,.174,1.77,.095,.062,0x746b5c);
    const west=edges[2],u=west.len*.31;
    const [x,,z]=west.at(u,0,.12),foot=ground(x,z)+.05;
    door(west,u/west.len,foot,.83,1.86,0x756b59);
    const left=west.at(u-.65,foot+2.02,.10),right=west.at(u+.65,foot+2.02,.10);
    const ltip=west.at(u-.65,foot+1.89,.96),rtip=west.at(u+.65,foot+1.89,.96);
    beam("timber",left,ltip,.080,0x908679);beam("timber",right,rtip,.080,0x908679);
    sheet("zinc",left,right,rtip,ltip,0x8d918b,"double");
    window(west,.77,40.46,.34,.59,0x76634e,false);
    break;
  }
  case 8: {
    const { edges } = _site;
    const { window, door } = _h;
    // The east corner of the barn is visible down the narrow lane in QAS1tw and veTC5O.
    const lane=edges[2],gable=edges[4],wood=0x70533e;
    const entrance=lane.len*.77;
    const [x,,z]=lane.at(entrance,0,.18);
    const foot=ground(x,z)+.045;
    door(lane,.77,foot,1.43,2.08,wood);
    fixtureBox(lane,"timber",entrance,foot+2.13,.118,1.67,.137,.181,0x8e7259);
    for(const h of [.52,1.08,1.65]){
      fixtureBox(lane,"timber",entrance,foot+h,.138,1.40,.034,.028,0x604e3e);
    }
    window(lane,.47,37.14,.40,1.04,0x745f50);
    window(lane,.16,34.69,.48,.62,0x775c47);
    const w=gable.len*.54;
    fixtureBox(gable,"timber",w,41.49,.067,.99,1.81,.112,0x806147);
    for(const k of [-1,0,1])fixtureBox(gable,"timber",w+k*.31,41.49,.141,.025,1.74,.026,0x685444);
    // The low yard is mostly screened by trees in the oblique drone views.
    window(edges[0],.55,35.91,.52,.68,wood);
    break;
  }
  case 125: {
    const { edges } = _site;
    const { window, metalRail } = _h;
    // Cream rendered east front, red iron balconies and timber-clad west wing.
    const front=edges[2],south=edges[4],lane=edges[11],wood=0x947053,iron=0x7c4c39;
    const landing=34.57,upper=37.39;
    const deck=(e,a,b,y,d)=>{
      fixtureBox(e,"plaster",(a+b)*.5,y-.111,d*.50,b-a,.227,d,0xbab3a4);
      fixtureBox(e,"iron",(a+b)*.5,y-.05,d,b-a,.089,.043,iron);
      metalRail(e,a+.04,b-.04,y,d-.05,iron);
      for(const u of [a+.035,b-.035]){
        for(const h of [.09,.87])beam("iron",e.at(u,y+h,.05),e.at(u,y+h,d-.045),.038,iron);
        for(const n of [.15,.37,.59,.81])fixtureBox(e,"iron",u,y+.46,n*d,.025,.80,.03,iron);
      }
    };
    deck(front,.30,3.30,upper,1.02);
    openGlazing(front,1.38,upper+1.03,.88,1.93,wood,true);
    for(const u of [.72,2.02])fixtureBox(front,"timber",u,upper+1.03,.094,.40,1.88,.069,0x886347);
    window(front,.81,38.57,1.03,1.12,wood,true);
    deck(front,.56,5.70,landing,1.03);
    openGlazing(front,1.27,landing+1.01,.88,1.91,wood,true);
    window(front,.72,landing+1.26,1.07,1.16,wood,true);
    window(south,.34,38.37,1.07,1.12,wood,true);
    window(south,.56,35.66,1.15,1.08,wood,true);
    const toe=front.at(5.61,0,1.59),stepGround=ground(toe[0],toe[2]);
    for(let j=0;j<3;j++){
      const h=mix(landing,stepGround+.09,(j+1)/3);
      fixtureBox(front,"plaster",5.23,(h+stepGround)*.5,1.09+j*.23,.95,Math.max(.12,h-stepGround),.255,0xbfb8a7);
    }
    const barnDoor=lane.len*.57,[x,,z]=lane.at(barnDoor,0,.13);
    const base=ground(x,z)+.031;
    archFace(lane,barnDoor,base,1.53,2.09,"timber",0xac9f8c,.075);
    for(let j=0;j<9;j++)fixtureBox(lane,"timber",barnDoor+(j-4)*.142,base+.76,.103,.13,1.45,.036,0x756253);
    window(lane,.71,40.19,.52,.75,0x777760,true);
    const gable=edges[10];
    fixtureBox(gable,"timber",gable.len*.30,40.62,.055,1.22,1.71,.13,0x745a48);
    const pipe=front.at(.17,0,.11);
    beam("zinc",[pipe[0],ground(pipe[0],pipe[2])+.09,pipe[2]],front.at(.17,42.06,.11),.064,0xa2a8a4,true);
    break;
  }
  case 115: {

    // The parallel rear lean-to is visible in DJI_0144 and the PCRS. Keep its hidden openings plain.
    const rear=segment([-113.36,112.16],[-100.22,122.91],1);
    const a=rear.at(0,23.72,.16),b=rear.at(rear.len,24.08,.16);
    beam("zinc",a,b,.085,0x848f8b,true);
    for(const u of [.23,rear.len-.28]){
      const [x,,z]=rear.at(u,0,.17);
      const y=ground(x,z);
      beam("zinc",[x,y+.14,z],rear.at(u,mix(a[1],b[1],u/rear.len)-.10,.17),.059,0x858c89,true);
    }
    break;
  }
  case 116: {

    const house=segment([-123.35,124.95],[-130.60,118.60],1);
    const front=segment([-110.50,135.60],[-123.34,124.95],1);
    const end=segment([-103.8,127.4],[-110.50,135.60],1);
    const wood=0x976346,edgeWood=0x745944;
    const closure=(e,u,w,low,high,d=.067)=>{
      fixtureBox(e,"timber",u,(low+high)*.5,d,w,high-low,.12,wood);
      const n=Math.ceil(w/.19);
      for(let j=0;j<n;j++)fixtureBox(e,"timber",u-w/2+w*(j+.5)/n,(low+high)*.5,d+.061,
        w/n*.94,high-low,.035,[0xb17b56,0x98674a,0x9e6747,0x92664f,0x8b6146][j%5]);
      for(const y of [low+.085,low+(high-low)*.48,high-.09])fixtureBox(e,"timber",u,y,d+.086,w,.12,.047,edgeWood);
    };
    const high=front.len*.504,span=front.len*.505;
    const [dx,,dz]=front.at(high,0,.075);
    const low=ground(dx,dz)+.055;
    closure(front,high,span,low,26.64);
    const vent=(u,y,w,h)=>{
      fixtureBox(front,"paint",u,y,.155,w,h,.05,0x453e30);
      for(let i=0;i<6;i++)for(let j=0;j<3;j++){
        const x=u-w*.41+i*w*.151,Y=y-h*.30+j*h*.30;
        fixtureBox(front,"timber",x,Y,.184,w*.138,h*.22,.015,[0x9e896d,0xb09b80,0x837359][(i+j)%3]);
      }
    };
    vent(front.len*.836,24.95,1.20,.67);
    vent(front.len*.427,25.50,1.16,.61);
    const u=front.len*.62;
    const [gx,,gz]=front.at(u,0,.153);
    beam("zinc",front.at(u,26.63,.153),[gx,ground(gx,gz)+.12,gz],.067,0x929c97,true);
    for(const f of [.27,.72]){
      const u=house.len*f,y=22.97;
      windowFrame(house,u,y,1.02,1.27,0xa47350);
      fixtureBox(house,"timber",u,y-.49,.16,1.10,.11,.09,0xa47350);
      for(let i=0;i<7;i++)fixtureBox(house,"timber",u-.47+i*.157,y-.73,.165,.07,.47,.064,0xa47350);
    }
    const p=end.at(end.len*.71,0,.105),groundY=ground(p[0],p[2]);
    closure(end,end.len*.67,2.62,groundY+.045,24.58);
    const loft=end.len*.59;
    fixtureBox(end,"paint",loft,26.35,.058,1.66,2.06,.042,0x3e3b35);
    for(const f of [-1,1]){
      const u=loft+f*1.25;
      closure(end,u,.78,25.31,27.39,.072);
      beam("timber",end.at(u-.32,25.48,.169),end.at(u+.32,27.16,.169),.072,edgeWood);
      beam("iron",end.at(loft+f*.49,27.30,.08),end.at(loft+f*.49,27.30,1.22),.064,0x7f8876);
      beam("iron",end.at(loft+f*.49,26.67,.08),end.at(loft+f*.49,27.30,1.20),.048,0x7f8876);
    }
    beam("iron",end.at(loft-.56,27.30,1.22),end.at(loft+.56,27.30,1.22),.053,0x7f8876);
    const [x,z]=[-110.6,127.9];
    box("zinc",x,29.50,z,.21,.63,.20,-.6,0x64706a);
    box("zinc",x,29.80,z,.31,.087,.27,-.6,0x545d56);
    break;
  }
  case 114: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { door } = _h;
    {
      // Open car bay: concrete floor level with the lane and a dark interior behind the opening.
      const bay=segment([4.4,94.64],[7.9,94.68],1),floorY=ground(6.2,95.6)+.03;
      polygonSurface([[2.4,94.7],[8.9,94.8],[8.3,101.2],[2.8,101.7]],batches.plaster,color(0x8d8a84),()=>floorY);
      fixtureBox(bay,"paint",bay.len/2,floorY+1.5,-4.2,bay.len+.8,3.0,.05,0x2b2926);
      for(const s of [0,bay.len])fixtureBox(bay,"paint",s,floorY+1.5,-2.1,.05,3.0,4.2,0x3a3632);
      fixtureBox(bay,"timber",bay.len/2,floorY+3.02,.05,bay.len+.3,.18,.16,0x6f4f38);
    }
    const wall=edges[0],w=wall.len;
    const y=ground(9.02,96.79);
    door(wall,.36,y+.046,1.08,1.89,0x8f6851);
    for(const h of [.25,1.61])fixtureBox(wall,"timber",w*.36,y+h,.164,1.03,.095,.061,0xa28163);
    const e=segment([11.44,96.02],[10.94,100.18],1);
    const floor=(u)=>{
      const [x,,z]=e.at(u,0);
      return ground(x,z);
    };
    const n=Math.ceil(e.len/.133);
    for(let row=0;row<11;row++)for(let i=0;i<n;i++){
      const u=(i+.38+.26*noise(i*.22+row))*e.len/n;
      const Y=floor(u)+.10+row*.129,rad=.071+.029*noise(i*7.1+row*.81);
      const d=(noise(row*1.67+i*.21)-.5)*.13;
      beam("timber",e.at(u,Y,d-.47),e.at(u+.011,Y+.019,d),rad,
        [0xbd9468,0xa7815c,0xcfaa7c,0x9e805f][(row+i)%4],true);
    }
    for(const u of [.09,e.len-.09]){
      const f=floor(u);
      beam("timber",e.at(u,f-.05,-.02),e.at(u,f+1.56,-.02),.117,0x817463);
    }
    break;
  }
  case 137: {
    const { edges } = _site;
    const { batches } = _ctx;
    const east=segment([60.0,131.6],[65.9,135.5],1),w=east.len;
    const west=edges[2],cap=32.84;
    for(const f of [.26,.75]){
      const w0=w*.405;
      fixtureBox(east,"stone",w*f,cap+1.16,.04,w0+.14,2.37,.14,0xa9a49a);
      fixtureBox(east,"timber",w*f,cap+1.13,.119,w0,2.27,.113,0x8a5d38);
      for(let j=0;j<12;j++){
        const u=w*f+(j-5.5)*w0/12;
        fixtureBox(east,"timber",u,cap+1.13,.176,w0/12*.93,2.215,.034,j%4===0?0x9a6b3f:0x8f6139);
      }
      fixtureBox(east,"iron",w*f+w0*.30,cap+1.04,.201,.105,.046,.036,0x6f6658);
    }
    const paving=[[59.93,131.64],[61.61,128.70],[64.55,128.87],[67.64,130.61],
      [69.01,132.54],[66.72,135.92],[65.90,135.57]];
    const gravel=color(0xb8b1a3);
    polygonSurface(paving,batches.gravelGround,gravel,(x,z)=>Math.max(ground(x,z)+.036,cap-.027));
    const access=[[59.98,131.58],[61.59,128.72],[64.64,128.88],[67.56,130.59],
      [70.64,131.31],[72.47,132.62],[72.15,134.61],[70.19,134.43],[68.95,132.62],
      [66.64,135.82],[65.90,135.49]];
    groundPolygon(access,batches.gravelGround,gravel,.048,.40);
    const edge=segment(paving[5],paving[4],1);
    const floor=u=>{
      const [x,,z]=edge.at(u,0,.072);
      return Math.min(ground(x,z)-.08,cap-.095);
    };
    facadePanel(edge,"aged",0,edge.len,floor(0),floor(edge.len),cap,cap,color(0xc0bbac),.039);
    const [px,,pz]=west.at(west.len*.92,0,.13),p=ground(px,pz);
    beam("zinc",[px,p-.03,pz],[px,35.47,pz],.066,0xa2a196,true);
    break;
  }
  case 5: {
    const { batches } = _ctx;
    const { sheet, metalRail } = _h;
    const e=segment([29.2,114.0],[31.4,111.0],1),w=e.len;
    for(const [f,y,sx,sy] of [[.50,36.68,.72,.81],[.50,34.13,.68,.78]]){
      const u=w*f;
      fixtureBox(e,"plaster",u,y,.025,sx+.23,sy+.19,.104,0xd5cabe);
      fixtureBox(e,"timber",u,y,.090,sx+.055,sy+.061,.105,0x8e5346);
      fixtureBox(e,"glass",u,y,.145,sx,sy,.025,0x8d938d);
      for(const dy of [-.31,-.08,.17,.37])fixtureBox(e,"timber",u,y+sy*dy,.170,sx,.033,.036,0x8e4539);
      for(const f of [-.32,0,.32])fixtureBox(e,"timber",u+sx*f,y,.17,.045,sy,.036,0x8a483c);
    }
    // The lower surveyed roof on 5 is the canopy visible from the lane.
    const front=segment([29.12,113.43],[31.30,110.47],1),v=front.len;
    const floorY=32.87;
    const head=u=>mix(36.38,35.57,u/v);
    const span=v*.89,center=v*.50;
    const [a,,b]=front.at(0,0,.045),[c,,d]=front.at(v,0,.045);
    facadePanel(front,"plaster",0,v,Math.min(floorY-.12,ground(a,b)-.16),
      Math.min(floorY-.12,ground(c,d)-.16),floorY,floorY,color(0xb4ac9e),.046);
    fixtureBox(front,"plaster",center,floorY-.086,-.19,span,.17,.49,0xb5aea1);
    fixtureBox(front,"zinc",center,floorY+.28,.057,span,.48,.048,0xa19e93);
    metalRail(front,v*.06,v*.94,floorY,.087,0x766e60);
    for(const u of [v*.07,v*.90]){
      beam("timber",front.at(u,floorY-.073,.044),front.at(u,head(u)-.15,.044),.127,0x968375);
    }
    beam("zinc",front.at(.025,head(.025)-.138,.07),front.at(v-.028,head(v-.028)-.138,.07),.078,0x969e96,true);
    beam("zinc",front.at(v*.88,head(v*.88)-.20,.073),front.at(v*.72,head(v*.72)-.65,.079),.066,0x8c9891,true);
    beam("zinc",front.at(v*.72,head(v*.72)-.65,.079),front.at(v*.72,floorY-.055,.079),.066,0x8c9891,true);
    // Street View V49zEd / AqQRKl (2024): at road level the annex is an open car port under a lean-to
    // canopy on timber posts, with the green two-leaf garage door and a red-latticed window on its back
    // wall; the rendered upper storey closes the north wall above the canopy.
    const north=segment([31.4,111.0],[36.2,113.9],1),back=segment([34.3,116.9],[29.2,114.0],1),nl=north.len;
    const port=32.52,lintel=35.95;
    facadePanel(north,"plaster",0,nl,lintel,lintel,37.29,37.29,color(0xe2d3c4));
    facadePanel(north,"timber",0,nl,37.29,37.29,37.84,37.84,color(0x8f7362));
    beam("timber",north.at(-.05,lintel-.08,.02),north.at(nl+.05,lintel-.08,.02),.13,0x6f5644);
    polygonSurface([[31.4,111.0],[36.2,113.9],[34.3,116.9],[29.2,114.0]].map(p=>p),batches.plaster,color(0xa9a59c),()=>port);
    const apron=[north.at(0,0,0),north.at(nl,0,0),north.at(nl,0,1.75),north.at(0,0,1.75)].map(([x,,z])=>[x,z]);
    polygonSurface(apron,batches.plaster,color(0xa9a59c),()=>port-.03);
    sheet("zinc",north.at(-.25,lintel+.30,0),north.at(nl+.25,lintel+.30,0),north.at(nl+.25,lintel-.05,1.85),north.at(-.25,lintel-.05,1.85),0x8f958f,"double");
    beam("zinc",north.at(-.25,lintel-.10,1.88),north.at(nl+.25,lintel-.10,1.88),.07,0x9aa39d,true);
    beam("timber",north.at(-.1,lintel-.25,1.72),north.at(nl+.1,lintel-.25,1.72),.12,0x6f5644);
    for(const u of [.12,nl-.12])beam("timber",north.at(u,port,1.72),north.at(u,lintel-.25,1.72),.13,0x6f5644);
    beam("zinc",north.at(nl+.18,lintel-.12,1.86),north.at(nl+.18,port+.05,1.86),.05,0x9aa39d,true);
    // back wall seen from inside the port (negative depth = inner face)
    const bl=back.len,gd=bl*.48;
    fixtureBox(back,"paint",gd,port+1.08,-.06,2.05,2.15,.06,0x7f9168);
    fixtureBox(back,"iron",gd,port+1.08,-.10,.03,2.1,.02,0x55604a);
    for(const h of [.6,1.3])fixtureBox(back,"iron",gd,port+h,-.10,2.0,.02,.02,0x66744f);
    const rw=bl*.16;
    fixtureBox(back,"plaster",rw,port+1.5,-.03,1.12,1.42,.05,0xe7ddd0);
    fixtureBox(back,"glass",rw,port+1.5,-.07,.90,1.20,.03,0x3f4648);
    for(const k of [-1.5,-.5,.5,1.5])fixtureBox(back,"timber",rw+k*.22,port+1.5,-.09,.045,1.2,.03,0x8e3b34);
    for(const k of [-2,-1,0,1,2])fixtureBox(back,"timber",rw,port+1.5+k*.24,-.09,.90,.04,.03,0x8e3b34);
    break;
  }
  case 6: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { window, sheet, metalRail } = _h;
    // Street View GOx3G8 and l6HRuz (east, 2024) and the PCRS 5 cm: a timber porch with a plank
    // balustrade and a translucent lean-to canopy runs along the east front; red-framed windows in
    // white surrounds on the rendered walls (also on the road wall, choq6o).
    {
      const L=segment([45.9,119.9],[40.83,127.94],1),deck=33.45,red=0xa33a32;
      const redWin=(e,u,d,y,w,h)=>{
        fixtureBox(e,"plaster",u,y,d,w+.3,h+.3,.05,0xeeeae2);
        fixtureBox(e,"glass",u,y,d+.04,w,h,.03,0x3d4446);
        fixtureBox(e,"timber",u,y,d+.06,w+.06,.05,.03,red);fixtureBox(e,"timber",u,y,d+.06,.05,h,.03,red);
        for(const s of [-1,1]){fixtureBox(e,"timber",u+s*w/2,y,d+.06,.06,h+.06,.03,red);fixtureBox(e,"timber",u,y+s*h/2,d+.06,w+.06,.06,.03,red);}
      };
      for(const poly of [[[0,0],[4.49,0],[4.49,1.8],[0,1.8]],[[4.49,-2.1],[9.6,-2.1],[9.6,1.8],[4.49,1.8]]]){
        const pts=poly.map(([u,d])=>{const [x,,z]=L.at(u,0,d);return [x,z];});
        polygonSurface(pts,batches.timber,color(0x6e5440),()=>deck);
        polygonSurface(pts,batches.timber,color(0x5b4433),()=>deck-.08,true);
      }
      fixtureBox(L,"timber",4.8,deck-.1,1.8,9.7,.2,.08,0x5a3e2c);
      for(let k=0;k<=52;k++)fixtureBox(L,"timber",9.6*k/52,deck+.5,1.76,.15,.98,.035,0x5a3e2c);
      fixtureBox(L,"timber",4.8,deck+1.02,1.76,9.7,.07,.12,0x4e3526);
      for(const u of [.15,3.3,6.4,9.45]){
        const [x,,z]=L.at(u,0,1.75);
        beam("timber",[x,ground(x,z)-.05,z],[x,36.9,z],.07,0x5e4230);
      }
      sheet("zinc",L.at(-.2,37.25,0),L.at(4.49,37.25,0),L.at(4.49,36.85,2.0),L.at(-.2,36.85,2.0),0xd9ddd8,"double");
      sheet("zinc",L.at(4.49,37.6,-2.1),L.at(9.8,37.6,-2.1),L.at(9.8,36.85,2.0),L.at(4.49,36.85,2.0),0xd9ddd8,"double");
      beam("timber",L.at(-.2,36.82,1.9),L.at(9.8,36.82,1.9),.08,0x5e4230);
      fixtureBox(L,"timber",1.15,deck+1.08,.07,1.3,2.15,.10,0x6b4a33);
      for(let k=1;k<8;k++)fixtureBox(L,"timber",.5+k*.163,deck+1.08,.125,.015,2.1,.015,0x4f3626);
      fixtureBox(L,"timber",6.1,deck+1.03,-2.04,.92,2.05,.10,0x6b4a33);
      fixtureBox(L,"glass",6.1,deck+1.45,-1.98,.5,.8,.03,0x3d4446);
      redWin(L,3.2,.04,deck+1.4,.62,.9);redWin(L,8.0,-2.06,deck+1.4,.62,.9);
      for(const u of [1.9,3.5])redWin(L,u,.04,38.2,.6,.95);
      for(const u of [6.1,7.7])redWin(L,u,-2.06,38.2,.6,.95);
      redWin(segment([45.9,119.9],[39.17,115.74],-1),4.45,.04,36.1,.58,.62);
    }
    const low=edges[9],v=low.len;
    const deckY=33.52;
    const depth=1.29;
    fixtureBox(low,"plaster",v*.44,deckY-.097,depth*.45,v*.74,.21,depth,0xc0b7a8);
    metalRail(low,v*.068,v*.812,deckY,depth-.08,0x7e756e);
    for(const f of [.22,.48,.72]){
      openGlazing(low,v*f,34.38,.88,1.54,0xa27963,true);
      if(f!==.48)window(low,f,36.79,.83,1.06,0x9e735f,true);
    }
    window(low,.46,39.02,.76,.76,0x8b684d);

    break;
  }
  case 81: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { window, door, chimney, sheet } = _h;
    const front=segment([-6,138.6],[-19.4,140.1],1),w=front.len,east=edges[0],west=edges[3];
    const lower=22.10,upper=24.59,ridge=w*.435;
    const wood=0xa48061,cream=0xe7dfd2,board=0xab805f;
    const roofHeight=u=>u<ridge?mix(26.46,29.95,u/ridge):mix(29.95,25.75,(u-ridge)/(w-ridge));
    const sample=(e,u,d)=>{
      const [x,,z]=e.at(u,0,d);
      return ground(x,z);
    };
    const cuts=[0,w*.366,ridge,w*.662,w];
    for(let j=1;j<=8;j++){
      const a=w*(j-1)/8,b=w*j/8;
      const y=sample(front,a,0),z=sample(front,b,0);
      facadePanel(front,"stone",a,b,y-.24,z-.24,y+.22,z+.22,color(0xb7ad9e));
      facadePanel(front,"plaster",a,b,y+.22,z+.22,upper,upper,color(cream));
    }
    for(let i=1;i<cuts.length;i++){
      const a=cuts[i-1],b=cuts[i],h=roofHeight(a)-.035,H=roofHeight(b)-.035;
      const inner=i===2||i===3;
      const wall=inner?-.56:0;
      const dark=i===1;
      const plasterA=dark?upper:i===4?Math.max(upper,h-.32):Math.min(27.3,h)-.035;
      const plasterB=dark?upper:i===4?Math.max(upper,H-.32):Math.min(27.3,H)-.035;
      facadePanel(front,"plaster",a,b,upper,upper,plasterA,plasterB,color(cream),wall);
      facadePanel(front,"timber",a,b,plasterA,plasterB,h,H,color(board),wall);
    }
    for(const u of [cuts[1],cuts[3]]){
      const cap=roofHeight(u)-.06;
      const a=front.at(u,upper,-.56),b=front.at(u,upper,0),c=front.at(u,cap,0),d=front.at(u,cap,-.56);
      if(u===cuts[3])batches.timber.quad(b,a,d,c,color(wood));
      else batches.timber.quad(a,b,c,d,color(wood));
    }

    const carved=piercedBaluster();
    const guard=(e,a,b,y,d)=>{
      const width=b-a,count=Math.max(1,Math.round(width/.236));
      beam("timber",e.at(a,y+.90,d),e.at(b,y+.90,d),.098,wood);
      beam("timber",e.at(a,y+.11,d),e.at(b,y+.11,d),.084,wood);
      for(let j=0;j<count;j++){
        const u=a+(j+.50)*width/count,[x,,z]=e.at(u,0,d);
        object(carved,"timber",x,y+.507,z,width/count*.84,.717,.064,e.yaw,0x9e805f);
      }
      for(const u of [a,b])fixtureBox(e,"timber",u,y+.48,d,.10,.96,.104,wood);
    };
    const slab=(e,a,b,y,d,star=.0)=>{
      fixtureBox(e,"plaster",(a+b)*.5,y-.128,d*.48+star,b-a,.255,d+.075,0xc1b6a2);
    };
    const left=w*.274,right=w-.07,depth=1.95;
    slab(front,left,right,lower,depth);
    guard(front,left,right,lower,depth-.09);
    const sideDepth=1.28;
    slab(west,0,3.67,lower,sideDepth);
    guard(west,.03,3.67,lower,sideDepth-.054);
    const wing=front.at(right,0,depth),p=west.at(.04,0,sideDepth);
    const q=segment([wing[0],wing[2]],[p[0],p[2]],1);
    sheet("plaster",front.at(right,lower,.01),front.at(right,lower,depth),west.at(.04,lower,sideDepth),west.at(.04,lower,.01),0xbfb5a6);
    sheet("plaster",front.at(right,lower-.255,.01),front.at(right,lower-.255,depth),west.at(.04,lower-.255,sideDepth),west.at(.04,lower-.255,.01),0xb0a799,"bottom");
    guard(q,0,q.len,lower,0);
    const returnRail=segment([front.at(left,0,.05)[0],front.at(left,0,.05)[2]],
      [front.at(left,0,depth-.09)[0],front.at(left,0,depth-.09)[2]],1);
    guard(returnRail,.03,returnRail.len,lower,.025);
    for(const u of [w*.43,w*.87]){
      const d=depth-.26,y=sample(front,u,d);
      beam("plaster",front.at(u,y-.07,d),front.at(u,lower-.14,d),.24,0xc9c0b3);
    }
    const u0=w*.37,u1=w*.658,highDepth=.75;
    slab(front,u0,u1,upper,1.19,-.33);
    guard(front,u0,u1,upper,highDepth-.038);
    for(const u of [u0,u1]){
      const a=front.at(u,0,-.55),b=front.at(u,0,highDepth-.036);
      const e=segment([a[0],a[2]],[b[0],b[2]],1);
      guard(e,.035,e.len,upper,.021);
    }
    carved.dispose();
    // Two brown garage doors on the ground storey (Street View iupHTK, Wikimedia aerial view of the
    // village): one east of the balcony, one under it. The drive apron in front of them lies about
    // 2.3 m below the first floor (terrainEdits).
    for(const [u,wd] of [[1.95,2.3],[w*.55,2.4]]){
      const b=sample(front,u,.4)+.02,h=Math.min(2.15,lower-.32-b),n=Math.max(2,Math.round(h/.45));
      fixtureBox(front,"paint",u,b+h/2,.05,wd,h,.06,0x7b5336);
      for(let k=1;k<n;k++)fixtureBox(front,"timber",u,b+k*h/n,.085,wd-.06,.03,.015,0x5f3f28);
      fixtureBox(front,"plaster",u,b+h+.08,.07,wd+.2,.14,.1,0xd9d2c4);
    }
    const landing=segment([-6.06,138.17],[-19.46,139.67],1);
    openGlazing(landing,landing.len*.504,upper+.99,1.70,1.79,0x957051,true);
    const wide=w*.644;
    openGlazing(front,wide,lower+1.13,2.79,1.79,0x9a7457,true);
    for(const x of [wide-.48,wide+.48])fixtureBox(front,"timber",x,lower+1.13,.166,.053,1.79,.062,0x997757);
    for(const x of [wide-1.67,wide+1.67])fixtureBox(front,"timber",x,lower+1.13,.093,.34,1.78,.065,0xa27855);
    door(front,.345,lower+.085,.85,1.96,0x9a6b4d);
    window(front,.175,lower+1.20,1.17,1.22,0xa9815e,true);
    fixtureBox(front,"timber",w*.175,lower+.47,.23,1.24,.16,.29,0xa77d56);
    fixtureBox(front,"plaster",w*.295,26.19,.06,.49,.48,.071,0xd7cabb);
    const braceStart=w*.91,braceEnd=w*.665;
    const tie=26.26;
    beam("timber",front.at(braceStart,lower,.17),front.at(braceStart,roofHeight(braceStart)-.23,.23),.158,0xb39574);
    beam("timber",front.at(braceEnd,upper+.06,.19),front.at(braceEnd,roofHeight(braceEnd)-.19,.22),.175,wood);
    beam("timber",front.at(braceStart,Math.min(tie,roofHeight(braceStart)-.23),.22),
      front.at(braceEnd,Math.min(tie,roofHeight(braceStart)-.23),.22),.14,0xb69473);
    beam("timber",front.at(braceStart,25.44,.22),front.at(w*.77,roofHeight(w*.77)-.23,.22),.135,0xb69473);
    beam("timber",front.at(braceEnd,25.96,.22),front.at(w*.764,roofHeight(w*.764)-.24,.22),.14,0xb69473);
    for(let j=0;j<15;j++){
      const u=w*(j+.5)/15,h=roofHeight(u);
      beam("timber",front.at(u,h-.24,-.36),front.at(u,h-.245,.33),.092,0x9d795e);
    }
    for(const f of [.26,.65])window(east,f,23.78,.62,.74,0x987757,true);
    const approach=[[-20.1,140.18],[-9.2,139.05],[-9.0,144.25],[-16.6,145.25],[-23.6,150.7],[-25,149.83]];
    groundPolygon(approach,batches.asphaltGround,color(0xece6dd),.026,.46);
    chimney(-12.33,133.36,29.99,0xaba89d);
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
  case 63:
  case 10: {
    const { edges } = _site;
    const wide=number===63;
    const front=wide?segment([-17.0,43.0],[-6.9,42.1],1):edges[2];
    const gable=wide?segment([-6.9,42.1],[-6.8,46.8],1):segment([-22.2,48.7],[-23.0,44.5],-1);
    const oak=0x81776b,w=front.len;
    const floor=u=>{const [x,,z]=front.at(u,0,.16);return ground(x,z)+.06;};
    const n=wide?4:3;
    for(let j=0;j<n;j++){
      const a=w*(.035+.923*j/n),b=w*(.035+.923*(j+1)/n),u=(a+b)*.5;
      const base=floor(u),top=wide?50.07:50.08;
      // 63: weathered grey planks. 10: rusted sheets under a band of old boards (10:0, Oct. 2024).
      if(!wide)for(let q=0;q<4;q++){
        const l=mix(a,b,q/4)+.006,r=mix(a,b,(q+1)/4)-.006;
        facadePanel(front,"paint",l,r,floor(l),floor(r),49.62,49.62,color([0x5c382f,0x4f322b,0x664034,0x563a32][(q+j)%4]),.05+.006*(q%2));
      }
      boardWall(front,a+.025,b-.024,wide?floor:()=>49.5+.05*(j%2),()=>top,wide?0x8c8a86:0x949089,{width:.19,depth:.05,seed:j*9,spread:.45});
      if(!wide)continue;
      for(const d of [.22,.48,.77]){
        const aY=mix(floor(a),top,d),bY=mix(floor(b),top,d);
        beam("timber",front.at(a+.035,aY,.097),front.at(b-.026,bY,.10),wide?.052:.046,0x82796b);
      }
      beam("timber",front.at(a+.028,floor(a),.097),front.at(a+.028,top,.097),.067,oak);
      if(j%2===1)fixtureBox(front,"iron",a+.19,base+.98,.12,.068,.16,.054,0x6c675e);
    }
    beam("timber",front.at(.04,wide?50.13:50.19,.086),front.at(w-.04,wide?50.13:50.19,.086),.075,0x82766a);
    const [gx,,gz]=gable.at(gable.len*.70,0,.15),sill=ground(gx,gz)+.05;
    if(!wide){
      const u=gable.len*.73;
      fixtureBox(gable,"paint",u,sill+.63,.046,.76,1.32,.046,0x443c35);
      fixtureBox(gable,"timber",u,sill+.45,.079,.68,.65,.051,0x7d6d5d);
      fixtureBox(gable,"timber",u,sill+1.35,.105,.94,.111,.14,0x988978);
      const edge=segment([-23.18,44.12],[-30.32,45.11],-1);
      const position=u=>{const [x,,z]=edge.at(u,0);return ground(x,z);};
      for(const h of [.29,.76]){
        for(let j=0;j<9;j++){
          const a=edge.len*j/9,b=edge.len*(j+1)/9;
          beam("iron",edge.at(a,position(a)+h),edge.at(b,position(b)+h),.029,0x526352,true);
        }
      }
      for(let j=0;j<=5;j++){
        const u=edge.len*j/5,y=position(u);
        beam("iron",edge.at(u,y-.04),edge.at(u,y+.81),.037,0x526352,true);
      }
    }else{
      // Gable walls: red-brown boards, black towards the ground, rusted sheets at the foot.
      const top=[51.28,50.45];
      for(const [e,ya,yb] of [[edges[1],...top],[edges[3],50.47,51.28],[edges[4],51.28,50.88],[edges[0],51.04,51.28]]){
        const low=u=>{const [x,,z]=e.at(u,0,.16);return ground(x,z)+.05;};
        facadePanel(e,"timber",0,e.len,low(0)-.2,low(e.len)-.2,low(0)+.95,low(e.len)+.95,color(0x6a3b30),.03);
        boardWall(e,.02,e.len-.02,u=>low(u)+.85,u=>mix(ya,yb,u/e.len)-.06,0x6a4a40,{width:.17,depth:.04,seed:e.len*7|0,spread:.55});
      }
    }
    break;
  }
  case 9:
  case 136: {
    const { batches } = _ctx;
    const main=number===9;
    if(main){
      // pA-qMTfo / 2SNm3KBC (2024): the open upper storey is a hay loft floored on top of the stone walls;
      // without the floor the open frame showed the empty, grassed inside and the stepped wall heads.
      const loft=[[-38.25,67.9],[-39.7,61.17],[-34.24,59.75],[-28.58,58.3],[-26.9,64.93],[-32.49,66.4]];
      polygonSurface(loft,batches.timber,color(0x7e6a52),()=>47.88);
      polygonSurface(loft,batches.timber,color(0x665542),()=>47.80,true);
      for(let k=0;k<loft.length;k++){
        const [ax,az]=loft[k],[bx,bz]=loft[(k+1)%loft.length];
        beam("timber",[ax,47.79,az],[bx,47.79,bz],.17,0x6a5642,false,.17);
      }
      for(const [x,z] of [[-33.6,62.4],[-31.9,63.0],[-35.3,61.9]])box("plaster",x,48.3,z,1.1,.8,1.7,.26,0xcbb27a);
    }
    const frame=main?segment([-26.8,65],[-38.3,68],1):segment([-44.1,68.9],[-38.3,68.0],-1);
    const w=frame.len,deck=main?47.91:46.03,oak=0x94745c;
    const peak=w*.493;
    const top=u=>main?mix(52.23,u<peak?49.84:50.26,Math.abs(u-peak)/(u<peak?peak:w-peak)):
      mix(48.08,50.28,clamp(u/w));
    const piers=main?[w*.08]:[.17,w-.17];
    for(const u of piers){
      const y=main?48.84:deck+.12;
      fixtureBox(frame,"stone",u,(y+43.00)*.5,-.025,main?.58:.43,y-43.00,.48,0xb9ad96);
    }
    const woodCuts=main?[.04,.22,.39,.51,.65,.81,.96]:[.027,.32,.65,.973];
    for(const f of woodCuts){
      const u=w*f,h=top(u)-.30;
      beam("timber",frame.at(u,deck-.20,.05),frame.at(u,h,.05),.146,oak);
      beam("timber",frame.at(u,h,.06),frame.at(u,h+.041,-2.64),.137,0x866850);
      if(main)beam("timber",frame.at(u,deck-.38,.70),frame.at(u,deck-.38,-1.26),.162,0x896b51);
    }
    beam("timber",frame.at(.03,deck-.15,.17),frame.at(w-.03,deck-.15,.17),.195,0x8a6d54);
    beam("timber",frame.at(.03,deck+.92,.097),frame.at(w-.03,deck+.92,.097),.122,0x9b7e65);
    const wall=main?[.08,.92]:[.06,.96];
    beam("timber",frame.at(w*wall[0],deck-.07,.08),frame.at(w*wall[1],deck+.96,.08),.133,0x896c58);
    if(main){
      // 9:0: a massive rubble corner on the left, white render around the arched door and under the loft.
      const low=u=>{const [x,,z]=frame.at(u,0,.1);return ground(x,z)-.2;};
      facadePanel(frame,"stone",w*.77,w-.02,low(w*.77),low(w),deck+1.05,top(w)-.55,color(0xc9bd9f),.10);
      for(let k=0;k<4;k++){
        const a=mix(w*.05,w*.77,k/4),b=mix(w*.05,w*.77,(k+1)/4);
        facadePanel(frame,"plaster",a,b,low(a),low(b),46.2,46.2,color(0xe6e2d8),.045);
      }
      facadePanel(frame,"plaster",w*.70,w*.77,46.2,46.2,deck-.3,deck-.3,color(0xe6e2d8),.045);
      beam("timber",frame.at(.03,top(0)-.24,.09),frame.at(peak,top(peak)-.27,.091),.15,oak);
      beam("timber",frame.at(peak,top(peak)-.27,.09),frame.at(w-.03,top(w)-.24,.09),.15,oak);
      for(const [l,r] of [[.03,.35],[.64,.95]]){
        fixtureBox(frame,"timber",(l+r)*w*.5,deck+.34,.61,(r-l)*w,.094,.77,0x8c7159);
      }
      for(let j=0;j<20;j++){
        const u=w*(.105+j*.030),h=1.73+(j%4)*.031;
        fixtureBox(frame,"timber",u,46.18+h*.5,.156,w*.028,h,.083,[0xa48577,0x96705f,0xb09082,0x8d6d60][(j*3)%4]);
      }
      const u=w*.784,p=frame.at(u,0,.17),y=ground(p[0],p[2])+.12;
      archFace(frame,u,y,.94,1.99,"timber",0xb1a38c,.196);
      fixtureBox(frame,"paint",w*.79,46.43,.081,.39,.46,.041,0x5f584e);
      fixtureBox(frame,"paint",w*.224,44.49,.074,.49,.34,.041,0x56534a);
      const fence=segment([-27,71.2],[-39.8,73.2],1);
      const h=i=>{const p=fence.at(i,0);return ground(p[0],p[2]);};
      const n=Math.ceil(fence.len/1.85);
      for(let j=0;j<=n;j++){
        const u=fence.len*j/n,y=h(u);
        beam("timber",fence.at(u,y-.15),fence.at(u,y+.98),.103,0x9c9481);
        if(j===n)continue;
        const v=fence.len*(j+1)/n,b=h(v);
        for(const k of [.20,.41,.63,.83])beam("iron",fence.at(u,y+k),fence.at(v,b+k),.009,0x68736a,true);
        for(let m=1;m<=6;m++){
          const w=m/7,at=mix(u,v,w),base=mix(y,b,w);
          beam("iron",fence.at(at,base+.20),fence.at(at,base+.83),.008,0x68736a,true);
        }
      }
    }else{
      // inScsJ4Y (2024): the west side is open from the grass to the eave, wide enough for a car; loose
      // boards stand at its south end, and the north side is boarded.
      const west=segment([-45.6,63.0],[-44.1,68.9],-1),W=west.len;
      const eave=u=>mix(47.93,48.01,u/W)-.22,foot=u=>{const [x,,z]=west.at(u,0,0);return ground(x,z)-.1;};
      for(const u of [.12,W*.52,W-.12])beam("timber",west.at(u,foot(u),-.02),west.at(u,eave(u),-.02),.18,0x6b503e);
      beam("timber",west.at(0,eave(0),-.02),west.at(W,eave(W),-.02),.2,0x6b503e);
      beam("timber",west.at(.12,eave(0)-1.1,-.02),west.at(1.2,eave(1.2)-.05,-.02),.13,0x6b503e);
      for(let j=0;j<8;j++){
        const u=W-.35-j*.2,h=2.5-(j*37%11)*.05;
        fixtureBox(west,"timber",u,foot(u)+h/2,.03+(j%2)*.05,.17,h,.03,[0x5a463a,0x7a6250,0x4d3c32][j%3]);
      }
      const inner=[[-45.5,63.1],[-44.0,68.8],[-38.4,67.9],[-39.8,61.2]];
      groundPolygon(inner,batches.plaster,color(0x5c503f),.07,.5);
      beam("timber",frame.at(w*.09,deck-.03,.07),frame.at(w*.69,48.81,.07),.144,oak);
      beam("timber",frame.at(w*.86,deck-.04,.08),frame.at(w*.33,48.56,.08),.131,oak);
    }
    break;
  }
  case 169: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { window, door } = _h;
    const front=segment([-41.30,49.0],[-31.6,46.8],1),w=front.len;
    const west=edges[4],south=segment([-29.7,55.5],[-41.9,58.1],1);
    const oak=0x9c6949,carving=piercedBaluster();
    // qFhOdK / 8E_SH6 (2024), measured from the west corner and the door width in the photograph (the
    // panorama position is ~2 m off here): the entrance sits at u = 4.3 m under a 3.4 m gabled canopy on
    // carved brackets, between two ground-floor windows with heart-cut plank shutters 2.7 m either side;
    // the west wall (balcony and gate side) is white render.
    const entrance=4.3,p=front.at(entrance,0,.18),floor=ground(p[0],p[2])+.12;
    door(front,entrance/w,floor,.89,2.04,oak);
    // The west walls are the same yellow: the white patch of 8E_SH6 is the sun burning out the picture.
    for(const e of [edges[3],edges[4]]){
      const g=u=>{const q=e.at(u,0,.3);return ground(q[0],q[2])-.2;};
      facadePanel(e,"plaster",0,e.len,g(0),g(e.len),52.7,52.7,color(0xf0dc9c),.02);
    }
    // 169:0 (Oct. 2024): panelled door with a clover of four glazed hearts, a tiny window beside it.
    for(const [a,h] of [[-1,0],[1,0],[0,-1],[0,1]])ball("glass",...front.at(entrance+a*.085,floor+1.55+h*.085,.135),.075,.075,.02,front.yaw,0xb9c6c4);
    for(const h of [.38,.92])fixtureBox(front,"timber",entrance,floor+h,.14,.6,.36,.02,0xb0764a);
    fixtureBox(front,"timber",entrance-1.02,floor+1.72,.06,.36,.44,.08,0x8a5630);
    fixtureBox(front,"glass",entrance-1.02,floor+1.72,.1,.25,.33,.02,0x3b4144);
    fixtureBox(front,"stone",entrance,floor-.05,.30,1.29,.12,.60,0xaaa798);
    const shutter=(e,f,y,width,height)=>{
      const u=e.len*f;
      fixtureBox(e,"timber",u,y,.035,width+.14,height+.14,.132,0x76563e);
      for(const s of [-1,1]){
        const c=u+s*width*.25;
        fixtureBox(e,"timber",c,y,.119,width*.47,height,.051,0xaa7e56);
        for(const z of [-.28,.28])fixtureBox(e,"timber",c,y+height*z,.15,width*.43,.047,.036,0x98704f);
        const pin=platePoint=>e.at(c+platePoint[0]*.078,y+.12+platePoint[1]*.065,.164);
        const heart=[[-1,0],[-1,.5],[-.49,.76],[0,.46],[.49,.76],[1,.5],[1,0],[0,-.95],[-1,0]];
        for(let j=1;j<heart.length;j++)beam("timber",pin(heart[j-1]),pin(heart[j]),.009,0x755339);
      }
    };
    // Closed plank shutters with their hearts, either side of the canopy and under the eaves.
    shutter(front,(entrance-2.75)/w,floor+1.58,1.05,1.2);
    shutter(front,(entrance+2.75)/w,floor+1.52,1.25,1.3);
    shutter(front,(entrance-2.45)/w,floor+4.35,.8,.85);
    shutter(front,(entrance+3.1)/w,floor+4.35,.95,.95);
    // Niche with its pot of flowers over the canopy.
    fixtureBox(front,"paint",entrance+.12,floor+4.25,.045,.34,.72,.03,0x2f241d);
    fixtureBox(front,"timber",entrance+.12,floor+4.63,.08,.5,.08,.1,0x7a4c30);
    flowerBox(front,entrance+.12,floor+3.93,.13,.3,[0xd2682f,0xe08a3a],{box:0x8d5236});
    for(const [f,y,b] of [[.65,55.82,.68],[.79,55.65,.56]]){
      const u=w*f;
      fixtureBox(front,"timber",u,y,.051,b+.11,.42,.068,0x896347);
      fixtureBox(front,"paint",u,y+.008,.096,b,.32,.026,0x504336);
    }
    {
      // Gabled canopy, 5 m wide: folded sheets on boards, scalloped barge boards, king post on a tie beam,
      // heavy carved brackets.
      const half=2.45,low=floor+2.42,top=floor+3.62,deep=1.35,wood=0x7d4b30,edge=0xb87a45;
      const at=(s,k,d,lift=0)=>front.at(entrance+s*half*(1-k),mix(low,top,k)+lift,d);
      for(const s of [-1,1]){
        const q=[at(s,0,deep),at(s,0,-.03),at(s,1,-.03),at(s,1,deep)],uv=[[0,0],[1,0],[1,1],[0,1]],zinc=color(0x7d878b),under=color(0x8a5638);
        topTri(batches.zinc,q[0],q[1],q[2],zinc,[uv[0],uv[1],uv[2]]);
        topTri(batches.zinc,q[0],q[2],q[3],zinc,[uv[0],uv[2],uv[3]]);
        const r=q.map(([x,y,z])=>[x,y-.07,z]);
        bottomTri(batches.timber,r[0],r[1],r[2],under,[uv[0],uv[1],uv[2]]);
        bottomTri(batches.timber,r[0],r[2],r[3],under,[uv[0],uv[2],uv[3]]);
        beam("zinc",at(s,-.02,deep+.03,.015),at(s,1.005,deep+.03,.015),.05,0x6f797d);
        beam("timber",at(s,0,deep,-.08),at(s,1,deep,-.08),.035,edge,false,.14);
        for(let k=0;k<17;k++)fixtureBox(front,"timber",entrance+s*half*(1-(k+.5)/17),mix(low,top,(k+.5)/17)-.17-(k%2)*.03,deep,half/17-.012,.12,.035,edge);
        beam("zinc",at(s,-.02,-.03,-.02),at(s,-.02,deep+.05,-.02),.1,0x5f686b,true);
        for(const d of [.35,.8,1.2])beam("timber",at(s,.02,d,-.12),at(s,.98,d,-.12),.07,wood);
        const u=entrance+s*1.38,y=mix(low,top,1-1.38/half)-.38;
        fixtureBox(front,"timber",u,y,deep*.46,.16,.17,deep*.92,wood);
        fixtureBox(front,"timber",u,y-.62,.08,.16,1.15,.15,wood);
        beam("timber",front.at(u,y-1.0,.12),front.at(u,y-.05,deep*.72),.15,wood);
        beam("timber",front.at(u,y-.62,.12),front.at(u,y-.06,deep*.45),.15,wood);
        beam("timber",front.at(entrance+s*1.55,y+.17,deep-.16),front.at(entrance,top-.26,deep-.16),.1,wood);
      }
      const tie=mix(low,top,1-1.38/half)-.23;
      fixtureBox(front,"timber",entrance,tie,deep-.16,3.5,.16,.14,wood);
      fixtureBox(front,"timber",entrance,(tie+top)/2-.08,deep-.16,.15,top-tie-.2,.15,wood);
      beam("timber",front.at(entrance,top-.16,-.02),front.at(entrance,top-.16,deep),.13,wood);
    }
    const porch=[front.at(.07,0,.037),front.at(w-.02,0,.037),front.at(w+.05,0,1.40),front.at(.10,0,1.52)];
    groundPolygon(porch.map(([x,,z])=>[x,z]),batches.stone,color(0xb5ad9a),.024,.34);
    const laneTrim=segment([-41.35,48.87],[-43.36,49.25],-1);
    const a=laneTrim.at(.49,0),b=ground(a[0],a[2])+.025;
    for(const u of [.06,1.01]){
      beam("iron",laneTrim.at(u,b-.04,.017),laneTrim.at(u,b+1.49,.017),.051,0x46483f);
    }
    for(const h of [.06,1.42])beam("iron",laneTrim.at(.07,b+h),laneTrim.at(1,b+h),.05,0x4d4f43);
    for(let j=0;j<7;j++){
      const u=.13+j*.122;
      fixtureBox(laneTrim,"timber",u,b+.74,.024,.087,1.30,.043,j%2?0xa47752:0x987052);
    }
    const fence=segment([-42.34,49.12],[-47.54,50.36],-1);
    for(let j=0;j<21;j++){
      const l=fence.len*j/21,r=fence.len*(j+1)/21,h=fence.at(l,0),H=fence.at(r,0);
      const y=ground(h[0],h[2])+.065,Y=ground(H[0],H[2])+.065;
      facadePanel(fence,"timber",l+.012,r-.012,y,Y,y+.96,Y+.96,color(j%3?0x968675:0xa29583),.016);
    }
    fittedBalcony(west,west.len*.66,53.27,2.49,.98,0xa07555,carving);
    openGlazing(west,west.len*.66,54.15,.71,1.53,0x9a7051,true);
    fittedBalcony(west,west.len*.26,50.13,1.82,.72,0x9f7455,carving);
    openGlazing(west,west.len*.26,51.04,.73,1.58,0x9a7051,true);
    window(west,.492,52.04,.64,.74,0x987050);
    fittedBalcony(south,south.len*.54,53.20,south.len*.74,.95,0xa07555,carving);
    for(const f of [.36,.67])openGlazing(south,south.len*f,54.11,.73,1.65,0x9a7051,true);
    for(const f of [.26,.54,.74])window(south,f,50.81,.78,.84,0x9d744f,true);
    carving.dispose();
    break;
  }
  case 4: {
    const { edges } = _site;
    const { batches } = _ctx;
    // Garage and workshop (btpzFr, tD2nWT, taBQjS, 2024): planed horizontal boards, corner boards, two
    // sectional doors to the east, an open concrete shelter under the south end.
    const board=0xb3907d,dark=0x9b7866,side=segment([-50.05,47.75],[-58.5,48.8],-1);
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
      fixtureBox(doors,"paint",u,(base+top)*.5,.0,r-l,top-base,.05,0xa8705c);
      for(let j=1;j<5;j++)fixtureBox(doors,"paint",u,mix(base,top,j/5),.028,r-l,.02,.012,0x4e3027);
    }
    for(const u of [d-.2,d-3.12,d-6.05])fixtureBox(doors,"timber",u,51.75,.06,.26,2.6,.24,dark);
    fixtureBox(doors,"timber",d-3.1,53.03,.05,6.1,.16,.16,dark);
    // Drive in pale concrete, then the garden fence of dark boards on its low wall, and the steel gate.
    const apron=[[-49.95,47.4],[-49.6,45.6],[-46.73,45.60],[-43.6,45.8],[-43.3,49.4],[-47.3,53.0]];
    groundPolygon(apron,batches.plaster,color(0xc4c3b8),.025,.32);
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
    const edge=segment([-51.1,47.20],[-59.57,48.08],-1);
    const height=u=>{const [x,,z]=edge.at(u,0);return ground(x,z);};
    for(let j=0;j<15;j++){
      const l=edge.len*j/15,r=edge.len*(j+1)/15,a=height(l),b=height(r);
      facadePanel(edge,"aged",l,r,a-.14,b-.14,a+.225,b+.225,color(0xb8b5a7),.019);
      beam("plaster",edge.at(l,a+.18,.03),edge.at(r,b+.18,.03),.105,0xbdb8a9);
    }
    const start=edge.len*.56;
    for(let j=0;j<4;j++){
      const u=mix(start,edge.len-.06,j/3),y=height(u);
      beam("timber",edge.at(u,y+.14,.043),edge.at(u,y+.89,.043),.098,0xa5a18b,true);
      if(j>0){
        const v=mix(start,edge.len-.06,(j-1)/3);
        beam("timber",edge.at(v,height(v)+.85,.042),edge.at(u,y+.85,.042),.111,0x766a54,true);
      }
    }
    break;
  }
  case 133: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { window, door, sheet } = _h;
    const front=segment([37.1,5.8],[27.3,4.8],-1),w=front.len;
    const timber=0x8d6d52,brown=0x745844,cream=0xc6bcab;
    const deckHeight=(x,z)=>56.88-.024*(x-32)+.011*(z-4);
    const platform=[[26.58,.42],[37.03,.56],[37.57,4.23],[37.24,5.80],[27.28,4.83],[26.19,3.16]];
    const top=(e,u)=>{const [x,,z]=e.at(u,0);return deckHeight(x,z);};
    polygonSurface(platform,batches.plaster,color(0xb6b4a9),(x,z)=>deckHeight(x,z)+.013);
    const pOrient=Math.sign(signedArea(platform))||1;
    for(const [a,b] of [[platform[1],platform[2]],[platform[2],platform[3]],
      [platform[4],platform[5]],[platform[5],platform[0]]]){
      const e=segment(a,b,pOrient),l=e.len;
      const bottom=u=>{const [x,,z]=e.at(u,0,.20);return ground(x,z)-.085;};
      const n=Math.ceil(l/.55);
      for(let i=0;i<n;i++){
        const a=l*i/n,b=l*(i+1)/n;
        facadePanel(e,"stone",a,b,bottom(a),bottom(b),top(e,a),top(e,b),color(0xaaa598),.016);
      }
      beam("plaster",e.at(0,top(e,0),.012),e.at(l,top(e,l),.012),.12,0xbcb9a9);
      for(let i=0;i<=Math.ceil(l/1.8);i++){
        const u=l*i/Math.ceil(l/1.8),y=top(e,u);
        beam("timber",e.at(u,y-.045),e.at(u,y+.909),.091,0x9a8872);
      }
      for(const y of [.35,.82])beam("timber",e.at(0,top(e,0)+y),e.at(l,top(e,l)+y),.089,0xa2947f);
    }
    for(const [a,b] of [[platform[3],platform[4]],[platform[0],platform[1]]]){
      const e=segment(a,b,pOrient),l=e.len,n=Math.ceil(l/.55);
      for(let i=0;i<n;i++){
        const u0=l*i/n,u1=l*(i+1)/n;
        const [x0,,z0]=e.at(u0,0,.04),[x1,,z1]=e.at(u1,0,.04);
        const y0=top(e,u0)+.013,y1=top(e,u1)+.013;
        const g0=ground(x0,z0)-.15,g1=ground(x1,z1)-.15;
        if(g0<y0||g1<y1)facadePanel(e,"stone",u0,u1,Math.min(g0,y0-.05),Math.min(g1,y1-.05),y0,y1,color(0xaaa598),.01);
      }
    }
    for(const [f,width,height] of [[.32,1.12,2.10],[.74,2.38,2.07]]){
      const u=w*f,base=top(front,u)+.025;
      fixtureBox(front,"plaster",u,base+height*.5,.009,width+.26,height+.16,.095,cream);
      fixtureBox(front,"timber",u,base+height*.5,.071,width,height,.07,brown);
      const n=Math.ceil(width/.23);
      for(let i=1;i<n;i++){
        const s=u+width*(i/n-.5);
        fixtureBox(front,"timber",s,base+height*.5,.118,.020,height-.025,.027,timber);
      }
      fixtureBox(front,"iron",u+width*.34,base+.97,.123,.051,.14,.042,0x555046);
    }
    const west=edges[2];
    window(west,.52,55.25,.89,.99,0x795c46,true);
    for(const f of [.32,.72])fixtureBox(edges[4],"timber",edges[4].len*f,52.80,.05,.56,.75,.10,0x6c5543);
    fixtureBox(west,"timber",west.len*.73,58.0,.028,.48,.36,.088,0x6c5645);
    fixtureBox(west,"glass",west.len*.73,58.0,.081,.34,.24,.025,0x4b4d45);
    window(edges[4],.45,55.91,.82,1.01,0x795c46,true);
    beam("zinc",[25.195,58.57,21.351],[25.645,58.57,14.82],.103,0x808783,true);
    beam("zinc",[25.21,58.58,21.36],[25.46,58.12,21.02],.077,0x8f948b,true);
    beam("zinc",[25.46,58.12,21.02],[25.46,52.31,21.02],.065,0x8f948b,true);
    const east=edges[7],span=east.len*.77,center=east.len*.44,y=54.10,dep=1.10;
    fittedBalcony(east,center,y,span,dep,0x9b7655);
    for(const [f,h] of [[.27,55.29],[.46,55.28]])window(east,f,h,.72,.82,0x7d5e46,true);
    door(east,.77,y,.79,1.97,0x79583d);
    fixtureBox(east,"timber",east.len*.69,57.64,.023,.68,1.03,.10,0x86614a);
    const stair=east.len*.78,end=east.at(stair+2.52,0,dep+.36);
    end[1]=ground(end[0],end[2])+.045;
    const rise=y-end[1];
    if(rise>.16){
      const n=Math.ceil(rise/.177);
      for(let i=0;i<n;i++){
        const f=(i+.5)/n;
        fixtureBox(east,"timber",stair+2.52*f,mix(y,end[1],f),dep+.36*f,
          2.52/n+.04,.104,.84,timber);
      }
      for(const sign of [-1,1]){
        const a=east.at(stair,y-.04,dep+sign*.38),b=east.at(stair+2.52,end[1]-.035,dep+.36+sign*.38);
        beam("timber",a,b,.114,brown);
        beam("timber",[a[0],a[1]+.85,a[2]],[b[0],b[1]+.85,b[2]],.071,timber);
        for(const f of [0,.5,1]){
          const p=a.map((v,i)=>mix(v,b[i],f));
          beam("timber",p,[p[0],p[1]+.85,p[2]],.086,timber);
        }
      }
    }
    const lower=east.len*.18, upper=east.len*.61;
    sheet("zinc",east.at(lower,53.67,.045),east.at(upper,53.67,.045),
      east.at(upper,52.98,2.08),east.at(lower,52.98,2.08),0x84938e,"double");
    for(const u of [lower+.075,upper-.075]){
      const p=east.at(u,0,2.01),base=ground(p[0],p[2]);
      beam("timber",east.at(u,base-.07,2.01),east.at(u,53.00,2.01),.112,brown);
    }
    for(const [x,y,z,r] of [[30.35,62.15,7.8,.63],[31.45,61.74,16.43,.49]]){
      box("plaster",x,y-.32,z,r,1.28,r*.77,.102,0xb5a496);
      for(const dx of [-.34,.34])box("iron",x+r*dx,y+.38,z,.047,.16,r*.57,.102,0x696864);
      box("zinc",x,y+.49,z,r*1.27,.09,r*.98,.102,0x727875);
    }
    // The concrete electricity pole at [24.53, 1.14] is left out with the other overhead lines.
    const fence=[[19.50,1.75],[22.92,2.24],[25.20,2.66],[26.30,3.70],[26.0,12.70],[25.16,18.95] ];
    for(let i=1;i<fence.length;i++){
      const e=segment(fence[i-1],fence[i],1),n=Math.ceil(e.len/1.72);
      const y=u=>{const [x,,z]=e.at(u,0);return ground(x,z);};
      for(let j=0;j<=n;j++){
        const u=e.len*j/n;
        beam(j%2?"timber":"iron",e.at(u,y(u)-.075),e.at(u,y(u)+.82),j%2?.075:.039,0x727a56);
        if(j===n)continue;
        const v=e.len*(j+1)/n;
        for(const h of [.135,.285,.438,.595,.748])beam("iron",e.at(u,y(u)+h),e.at(v,y(v)+h),.010,0x899974);
        for(let k=1;k<8;k++){
          const s=mix(u,v,k/8),h=mix(y(u),y(v),k/8);
          beam("iron",e.at(s,h+.13),e.at(s,h+.75),.010,0x899974);
        }
      }
    }
    break;
  }
  case 151: {
    const { edges } = _site;
    const front=segment([51.8,-3.7],[62,-2.4],-1),w=front.len;
    const floor=u=>{const [x,,z]=front.at(u,0,.19);return ground(x,z)+.028;};
    const left=w*.20,right=w*.735,rollerW=w*.442,white=0xe7e4d8;
    const rollerFloor=Math.min(floor(right-rollerW/2),floor(right+rollerW/2))-.025;
    const head=61.08;
    fixtureBox(front,"iron",right,(rollerFloor+head)*.5,.064,rollerW,head-rollerFloor,.12,0x9b9584);
    const slats=Math.round((head-rollerFloor)/.087);
    for(let i=0;i<slats;i++)fixtureBox(front,"zinc",right,mix(rollerFloor,head,(i+.6)/slats),.133,
      rollerW,.057,.030,i%8===4?0xb0ad9f:0xb6b3a6);
    for(const u of [right-rollerW*.5,right+rollerW*.5]){
      fixtureBox(front,"iron",u,(head+rollerFloor)*.5,.13,.124,head-rollerFloor,.14,0x797367);
    }
    fixtureBox(front,"iron",right,head+.145,.18,rollerW+.28,.31,.34,0x868074);
    sign(front,right,head+.181,.356,rollerW+.17,.147,(ctx,W,H)=>{
      ctx.fillStyle="#887e71";ctx.fillRect(0,0,W,H);
      ctx.font="600 126px 'Arial Narrow', sans-serif";ctx.textAlign="right";ctx.textBaseline="middle";
      ctx.fillStyle="#c6b4a6";ctx.fillText("DE SECOURS",W-18,H*.54,W*.50);
    });
    const doorW=w*.295,bottom=Math.min(floor(left-.42*doorW),floor(left+.42*doorW)),h=61.02-bottom;
    fixtureBox(front,"stone",left,bottom+h*.5,.012,doorW+.175,h+.11,.101,0xbcb7a8);
    for(const d of [-1,1]){
      const u=left+d*doorW*.25;
      fixtureBox(front,"paint",u,bottom+h*.5,.08,doorW*.493,h,.089,white);
      fixtureBox(front,"iron",u-d*.62,bottom+.994,.145,.038,.123,.042,0x777569);
    }
    fixtureBox(front,"iron",left+doorW*.26,bottom+.446,.135,.47,.46,.036,0xb3ad9b);
    for(let j=0;j<10;j++)fixtureBox(front,"paint",left+doorW*.26,bottom+.251+j*.043,.161,.425,.018,.014,0xd9d4c3);
    const extinguisher=front.at(w*.365,bottom+1.05,.16);
    beam("iron",extinguisher,[extinguisher[0],extinguisher[1]+.35,extinguisher[2]],.145,0x9a4436,true);
    const e=edges[6];
    const noParking=e.len*.075;
    sign(e,noParking,60.21,.087,.45,.45,(ctx,W)=>{
      ctx.scale(W/256,1);
      ctx.fillStyle="#dedbd0";ctx.fillRect(0,0,256,256);
      for(const [r,shade] of [[127,"#dad6cb"],[112,"#b84f41"],[88,"#465f9a"]]){
        ctx.fillStyle=shade;ctx.beginPath();ctx.arc(128,128,r,0,Math.PI*2);ctx.fill();
      }
      ctx.strokeStyle="#b84f41";ctx.lineWidth=22;ctx.beginPath();ctx.moveTo(61,61);ctx.lineTo(195,195);ctx.stroke();
    });
    {
      const e=edges[3],u=e.len*.51,y=60.46;
      fixtureBox(e,"stone",u,y,.04,.59,.58,.083,0xbdb7a9);
      fixtureBox(e,"paint",u,y,.093,.48,.47,.043,0x726e62);
      for(let j=0;j<10;j++)fixtureBox(e,"iron",u,y+(j-4.5)*.042,.13,.419,.018,.018,0xaaa697);
    }
    fixtureBox(front,"timber",w*.474,62.77,.05,.37,.45,.091,0x855c41);
    fixtureBox(front,"paint",w*.474,62.77,.109,.287,.362,.017,0x5a5143);
    const grate=front.at(right-.43,0,.66);
    const grateBase=ground(grate[0],grate[2])+.025;
    fixtureBox(front,"iron",right-.43,grateBase,.66,.37,.039,.265,0x51483d);
    for(let i=0;i<8;i++)fixtureBox(front,"iron",right-.584+i*.044,grateBase+.021,.66,
      .027,.012,.236,0x827768);
    for(const shift of [-.38,.38]){
      const x=49.58+shift,z=-3.84+shift*.14,base=ground(x,z);
      box("timber",x,base+.57,z,.775,1.14,.73,-.11,0xa07858);
      box("iron",x,base+1.17,z,.793,.153,.766,-.11,0x8d6b58);
      box("paint",x,base+.99,z+.361,.48,.102,.035,-.11,0x38312b);
      for(let j=0;j<7;j++)box("timber",x,base+.156+j*.105,z+.358,.705,.016,.023,-.11,0x836146);
      box("paint",x-.023,base+.68,z+.383,.278,.277,.022,-.11,0xdbd4bf);
    }
    const roofRidge=[[56.203,63.638,-2.756],[57.188,63.659,-9.254]];
    const roofEaves=[[[62.336,61.213,-1.974],[63.016,61.335,-8.211]],
      [[51.392,61.656,-3.369],[52.84,61.855,-10.032]]];
    const interpolate=(a,b,f)=>a.map((v,i)=>mix(v,b[i],f));
    for(const [j,[a,b]] of roofEaves.entries()){
      const ridge=u=>interpolate(roofRidge[0],roofRidge[1],u);
      for(const p of [.34,.58,.81])for(let k=0;k<15;k++){
        const f=.058+k*.063+(p===.58?.018:0),q=interpolate(ridge(f),interpolate(a,b,f),p);
        beam("iron",[q[0],q[1]+.027,q[2]-.045],[q[0],q[1]+.052,q[2]+.045],.048,0x8b9290);
      }
      beam("zinc",[a[0],a[1]-.046,a[2]],[b[0],b[1]-.046,b[2]],.128,0xafb5b1,true);
      const p=j===0?[62.03,60.86,-2.24]:[51.9,61.30,-3.55];
      const at=ground(p[0],p[2]);
      beam("zinc",a,p,.077,0xa1a9a5,true);
      beam("zinc",p,[p[0],at+.34,p[2]],.069,0xa1a9a5,true);
      beam("iron",[p[0],at+.35,p[2]],[p[0],at+.015,p[2]],.084,0xad8a55,true);
    }

    break;
  }
  case 141: {
    const { edges } = _site;
    const { batches } = _ctx;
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
    groundPolygon([[127.43,3.98],[130.24,4.98],[130.18,5.44],[127.26,4.37]],
      batches.stone,color(0xa49e8b),.021,.34);
    const east=edges[3],h=u=>mix(66.66,65.97,u/east.len);
    const tarpStart=east.len*.13,tarpEnd=east.len*.93,steps=14;
    for(let i=0;i<steps;i++){
      const a=mix(tarpStart,tarpEnd,i/steps),b=mix(tarpStart,tarpEnd,(i+1)/steps);
      const skirt=t=>.16+.28*Math.pow(Math.sin(t*Math.PI),1.3);
      facadePanel(east,"paint",a,b,h(a)-skirt(i/steps),h(b)-skirt((i+1)/steps),
        h(a)+.013,h(b)+.013,color(i%3===0?0x426748:0x3f6547),.123);
    }
    const start=east.at(east.len*.95,65.91,.14),bend=east.at(east.len*.93,65.54,.107);
    beam("zinc",start,bend,.069,0x8b8d80,true);
    beam("zinc",bend,east.at(east.len*.93,xz(w*.13)-.04,.107),.067,0x828576,true);
    for(let i=0;i<9;i++){
      const u=east.len*(.16+i*.084),start=east.at(u,h(u)+.085,.016);
      const end=east.at(u+.21,h(u)+.103,-2.76-(i%3)*.16);
      beam("timber",start,end,.073+i%3*.043,[0x7c735f,0x929084,0xa1937c][i%3],i%3===1);
    }
    const wall=[[117.90,1.24],[119.75,1.78],[122.69,2.40],[124.75,3.07],[126.90,3.66]];
    for(let i=1;i<wall.length;i++){
      const e=segment(wall[i-1],wall[i],-1),n=Math.ceil(e.len/.64);
      const y=(u,d)=>{const [x,,z]=e.at(u,0,d);return ground(x,z);};
      const top=u=>Math.max(y(u,-.59),y(u,.46)+.69);
      const toe=u=>y(u,.45)-.115;
      for(let k=0;k<n;k++){
        const a=e.len*k/n,b=e.len*(k+1)/n,u=(a+b)*.5;
        facadePanel(e,"stone",a,b,toe(a),toe(b),top(a),top(b),color(0x8f8c79),.012);
        // The faceted rock blobs stacked on this wall read as polygon lumps; the rubble texture alone
        // reads as the dry-stone wall of ANC0ER. Cap stones along the top instead.
        fixtureBox(e,"stone",u,top(u)+.04,-.06,b-a+.02,.1,.42,0xa29e90);
      }
    }
    const trail=segment([117.57,1.93],[118.72,2.19],-1),u=trail.len*.49,p=trail.at(u,0);
    const height=ground(p[0],p[2]);
    // ANC0ER (Oct. 2024): a timber post carrying separate brown arrow boards (about 0.75 x 0.13 m) and a
    // small red plate; the former single 1.15 m panel and 1.58 m board were far too large.
    fixtureBox(trail,"timber",u,height+1.1,0,.11,2.3,.11,0x6a4d36);
    const arrow=(y,text,left)=>sign(trail,u+(left?-.3:.3),y,.065,.76,.13,(ctx,W,H)=>{
      ctx.clearRect(0,0,W,H);ctx.fillStyle="#8a5233";ctx.beginPath();
      if(left){ctx.moveTo(0,H/2);ctx.lineTo(W*.1,0);ctx.lineTo(W,0);ctx.lineTo(W,H);ctx.lineTo(W*.1,H);}
      else{ctx.moveTo(W,H/2);ctx.lineTo(W*.9,0);ctx.lineTo(0,0);ctx.lineTo(0,H);ctx.lineTo(W*.9,H);}
      ctx.closePath();ctx.fill();ctx.fillStyle="#f1e9d6";ctx.textAlign="center";ctx.textBaseline="middle";
      ctx.font="600 70px Arial";ctx.fillText(text,W*.53,H*.56,W*.8);
    });
    arrow(height+2.05,"CROIX DE FEISSONS",true);
    arrow(height+1.89,"PRÉ-BENOÎT · GRAND PRÉ",true);
    arrow(height+1.73,"MONTJOVET",false);
    arrow(height+1.57,"SALLE POLYVALENTE – ÉGLISE",false);
    sign(trail,u,height+1.36,.065,.13,.13,(ctx,W,H)=>{ctx.fillStyle="#c0262d";ctx.fillRect(0,0,W,H);
      ctx.fillStyle="#fff";ctx.fillRect(W*.2,H*.42,W*.6,H*.16);});
    break;
  }
  case 60: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { window } = _h;
    const westWood=0x7a614e;
    const paleDoor=edges[10],w=paleDoor.len;
    archFace(paleDoor,w*.34,57.48,1.23,2.04,"timber",0xb8a48a,.044);
    archFace(paleDoor,w*.33,60.00,.86,1.51,"glass",0xbaab8c,.048);
    const near=edges[9],depth=.057;
    const bandTop=[65.75,64.83];
    facadePanel(near,"timber",near.len*.065,near.len,64.58,63.79,bandTop[0],bandTop[1],color(0x665647),.014);
    for(const f of [.63,.77,.91]){
      const u=near.len*f;
      openGlazing(near,u,mix(...bandTop,f)-.51,.67,.80,0x967252,true);
    }
    for(const [e,f,y,width,height] of [[near,.46,61.76,.34,.49],[near,.47,59.9,.43,.46],
      [edges[7],.47,63.52,.44,.54],[edges[7],.52,61.31,.41,.82]]){
      fixtureBox(e,"stone",e.len*f,y,depth,width+.095,height+.09,.09,0xb4a690);
      fixtureBox(e,"paint",e.len*f,y,depth+.054,width,height,.021,0x53514b);
    }
    const barn=edges[12],u=barn.len*.49;
    const deck=57.31,carving=piercedBaluster();
    archFace(barn,u,deck,1.38,1.67,"glass",0x9c806e,.058);
    fittedBalcony(barn,u,deck,barn.len*.91,1.17,0x9e6e49,carving);
    for(const i of [11,12]){
      const e=edges[i];
      const top=i===11?64.19:63.89,bottom=i===11?61.34:60.40;
      for(let k=0;k<5;k++){
        const s=e.len*(k+.5)/5;
        beam("timber",e.at(s,top-.18,-.025),e.at(s,top-.25,.61),.132,westWood);
      }
      beam("timber",e.at(.20,bottom,.13),e.at(e.len-.12,bottom,.13),.162,westWood);
    }
    window(edges[11],.39,61.33,.57,.69,0x80533c,true);
    const southEast=edges[13];
    archFace(southEast,southEast.len*.72,53.26,1.72,2.54,"timber",0xa99c86,.054);
    for(const [f,y,w,h] of [[.63,58.12,.59,.89],[.37,61.18,.55,.85]]){
      window(southEast,f,y,w,h,0x7d614c,true);
    }
    const downhill=edges[14],s=downhill.len;
    fittedBalcony(downhill,s*.67,54.49,3.12,1.01,0x9a6946,carving);
    for(const f of [.35,.71])window(downhill,f,57.37,.68,1.02,0x7e5e47,true);
    for(const f of [.23,.58,.83])window(downhill,f,60.30,.62,.87,0x7e5e47,true);
    archFace(downhill,s*.31,52.52,1.14,1.79,"timber",0xae9780,.051);
    carving.dispose();
    const north=edges[5],v=north.len*.75;
    beam("zinc",north.at(v,65.20,.16),north.at(v,59.34,.16),.067,0x7c7c72);
    fixtureBox(north,"plaster",north.len*.49,60.12,.021,.40,.45,.069,0xcec4b6);
    groundPolygon([[-92.16,6.35],[-85.7,7.42],[-85.26,6.61],[-92.11,5.21]],
      batches.stone,color(0x999289),.021,.40);
    break;
  }
  case 58: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { window, door } = _h;
    const front=segment([-66.50,7.90],[-72.30,10.20],1),w=front.len;
    const ridge=w*.37,floor=59.18,cross=61.71,cap=63.56;
    const oak=0x9f6e4b,board=0xa27451;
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
    textSign(signEdge,.38,signY+1.00,.095,.74,.30,"Montée du Cossaire","#eadfc7","#936647");
    const garage=edges[5],g=garage.len;
    const apronBase=59.78,head=61.82;
    for(const [f1,f2] of [[.19,.475],[.5,.765]]){
      const a=g*f1,b=g*f2,u=(a+b)*.5;
      facadePanel(garage,"timber",a,b,apronBase,apronBase,head,head,color(0x4a3a2e),.035,true);
      for(let j=1;j<6;j++)fixtureBox(garage,"timber",u,mix(apronBase,head,j/6),.067,b-a,.022,.036,0x3a2e25);
      for(const p of [a,b])fixtureBox(garage,"timber",p,(head+apronBase)*.5,.083,.124,head-apronBase,.18,oak);
    }
    fixtureBox(garage,"timber",g*.46,head+.049,.087,g*.605,.163,.21,oak);
    groundPolygon([[-72.40,10.06],[-74.85,1.5],[-82.2,2.75],[-83.6,7.5],[-81.5,10.2],
      [-76.66,11.50],[-74.12,10.95]],batches.asphalt,color(0x8b8986),.025,.43);
    // High rendered wall that holds the bank left of the yard, with its log rail (LazO7P, 2024).
    const bank=segment([-83,2.6],[-73.9,.24],1),out=bank.normal[1]>0?1:-1;
    for(let j=0;j<10;j++){
      const a=bank.len*j/10,b=bank.len*(j+1)/10;
      const foot=u=>{const [x,,z]=bank.at(u,0,out*.35);return ground(x,z)-.25;},top=u=>mix(62.45,62.95,u/bank.len);
      facadePanel(bank,"plaster",a,b,foot(a),foot(b),top(a),top(b),color(0xe8e7e1),out*.12);
      facadePanel(bank,"aged",a,b,foot(a),foot(b),top(a),top(b),color(0xe2e1db),out*-.12);
      beam("aged",bank.at(a,top(a)+.03),bank.at(b,top(b)+.03),.3,0xb9b7ae,false,.09);
      if(j%2===0)beam("timber",bank.at(a+.1,top(a)),bank.at(a+.1,top(a)+.75),.07,0x7c6f5c,true);
      for(const h of [.32,.68])beam("timber",bank.at(a,top(a)+h),bank.at(b,top(b)+h),.05,0x8b7d68,true);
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
  case 29: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { window } = _h;
    const front=edges[29],u=front.len*.49;
    const wood=0x9c7960,trim=0x87624a;
    const deck=61.78;
    fittedBalcony(front,u,deck,front.len*.88,1.83,wood);
    for(const f of [.11,.86]){
      const s=front.len*f,p=front.at(s,0,1.69),y=ground(p[0],p[2]);
      beam("timber",front.at(s,y-.14,1.69),front.at(s,deck-.11,1.69),.18,0x80634e);
      beam("timber",front.at(s,y+.34,1.69),front.at(s+.44,deck-.14,1.69),.105,wood);
    }
    openGlazing(front,u,62.79,1.46,1.91,trim,true);
    openGlazing(front,u,64.88,1.58,.65,trim,true);
    for(let j=0;j<8;j++)fixtureBox(front,"timber",u+(j/7-.5)*1.49,64.67,.23,.067,.305,.083,wood);
    facadePanel(front,"glass",u-.76,u+.78,66.12,66.12,66.35,66.65,color(0x52616a),.11);
    beam("timber",front.at(u-.79,66.09,.15),front.at(u+.79,66.09,.15),.106,trim);
    beam("timber",front.at(u-.79,66.36,.15),front.at(u+.79,66.68,.15),.115,trim);
    const arch=edges[28],s=arch.len*.57;
    const floor=58.72;
    const spring=60.27,depth=-.46,r=.71,rise=.65;
    const stone=color(0xb0a99a);
    const point=(t,x,y,d)=>arch.at(s+x*Math.cos(t),spring+y*Math.sin(t),d);
    const flip=arch.along[1]*arch.normal[0]-arch.along[0]*arch.normal[1]>0;
    const stoneQuad=(a,b,c,d,tint,rev)=>{
      if(rev)batches.stone.quad(d,c,b,a,tint);
      else batches.stone.quad(a,b,c,d,tint);
    };
    for(let i=0;i<14;i++){
      const a=i*Math.PI/14,b=(i+1)*Math.PI/14;
      stoneQuad(point(a,r,rise,.019),point(b,r,rise,.019),point(b,r+.17,rise+.17,.036),
        point(a,r+.17,rise+.17,.036),stone.clone().multiplyScalar(.84+noise(i*.71)*.26),!flip);
      stoneQuad(point(a,r,rise,.018),point(b,r,rise,.018),point(b,r,rise,depth),
        point(a,r,rise,depth),color(0x8b8070),flip);
      facadePanel(arch,"timber",s+r*Math.cos(b),s+r*Math.cos(a),floor-.09,floor-.09,
        spring+rise*Math.sin(b),spring+rise*Math.sin(a),color(0x695646),depth+.012);
    }
    for(const side of [-1,1]){
      const u=s+r*side, p=arch.at(u,floor,0);
      const y=Math.min(floor,ground(p[0],p[2]));
      stoneQuad(arch.at(u,y,.018),arch.at(u,y,depth),arch.at(u,spring,depth),
        arch.at(u,spring,.018),stone,flip?side<0:side>0);
    }
    fixtureBox(arch,"stone",s,floor-.09,depth*.46,r*2,.20,-depth+.11,0xa29a87);
    window(arch,.62,62.40,.57,.77,0x9a816a);
    const side=edges[26];
    fittedBalcony(side,side.len*.57,61.05,side.len*.78,1.08,0x9f6a50);
    const deckFoot=side.at(side.len*.57,0,.82),sideBase=ground(deckFoot[0],deckFoot[2])-.15;
    fixtureBox(side,"stone",side.len*.57,(sideBase+61.02)*.5,.50,side.len*.78,61.02-sideBase,1.00,0xb9b3a6);
    fixtureBox(side,"plaster",side.len*.57,60.84,.52,side.len*.80,.26,1.06,0xc4c1b2);
    for(const [e,f,y,w,h] of [[side,.54,62.02,.56,1.31],[edges[25],.52,62.03,.54,.72],
      [edges[30],.72,64.42,.54,.56],[edges[0],.58,63.38,.54,.65]]){
      window(e,f,y,w,h,trim);
    }
    for(const i of [25,26,28,30]){
      const e=edges[i],count=Math.ceil(e.len/.65),h=[65.44,65.44,66.23,68.44][[25,26,28,30].indexOf(i)];
      for(let j=0;j<count;j++){
        const u=e.len*(j+.5)/count;
        const y=i===30?mix(68.52,68.34,j/count):h;
        beam("timber",e.at(u,y-.14,-.04),e.at(u,y-.22,.42),.105,trim);
      }
    }
    // Boulder wall that holds the garden over the crossroads (MRh4PN, b4DaA_, UvUQ2P, Oct. 2024), its foot at the
    // edge of the asphalt as on the PCRS orthophoto; the ground on both sides is set in terrainEdits.
    const wall=curvedEdge(ROCK_WALL,-1);
    const top=u=>wall.value(ROCK_WALL.map(p=>p[2]),u);
    const low=u=>{const [x,,z]=wall.at(u,0,.35);return ground(x,z)-.12;};
    ripRap(wall,low,top,{shade:0xdadbd6,seed:2901,largest:.54,batter:.13});
    const plate=segment([-55.2,9.85],[-53.4,8.75],-1);
    textSign(plate,plate.len/2,57.95,-.02,.62,.34,"Rue de l'Ancien Four","#f0e6d2","#7a4a33");
    // Grey pickets of uneven heights along its top, down to the corner of the log house.
    const fence=curvedEdge(ROCK_WALL_FENCE,-1);
    const foot=u=>{const [x,,z]=fence.at(u,0);return ground(x,z);};
    const slats=Math.ceil(fence.len/.19);
    for(let j=0;j<slats;j++){
      const u=fence.len*(j+.5)/slats,h=.95+noise(j*1.7+3)*.3,[x,y,z]=fence.at(u,foot(u)+h/2-.06,.04),q=fence.at(u+.05,0,.04);
      box("timber",x,y,z,.135,h,.03,-Math.atan2(q[2]-z,q[0]-x),noise(j*3.1)>.75?0x8c9094:0xa6abb0);
    }
    for(let u=0;u<fence.len;u+=1.6)beam("timber",fence.at(u,foot(u)-.3,-.05),fence.at(u,foot(u)+1,-.05),.09,0x7f8386);
    for(const h of [.25,.72])for(let j=0,n=Math.ceil(fence.len/1.6);j<n;j++){
      const [a,b]=[j,j+1].map(k=>fence.len*k/n);
      beam("timber",fence.at(a,foot(a)+h,-.005),fence.at(b,foot(b)+h,-.005),.05,0x7f8386);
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
  case 120: {
    const { batches } = _ctx;
    const { door, chimney, rail } = _h;
    // One chalet drawn as one building (BGK_W6, Z56dnu, Oct. 2024). BD TOPO splits it in four: core 120,
    // the loggia slot 163 in the north-east gable, the covered terrace 162 along the north-west long side,
    // the band 83 along the west gable. 162 and 163 have no walls of their own (wall loop); they are built
    // here as what they are: an open terrace under the eave, and a loggia over a closed ground floor.
    const ash=0x85593c,shut=0x9a5f36,white=0xeae8dd,floor=63.09,deck=65.5;
    const roofAt=(x,z)=>Math.min(69.6584+.2378*(x-213)+.3868*(z-63),69.6212-.2376*(x-213)-.3949*(z-63));
    const baluster=piercedBaluster();
    const G=segment([220.4,64.8],[214.2,54.7],-1),W=G.len;            // north-east gable, faces the road
    const xz=p=>[p[0],p[2]],up=(e,u,d=0)=>{const p=e.at(u,0,d);return roofAt(p[0],p[2]);};
    // Gable ground floor: shuttered window, small window, door, shuttered window, letterbox.
    const honey=0xc47a42,u0=6.3;
    closedShutters(G,2.25,floor+1.62,.74,1.3,honey,{leaves:1});
    closedShutters(G,4.72,floor+1.82,.56,.92,honey,{leaves:1});
    // Boards from the loggia to 1.1 m of the left corner, standing out from the render over the ground floor.
    for(let k=0;k<4;k++){
      const a=mix(1.1,u0,k/4),b=mix(1.1,u0,(k+1)/4);
      facadePanel(G,"timber",a,b,deck-.08,deck-.08,up(G,a)-.12,up(G,b)-.12,color(ash),.09);
    }
    fixtureBox(G,"timber",(1.1+u0)/2,deck-.08,.05,u0-1.1,.05,.10,ash);
    fixtureBox(G,"timber",1.1,(deck+up(G,1.1))/2-.1,.05,.05,up(G,1.1)-deck,.10,ash);
    facadePanel(G,"plaster",0,1.1,65.6,65.6,up(G,0)-.14,up(G,1.1)-.14,color(white),.02);
    closedShutters(G,2.3,deck+1.95,.55,.9,honey,{leaves:1});
    closedShutters(G,4.5,deck+1.72,.82,2.2,honey,{leaves:1});
    // Loggia 163 (open in the wall generator above the first floor, edges 5-6): slab, railing on the gable
    // and on its south-east end, recessed boarded back wall 1.17 m behind the gable with two glazed doors,
    // boarded return wall on its north-west side, corner post with its brace to the eave beam.
    {
      const D=-1.17,side=segment([214.2,54.7],[213.1,55.4],-1);
      const loggiaFloor=[[213.1,55.4],xz(G.at(u0,0,D)),xz(G.at(u0,0,0)),[214.2,54.7]];
      polygonSurface(loggiaFloor,batches.plaster,color(0xb9b3a6),()=>deck+.02);
      polygonSurface(loggiaFloor,batches.plaster,color(0xa59f92),()=>deck-.08,true);
      fixtureBox(G,"timber",(u0+W)/2,deck-.06,.05,W-u0,.14,.12,ash);
      fittedBalcony(G,(u0+W)/2-.35,deck,W-u0-.7,.12,0xa0714d,baluster,true,"timber",false);
      fittedBalcony(side,side.len/2,deck,side.len-.2,.12,ash,baluster,true,"timber",false);
      baluster.dispose();
      const backA=G.at(u0,0,D),backB=G.at(W,0,D),back=segment(xz(backA),xz(backB),-1);
      for(let k=0;k<4;k++){
        const a=back.len*k/4,b=back.len*(k+1)/4;
        facadePanel(back,"timber",a,b,deck,deck,up(back,a)-.05,up(back,b)-.05,color(ash));
      }
      facadePanel(back,"plaster",0,back.len,floor-.3,floor-.3,deck,deck,color(white));
      door(back,(7.6-u0)/back.len,floor+.03,.98,2.08,0x8a5a36);
      fixtureBox(back,"glass",9.55-u0,floor+1.5,.03,.75,1.05,.03,0x39443c);
      closedShutters(back,10.4-u0,floor+1.5,.78,1.25,honey,{leaves:1});
      fixtureBox(back,"paint",11.2-u0,floor+1.25,.1,.4,.3,.2,0x7a5233);
      fixtureBox(back,"timber",11.2-u0,floor+1.46,.12,.5,.05,.28,0x7a5233);
      // Entrance paved with irregular schist slabs, level with the door.
      const paving=[xz(G.at(u0-.1,0,1.0)),xz(G.at(W+.9,0,1.0)),xz(G.at(W+.9,0,D)),xz(G.at(u0-.1,0,D))];
      polygonSurface(paving,batches.stone,color(0x8d8b84),()=>floor+.02);
      const kerb=segment(paving[0],paving[1],-1);
      facadePanel(kerb,"stone",0,kerb.len,floor-.7,floor-.7,floor+.02,floor+.02,color(0x8d8b84));
      for(const [p,q] of [[paving[1],paving[2]],[paving[3],paving[0]]]){
        const e=segment(p,q,-1);
        facadePanel(e,"stone",0,e.len,floor-.7,floor-.7,floor+.02,floor+.02,color(0x8d8b84));
      }
      const ret=segment(xz(G.at(u0,0,0)),xz(G.at(u0,0,D)),-1);
      facadePanel(ret,"plaster",0,ret.len,floor-.3,floor-.3,deck,deck,color(white));
      facadePanel(ret,"timber",0,ret.len,deck,deck,up(ret,0)-.05,up(ret,ret.len)-.05,color(ash));
      for(const f of [.3,.72]){
        // Under the slope of the roof, which comes down to one side.
        const h=Math.min(1.95,up(back,back.len*f-.45)-deck-.3,up(back,back.len*f+.45)-deck-.3);
        openGlazing(back,back.len*f,deck+.045+h/2,.86,h,0x7a5233,true);
      }
      const post=G.at(W-.1,0,-.1),top=roofAt(post[0],post[2])-.2;
      box("timber",post[0],(floor+top)/2,post[2],.19,top-floor,.19,G.yaw,ash);
      beam("timber",G.at(u0,up(G,u0)-.55,.02),G.at(W-.1,up(G,W-.1)-.42,.02),.17,ash);
      beam("timber",G.at(W-.1,top-.85,-.1),G.at(W-.95,top-.05,-.1),.09,ash);
    }
    // Covered terrace 162 along the north-west wall: deck at the ground floor on a rubble wall (the ground
    // falls 2.2 m along it), plank railing on the outer edge and the far end, posts to the eave; open at the
    // gable end, where it meets the yard 0.45 m below, with one stone step.
    {
      const O=segment([221.0,65.7],[211.4,71.6],1),L=O.len,end=segment([211.4,71.6],[210.8,70.7],1);
      const band=[[220.4,64.8],[210.8,70.7],[211.01,71.0],[211.4,71.6],[221.0,65.7],[220.61,65.1]];
      polygonSurface(band,batches.plaster,color(0xb3aea3),()=>floor-.04);
      polygonSurface(band,batches.plaster,color(0x9e998e),()=>floor-.14,true);
      const g=(e,u)=>{const [x,,z]=e.at(u,0,.3);return ground(x,z);};
      for(const [e,len] of [[O,L],[end,end.len]]){
        const n=Math.ceil(len/1.5);
        for(let k=0;k<n;k++){
          const a=len*k/n,b=len*(k+1)/n;
          facadePanel(e,"stone",a,b,Math.min(g(e,a),floor)-.3,Math.min(g(e,b),floor)-.3,floor-.04,floor-.04,color(0x9d978a),.0);
        }
      }
      rail(O,.6,L,floor-.04,-.06,ash);
      rail(end,0,end.len,floor-.04,-.06,ash);
      for(const u of [.1,L*.36,L*.68,L-.1]){
        const p=O.at(u,0,-.1),top=Math.min(66.8,roofAt(p[0],p[2])-.1);
        box("timber",p[0],(floor+top)/2,p[2],.16,top-floor,.16,O.yaw,ash);
      }
      box("stone",221.15,floor-.25,64.95,.9,.42,.5,G.yaw,0xa8a294);
      // Back wall of the terrace (the core wall, inside the open band): white up to 65.75, boards above.
      const N=segment([220.4,64.8],[212.9,69.4],1);
      for(let k=0;k<4;k++){
        const a=N.len*k/4,b=N.len*(k+1)/4;
        facadePanel(N,"plaster",a,b,floor-.05,floor-.05,65.75,65.75,color(white));
        facadePanel(N,"timber",a,b,65.75,65.75,up(N,a)-.04,up(N,b)-.04,color(ash));
      }
      const nearEnd=segment([220.4,64.8],[221.0,65.7],1);
      facadePanel(nearEnd,"stone",0,nearEnd.len,g(nearEnd,0)-.3,g(nearEnd,nearEnd.len)-.3,floor-.04,floor-.04,color(0x9d978a));
      openGlazing(N,2.2,floor+1.02,.9,2.0,0x7a5233,true);
      for(const u of [4.6,6.6])windowFrame(N,u,floor+1.15,.8,1.0,color(shut),true);
    }
    // South-east long wall: shuttered windows on the ground floor and under the eave.
    {
      const S=segment([213.1,55.4],[205.7,60.0],-1);
      for(const u of [1.6,4.2,6.8])windowFrame(S,u,floor+1.05,.8,1.0,color(shut),true);
      for(const u of [2.6,5.8])windowFrame(S,u,65.95,.6,.6,color(shut),false);
    }
    // West gable (band 83): windows on both floors.
    {
      const Wg=segment([204.7,60.6],[210.8,70.7],-1);
      for(const u of [3.0,8.6])windowFrame(Wg,u,floor+1.05,.8,1.0,color(shut),true);
      for(const u of [3.4,8.2])windowFrame(Wg,u,deck+1.2,.7,.9,color(shut),true);
    }
    chimney(212.6,62.3,69.07,0xb6b7a3);
    break;
  }
  case 122: {
    const { edges } = _site;
    const { window, door, chimney } = _h;
    const front=edges[3],w=front.len,oak=0x8f694a,floor=62.93;
    const lowRoof=(x,z)=>Math.min(67.9677+.4487*(x-170)+.1836*(z-40),66.4593-.4296*(x-170)-.2166*(z-40));
    const back=segment([171.00,38.45],[165.83,36.18],-1);
    facadePanel(back,"plaster",.22,back.len-.40,floor-.16,floor-.16,66.45,66.45,color(0xb7a489));
    door(back,.38,floor,.79,1.81,0x695340);
    door(front,.722,62.91,2.08,2.035,0xa17e58);
    const first=w*.067,last=w*.494,lintel=65.26;
    beam("timber",front.at(first,lintel,-.02),front.at(last,lintel,-.02),.18,oak);
    for(const u of [first,last]){
      const [x,,z]=front.at(u,floor,-.02);
      const h=lowRoof(x,z)-.15;
      beam("timber",front.at(u,floor-.21,-.02),front.at(u,h,-.02),.158,oak);
      if(u!==last)beam("timber",front.at(u,lintel-.51,-.02),front.at(u+.49,lintel+.05,-.02),.115,oak);
    }
    // The carport runs on past the wall: its last post carries the eave of the lower roof.
    {
      const u=-1.95,[x,,z]=front.at(u,floor,-.02);
      beam("timber",front.at(u,ground(x,z)-.1,-.02),front.at(u,lowRoof(x,z)-.18,-.02),.17,oak);
      beam("timber",front.at(u-.3,64.78,-.02),front.at(first,64.78,-.02),.18,oak);
      for(const s of [-1,1])beam("timber",front.at(u,64.2,-.02),front.at(u+s*.5,64.75,-.02),.11,oak);
    }
    const west=edges[4],long=edges[5],east=edges[10];
    window(east,.39,65.92,.65,.84,oak,true);
    window(west,.70,65.44,.71,.87,oak,true);
    for(const f of [.21,.53,.82])window(long,f,65.87,.67,.86,oak,true);
    chimney(169.7,41.1,69.93,0xa7a796);
    break;
  }
  case 99: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { window, door, sheet } = _h;
    const west=edges[0],east=edges[7],shed=edges[5],oak=0x947050;
    const carved=piercedBaluster(),turned=shapedBaluster();
    // Front measured by crossing 99:0 and 99:1 (2024). `front` is the roof edge, u from its east corner; the
    // wall stands at d = -2.1, the arch and its terrace at d = -0.8.
    const front=segment([184.6,24],[172.5,19],1),wall=-2.1,face=-.8,white=color(0xf2f0ea);
    const from=-.1,to=7.85,m=4.45,radius=2.85,rise=.95,base=62.95,spring=65.25,top=66.6;
    const roof99=_ctx.geo.reconstructedRoofs.BATIMENT0000000334738925.mesh;
    const roofY=(u,d)=>{const [x,,z]=front.at(u,0,d);return roofHeightAt(roof99,x,z)??71;};
    // Pale grey gneiss with white lime joints.
    const shade=color(0xc9c4b6),flip=front.along[1]*front.normal[0]-front.along[0]*front.normal[1]>0;
    const quad=(m,a,b,c,d,s)=>flip?batches[m].quad(b,a,d,c,s):batches[m].quad(a,b,c,d,s);
    for(const [a,b] of [[from,m-radius],[m+radius,to]])facadePanel(front,"stone",a,b,base-.2,base-.2,top,top,shade,face);
    for(let i=0;i<20;i++){
      const a=Math.PI*(1-i/20),b=Math.PI*(1-(i+1)/20);
      const x=m+radius*Math.cos(a),u=m+radius*Math.cos(b),y=spring+rise*Math.sin(a),v=spring+rise*Math.sin(b);
      facadePanel(front,"stone",x,u,y,v,top,top,shade,face);
      quad("plaster",front.at(x,y,wall+.1),front.at(u,v,wall+.1),front.at(u,v,face),front.at(x,y,face),white);
      const p=(t,e)=>front.at(m+(radius+e)*Math.cos(t),spring+(rise+e)*Math.sin(t),face+.02);
      quad("stone",p(a,0),p(b,0),p(b,.24),p(a,.24),color(0xd6cfbf).multiplyScalar(.88+noise(i)*.2));
    }
    const xz=q=>[q[0],q[2]],inner=segment(xz(front.at(0,0,wall)),xz(front.at(13.09,0,wall)),1);
    groundPolygon([front.at(from,0,.4),front.at(to,0,.4),front.at(to,0,wall),front.at(from,0,wall)].map(xz),batches.asphalt,color(0x99968f),.03,.4);
    for(const [u,o] of [[from,-1],[m-radius,1],[m+radius,-1],[to,1]]){
      const side=o>0?segment(xz(front.at(u,0,face)),xz(front.at(u,0,wall)),1):segment(xz(front.at(u,0,wall)),xz(front.at(u,0,face)),1);
      facadePanel(side,"stone",0,side.len,base-.2,base-.2,u===from||u===to?top:spring,u===from||u===to?top:spring,shade);
    }
    // Back of the porch: white render, a glazed door and the plank garage.
    facadePanel(front,"plaster",m-radius-.1,m+radius+.1,base-.2,base-.2,spring+rise+.1,spring+rise+.1,white,wall+.06);
    fixtureBox(front,"timber",6.55,base+1.05,wall+.1,.9,2.1,.08,0x9a5a36);
    fixtureBox(front,"glass",5.85,base+1.45,wall+.1,.5,1.1,.05,0x5b6a72);fixtureBox(front,"timber",5.85,base+1.45,wall+.085,.62,1.22,.05,0x9a5a36);
    fixtureBox(front,"timber",3.35,base+1.05,wall+.1,1.9,2.1,.08,0x8a5030);
    for(let k=1;k<8;k++)fixtureBox(front,"timber",2.4+k*.2375,base+1.05,wall+.15,.018,2.06,.012,0x55301c);
    for(let k=0;k<4;k++)fixtureBox(front,"glass",2.7+k*.43,base+1.75,wall+.15,.3,.3,.02,0x3c444a);
    // Terrace over the arch: slab, coping and turned balusters.
    fixtureBox(front,"plaster",(from+to)/2,top-.06,(wall+face)/2,to-from,.12,face-wall,0xd9d5cb);
    fixtureBox(front,"stone",(from+to)/2,top+.03,face-.1,to-from+.12,.09,.34,0xd2ccbe);
    const balusters=(a,b,y,d,h,s,shape)=>{
      for(const v of [.07,h])fixtureBox(front,"timber",(a+b)/2,y+v,d,b-a,.075,.1,s);
      const n=Math.round((b-a)/.2);
      for(let k=0;k<n;k++){const [x,,z]=front.at(a+(b-a)*(k+.5)/n,0,d);object(shape,"timber",x,y+h/2+.03,z,.19,h-.12,.05,front.yaw,color(s).multiplyScalar(.9+.16*((k*7)%3)/2));}
      for(let k=0;k<=3;k++)fixtureBox(front,"timber",mix(a+.06,b-.06,k/3),y+h/2+.02,d,.12,h+.05,.12,s);
    };
    balusters(from+.1,to-.1,top+.07,face-.12,1.02,0x8f5f3e,turned);
    // First floor behind the terrace: white render and two bays with roller blinds; upper balcony, boards.
    facadePanel(front,"plaster",1.02,7.3,top,top,69.1,69.1,white,wall+.05);
    for(const u of [2.6,5.5]){
      fixtureBox(front,"glass",u,67.7,wall+.07,2.0,2.05,.05,0x4b5357);
      fixtureBox(front,"paint",u,68.2,wall+.11,2.0,1.05,.04,0xeceae3);
      for(const s of [-1,0,1])fixtureBox(front,"paint",u+s,67.7,wall+.11,.08,2.1,.07,0xe9e6df);
    }
    const balcony=69.15;
    fixtureBox(front,"plaster",4.15,balcony-.1,(wall+face)/2-.05,6.4,.2,face-wall-.1,0xe9e6de);
    balusters(1.0,7.25,balcony,face-.14,1.05,0x8a5636,carved);
    for(let k=0;k<8;k++){
      const a=1.02+k*.785,b=a+.785;
      facadePanel(front,"timber",a,b,69.1,69.1,roofY(a,wall)-.12,roofY(b,wall)-.12,color(0xb07a4c),wall+.05,true);
    }
    openGlazing(inner,2.9,balcony+1.02,1.3,1.95,oak,true);openGlazing(inner,5.4,balcony+1.02,1.3,1.95,oak,true);
    // East post, and the open truss that carries the roof over the loggia.
    const timbers=0x80583c;
    fixtureBox(front,"timber",1.05,(top+roofY(1.05,face))/2-.1,face-.1,.26,roofY(1.05,face)-top-.2,.26,timbers);
    const T=(u,y)=>front.at(u,y,face-.12),tie=71.15,king=6.9;
    beam("timber",T(.95,tie),T(7.35,tie),.2,timbers);
    beam("timber",T(king-1.6,tie),T(king-1.6,roofY(king-1.6,face)-.25),.18,timbers);
    beam("timber",T(3.1,tie),T(3.1,roofY(3.1,face)-.25),.15,timbers);
    beam("timber",T(3.2,tie+.05),T(5.2,roofY(5.2,face)-.5),.14,timbers);
    beam("timber",T(7.2,tie+.05),T(5.4,roofY(5.4,face)-.6),.14,timbers);
    beam("timber",T(1.05,tie-1),T(1.9,tie-.05),.13,timbers);
    for(let u=.1;u<12.9;u+=1.6)beam("timber",front.at(u,roofY(u,wall)-.22,wall),front.at(u,roofY(u,-.05)-.22,-.05),.16,0x7a5236);
    // Stone block of the west half: picture window, boards above with a shuttered opening.
    openGlazing(inner,9.1,67.95,1.3,1.15,0x9b6b43,true);
    for(const p of [[7.32,.03],[11.86,.03]])fixtureBox(front,"timber",p[0],(68.95+roofY(p[0],wall))/2-.1,wall+p[1],.16,roofY(p[0],wall)-69.15,.1,0x86583a);
    for(let u=7.5;u<11.8;u+=.29)fixtureBox(front,"timber",u,(68.95+roofY(u,wall))/2-.05,wall+.04,.055,roofY(u,wall)-69.05,.04,0x9a6a48);
    for(const s of [-.36,.36])fixtureBox(front,"timber",9.3+s,70.15,wall+.08,.7,1.1,.05,0xa87a54);
    for(const [a,b,c,d] of [[8.55,10.05,69.55,.1],[8.55,10.05,70.75,.1]])fixtureBox(front,"timber",(a+b)/2,c,wall+.1,b-a,d,.07,0x7a5033);
    // Plank garage of the west half under its roof of split shakes.
    {
      const u0=7.95,u1=11.6,front0=-.45,plank=0x8d5f3c,head=66.05;
      for(const [w,a] of [[u0+.12,.22],[u1-.14,.26]])fixtureBox(front,"timber",w,(base+head)/2,front0-.06,a,head-base+.1,.24,plank);
      fixtureBox(front,"timber",(u0+u1)/2,head-.16,front0-.06,u1-u0,.34,.2,plank);
      facadePanel(front,"timber",u0+.2,u1-.25,base-.1,base-.1,head-.3,head-.3,color(0x9a6a43),front0-.12);
      fixtureBox(front,"glass",(u0+u1)/2,65.2,front0-.09,1.25,.26,.04,0x8c979c);
      fixtureBox(front,"timber",(u0+u1)/2,65.2,front0-.1,1.4,.4,.04,0x6e4a2c);
      for(const [u,o] of [[u0,-1],[u1,1]]){
        const e=segment(xz(front.at(u,0,o>0?front0:wall)),xz(front.at(u,0,o>0?wall:front0)),1);
        for(const s of [e,segment(e.b,e.a,1)])facadePanel(s,"timber",0,s.len,base-.2,base-.2,head,head,color(plank));
      }
      sheet("slate",front.at(u0-.12,66.8,wall+.02),front.at(u1+.35,66.8,wall+.02),front.at(u1+.35,66.05,front0+.35),front.at(u0-.12,66.05,front0+.35),0x857d72,"double");
      for(let i=0;i<9;i++)beam("timber",front.at(mix(u0,u1+.2,i/8),66.68,wall+.05),front.at(mix(u0,u1+.2,i/8),65.95,front0+.3),.08,0x7a5638);
    }
    // Curved garden steps up the east side (99:1, PCRS), and the low wall that holds the bank.
    {
      const path=[[183.6,26.0],[185.2,26.1],[186.7,25.5],[187.9,24.3],[188.5,22.8],[188.3,21.3],[187.4,20.2]];
      const at=t=>{const s=t*(path.length-1),k=Math.min(path.length-2,Math.floor(s)),f=s-k;return [mix(path[k][0],path[k+1][0],f),mix(path[k][1],path[k+1][1],f)];};
      const n=19;
      for(let k=0;k<n;k++){
        const [x,z]=at((k+.5)/n),[a,b]=at(k/n),[c,d]=at((k+1)/n),h=ground(x,z)+.1;
        box("stone",x,h-.08,z,Math.hypot(c-a,d-b)*.86,.2,1.2,-Math.atan2(d-b,c-a),[0xb8b4a8,0xaaa69b,0xc2beb2][k%3]);
      }
      const low=segment([182.45,23.4],[182.2,27.2],-1);
      for(let k=0;k<6;k++){
        const a=low.len*k/6,b=low.len*(k+1)/6,g=u=>{const [x,,z]=low.at(u,0,-.4);return ground(x,z)+.25;};
        for(const s of [segment(low.b,low.a,-1)])facadePanel(s,"stone",low.len-b,low.len-a,g(b)-1.2,g(a)-1.2,g(b),g(a),color(0xb9b3a4),.17);
        facadePanel(low,"stone",a,b,g(a)-1.2,g(b)-1.2,g(a),g(b),color(0xb9b3a4),.17);
        beam("stone",low.at(a,g(a)+.02),low.at(b,g(b)+.02),.44,0xc2bcae,false,.09);
      }
    }
    box("block",178.08,73.77,14.39,.49,1.47,.50,.14,0x979487);
    box("zinc",178.08,74.52,14.39,.62,.11,.63,.14,0x737a77);
    for(const [f,y] of [[.29,67.22],[.71,68.41]])window(east,f,y,.60,.67,0xa28664,true);
    const glazing=69.02,a=west.len*.10,b=west.len*.77,depth=2.25;
    fixtureBox(west,"timber",(a+b)*.5,glazing-.15,depth*.48,b-a,.25,depth,0x89705d);
    const panels=6;
    for(let i=0;i<panels;i++){
      const span=(b-a)/panels,u=a+span*(i+.50);
      facadePanel(west,"balustradeGlass",u-span*.5+.021,u+span*.5-.021,glazing+.08,glazing+.08,glazing+.82,glazing+.82,color(0x9eaba6),depth-.04);
      fixtureBox(west,"iron",u-span*.5,glazing+.45,depth,.060,.89,.063,0x656960);
      openGlazing(west,u,glazing+.90,Math.min(.85,span*.76),1.57,0x9b8065,true);
    }
    for(const y of [glazing+.06,glazing+.86])fixtureBox(west,"iron",(a+b)*.5,y,depth,b-a,.05,.05,0x65645b);
    fixtureBox(west,"iron",b,glazing+.45,depth,.061,.89,.063,0x656960);
    const lowerDeck=66.48;
    const outer=west.len*.73;
    fixtureBox(west,"stone",outer*.5,lowerDeck-.11,depth/2,outer,.22,depth,0xbdb1a1);
    facadePanel(west,"stone",west.len*.18,west.len*.41,lowerDeck,lowerDeck,68.65,68.65,color(0xb8aa96),.018);
    door(west,.56,lowerDeck,.95,1.91,0x866955);
    window(west,.29,67.62,.69,.80,0x92795f);
    for(const f of [.13,.47,.74]){
      const u=west.len*f;
      beam("timber",west.at(u,lowerDeck,depth-.25),west.at(u,glazing-.25,depth-.25),.2,0x927358);
      beam("timber",west.at(u,glazing-.74,depth-.26),west.at(u+.43,glazing-.23,depth-.26),.093,0x927358);
    }
    const workshop=segment([166.10,16.14],[173.86,19.01],-1),w=workshop.len;
    const low=65.30,high=66.38;
    facadePanel(workshop,"stone",0,w,63.06,63.06,low,low,color(0xb7ad9d));
    sheet("slate",workshop.at(-.24,high,-1.83),workshop.at(w+.17,high,-1.83),
      workshop.at(w+.17,low,.40),workshop.at(-.24,low,.40),0x8f8a7e,"double");
    // 74tMXR: honey plank garage doors with a small transom light, not glazed doors.
    for(const f of [.28,.50,.75]){
      fixtureBox(workshop,"timber",w*f,64.17,.07,1.07,1.97,.10,0x9b6a40);
      for(let k=1;k<6;k++)fixtureBox(workshop,"timber",w*f-.535+k*.178,64.17,.125,.016,1.93,.012,0x6e4a2c);
      fixtureBox(workshop,"glass",w*f,64.95,.13,.8,.18,.02,0x3f4648);
    }
    door(workshop,.91,63.17,.88,2.02,0x83644d);
    const stair=segment([166.19,16.94],[167.86,13.05],1),n=15;
    const stairHeight=(u)=>mix(63.20,65.94,u/stair.len);
    for(let i=0;i<n;i++){
      const start=stair.len*i/n,end=stair.len*(i+1)/n,u=(start+end)*.50,y=stairHeight(end);
      fixtureBox(stair,"stone",u,y-.105,.52,end-start+.022,.21,1.07,0xb7ad9b);
      const [a,,b]=stair.at(start,0,1.04),[c,,d]=stair.at(end,0,1.04);
      const baseA=Math.min(ground(a,b)-.10,y-.21),baseB=Math.min(ground(c,d)-.10,y-.21);
      facadePanel(stair,"stone",start,end,baseA,baseB,y-.022,y-.022,color(0xb1a593),1.054);
    }
    beam("timber",stair.at(.04,64.15,1.04),stair.at(stair.len,66.87,1.04),.071,0x786853);
    for(const f of [0,.27,.54,.81,1]){
      const u=stair.len*f,y=stairHeight(u);
      beam("timber",stair.at(u,y,1.04),stair.at(u,y+.94,1.04),.07,0x786853);
    }
    for(const f of [.16,.82]){
      const u=shed.len*f,[x,,z]=shed.at(u,0,.08),floor=ground(x,z)-.10;
      beam("timber",[x,floor,z],shed.at(u,70.78-.1087*(x-182)+.2606*(z-15)-.10,.08),.21,oak);
    }
    carved.dispose();turned.dispose();
    break;
  }
  case 126: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { window, door, sheet } = _h;
    const gable=edges[0],entrance=edges[2],east=edges[5],annex=edges[10],wood=0x8b674d;
    for(const [f,y] of [[.20,52.55],[.44,52.6],[.70,52.65]])window(gable,f,y,.50,.72,0x9b3a2e,true);
    window(gable,.81,58.13,.43,.55,0x846e56);
    window(entrance,.13,58.48,.48,.56,0x846e56);
    // CWw02z (2024), columns projected on the wall: the entrance is a 1.75 m arched double plank door
    // under a short mossy canopy carried by wall posts and braces, east of the old door position.
    const N=segment([-83.2,46.1],[-75.8,45.6],1),u=5.77;
    facadePanel(N,"limed",6.05,N.len-.02,55.36,55.36,57.3,57.05,color(0xddd0b4),.03);
    window(entrance,.36,53.0,.52,.74,0x9b3a2e,true);
    {
      const [x,,z]=N.at(u,0,.3),sill=ground(x,z)+.03,dw=2.26,dh=2.32,oak=0xc58f58;
      for(let k=0;k<18;k++){
        const x=-dw/2+(k+.5)*dw/18,h=dh+.50*Math.sqrt(1-(x/(dw/2+.02))**2);
        fixtureBox(N,"timber",u+x,sill+h/2,.05,dw/18-.008,h,.09,color(oak).multiplyScalar(.88+.2*((k*7%5)/4)));
      }
      for(const s of [-1,1])fixtureBox(N,"timber",u+s*(dw/2+.03),sill+dh/2,.07,.07,dh,.12,0x7d3a31);
      fixtureBox(N,"timber",u,sill+dh,.09,dw+.1,.08,.1,0x7d3a31);
      fixtureBox(N,"timber",u,sill+dh/2+.1,.11,.04,dh+.2,.03,0x6e4a2f);
      for(const h of [.45,1.85])for(const s of [-1,1])fixtureBox(N,"iron",u+s*.45,sill+h,.11,.7,.05,.02,0x2e2b28);
      {
        // Smooth lime band round the door, as thick as the reveal.
        const R=t=>[u+Math.cos(t)*(dw/2+.10),sill+dh+Math.sin(t)*.52],r=t=>[u+Math.cos(t)*(dw/2+.32),sill+dh+Math.sin(t)*.76];
        for(let k=0;k<16;k++){
          const t=Math.PI*k/16,s=Math.PI*(k+1)/16,p=R(t),q=R(s),v=r(s),w=r(t);
          batches.plaster.quad(N.at(...p,.1),N.at(...w,.1),N.at(...v,.1),N.at(...q,.1),color(0xcfc3a8));
          batches.plaster.quad(N.at(...p,.1),N.at(...q,.1),N.at(...v,.1),N.at(...w,.1),color(0xcfc3a8));
          batches.plaster.quad(N.at(...p,.1),N.at(...q,.1),N.at(...q,0),N.at(...p,0),color(0xbdb196));
        }
        for(const s of [-1,1])fixtureBox(N,"plaster",u+s*(dw/2+.21),sill+dh/2,.05,.22,dh,.1,0xcfc3a8);
      }
      fixtureBox(N,"paint",u,sill+dh+.18,.12,.5,.12,.02,0xd8c9a8);
    }
    const a=2.95,b=8.05,d=1.25;
    const porch=(v,depth)=>{
      const [x,,z]=N.at(v,0,depth);
      return [x,56.8102+.0323*(x+79)+.2671*(z-52),z];
    };
    sheet("zinc",porch(a,0),porch(b,0),porch(b,d),porch(a,d),0x6f7258,"double");
    // Cushions of moss on the old sheet.
    for(let k=0;k<80;k++){
      const t=(k*.6180339)%1,s=(k*.7548777)%1,[x,y,z]=porch(mix(a+.1,b-.1,t),mix(.12,d-.04,s));
      ball("hedge",x,y+.02,z,.14+.12*s,.045+.03*t,.11+.08*t,k,[0x7c8a35,0x66762c,0x8d9540][k%3]);
    }
    const level=(v,offset)=>porch(v,d)[1]-offset;
    beam("timber",N.at(a,level(a,.08),d),N.at(b,level(b,.08),d),.14,wood);
    for(const v of [3.95,7.32]){
      const [x,,z]=N.at(v,0,.12),base=ground(x,z)-.13;
      beam("timber",[x,base,z],N.at(v,level(v,.11),.12),.13,wood);
      beam("timber",N.at(v,level(v,.95),.12),N.at(v,level(v,.12),d-.06),.09,wood);
    }
    // Gutter along the canopy, red letterbox on the post, boarded bay with its two honey windows above it.
    beam("zinc",N.at(a-.05,level(a,.03),d+.07),N.at(b+.05,level(b,.03),d+.07),.12,0x9ba09c,true);
    fixtureBox(N,"paint",4.0,53.35,.36,.42,.4,.3,0x7c2f2f);
    {
      const y0=porch(4.3,0)[1]+.02,y1=y0+1.62,oak=0xb4794a;
      for(let k=0;k<15;k++)if(![1,2,3,4,8,9,10,11,12].includes(k))fixtureBox(N,"timber",2.75+(k+.5)*3.2/15,(y0+y1)/2,.09,3.2/15-.01,y1-y0,.05,color(0x8a5a3c).multiplyScalar(.85+.3*((k*7%5)/4)));
      fixtureBox(N,"timber",4.35,y1+.04,.16,3.5,.12,.3,0x6b4630);
      openGlazing(N,4.99,y0+.82,.98,1.15,oak);
      for(const [c,w] of [[4.99,1.1],[3.6,.9]])for(const q of [.1,1.52])fixtureBox(N,"timber",c,y0+q,.09,w,.24,.05,0x8a5a3c);
      openGlazing(N,3.6,y0+.82,.76,1.15,oak);
    }
    const glazing=east.len*.30,stone=color(0xc3b7a3);
    const corner=edges[4];
    facadePanel(corner,"limed",0,corner.len,53.73,53.73,56.17,56.17,stone,.012);
    facadePanel(east,"limed",0,glazing-.79,53.73,53.73,56.17,56.07,stone,.012);
    facadePanel(east,"limed",glazing+.79,glazing+2.14,53.73,53.73,55.91,55.63,stone,.012);
    // 49FxC9 (Oct. 2024): the box between the two stacked glazed openings and their frames are
    // freshly varnished orange larch, not dark brown.
    fixtureBox(east,"timber",glazing,54.17,.055,1.54,1.31,.13,0xb5703f);
    openGlazing(east,glazing,55.60,1.30,1.47,0xb8723f,true);
    openGlazing(east,glazing,53.05,1.28,1.55,0xb8723f,true);
    const l=glazing-1.61,r=glazing+1.64;
    sheet("zinc",east.at(l,51.99,0),east.at(r,51.99,0),east.at(r,51.52,1.12),east.at(l,51.52,1.12),0x858b86,"double");
    beam("timber",east.at(l,51.49,1.12),east.at(r,51.49,1.12),.12,0x7e6b54);
    for(const u of [l+.16,r-.16])beam("timber",east.at(u,51.08,.035),east.at(u,51.48,1.03),.105,0x7e6b54);
    const deck=48.25;
    fittedBalcony(annex,annex.len*.45,deck,annex.len*.71,1.05,0x88684e);
    openGlazing(annex,annex.len*.36,deck+.90,.82,1.72,wood,true);
    window(annex,.24,50.98,.64,.73,wood);
    door(annex,.30,44.63,.82,1.90,0x866751);
    window(edges[14],.73,48.18,.67,.85,wood); // the lean-to 165 covers the rest of this wall
    box("stone",-82.75,60.44,47.19,.42,1.19,.46,.06,0xa8a598);
    box("zinc",-82.75,61.09,47.19,.56,.11,.58,.06,0x737b76);
    break;
  }
  case 127: {
    const { edges } = _site;
    const { window, door, eaves } = _h;
    const front=edges[4],west=edges[6],side=edges[3];
    const wood=0x7f6855;
    const deck=47.67,run=3.49,steps=14,depth=1.18,low=.42,high=low+run;
    const [x,,z]=front.at(low,.0,.62),foot=ground(x,z)+.01;
    fixtureBox(front,"stone",high+.49,deck-.13,depth*.49,.99,.25,depth,0xbfb7a7);
    facadePanel(front,"aged",low,high,foot-.29,foot-.29,foot,deck-.04,color(0xbab3a5),depth-.045);
    for(let i=0;i<steps;i++){
      const v=(i+1)/steps,u=low+run*(i+.50)/steps;
      const h=mix(foot,deck,v);
      fixtureBox(front,"stone",u,h-.092,depth*.48,run/steps+.016,.18,depth,0xc4beaf);
    }
    const u=high+.49;
    door(front,u/front.len,deck,.92,1.92,0x98836d);
    const landing=50.63;
    fittedBalcony(front,front.len*.55,landing,2.88,1.06,wood);
    openGlazing(front,front.len*.55,landing+.89,.89,1.73,wood,true);
    window(front,.40,49.26,.67,.78,0x8b7c67);
    window(front,.16,46.47,.47,.74,0x8f7f6b);
    fixtureBox(front,"iron",.22,49.14,.085,.061,7.15,.061,0x99958c);
    fittedBalcony(west,west.len*.55,deck,west.len*.79,1.01,0x8b6f55);
    openGlazing(west,west.len*.57,deck+.89,.90,1.72,wood,true);
    window(west,.80,50.66,.68,.81,wood);
    door(west,.35,44.92,1.01,1.91,0x8f6e55);
    for(const [f,y,w,h] of [[.26,49.29,.48,.67],[.71,51.34,.37,.57],[.83,47.67,.40,.68]])window(side,f,y,w,h,0x8d7c67);
    const roofAt=(x,z)=>-.1335*(x+66)-.991*(z-61)>1.9096?
      Math.min(57.3936+.4174*(x+66)-.0641*(z-61),57.6536-.4053*(x+66)+.0664*(z-61)):
      Math.min(55.287+.4399*(x+66)-.0396*(z-61),56.0612-.4294*(x+66)+.0561*(z-61));
    eaves([front,west,edges[2],side],roofAt,.73);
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
      openGlazing(e,v,upper+1.02,.9,2.0,0x9c6a40,true);
      for(const s of [-1,1])closedShutters(e,v+s*.72,upper+1.02,.42,1.95,redwood,{leaves:1});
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
  case 32: {
    const { roofTop } = _site;
    const { face, window, chimney } = _h;
    // 2024 Street View: two glazed bays in each storey of the lane elevation,
    // a stepped lane-level gable and a timber terrace over the downhill end.
    const gable=face(0,-1),side=face(1,0),downhill=segment([7.40,55.90],[3.57,55.85],1);
    const wood=0xb88655;
    openGlazing(gable,gable.len*.76,48.19,.75,1.10,wood);
    window(gable,.54,52.14,1.07,.56,wood);
    for(const f of [.48,.565])for(const [y,shade] of [[49.82,0x835f43],[46.83,0xa09a8a]]){
      fixtureBox(gable,"timber",gable.len*f,y,.032,.33,.66,.091,shade);
      fixtureBox(gable,"glass",gable.len*f,y,.081,.245,.54,.024,0x526064);
    }
    for(const f of [.27,.73])openGlazing(side,side.len*f,50.56,.70,1.34,wood);
    for(const f of [.27,.73])openGlazing(side,side.len*f,47.66,.68,1.43,wood,true);
    openGlazing(side,side.len*.27,44.65,.39,.55,wood);
    balcony(downhill,downhill.len*.50,47.05,downhill.len*.91,0x9f714e);
    beam("zinc",side.at(.08,52.38,.16),side.at(side.len-.08,52.38,.16),.084,0xaeb8b4);
    beam("zinc",side.at(.24,52.32,.22),side.at(.24,44.53,.22),.062,0xaeb8b4,true);
    for(let i=0;i<4;i++){
      const z=48.03+i*.60,y=ground(-3.07,z)+.075;
      box("stone",-3.07,y,z,1.07,.13,.57,0,0xbcb8ae);
    }
    const stairs=segment([-3.65,47.91],[-3.65,50.19],1);
    for(const u of [0,stairs.len*.50,stairs.len]){
      const [x,,z]=stairs.at(u,0),y=ground(x,z);
      beam("iron",[x,y-.04,z],[x,y+.83,z],.038,0x454b48,true);
    }
    beam("iron",[-3.65,ground(-3.65,47.91)+.83,47.91],
      [-3.65,ground(-3.65,50.19)+.83,50.19],.042,0x454b48);
    chimney(3.69,48.81,roofTop-.14,0xc6b9a4);
    box("iron",1.10,roofTop+.13,52.23,.105,.73,.105,0,0xaeb4b2);
    break;
  }
  case 157: {
    const { window } = _h;
    // Uphill (north) front from Street View yUX9ug (2024), columns projected on the wall: white ground
    // storey under red-brown boards, two balconies at the storey line, shuttered and plain windows.
    const N=segment([-88.3,0.4],[-102.3,-6.1],-1),g=u=>{const [x,,z]=N.at(u,0,.6);return ground(x,z);};
    const deck=u=>g(u)+3.1,wood=0x6f4a33;
    fittedBalcony(N,3.95,deck(3.95),5.0,1.05,0x9d8d79);
    fittedBalcony(N,14.5,deck(14.5),1.9,1.05,0x9d8d79);
    openGlazing(N,3.0,deck(3.0)+1.05,.8,1.9,wood,true);
    window(N,3.0/N.len,g(3.0)+4.7,.85,.85,wood);
    window(N,12.3/N.len,g(12.3)+4.7,.85,.85,wood);
    fixtureBox(N,"timber",7.5,g(7.5)+6.6,.06,.9,.95,.08,0xc8bfae);
    window(N,5.4/N.len,g(5.4)+1.85,.7,.85,wood,true);
    fixtureBox(N,"timber",5.4,g(5.4)+.55,.06,.85,1.05,.08,0x9a7a52);
    window(N,8.1/N.len,g(8.1)+1.3,.45,.55,0x5a5047);
    fixtureBox(N,"plaster",5.2,g(5.2)+.08,.6,1.2,.16,1.0,0xb8b2a6);
    beam("zinc",N.at(13.8,g(13.8)+5.6,.12),N.at(13.8,g(13.8)+.05,.12),.05,0xb7bcb9,true);
    // East end (157:0, 157:2): terrace on a timber floor level with the road, over the garage; the roof
    // stands on weathered posts, the pales are grey-brown planks under a flat handrail.
    const E=segment([-89.2,6.9],[-86.9,2.0],1),R=segment([-86.9,2.0],[-88.22,.56],1),level=60.5,post=0x7d6b58;
    const wall=_site.edges[6];
    const outline=[[-89.2,6.9],[-86.9,2.0],[-88.22,.56],[-91.1,6.62]];
    polygonSurface(outline,_ctx.batches.timber,color(0x9c8a72),()=>level);
    polygonSurface(outline,_ctx.batches.timber,color(0x6e5a48),()=>level-.2,true);
    fixtureBox(E,"timber",E.len/2,level-.1,-.02,E.len,.22,.1,0x8c7a66);
    fixtureBox(R,"timber",R.len/2,level-.1,-.02,R.len,.22,.1,0x8c7a66);
    const pales=(e,from,to)=>{
      const n=Math.round((to-from)/.2);
      for(let k=0;k<n;k++)fixtureBox(e,"timber",from+(to-from)*(k+.5)/n,level+.5,-.02,.125,.92,.03,color(0xa08a6c).multiplyScalar(.78+.4*((k*7%6)/5)));
      for(const h of [.25,.85])fixtureBox(e,"timber",(from+to)/2,level+h,-.06,to-from,.09,.04,0x8f7b62);
      fixtureBox(e,"timber",(from+to)/2,level+1.02,-.02,to-from,.05,.17,0xaca08c);
    };
    pales(E,.1,E.len-.1);pales(R,.1,R.len);
    for(const [x,z] of [[-89.12,6.72],[-86.98,2.05]]){
      beam("timber",[x,ground(x,z)-.1,z],[x,64.2,z],.2,post);
      beam("timber",[x-.09,63.1,z+.05],[x-.95,64.0,z+.5],.13,post);
    }
    beam("timber",[-89.2,64.15,6.9],[-86.9,64.15,2.0],.2,post);
    openGlazing(wall,3.1,level+1.05,1.5,2.0,0x7a3f28,true);
    for(const s of [-1,1])closedShutters(wall,3.1+s*1.2,level+1.05,.8,2.05,0x5a3c30,{leaves:1});
    // Garage under the terrace, its white door towards the lower lane, and the rendered ramp wall.
    facadePanel(E,"aged",0,E.len,58.0,58.0,level-.2,level-.2,color(0x8f8a80),-.35);
    fixtureBox(E,"paint",2.0,59.35,-.3,2.5,1.95,.06,0xe4e4de);
    for(let k=1;k<12;k++)fixtureBox(E,"paint",.75+k*2.5/12,59.35,-.265,.012,1.9,.01,0xb9b9b2);
    break;
  }
  case 72: {
    const { face, window, door } = _h;
    // 2OGQcn / hBUe91 (2024, from the road above): white ground storey with a door and two windows,
    // larch board storey with two windows on the uphill (north) front; small windows on the west side.
    const north=face(.19,-.98),west=face(-.98,-.2),wood=0x6f4f36;
    door(north,.62,ground(...north.at(north.len*.62,0,.4).filter((_,i)=>i!==1))+.05,.9,2.0,0x8a6646);
    window(north,.3,54.2,.8,.95,wood);
    for(const f of [.3,.72])window(north,f,56.5,.75,.95,wood);
    for(const f of [.25,.6,.85])window(west,f,f<.5?53.6:52.4,.6,.75,wood);
    window(west,.5,56.2,.7,.8,wood);
    break;
  }
  case 38: {
    const { face, door } = _h;
    const e=face(-.10,-1);face(.99,-.11);
    door(e,.33,49.17,2.04,2.18,0x64584e);
    for(const f of [-.49,.49])fixtureBox(e,"stone",e.len*.33+f*2.22,50.28,.094,.16,2.23,.18,0xb0a597);
    fixtureBox(e,"timber",e.len*.33,51.36,.09,2.36,.23,.22,0x82705d);
    const u=e.len*.32;
    fixtureBox(e,"timber",u,54.13,.052,1.14,2.72,.09,0x777063);
    beam("timber",e.at(u-.52,53.04,.112),e.at(u+.52,55.39,.112),.071,0x655e50);
    for(const f of [.19,.82])fixtureBox(e,"timber",e.len*f,51.61,.107,.16,2.23,.18,0x766654);
    // hFeHvlpE / btpzFrHl (2024): the east front is an open bay between a rubble corner pier and the
    // north pier: two oak posts and a brace in front, a raised plank floor, and 1.7 m back a boarded
    // wall with a large plank door; the bay is open up to the roof timbers.
    {
      const E=segment([-63.1,51.0],[-62.6,55.4],1),[mx,,mz]=E.at(2.5,0,.4),g=ground(mx,mz);
      const u0=.95,u1=4.1,d=1.7,floor=g+.34,top=55.55,oak=0x6f5c48;
      facadePanel(E,"timber",u0,u1,floor,floor,top,top,color(0x7a6a58),-d);
      fixtureBox(E,"timber",2.1,floor+1.16,-d+.05,1.6,2.3,.06,0x5d4c3c);
      for(const h of [.35,1.95])fixtureBox(E,"timber",2.1,floor+h,-d+.09,1.6,.12,.04,0x4f4033);
      beam("timber",E.at(1.4,floor+.4,-d+.1),E.at(2.8,floor+1.9,-d+.1),.08,0x4f4033);
      for(const [u,o] of [[u0,-1],[u1,1]]){
        const R=segment(E.at(u,0,-d).filter((_,k)=>k!==1),E.at(u,0,0).filter((_,k)=>k!==1),o);
        facadePanel(R,"stone",0,R.len,g-.2,g-.2,top,top,color(0x9c9384));
      }
      fixtureBox(E,"timber",(u0+u1)/2,floor-.06,-d/2,u1-u0,.12,d,0x8c7b63);
      fixtureBox(E,"stone",(u0+u1)/2,(g-.2+floor-.12)/2,-.08,u1-u0,floor-.12-g+.2,.16,0x9c9384);
      fixtureBox(E,"timber",(u0+u1)/2,top+.04,-d/2,u1-u0,.08,d,0x5c4b3b);
      for(const u of [1.2,3.85])fixtureBox(E,"timber",u,(g+top)/2,-.12,.2,top-g,.2,oak);
      beam("timber",E.at(1.3,floor+.15,-.14),E.at(2.7,top-.35,-.14),.11,oak);
      beam("timber",E.at(u0,top-.12,-.12),E.at(u1,top-.12,-.12),.18,oak);
    }
    break;
  }
  case 121:
  case 31: {
    const { edges } = _site;
    const { window, door } = _h;
    // No Street View reaches these two chalets; their fronts follow the Wikimedia aerial view of the
    // village (2022) and the floor heights the LiDAR roofs allow. Both show their gable front to the
    // west-south-west: a long first-floor balcony, a second balcony in the boarded gable, glazed
    // doors on both, shuttered windows on the white ground storey (red-brown shutters on 121).
    const c31=number===31;
    const F=c31?segment([196.5,119.3],[202.1,132.0],-1):segment([189.7,110.6],[184.7,97.6],1),w=F.len;
    const g=c31?51.0:49.95,first=c31?53.75:52.75,attic=c31?56.65:55.45;
    const wood=c31?0xa0623a:0x9a5f38,shutter=c31?0x8e5a3a:0xa4482f;
    const ridge=c31?10.47:6.95;
    fittedBalcony(F,w*.5,first,w*.9,1.35,wood);
    fittedBalcony(F,ridge-(c31?.9:0),attic,c31?4.6:5.0,1.0,wood);
    for(const u of c31?[3.0,6.9,10.8]:[3.4,6.95,10.5])openGlazing(F,u,first+1.0,.9,1.95,wood,true);
    openGlazing(F,ridge-(c31?.9:0),attic+1.0,1.0,1.75,wood,true);
    for(const u of c31?[2.0,4.6,9.2,11.8]:[2.0,4.5,9.4,11.9])window(F,u/w,g+1.45,.8,1.05,shutter,true);
    door(F,(c31?6.9:6.95)/w,g,.95,2.1,0x7a5338);
    // Side and back walls: shuttered windows on both floors.
    const sides=c31?[[edges[3],2],[edges[1],2],[edges[0],4]]:[[edges[6],2],[edges[1],3],[edges[2],2]];
    for(const [e,n] of sides){
      if(!e||e.len<3)continue;
      for(let k=0;k<n;k++){
        const f=(k+.5)/n;
        window(e,f,g+1.45,.7,.95,shutter,true);
        window(e,f,first+1.25,.7,.95,shutter,true);
      }
    }
    break;
  }
  case 35: {
    // Old bakery on the road; every opening read on view 35:0 (hBUe91, 2024). `at` counts from the old
    // south-west corner of the footprint.
    const { face, chimney } = _h;
    const e=face(-.09,1);
    const at=d=>(77.1+.9957*d-e.a[0])*e.along[0]+(-.5+.0931*d-e.a[1])*e.along[1];
    const frame=color(0x54402f);
    const barred=(d,y,w,h)=>{
      fixtureBox(e,"glass",at(d),y,.0,w,h,.03,0x343e48);
      for(const s of [-1,1]){fixtureBox(e,"timber",at(d)+s*(w/2-.03),y,.03,.07,h,.07,frame);fixtureBox(e,"timber",at(d),y+s*(h/2-.03),.03,w,.07,.07,frame);}
      fixtureBox(e,"timber",at(d),y,.03,.06,h,.05,frame);
      for(let k=1;k<7;k++)if(w>.5)fixtureBox(e,"iron",at(d)-w/2+w*k/7,y,.07,.016,h,.016,0x2d2b29);
      for(let k=1;k<4;k++)if(w>.5)fixtureBox(e,"iron",at(d),y-h/2+h*k/4,.07,w,.016,.016,0x2d2b29);
      fixtureBox(e,"plaster",at(d),y-h/2-.03,.05,w+.14,.05,.12,0xdedcd4);
    };
    barred(2.31,62.45,.36,.42);
    barred(4.09,62.55,.98,.78);
    barred(7.44,62.6,.92,.86);
    fixtureBox(e,"timber",at(5.51),62.16,.0,.78,1.66,.05,0x6a4634);
    for(const s of [-1,1])fixtureBox(e,"timber",at(5.51)+s*.41,62.18,.03,.08,1.76,.08,0x553829);
    fixtureBox(e,"timber",at(5.51),63.05,.03,.9,.09,.08,0x553829);
    for(const [dy,h] of [[.42,.62],[-.42,.56]])for(const s of [-1,1])fixtureBox(e,"timber",at(5.51)+s*.17,62.16+dy,.03,.24,h,.02,0x7a5442);
    fixtureBox(e,"stone",at(5.51),61.24,.2,1.05,.18,.42,0xb9b4a8);
    fixtureBox(e,"timber",at(5.51),63.3,.03,.72,.14,.05,0x9a7048);
    // Notice case with its little roof, wooden bin, long bench.
    fixtureBox(e,"timber",at(6.32),62.62,.06,.36,.34,.1,0x5e3f2d);fixtureBox(e,"paint",at(6.32),62.62,.115,.27,.24,.01,0xb8ad97);
    fixtureBox(e,"timber",at(6.32),62.84,.08,.46,.04,.18,0x4d3425);
    const foot=d=>{const [x,,z]=e.at(at(d),0,.5);return ground(x,z);};
    fixtureBox(e,"timber",at(4.62),foot(4.62)+.3,.32,.4,.62,.38,0x76502f);
    fixtureBox(e,"timber",at(7.6),foot(7.6)+.46,.4,1.75,.07,.34,0xb39a7a);
    for(const s of [-.68,.68])fixtureBox(e,"timber",at(7.6+s),foot(7.6)+.2,.4,.1,.46,.28,0xa1886a);
    beam("zinc",e.at(at(1.62),62.3,.1),e.at(at(1.62),foot(1.7),.1),.045,0xa9b0b0,true);
    chimney(86.43,-3.48,64.89,0xc7bdad);
    break;
  }
  }
  return true;
}
