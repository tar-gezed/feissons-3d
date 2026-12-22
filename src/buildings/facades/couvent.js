import { clamp, color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import {
  archFace, beam, box, chimneyHead, facadePanel, fittedBalcony, fixtureBox, groundPolygon, gutterEdge, logWall, object, openGlazing, piercedBaluster, polygonSurface, roofSurface, segment, shapedBaluster, signedArea, sphereGeometry, surveyWalls, topTri, windowFrame,
} from "../primitives.js";
import { ripRap, rock, rubbleWall, tiledSlope } from "../stonework.js";
import { boardSkirt, boardWall, closedShutters, createFacadeHelpers, plankBalcony } from "./helpers.js";
import { buildSaletteHouses } from "./salette.js";

const footAt=(e,u,d=.25)=>{const [x,,z]=e.at(u,0,d);return ground(x,z);};

// Voussoirs of a flat arch: tapered stones between two half ellipses.
function voussoirs(e,batches,u,spring,inner,outer,count,shades,d=.07){
  const p=(r,k)=>{const t=Math.PI*k/count;return e.at(u+Math.cos(t)*r[0],spring+Math.sin(t)*r[1],d);};
  for(let k=0;k<count;k++){
    const a=p(inner,k+.06),b=p(outer,k+.06),c=p(outer,k+.94),f=p(inner,k+.94),shade=color(shades[(k*5+1)%shades.length]);
    batches.stone.quad(a,b,c,f,shade);batches.stone.quad(f,c,b,a,shade);
  }
}

// Lane side of 18 (18:0, 18:1, 49:3, Oct. 2024): rubble ground floor with a wide flat-arched garage, a gallery of dark
// planks, a stone storey with its joinery, then red-brown boards with two bands of glazing.
function laneFront18(e,batches){
  const deck=69.05,red=0x7d4a33,u=4.15,sill=footAt(e,u)-.05,spring=67.35;
  plankBalcony(e,6.0,deck,10.4,1.3,[0x5d3b2d,0x6b4636,0x4c3129,0x74584a],{frame:0x574236,seed:4,corbels:5,pitch:.17,drop:.12});
  beam("zinc",e.at(.9,deck-.42,.75),e.at(8.2,deck-.36,.75),.06,0x9b9c9c,true);
  beam("zinc",e.at(.3,74.2,.09),e.at(.3,footAt(e,.3)+.1,.09),.05,0xa7a8a7,true);
  {
    const dark=color(0x161514),half=1.3,rise=.72;
    facadePanel(e,"paint",u-half,u+half,sill,sill,spring,spring,dark,.045);
    for(let k=0;k<16;k++){
      const p=q=>e.at(u+Math.cos(Math.PI*q/16)*half,spring+Math.sin(Math.PI*q/16)*rise,.045),c=e.at(u,spring,.045);
      const flat=[[0,0],[1,0],[.5,1]];batches.paint.tri(c,p(k),p(k+1),dark,flat);batches.paint.tri(c,p(k+1),p(k),dark,flat);
    }
    voussoirs(e,batches,u,spring,[half-.02,rise-.02],[half+.32,rise+.34],22,[0xaca595,0x9a9588,0xb7ad98,0xa39c8c]);
    for(const s of [-1,1])for(let k=0,y=sill;y<spring-.05;k++,y+=.3)
      fixtureBox(e,"stone",u+s*(half+.14),y+.15,.05,.3+.06*(k%2),.285,.12,[0xb5b2a8,0xa29f95,0xada89b][k%3]);
  }
  // Timber-framed service hatch, meter box.
  fixtureBox(e,"paint",7.4,footAt(e,7.4)+.62,.05,.75,1.1,.04,0x2b2724);
  for(const s of [-1,1])fixtureBox(e,"timber",7.4+s*.44,footAt(e,7.4)+.62,.09,.13,1.25,.13,0xa9825c);
  fixtureBox(e,"timber",7.4,footAt(e,7.4)+1.28,.09,1.12,.14,.14,0xa9825c);
  // Stone storey behind the gallery.
  const leaf=(at,w,h,y)=>{
    fixtureBox(e,"timber",at,y,.07,w,h,.05,red);
    for(const q of [-.32,.32])fixtureBox(e,"timber",at,y+h*q,.1,w-.06,.09,.03,0x653a29);
    fixtureBox(e,"paint",at,y+h*.17,.105,.13,.17,.02,0x33302d);
  };
  openGlazing(e,3.0,deck+1.4,1.2,1.35,0x8a5338);
  leaf(2.05,.6,1.45,deck+1.4);leaf(3.95,.6,1.45,deck+1.4);
  fixtureBox(e,"timber",3.0,deck+2.24,.1,2.2,.2,.2,0x4a3429);
  for(let k=0;k<6;k++)fixtureBox(e,"timber",5.15+k*.2,deck+1.03,.05,.19,2.05,.05,color(0x6a3429).multiplyScalar(.85+.3*((k*5%7)/6)));
  fixtureBox(e,"timber",5.65,deck+2.2,.1,1.9,.2,.2,0x4a3429);
  fixtureBox(e,"paint",5.65,deck+2.62,.09,1.2,.34,.03,0xcdb257);
  openGlazing(e,8.3,deck+1.08,1.25,2.05,0x8a5338,true);
  leaf(7.35,.6,2.05,deck+1.08);
  openGlazing(e,10.2,deck+1.08,1.25,2.05,0x8a5338,true);
  leaf(9.25,.6,2.05,deck+1.08);
  fixtureBox(e,"timber",9.2,deck+2.26,.1,4.0,.22,.2,0x4a3429);
  // Bands of glazing in the boards.
  for(const [from,panes] of [[2.0,3],[7.5,3]]){
    const pane=.82,span=panes*pane;
    for(let k=0;k<panes;k++)openGlazing(e,from+(k+.5)*pane,72.75,pane-.1,1.75,0x8a5338,true);
    fixtureBox(e,"timber",from+span/2,71.72,.1,span+.3,.16,.16,0x5a3d2e);
  }
}

// Lane side of 49 (49:0 and 49:1, Oct. 2024; columns and heights projected on the walls): new squared masonry, a
// boarded lean-to with its pent roof under a carved balcony, an arched cellar door, a ledge with closed shutters.
function laneFront49(edges,batches,sheet){
  const floorAt=footAt;
  // New masonry of the south part.
  const pale=color(0xa3a4a1);
  for(const [e,top] of [[edges[22],69.28],[edges[21],69.28],[edges[20],69.28],[edges[19],69.28]]){
    facadePanel(e,"stone",0,e.len,floorAt(e,0)-.3,floorAt(e,e.len)-.3,top,top,pale,.03);
  }
  {
    // Boarded lean-to.
    const a=[-91.4,-22.75],b=[-92.38,-26.05],e=segment(a,b,1).normal[0]<0?segment(a,b,1):segment(a,b,-1);
    const foot=u=>floorAt(e,u,.05)-.12,eave=67.62;
    boardWall(e,0,e.len,foot,()=>eave,0x75462f,{width:.19,depth:.02,seed:9,spread:.3,back:0x35211a});
    for(const [u,w] of [[.75,.75],[1.75,.8]])openGlazing(e,u,66.95,w,.95,0xa9683f);
    fixtureBox(e,"timber",2.75,floorAt(e,2.75)+1.0,.07,.82,2.05,.05,0x6b3f2c);
    fixtureBox(e,"glass",2.75,66.75,.1,.42,.7,.02,0x55606a);
    for(const [p,q] of [[b,[-91.4,-26.3]],[a,[-90.6,-23.0]]]){
      for(const s of [-1,1]){
        const side=segment(p,q,s);
        facadePanel(side,"timber",0,side.len,floorAt(side,0,0)-.15,floorAt(side,side.len,0)-.15,eave,68.45,color(0x70432e));
      }
    }
    sheet("zinc",e.at(-.2,68.55,-1.05),e.at(e.len+.25,68.55,-1.05),e.at(e.len+.25,67.5,.42),e.at(-.2,67.5,.42),0xa3aaab,"double");
    beam("zinc",e.at(-.22,67.47,.46),e.at(e.len+.27,67.47,.46),.055,0x5b4a42,true);
    beam("timber",e.at(-.1,67.52,.2),e.at(e.len+.1,67.52,.2),.12,0x7a4630);
    // Lantern by the door.
    fixtureBox(e,"iron",3.3,66.95,.12,.16,.24,.16,0x3a3532);
  }
  {
    // Carved balcony over it.
    const e=segment([-89.75,-18.9],[-91.95,-26.4],1).normal[0]<0?segment([-89.75,-18.9],[-91.95,-26.4],1):segment([-89.75,-18.9],[-91.95,-26.4],-1);
    const carving=piercedBaluster();
    fittedBalcony(e,e.len/2,69.35,e.len-.2,1.2,0x6d4432,carving);
    carving.dispose();
    for(const f of [.25,.62])openGlazing(e,e.len*f,70.35,.95,1.85,0x8e5236,true);
  }
  {
    const e=edges[19],u=3.0,b=floorAt(e,u)+.02;
    // Arched cellar door, grey voussoirs, meter box; ledge and closed shutters above.
    archFace(e,u,b,1.05,1.62,"timber",0xaaa89f,.045);
    for(let k=0;k<5;k++)fixtureBox(e,"timber",u-.4+k*.2,b+.55,.06,.19,1.1,.035,color(0x9a5d38).multiplyScalar(.88+.25*((k*3%5)/4)));
    for(const h of [.3,.95])fixtureBox(e,"timber",u,b+h,.09,.96,.09,.03,0x7d4a2e);
    voussoirs(e,batches,u,b+1.1,[.52,.52],[.86,.86],11,[0xa3a5a4,0xbab3a2,0x979c9f],.09);
    fixtureBox(e,"paint",1.75,65.45,.08,.42,.62,.08,0xe9e9e5);
    fixtureBox(e,"timber",1.75,65.85,.1,.75,.12,.14,0x6d4431);
    fixtureBox(e,"stone",2.3,66.86,.13,3.4,.1,.26,0xb4b3ac);
    closedShutters(e,2.95,67.72,1.35,1.55,0x8f573a,{leaves:2});
  }
  {
    // Plank garage door above three granite steps, stone block at their foot.
    const e=edges[22],u=2.2,b=floorAt(e,u)+.75;
    for(let k=0;k<8;k++)fixtureBox(e,"timber",u-.7+k*.2,b+1.1,.06,.19,2.2,.05,color(0x87512f).multiplyScalar(.9+.2*((k*5%7)/6)));
    fixtureBox(e,"timber",u,b+2.32,.1,1.9,.22,.2,0x6a4632);
    for(let k=0;k<3;k++)fixtureBox(e,"stone",u,b-.15-k*.27,.3+k*.3,1.9,.26,.6+k*.0,0xb7b5ad);
    fixtureBox(e,"stone",.3,floorAt(e,.3)+.42,.62,1.0,1.2,.95,0xb9b7b0);
    fixtureBox(e,"stone",.3,floorAt(e,.3)+1.06,.62,1.12,.1,1.06,0xc9c8c2);
  }
}

const HANDLED = new Set([13, 16, 17, 18, 22, 46, 47, 49, 51, 52, 53, 54, 59, 68, 69, 70, 73, 78, 90, 92, 93, 96, 98, 102, 110, 113, 142, 143, 144, 146, 147, 150, 153, 154, 170, 172, 173, 174, 175]);

export function buildCouventFacade(model, _site, _ctx) {
  const number = model.number;
  if (!HANDLED.has(number)) return false;
  const _h = createFacadeHelpers(_site, _ctx.batches);
  switch (number) {
  case 54: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { window, rail } = _h;
    const front=segment([55.09,-67.60],[44.25,-68.50],1),w=front.len;
    const deckY=73.91;
    const outline=[[55.12,-69.13],[50.62,-69.58],[44.21,-70.95],[43.37,-68.55],[54.98,-67.53],[56.27,-67.44],[56.30,-69.17]];
    polygonSurface(outline,batches.timber,color(0xb49a7c),()=>deckY);
    polygonSurface(outline,batches.timber,color(0x967e63),()=>deckY-.10,true);
    beam("timber",front.at(-.5,deckY-.12),front.at(w+.61,deckY-.12),.23,0x805e47);
    rail(front,-.72,w+.57,deckY,.045,0xb69776);
    for(const f of [.20,.48,.77]){
      const u=w*f;
      beam("timber",front.at(u,deckY-.15,-.13),front.at(u,deckY-.79,-.93),.14,0x825e47);
    }
    for(const e of edges.filter(e=>e.normal[1]>.91&&e.len>3.2)){
      const d=e.len;
      fittedBalcony(e,d*.50,76.02,d*.86,.95,0xa98161);
      openGlazing(e,d*.45,76.88,.92,1.60,0x7a5946,true);
      for(const f of [.32,.72])openGlazing(e,d*f,deckY+.84,.81,1.53,0x947257,true);
      window(e,.55,72.55,1.14,.82,0x806654);
      const u=d*.94;
      for(let i=0;i<12;i++){
        const h=74.05+i*.39;
        if(h>Math.min(e.a[2],e.b[2])-.20)break;
        beam("timber",e.at(u,h,-.14),e.at(u,h,.31),.14,0xa27a5a,true);
      }
    }
    break;
  }
  case 93: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { face, window, door, sheet } = _h;
    const front=edges[0],north=face(0,-1);
    const strip=segment([-195.35,-84.46],[-195.35,-74.95],1);
    for(const [f,width] of [[.17,1.74],[.50,2.13],[.82,1.62]]){
      const u=strip.len*f;
      fixtureBox(strip,"timber",u,76.17,.026,width+.14,.64,.10,0x977b5e);
      fixtureBox(strip,"glass",u,76.18,.088,width,.48,.031,0x58646a);
      fixtureBox(strip,"timber",u,76.18,.110,.066,.53,.036,0x917657);
      if(f!==.50)fixtureBox(strip,"plaster",u,76.19,.119,width-.10,.38,.036,0xd8d3c9);
    }
    window(front,.095,73.04,1.28,.56,0x8a7259);
    window(front,.45,72.40,1.28,.66,0x8a7259);
    fixtureBox(front,"plaster",front.len*.45,72.60,.135,1.24,.37,.038,0xd9d5cd);
    door(front,.095,68.66,.97,2.40,0x85674e);
    window(north,.70,73.47,.59,.69,0x785c44);
    for(const [x,z,bottom,top,shade] of [
      [-201.79,-76.63,78.62,80.36,0xaea496],[-200.90,-84.37,78.94,80.20,0xb9b2a3]
    ]){
      box("block",x,(bottom+top)/2,z,.47,top-bottom,.44,0,shade);
      box("zinc",x,top,z,.60,.09,.56,0,0x595b57);
    }
    const northWest=edges[2],w=northWest.len;
    facadePanel(northWest,"plaster",.09,w,74.46,74.41,79.06,76.99,color(0xd0cbbb),.022);
    const deckY=74.79;
    const entry=w*.50;
    fixtureBox(northWest,"timber",entry,deckY+1.07,.041,2.36,2.18,.11,0x90826b);
    fixtureBox(northWest,"timber",entry,deckY+1.035,.104,2.19,2.06,.065,0x726653);
    for(const u of [entry-1.11,entry+1.11])
      fixtureBox(northWest,"timber",u,deckY+1.073,.141,.074,2.15,.063,0xa1957b);
    fixtureBox(northWest,"iron",entry+.82,deckY+1.04,.145,.11,.045,.046,0x77766d);
    const apron=1.22;
    fixtureBox(northWest,"plaster",w*.52,deckY-.107,apron*.48,w+.51,.21,apron,0x9c998f);
    for(const f of [.12,.85]){
      const u=w*f,[x,,z]=northWest.at(u,0,apron-.14);
      beam("stone",northWest.at(u,ground(x,z)-.08,apron-.14),northWest.at(u,deckY-.10,apron-.14),.26,0x969286);
    }
    const railShade=0x777d70;
    for(const u of [.14,w*.46,w*.79,w+.16]){
      beam("iron",northWest.at(u,deckY-.02,apron-.09),northWest.at(u,deckY+.87,apron-.09),.036,railShade,true);
    }
    for(const h of [.41,.86])
      beam("iron",northWest.at(.14,deckY+h,apron-.09),northWest.at(w+.16,deckY+h,apron-.09),.032,railShade,true);
    for(let i=0;i<4;i++){
      const u=w+.26+i*.28, h=deckY-(i+1)*.16;
      const [x,,z]=northWest.at(u,0,.65),base=Math.min(ground(x,z)-.04,h-.14);
      fixtureBox(northWest,"plaster",u,(h+base)*.5,.65,.30,h-base,1.14,0xa49d8e);
    }
    const lamp=northWest.at(entry-1.48,76.91,.145);
    box("iron",lamp[0],lamp[1],lamp[2],.12,.22,.12,northWest.yaw,0x4e514d);

    const branch=[
      [-188.18,-93.48],[-190.49,-92.40],[-193.79,-91.03],[-196.96,-90.03],
      [-201.05,-89.80],[-208.94,-89.47],[-211.62,-89.25],[-211.69,-87.39],
      [-206.47,-87.47],[-202.49,-87.58],[-199.27,-87.40],[-196.32,-87.70],
      [-193.08,-88.05],[-188.45,-88.85],[-185.93,-90.36]
    ];
    groundPolygon(branch,batches.gravelGround,color(0xb8b3a8),.046,.53);
    const spur=[
      [-191.50,-91.80],[-193.28,-92.20],[-195.90,-93.11],[-198.96,-93.63],
      [-202.22,-93.91],[-205.66,-93.44],[-207.78,-93.15],[-207.90,-91.04],
      [-203.12,-91.34],[-200.25,-91.06],[-196.85,-90.48],[-194.26,-90.43]
    ];
    groundPolygon(spur,batches.gravelGround,color(0xb5a999),.045,.50);
    const bed=segment([-192.35,-90.53],[-196.04,-90.85],1);
    const bedBack=segment([-196.04,-90.85],[-192.35,-90.53],1);
    const height=u=>{
      const [x,,z]=bed.at(u,0);
      return ground(x,z);
    };
    for(let i=0;i<9;i++){
      const a=bed.len*i/9,b=bed.len*(i+1)/9;
      const ha=height(a),hb=height(b);
      facadePanel(bed,"stone",a,b,ha-.11,hb-.11,ha+.30,hb+.30,color(0xb2aa99),.14);
      facadePanel(bedBack,"stone",bed.len-b,bed.len-a,hb-.11,ha-.11,hb+.30,ha+.30,color(0x9e9788),.13);
      sheet("stone",bed.at(a,ha+.30,.14),bed.at(b,hb+.30,.14),bed.at(b,hb+.30,-.13),bed.at(a,ha+.30,-.13),0xb1ab9b,"double");
    }
    const foot=height(.05);
    fixtureBox(bed,"block",.14,foot+.28,.025,.49,.63,.44,0xb0a798);
    fixtureBox(bed,"paint",.09,foot+.39,.269,.20,.145,.021,0xd88056);
    for(const f of [.06,.47,.90]){
      const u=bed.len*f,y=height(u);
      beam("iron",bed.at(u,y+.24,.025),bed.at(u,y+1.06,.025),.052,0x666953,true);
    }
    for(const h of [.41,.72]){
      beam("iron",bed.at(.18,height(.18)+h,.028),bed.at(bed.len*.90,height(bed.len*.90)+h,.028),.017,0x777760,true);
    }
    const [px,,pz]=bed.at(bed.len*.90,0,-.32),py=ground(px,pz);
    box("timber",px,py+.52,pz,.12,1.13,.13,bed.yaw,0x665e50);

    // Rib direction and length follow the measured roof planes.
    const ribs=(a,b,c,d,count)=>{
      for(let i=1;i<count;i++){
        const t=i/count;
        const rib=(p,q)=>p.map((v,j)=>mix(v,q[j],t)+(j===1?.054:0));
        beam("zinc",rib(a,b),rib(c,d),.022,0x838b90);
      }
    };
    ribs([-200.60,79.19,-84.61],[-200.60,79.19,-71.38],[-195.35,76.86,-84.89],[-195.35,76.87,-71.71],67);
    ribs([-195.35,75.42,-84.90],[-195.35,75.40,-75.18],[-191.61,73.88,-85.10],[-191.15,73.67,-75.10],49);
    break;
  }
  case 16:
  case 146: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { window, door, sheet } = _h;
    // 16:0 to 16:3, 146:0 (Oct. 2024): red-brown plank shutters on iron straps, dark turned balusters
    // between salmon rails, boards ending unevenly over the white render.
    const concrete=0xc6c0b1,salmon=0xa8714f,red=0x90503a;
    const carving=shapedBaluster();
    const alongGround=(edge,u,d)=>{
      const [x,,z]=edge.at(u,0,d);
      return ground(x,z);
    };
    const shutter=(edge,u,y,sx,sy)=>{
      closedShutters(edge,u,y,sx+.06,sy+.06,0x94593e);
      for(const k of [-1,1])for(const h of [-.33,.33])fixtureBox(edge,"iron",u+k*sx*.33,y+sy*h,.112,sx*.36,.045,.012,0x3c3733);
      for(const k of [-1,1])fixtureBox(edge,"iron",u+k*(sx*.5+.32),y-sy*.42,.03,.03,.12,.03,0x4a4540);
      fixtureBox(edge,"stone",u,y-sy*.52-.035,.100,sx+.18,.089,.154,0xc2b9a5);
    };
    const handrail=(edge,a,b,h0,h1,d,carved=true)=>{
      beam("timber",edge.at(a,h0+.88,d),edge.at(b,h1+.9,d),.06,salmon);
      beam("timber",edge.at(a,h0+.2,d-.03),edge.at(b,h1+.2,d-.03),.04,salmon);
      beam("timber",edge.at(a,h0+.7,d-.03),edge.at(b,h1+.7,d-.03),.04,salmon);
      const count=Math.max(1,Math.round(Math.abs(b-a)/.26));
      for(let i=0;i<=count;i++){
        const u=mix(a,b,i/count),h=mix(h0,h1,i/count);
        const [x,y,z]=edge.at(u,h+.475,d);
        if(carved){
          object(carving,"timber",x,y,z,.21,.80,.034,edge.yaw,color(0x6d5646).multiplyScalar(.85+.3*((i*7%5)/4)));
        }else fixtureBox(edge,"timber",u,y,d,.073,.77,.058,0x6d5646);
      }
      for(const [u,y] of [[a,h0],[b,h1]])fixtureBox(edge,"timber",u,y+.43,d,.075,.95,.075,salmon);
    };
    const landing=(edge,a,b,y,d)=>{
      fixtureBox(edge,"plaster",(a+b)*.5,y-.106,d*.46,b-a,.215,d+.13,concrete);
      handrail(edge,a+.05,b-.05,y,y,d-.036);
    };
    const stairs=(edge,start,end,top,d,w)=>{
      const count=Math.max(4,Math.round(Math.abs(end-start)/.235));
      const base=alongGround(edge,end,d)+.052;
      const rise=(top-base)/count;
      if(rise<.045)return;
      const step=Math.abs(end-start)/count;
      for(let i=0;i<count;i++){
        const u=mix(start,end,(i+.5)/count),y=top-rise*i;
        fixtureBox(edge,"plaster",u,y-rise*.62,d,step+.035,rise*1.23,w,concrete);
        fixtureBox(edge,"stone",u,y+.014,d,step+.018,.035,w+.028,0xb8b3a8);
      }
      for(const side of [-1,1]){
        const dist=d+side*w*.49;
        beam("plaster",edge.at(start,top-.24,dist),edge.at(end,base-.13,dist),.143,concrete);
        handrail(edge,start,end,top,base,dist,false);
      }
    };

    if(number===16){
      const front=segment([-124.37,-120.78],[-114.90,-119.68],-1),l=front.len;
      const level=83.16;
      landing(front,.27,6.49,level,1.33);
      stairs(front,6.40,9.36,level,.775,1.15);
      for(const u of [.55,4.28,6.25]){
        const y=alongGround(front,u,1.02);
        beam("plaster",front.at(u,y-.08,1.02),front.at(u,level-.13,1.02),.213,concrete);
      }
      for(const [u,y,w,h] of [[2.09,84.08,.84,1.71],[5.71,84.16,.94,1.79],[2.58,86.53,.96,1.13],[5.79,86.64,1.05,1.19]]){
        shutter(front,u,y,w,h);
      }
      for(const [u,w,h] of [[1.54,.67,1.64],[4.00,.92,1.59]]){
        const y=alongGround(front,u,.10);
        closedShutters(front,u,y+.022+h/2,w,h,0x8a4f38,{leaves:1});
      }
      window(front,.57,82.12,.52,.57,0x94735a,true);
      fixtureBox(front,"timber",l*.48,89.72,.10,.92,.20,.096,0x92806a);
      for(const [a,b,drop] of [[.05,1.43,.34],[l-1.84,l-.06,.31]])
        boardSkirt(front,[[a,b,87.3-drop]],red,{drop:2});
      boardSkirt(front,[[1.43,l-1.84,87.32]],red,{drop:1.75});
      const join=[[-124.22,-120.36],[-123.02,-120.36],[-122.55,-118.10],[-122.91,-117.95],[-124.50,-118.82]];
      polygonSurface(join,batches.plaster,color(concrete),()=>level-.006);
      const joint=segment(join[1],join[2],-1);
      handrail(joint,.03,joint.len-.03,level,level,.02);
      const p=joint.at(joint.len-.08,0,0),y=ground(p[0],p[2]);
      beam("plaster",[p[0],y-.08,p[2]],[p[0],level-.04,p[2]],.18,concrete);
      const north=segment([-113.75,-129.38],[-123.48,-131.06],-1),nw=north.len;
      fixtureBox(north,"timber",nw*.52,90.02,.077,.96,.33,.095,0x89765c);
      fixtureBox(north,"glass",nw*.52,90.02,.135,.83,.18,.022,0x4d564e);
      boardSkirt(north,[[.05,1.68,86.55],[nw-1.0,nw-.06,86.62]],red,{drop:2.5});
      boardSkirt(north,[[1.68,nw-1.0,87.3]],red,{drop:1.75});
      const side=edges[2],w=side.len, terraceY=84.14;
      const d=2.18, start=.13,end=w-.63;
      landing(side,start,end,terraceY,d);
      for(const u of [start,end]){
        const p=side.at(u,0,.08),q=side.at(u,0,d);
        const cross=segment([p[0],p[2]],[q[0],q[2]],1);
        handrail(cross,.06,cross.len-.04,terraceY,terraceY,-.018);
      }
      const sideBack=segment(side.b,side.a,Math.sign(side.normal[0]*side.along[1]-side.normal[1]*side.along[0])>0?-1:1);
      for(let i=0;i<9;i++){
        const a=mix(start,end,i/9),b=mix(start,end,(i+1)/9);
        const bottomA=alongGround(side,a,d+.12),bottomB=alongGround(side,b,d+.12);
        const plinth=terraceY-.098;
        facadePanel(side,"stone",a,b,Math.min(bottomA-.16,plinth-.12),Math.min(bottomB-.16,plinth-.12),
          plinth,plinth,color(0xa9a192),d-.04);
        facadePanel(sideBack,"stone",side.len-b,side.len-a,Math.min(bottomB-.16,plinth-.12),Math.min(bottomA-.16,plinth-.12),
          plinth,plinth,color(0xa9a192),-d+.14);
      }
      for(const [u,y,sx,sy] of [[1.7,85.13,.87,1.73],[4.61,85.17,.89,1.77],[1.77,87.45,.85,1.12],
        [4.64,87.38,.86,1.16],[7.42,87.37,.79,1.15]]){
        shutter(side,u,y,sx,sy);
      }
      // The boards come lower between the windows and at the corners.
      boardSkirt(side,[[.03,1.05,87.3],[2.55,3.85,87.45],[5.4,6.7,87.45],[w-.55,w-.03,87.3]],red,{drop:1.75});
      boardSkirt(side,[[1.05,2.55,88.06],[3.85,5.4,88.06],[6.7,w-.55,88.06]],red,{drop:1.0});
      const p0=side.at(end,0,.05),p1=side.at(end,0,d);
      const returnWall=segment([p1[0],p1[2]],[p0[0],p0[2]],-1);
      const bottom=u=>Math.min(terraceY-.32,alongGround(returnWall,u,.05)-.22);
      facadePanel(returnWall,"stone",0,returnWall.len,bottom(0),bottom(returnWall.len),
        terraceY-.095,terraceY-.095,color(0xa9a192),.018);
      const [qx,,qz]=side.at(start,0,d);
      const a=side.at(start,0,.065),garage=segment([a[0],a[2]],[qx,qz],-1);
      const y0=alongGround(garage,.25,.08),y1=alongGround(garage,garage.len-.13,.05);
      facadePanel(garage,"aged",0,garage.len,y0-.14,y1-.14,terraceY-.14,terraceY-.14,color(0xb9b4a8));
      const panel=Math.min(y0,y1)+.92;
      fixtureBox(garage,"zinc",garage.len*.42,panel,.051,garage.len*.70,1.73,.083,0xb7b9b0);
      fixtureBox(garage,"stone",garage.len*.92,(y1+terraceY)*.5,.083,.31,terraceY-y1+.12,.24,0xa49d8e);
      // Rubble wall of the terrace along the lane, then its concrete stretch behind the meters (16:0, 16:1).
      const bank=[[-113.35,-117.95],[-112.2,-119.4],[-111.75,-122.2],[-111.4,-124.6]];
      rubbleWall(bank,{width:.4,shade:0xbdb6a6,cap:0xa39f94,seed:16,topAt:(x,z)=>mix(83.35,83.98,clamp((-117.95-z)/2))});
      for(const [a,b] of [[[-111.4,-124.6],[-111.05,-127.9]]]){
        const m=segment(a,b,-1);
        fixtureBox(m,"aged",m.len/2,83.3,0,m.len,1.4,.35,0xc9c4b6);
        fixtureBox(m,"paint",m.len*.3,84.05,.26,.75,1.35,.3,0xe2dcc6);
      }
      const gate=segment([-121.85,-113.72],[-111.77,-117.80],1);
      const curb=u=>alongGround(gate,u,.038);
      for(let i=0;i<6;i++){
        const a=gate.len*i/6,b=gate.len*(i+1)/6;
        beam("stone",gate.at(a,curb(a)+.049),gate.at(b,curb(b)+.049),.119,0xc0b5a0);
        handrail(gate,a,b,curb(a)+.087,curb(b)+.087,.042);
      }
      const shoulder=[[-129.86,-112.65],[-130.08,-109.13],[-126.20,-108.19],[-110.74,-109.51],
        [-108.95,-112.03],[-108.00,-115.09],[-108.59,-117.82],[-110.46,-119.52],[-111.54,-118.29],
        [-111.33,-117.46],[-114.73,-115.69],[-119.74,-113.58],[-122.54,-112.77],[-123.37,-113.62],
        [-127.58,-113.88],[-129.70,-113.69]];
      groundPolygon(shoulder,batches.asphaltGround,color(0xe6e4dd),.047,.51);
      for(const [x,z,shade] of [[-110.89,-117.94,0xc9c4aa],[-110.61,-118.37,0xbeb9aa]]){
        const y=ground(x,z);
        beam("timber",[x,y-.07,z],[x,y+1.04,z],.056,0x908577);
        box("paint",x,y+1.03,z,.318,.222,.335,-.33,shade);
        box("iron",x-.051,y+1.07,z+.162,.125,.024,.021,-.33,0x68675d);
      }
      const yard=[[-123.8,-113.68],[-122.54,-112.77],[-119.74,-113.58],[-114.73,-115.69],[-111.33,-117.46],
        [-112.96,-120.36],[-117.61,-120.36],[-121.23,-121.38],[-124.36,-118.12]];
      groundPolygon(yard,batches.gravelGround,color(0xc5bdac),.048,.42);
    }else{
      const south=edges[0],front=edges[1],l=front.len;
      const u=south.len*.54,base=alongGround(south,u,.14);
      fixtureBox(south,"zinc",u,base+1.1,.02,2.5,2.2,.08,0xc4c9c9);
      for(let i=0;i<8;i++)fixtureBox(south,"zinc",u+(i-3.5)*.31,base+1.1,.07,.05,2.14,.03,i%2?0xd3d6d4:0x9ba2a2);
      shutter(south,u,83.75,1.18,1.32);
      boardSkirt(south,[[.03,1.0,84.05],[south.len-1.0,south.len-.03,83.95]],red,{drop:1.0});
      boardSkirt(south,[[1.0,south.len-1.0,84.66]],red);
      boardSkirt(front,[[.03,.9,84.2],[.9,l-.03,84.62]],red,{drop:.7});
      const level=83.16;
      shutter(front,l*.41,level+.86,.88,1.66);
      landing(front,.53,2.72,level,1.47);
      stairs(front,2.61,l+.06,level,.90,1.14);
      const y=alongGround(front,1.24,1.23);
      beam("plaster",front.at(1.24,y-.045,1.23),front.at(1.24,level-.14,1.23),.19,concrete,true);
      const yDoor=alongGround(front,1.92,.11);
      door(front,1.92/l,yDoor+.010,.72,1.90,0xa47b59);
      const shedRoof=[[-136.73,-115.62],[-131.77,-115.21],[-131.49,-119.54],[-136.30,-120.13]];
      const shed=shedRoof.map(([x,z])=>[x,84.843+.04989*(x+121)-.19916*(z+121),z]);
      sheet("zinc",...shed,0x8f9690,"double");
      for(let i=0;i<4;i++){
        const [a,b]=[shed[i],shed[(i+1)%4]];
        const e=segment([mix(a[0],b[0],.043),mix(a[2],b[2],.043)],
          [mix(a[0],b[0],.957),mix(a[2],b[2],.957)],-1);
        facadePanel(e,"timber",0,e.len,alongGround(e,0,0)-.24,alongGround(e,e.len,0)-.24,
          a[1]-.085,b[1]-.085,color(0x9b9384),-.09);
        if(i===0||i===3){
          const n=Math.ceil(e.len/.12);
          for(let j=0;j<n;j++){
            const u=e.len*(j+.5)/n;
            if(i===0&&u>e.len*.73-.43&&u<e.len*.73+.43)continue;
            const floor=alongGround(e,u,0)-.12;
            const h=mix(a[1],b[1],u/e.len)-.127;
            fixtureBox(e,"zinc",u,(h+floor)*.5,.011,.123,h-floor,.028,(j+i)%5===0?0x9e9c94:0xb2b2a8);
          }
        }
        beam("zinc",[a[0],a[1]-.036,a[2]],[b[0],b[1]-.036,b[2]],.075,0x858d87);
        if(i===0){
          const u=e.len*.73,y=alongGround(e,u,.078);
          door(e,.73,y-.04,.87,Math.min(1.9,a[1]-y-.11),0x897465);
          const h=Math.min(y+1.64,a[1]-.20);
          for(const k of [-1,1])beam("timber",e.at(u-.36,y+.13+(k<0?h-y-.13:0),.13),
            e.at(u+.36,k<0?y+.13:h,.13),.055,0xa68a6b);
        }
      }
    }
    carving.dispose();

    break;
  }
  case 144: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { window, door, chimney, metalRail } = _h;
    const east=edges[2],north=segment([-114.71,-47.59],[-105.55,-47.32],1),ne=north.len;
    const win=0x987b62;
    for(const [f,y,w,h] of [[.16,74.48,.66,1.04],[.50,73.89,.72,1.08],[.56,70.89,.57,.77],[.81,70.40,.60,.81]])
      window(east,f,y,w,h,win,true);
    const [dx,,dz]=east.at(east.len*.22,0,.08);
    door(east,.22,ground(dx,dz)+.064,.88,2.03,0x9b8061);
    // e720PZ0n (2024): the louvred double door sits in a broad white dressed-stone surround.
    fixtureBox(east,"plaster",east.len*.22,ground(dx,dz)+1.13,.025,1.28,2.3,.05,0xf3f1ea);
    window(east,.26,76.64,.44,.56,0xb49778);
    window(north,.34,74.43,.69,.98,win,true);
    window(north,.62,74.50,.70,.99,win,true);
    openGlazing(north,ne*.63,76.69,.58,.91,0x9b7860);
    const down=east.len-.17;
    const [x,,z]=east.at(down,0,.11);
    beam("zinc",east.at(down,75.41,.09),east.at(down,ground(x,z)+.085,.09),.065,0x918e82,true);
    const lane=[[-105.52,-47.36],[-103.06,-47.59],[-100.35,-44.79],[-98.47,-39.27],
      [-98.33,-36.56],[-100.81,-35.78],[-102.02,-36.17]];
    groundPolygon(lane,batches.asphaltGround,color(0xe7e4dc),.038,.47);
    const south=segment([-117.34,-39.53],[-102.06,-36.16],-1),w=south.len;
    const shade=0x9c5d3f,railTint=0x555951;
    const rails=(a,b,y,d)=>{
      metalRail(south,a,b,y,d,railTint);
      const corner=side=>segment([south.at(side,0,.12)[0],south.at(side,0,.12)[2]],
        [south.at(side,0,d)[0],south.at(side,0,d)[2]],1);
      for(const u of [a,b]){
        const e=corner(u);
        metalRail(e,0,e.len,y,0,railTint);
      }
    };
    for(const [a,b,y,d] of [[w*.27,w*.86,68.30,1.47],[w*.32,w*.85,71.20,1.33],[w*.36,w*.70,73.86,1.09]]){
      fixtureBox(south,"timber",(a+b)*.5,y-.095,d*.47,b-a,.191,d,shade);
      rails(a,b,y,d-.066);
      for(const f of [.13,.45,.8]){
        const u=mix(a,b,f);
        beam("timber",south.at(u,y-.79,.105),south.at(u,y-.11,d*.91),.148,shade);
        beam("timber",south.at(u,y-.11,.01),south.at(u,y-.11,d+.08),.145,shade);
      }
    }
    for(const [f,y,sx,sy] of [[.48,69.25,.79,1.59],[.64,69.27,.79,1.63],[.45,72.19,.74,1.51],
      [.68,72.23,.86,1.57],[.48,74.82,1.16,1.65],[.62,74.83,1.09,1.60]])
      openGlazing(south,w*f,y,sx,sy,0x8f694b,true);
    const first=w*.86,last=w-.18,d=.81;
    const [fx,,fz]=south.at(last,0,d),foot=ground(fx,fz)+.043;
    const n=9,delta=(68.30-foot)/n;
    if(delta>.04){
      for(let i=0;i<n;i++)
        fixtureBox(south,"plaster",mix(first,last,(i+.5)/n),68.30-(i+.55)*delta,d,(last-first)/n+.027,delta*1.20,1.113,0xb7b0a0);
      for(const off of [.27,1.37]){
        beam("iron",south.at(first,69.18,off),south.at(last,foot+.86,off),.052,railTint);
        for(let i=0;i<=n;i++){
          const u=mix(first,last,i/n),y=mix(68.30,foot,i/n);
          beam("iron",south.at(u,y,off),south.at(u,y+.85,off),.033,railTint,true);
        }
      }
    }
    for(const u of [w*.38,w*.83]){
      const [a,,b]=south.at(u,0,1.26),y=ground(a,b);
      beam("timber",south.at(u,y-.06,1.26),south.at(u,68.17,1.26),.16,0x8b715b);
    }
    chimney(-107.75,-41.75,78.34,0xb4ad9b);
    break;
  }
  case 47: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { sheet } = _h;
    const south=edges[0],east=edges[1],w=south.len,d=east.len;
    const sand=0xb7ae9e,timber=0x8b775e;
    const grade=(e,u)=>{
      const [x,,z]=e.at(u,0,.07);
      return ground(x,z);
    };
    const railBase=grade(south,w*.62);
    const curb=.59;
    const apron=[[-115.03,-52.73],[-108.77,-52.61],[-107.91,-51.79],[-108.66,-51.28],[-115.55,-51.76]];
    groundPolygon(apron,batches.gravelGround,color(0xb1a79a),.032,.35);
    const interior=[[-114.66,-52.35],[-109.03,-52.49],[-109.32,-57.77],[-113.56,-58.02]];
    groundPolygon(interior,batches.gravelGround,color(0xbab1a4),.032,.38);
    for(const [e,l,start,end] of [[south,w,.26,w-.08],[east,d,.03,d*.54]]){
      const hi=railBase+curb;
      facadePanel(e,"stone",start,end,grade(e,start)-.17,grade(e,end)-.17,hi,hi,color(sand),.08);
      facadePanel(e,"stone",end,start,grade(e,end)-.17,grade(e,start)-.17,hi,hi,color(sand),-.10);
      sheet("stone",e.at(start,hi,.085),e.at(end,hi,.085),e.at(end,hi,-.11),e.at(start,hi,-.11),0xb8b0a1);
      const top1=e===south?74.64:74.33,top2=e===south?74.44:74.25;
      beam("timber",e.at(.12,top1,.06),e.at(l-.10,top2,.06),.179,timber);
      for(const f of [.06,.46,.94]){
        const u=l*f,y=mix(top1,top2,f);
        beam("timber",e.at(u,grade(e,u)-.03,.045),e.at(u,y,.045),f===.46?.139:.176,timber);
        const near=u+(f<.5?.78:-.78);
        beam("timber",e.at(u,y-.63,.032),e.at(near,y+.04,.032),.141,0xa3917b);
      }
    }
    const under=(e,u,d,headroom)=>{
      const [x,,z]=e.at(u,0,d);
      return [x,76.4074-.39906*(x+112)-.13568*(z+56)-headroom,z];
    };
    const a=south.at(.16,74.76,.025),b=south.at(w-.09,74.46,.025);
    const c=east.at(d-.07,74.27,.02);
    for(const f of [.12,.36,.65,.88]){
      const u=mix(.22,w-.18,f);
      beam("timber",under(south,u,.14,.18),under(south,u,-2.36,.18),.113,0x8a725c);
    }
    beam("zinc",b,c,.071,0xb1ada1,true);
    const p=east.at(.02,0,.113);
    const bottom=ground(p[0],p[2])+.083;
    beam("zinc",east.at(.02,bottom,.12),east.at(.02,74.15,.12),.064,0x8e9288,true);
    beam("zinc",east.at(.02,74.15,.12),under(east,.02,.39,.10),.066,0x8e9288,true);
    for(let j=1;j<=4;j++){
      const u=w*j/5;
      beam("timber",south.at(u,74.55,.107),under(south,u,-1.78,.23),.117,0x9a8872);
      beam("timber",south.at(u-.58,74.55,.08),under(south,u,-.06,.22),.101,0x99846c);
    }
    beam("timber",a,b,.145,0xa18b75);
    const rear=east.at(d*.82,0,.062),y=ground(rear[0],rear[2]);
    facadePanel(east,"stone",d*.66,d,y-.27,y-.29,74.59,74.57,color(0xaaa191),-.15);
    beam("timber",east.at(d*.68,y-.09,.04),east.at(d*.69,74.57,.04),.178,0x927e67);
    break;
  }
  case 17: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { window, door } = _h;
    // avnBmJ_G (2024), columns projected on the lane wall: a low segmental rubble arch (u -0.05 to 2.85 m,
    // crown about 73.6 m) opens on the cellar below the lane level, closed by weathered planks with a
    // small hatch; a narrow sunken area lies in front of it (terrainEdits).
    {
      const E=segment([-112.2,-63.94],[-111.94,-67.0],-1),base=71.4;
      archFace(E,1.4,base,2.9,2.25,"timber",0xa39684,.08,"stone");
      fixtureBox(E,"timber",1.4,base+.8,.03,2.4,1.6,.05,0x6c5a46);
      for(let k=0;k<7;k++)fixtureBox(E,"timber",.4+k*.33,base+.8,.06,.025,1.6,.02,0x4a3d30);
      fixtureBox(E,"glass",1.75,base+1.2,.07,.42,.32,.02,0x1d2123);
      fixtureBox(E,"stone",1.4,base-.03,.5,3.0,.08,1.0,0x8a8478);
    }
    const gable=segment([-111.70,-69.90],[-122.30,-73.00],-1),w=gable.len;
    const y=ground(-114.52,-70.92)+.025;
    door(gable,.235,y,1.96,2.48,0x827861);
    const deck=77.82;
    const planks=[0x8e8476,0x807567,0x7a7164,0x928578,0x8a7a6c];
    for(let i=0;i<42;i++){
      const u=w*(i+.5)/42;
      const top=u<w*.400?mix(80.31,82.22,u/(w*.400)):mix(82.22,79.46,(u-w*.400)/(w*.600));
      const base=deck+.06*noise(i*.83);
      const n=top-base;
      if(n>.21)fixtureBox(gable,"timber",u,(base+top)*.5,.040,w/42*.94,n,.046,planks[i%5]);
    }
    for(const [f,sx,h,sy,c] of [[.25,2.97,78.65,1.77,0x8f7e70],[.54,2.67,78.85,2.05,0x817368],
      [.74,1.81,78.69,1.64,0x89776a]]){
      fixtureBox(gable,"timber",w*f,h,.074,sx,sy,.030,c);
    }
    fixtureBox(gable,"timber",w*.49,79.56,.101,1.28,.97,.071,0xa29883);
    for(const f of [-.33,-.10,.14,.35]){
      fixtureBox(gable,"paint",w*.49+f,79.54,.153,.15,.45,.020,0x373932);
    }
    beam("timber",gable.at(w*.425,79.07,.130),gable.at(w*.557,79.07,.13),.075,0x827769);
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
    const west=segment([-122.3,-73.0],[-127.9,-57.3],-1),m=west.len;
    const blank=west.len*.78;
    fixtureBox(west,"timber",blank,75.22,.067,2.72,2.18,.123,0x8c8073);
    for(let j=0;j<16;j++){
      const l=blank+(j-7.5)*.164;
      fixtureBox(west,"timber",l,75.20,.135,.153,2.14,.036,planks[(j+2)%5]);
    }
    const vent=m*.085;
    fixtureBox(west,"timber",vent,78.26,.055,1.35,1.02,.102,0x807364);
    fixtureBox(west,"paint",vent,78.31,.124,1.12,.82,.031,0x403b31);
    const e=west.at(m*.55,0,.10);
    const floor=ground(e[0],e[2]);
    door(west,.55,floor+.018,.88,1.77,0x775f4d);
    break;
  }
  case 170: {
    const { edges } = _site;
    const { window, door } = _h;
    const wall=edges[1],w=wall.len;
    const exposed=[.18,.75];
    for(const [i,f] of exposed.entries()){
      const [x,,z]=wall.at(w*f,0,.11);
      const y=ground(x,z);
      if(i===0)window(wall,f,y+1.09,.53,.58,0x817461);
      else door(wall,f,y+.035,.73,1.72,0x89765c);
    }
    box("plaster",-108.25,71.05,-23.75,.46,1.67,.42,0,0xa09c92);
    box("zinc",-108.25,71.92,-23.75,.56,.09,.52,0,0x737c78);
    const ax=-108.38,az=-23.63;
    beam("iron",[ax,71.77,az],[ax,73.48,az],.023,0x88918c,true);
    for(const [y,l] of [[72.70,.55],[72.99,.90],[73.27,1.11]]){
      beam("iron",[ax-l*.50,y,az],[ax+l*.50,y,az],.016,0x868e8a,true);
      for(const f of [-.34,0,.34]){
        beam("iron",[ax+l*f,y,az-.15],[ax+l*f,y,az+.15],.012,0x8d948a,true);
      }
    }
    const e=segment([-106.02,-24.86],[-104.32,-25.06],1);
    const length=e.len;
    const cuts=[0xb68c61,0xc4a173,0xa98460,0xc9a577];
    for(let r=0;r<8;r++)for(let j=0;j<12;j++){
      const u=length*(j+.5)/12;
      const [x,,z]=e.at(u,0,.04),y=ground(x,z)+.07+r*.109;
      const d=-.11+noise(j*.65+r*.42)*.08;
      beam("timber",e.at(u,y,d-.30),e.at(u+.025*noise(j*.63),y+.014,d),.104,cuts[(r+j)%4],true);
    }
    // Yard on the road side (three panoramas of Oct. 2024, corners found by crossing their sight lines):
    // the tiled shelter, the log store under stone-weighted sheets, the logs along the white wall.
    const {batches}=_ctx;
    const ridge=[[-101.98,67.95,-27.75],[-103.18,67.78,-23.65]];
    const east=[[-99.75,66.86,-27.05],[-100.95,66.69,-23.0]],west=[[-104.2,66.74,-28.4],[-105.4,66.56,-24.3]];
    tiledSlope(ridge[0],ridge[1],east[1],east[0],0x99958a,{seed:171});
    tiledSlope(ridge[1],ridge[0],west[0],west[1],0x99958a,{seed:172});
    const under=p=>[p[0],p[1]-.05,p[2]];
    for(const side of [east,west]){
      const [p,q,r,s]=[ridge[0],ridge[1],side[1],side[0]].map(under);
      _h.sheet("timber",p,q,r,s,0x9a7450,"bottom");
      beam("zinc",[side[0][0],side[0][1]-.05,side[0][2]],[side[1][0],side[1][1]-.05,side[1][2]],.11,0x5e625f,true);
      for(const k of [0,1])beam("timber",under(ridge[k]),under(side[k]),.12,0x94714f);
    }
    beam("timber",[ridge[0][0],ridge[0][1]-.14,ridge[0][2]],[ridge[1][0],ridge[1][1]-.14,ridge[1][2]],.16,0x8a6848);
    for(let k=0;k<13;k++){
      const p=ridge[0].map((v,j)=>mix(v,ridge[1][j],(k+.5)/13));
      beam("stone",[p[0]+.05,p[1]+.045,p[2]-.17],[p[0]-.05,p[1]+.035,p[2]+.17],.17,k%3?0x928e84:0xa39f94,true);
    }
    // Walls set back under the roof: larch boards, boarded gables up to the slopes.
    const hut=[[-100.2,-26.8],[-101.25,-23.45],[-104.9,-24.5],[-103.8,-28.0]];
    const roofAt=(x,z)=>{
      const t=(z+27.75)/4.1,cx=mix(-101.98,-103.18,t);
      return mix(67.95,67.78,t)-.10-Math.abs(x-cx)*(x>cx?.50:.56);
    };
    for(let j=0;j<4;j++){
      const wallE=segment(hut[j],hut[(j+1)%4],Math.sign(signedArea(hut))),n=8;
      for(let i=0;i<n;i++){
        const a=wallE.len*i/n,b=wallE.len*(i+1)/n,p=wallE.at(a,0),q=wallE.at(b,0);
        const lo=v=>Math.min(ground(v[0],v[2])-.15,65.2);
        facadePanel(wallE,"timber",a,b,lo(p),lo(q),roofAt(p[0],p[2]),roofAt(q[0],q[2]),color(j===0?0xb98360:0xb08a62));
      }
    }
    // Log store: sheets held by stones, split logs under them.
    const store=[[-98.4,65.86,-22.3],[-97.55,66.42,-25.75],[-99.8,66.62,-26.95],[-101.1,66.02,-22.95]];
    const plane=(x,z)=>65.86-.165*(z+22.3)+.02*(x+98.4);
    const sheets=store.map(([x,,z])=>[x,z]);
    polygonSurface(sheets,batches.zinc,color(0xa8b0b2),plane);
    polygonSurface(sheets,batches.zinc,color(0x7c8486),(x,z)=>plane(x,z)-.03,true);
    for(const [k,l] of [[0,1],[3,0]]){
      const front=segment(sheets[k],sheets[l],Math.sign(signedArea(sheets)));
      const footAt=u=>{const [x,,z]=front.at(u,0,-.1);return ground(x,z);};
      logWall(front,.12,front.len-.12,footAt,u=>{const [x,,z]=front.at(u,0,-.14);return plane(x,z)-.06;},-.14,170+k);
      for(const f of [.03,.5,.97])beam("timber",front.at(front.len*f,footAt(front.len*f)-.1,-.06),front.at(front.len*f,plane(...sheets[k])-.02,-.06),.10,0x9c7d5c);
    }
    for(const [x,z,r,shade] of [[-98.9,-23.3,.21,0xb7b3a8],[-99.5,-24.0,.24,0xa39d90],[-98.3,-24.4,.27,0xcac7bd],[-99.0,-25.1,.25,0x8f8f88],[-100.1,-24.4,.19,0xa5a196],
      [-97.9,-25.7,.22,0x9a968b],[-99.4,-26.1,.26,0x93958f],[-98.4,-26.4,.24,0xaaa599],[-99.3,-26.75,.2,0x8d8c84]])
      rock(x,plane(x,z)+r*.42,z,r,r*.55,r*.78,x*3,shade);
    // Dry-stone wall between the lane and the yard, boulders left on top.
    const yard=[[-97.0,-26.2],[-98.4,-27.5],[-100.6,-28.6],[-104.0,-29.6]];
    rubbleWall(yard,{topAt:(x)=>mix(66.55,66.2,(x+96.7)/-6.9),width:.6,shade:0xa7a194,seed:17});
    rock(-98.3,66.85,-27.35,.42,.36,.34,.4,0x9da39b);rock(-97.1,66.72,-26.3,.36,.24,.3,1.2,0xb2ac9e);
    // Logs against the white wall under a strip of roofing.
    const white=segment([-109.0,-17.7],[-106.4,-22.4],Math.sign(signedArea(_site.ring)));
    const logs=[white.len*.42,white.len*.98],yardAt=u=>{const [x,,z]=white.at(u,0,.5);return ground(x,z);};
    logWall(white,...logs,yardAt,()=>yardAt(white.len*.7)+1.35,.48,1702);
    _h.sheet("zinc",white.at(logs[0]-.1,yardAt(white.len*.7)+1.50,.03),white.at(logs[1]+.1,yardAt(white.len*.7)+1.50,.03),
      white.at(logs[1]+.1,yardAt(white.len*.7)+1.40,.58),white.at(logs[0]-.1,yardAt(white.len*.7)+1.40,.58),0x9aa1a1,"double");

    break;
  }
  case 142: {
    const { edges } = _site;
    const { batches } = _ctx;
    const entrance=edges[1],w=entrance.len;
    const timber=0x8c7962;
    const outer=u=>{
      const [x,,z]=entrance.at(u,0,.09);
      return ground(x,z);
    };
    const h=u=>mix(81.10,81.02,u/w);
    const sides=[w*.076,w*.933];
    for(const [i,u] of sides.entries()){
      const y=outer(u);
      if(i===0){
        fixtureBox(entrance,"stone",u,(y+h(u))*.5-.10,.035,.42,h(u)-y-.15,.40,0xb6ad9e);
      }else{
        fixtureBox(entrance,"stone",u,y+.32,.035,.42,.74,.40,0xb6ae9e);
        beam("timber",entrance.at(u,y+.61,.042),entrance.at(u,h(u)-.106,.042),.215,timber);
      }
      beam("timber",entrance.at(u,y+1.91,.065),entrance.at(u+(i===0?.68:-.68),y+2.55,.061),.132,timber);
    }
    const [a,b]=sides;
    beam("timber",entrance.at(a,h(a)-.25,.182),entrance.at(b,h(b)-.25,.182),.171,0x776753);
    beam("zinc",entrance.at(.03,80.99,.24),entrance.at(w-.02,80.90,.24),.077,0xa3a9a4,true);
    const pave=[[-113.93,-86.77],[-115.12,-81.45],[-113.45,-81.02],[-112.33,-85.75],[-112.61,-86.30]];
    groundPolygon(pave,batches.gravelGround,color(0xb9b1a0),.036,.34);
    const threshold=outer(w*.48)-.027;
    const interior=[[a,.01],[b,.01],[b,-3.18],[a,-3.18]].map(([u,d])=>{
      const [x,,z]=entrance.at(u,0,d);
      return [x,z];
    });
    const floor=(x,z)=>Math.max(ground(x,z)+.018,threshold);
    polygonSurface(interior,batches.gravelGround,color(0xa49b89),floor);
    const loft=80.34;
    fixtureBox(entrance,"timber",(a+b)*.5,loft-.04,-1.0,b-a,.08,2.15,0x8b765c);
    beam("timber",entrance.at(a,loft-.10,.13),entrance.at(b,loft-.10,.13),.174,0x936e4c);
    for(let i=1;i<9;i++){
      const u=mix(a,b,i/9);
      beam("timber",entrance.at(u,loft-.092,.10),entrance.at(u,loft-.092,-2.14),.103,0x97765b);
    }
    const back=-3.24;
    facadePanel(entrance,"stone",a,b,outer(a)-.36,outer(b)-.36,81.01,81.01,color(0xa19a87),back);
    const palettes=[0xcc9d6a,0xb98b5e,0xa9835d,0xd1ac7a,0x92755b];
    for(const [start,width,depth,rows] of [[w*.12,1.34,-1.49,12],[w*.65,1.17,-.19,15],[w*.23,2.63,-2.42,10]]){
      const [x,,z]=entrance.at(start+width*.5,0,depth-.3);
      const y=floor(x,z),count=Math.floor(width/.107);
      fixtureBox(entrance,"timber",start+width*.5,y+rows*.064,depth-.28,width*.93,rows*.128,.31,0x917259);
      for(let row=0;row<rows;row++)for(let k=0;k<count;k++){
        const seed=row*31+k*13+depth*7;
        const u=start+(k+.43+noise(seed*.27)*.18)*width/count;
        const h=y+.07+row*.128+(noise(seed*.14)-.5)*.049;
        const radius=.066+noise(seed*.40)*.051,tilt=(noise(seed*.18)-.5)*.076;
        const end=depth+noise(seed*.063)*.27;
        beam("timber",entrance.at(u,h,end-.37-noise(seed*.25)*.22),
          entrance.at(u+tilt,h+tilt*.40,end),radius,palettes[(row+k)%palettes.length],true);
      }
    }
    break;
  }
  case 52: {
    const { ring, edges } = _site;
    const gableL=edges[3],gableR=edges[4];
    const north=segment(gableL.a,gableR.b,Math.sign(signedArea(ring)));
    // Two rows of silver-grey planks streaked with black, a sill beam between them, a sliding door on rails
    // (52:0, 53:0, Oct. 2024).
    const foot=u=>{const [x,,z]=north.at(u,0,.18);return ground(x,z)+.05;},split=67.3;
    const rise=u=>u<gableL.len?mix(69.57,70.72,u/gableL.len):mix(70.72,70.27,(u-gableL.len)/gableR.len);
    boardWall(north,.02,north.len-.02,foot,()=>split-.08,0x8d9091,{width:.21,seed:3,spread:.6});
    boardWall(north,.02,north.len-.02,()=>split+.02,u=>rise(u)-.1,0x9a9d9e,{width:.17,seed:11,spread:.6});
    fixtureBox(north,"timber",north.len*.5,split,.09,north.len,.17,.13,0x6a665d);
    fixtureBox(north,"timber",north.len*.56,split-.16,.12,north.len*.8,.06,.08,0x57534b);
    boardWall(north,north.len*.52,north.len*.8,()=>66.55,()=>67.02,0xa8a59c,{width:.24,seed:5,depth:.08,spread:.3});
    for(const h of [.3,1.1])fixtureBox(north,"timber",north.len*.3,foot(north.len*.3)+h,.085,north.len*.42,.11,.04,0x7f7b72);
    const wing=edges[6];
    for(let j=0;j<8;j++){
      const p=wing.at(wing.len*.52,0,.10),low=ground(p[0],p[2]);
      fixtureBox(wing,"timber",wing.len*.52,low+.21+j*.181,.047,wing.len*.65,.162,.063,
        [0x9a9082,0x857a6c,0xa89f92][j%3]);
    }
    const wingTop=u=>mix(70.07,67.83,u/wing.len)-.1,wingFoot=u=>{const [x,,z]=wing.at(u,0,.15);return ground(x,z)+1.6;};
    boardWall(wing,.02,wing.len-.02,wingFoot,wingTop,0x8f8171,{width:.19,seed:8,spread:.5});
    const south=edges[0],u=south.len*.54;
    fixtureBox(south,"timber",u,66.10,.05,1.59,2.35,.096,0x736756);
    const lower=south.at(u,0,.18);
    fixtureBox(south,"stone",u,ground(lower[0],lower[2])+.025,.19,1.76,.16,.43,0x9d9586);
    break;
  }
  case 53: {
    const { edges } = _site;
    const wall=edges[1],w=wall.len;
    for(const [f,width] of [[.23,.79],[.72,1.11]]){
      const u=w*f,p=wall.at(u,0,.18),low=ground(p[0],p[2])+.16,h=1.91;
      fixtureBox(wall,"timber",u,low+h*.5,.058,width+.10,h,.12,0x625c50);
      const n=Math.ceil(width/.15);
      for(let j=0;j<n;j++){
        fixtureBox(wall,"timber",u+width*((j+.5)/n-.5),low+h*.5,.134,width/n-.009,h-.032,.06,
          [0x847e70,0x928879,0x7d7464][j%3]);
      }
      fixtureBox(wall,"iron",u+width*.28,low+.83,.171,.068,.085,.047,0x55564c);
      fixtureBox(wall,"stone",u,low-.042,.16,width+.15,.112,.48,0x958e80);
    }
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
  case 172: {
    const { ring, edges } = _site;
    const { window, sheet } = _h;
    {
      // mC3C30 / 9FEW7C (2024): weathered double plank barn door with iron straps under a segmental
      // arch in the grey render of the west wall (columns projected: right jamb at u = 9.7 m).
      const W=segment([94.0,-34.7],[101.0,-47.9],Math.sign(signedArea(ring))),u=10.75;
      const [x,,z]=W.at(u,0,.3),b=ground(x,z)+.04,dw=1.95,dh=2.35;
      fixtureBox(W,"timber",u,b+dh/2,.04,dw,dh,.08,0x9298a0);
      // 172:0, 172:1 (Oct. 2024): blue-grey planks, silvered and streaked; battens on the left leaf, strap hinges.
      boardWall(W,u-dw/2,u+dw/2,()=>b,()=>b+dh,0x7a8ca6,{width:.21,depth:.09,seed:5,spread:.42,back:0x24262a});
      fixtureBox(W,"timber",u-.02,b+dh/2,.125,.16,dh,.03,0x8596ae);
      const left=W.at(1,0)[2]<W.at(0,0)[2]?1:-1;
      for(const [h,t] of [[.75,.17],[1.62,.12]])fixtureBox(W,"timber",u+left*.52,b+h,.135,.92,t,.04,h<1?0xa2a797:0x8d8f90);
      for(const h of [.3,1.2,2.05])fixtureBox(W,"iron",u+left*.66,b+h,.125,.6,.045,.02,0x3d2c24);
      for(const h of [.3,2.0])fixtureBox(W,"iron",u-left*.66,b+h,.125,.6,.045,.02,0x4a4d52);
      for(let k=0;k<12;k++){
        const t0=Math.PI*(.12+.76*k/12),t1=Math.PI*(.12+.76*(k+1)/12);
        beam("plaster",W.at(u+Math.cos(t0)*1.12,b+dh-.32+Math.sin(t0)*.42,.04),W.at(u+Math.cos(t1)*1.12,b+dh-.32+Math.sin(t1)*.42,.04),.07,0x8f8c84);
      }
      // umPUcE: plank-shuttered window painted green, north of the door.
      windowFrame(W,4.6,72.0,.62,1.0,color(0x7a4c33),false);
      for(const s of [-1,1]){
        fixtureBox(W,"timber",4.6+s*.5,72.0,.08,.36,1.08,.05,0x4f8a72);
        for(const h of [-.3,.3])fixtureBox(W,"timber",4.6+s*.5,72.0+h,.11,.3,.05,.02,0x3e6f5c);
      }
      fixtureBox(W,"stone",u,b-.02,.25,dw+.3,.08,.5,0xa8a59c);
    }
    const gable=segment(edges[0].a,edges[1].b,Math.sign(signedArea(ring)));
    const ridge=gable.len*.477;
    const eaves=(u)=>u<ridge?mix(76.35,79.27,u/ridge):mix(79.27,75.63,(u-ridge)/(gable.len-ridge));
    for(let i=0;i<38;i++){
      const a=gable.len*i/38,b=gable.len*(i+1)/38,y=74.16+.24*noise(i*2.07);
      facadePanel(gable,"timber",a+.014,b-.016,y,y+.05,eaves(a)-.15,eaves(b)-.15,
        color([0x929080,0x817f72,0x888679,0x77756a][i%4]),.023);
    }
    const wingStart=gable.len*.58,wingEnd=gable.len*.98;
    const faceY=74.82,frontY=73.14,d=3.57,gray=0x89867b;
    const roofBox=[gable.at(wingStart-.28,faceY,-.065),gable.at(wingEnd+.28,faceY,-.065),
      gable.at(wingEnd+.28,frontY,d+.22),gable.at(wingStart-.28,frontY,d+.22)];
    sheet("slate",...roofBox,0x8d8071,"double");
    const upper=[gable.at(wingStart,0,0),gable.at(wingEnd,0,0),gable.at(wingEnd,0,d),gable.at(wingStart,0,d)];
    for(const [a,b,y,Y] of [[0,3,faceY,frontY],[3,2,frontY,frontY],[2,1,frontY,faceY]]){
      const q=upper[a],r=upper[b],e=segment([q[0],q[2]],[r[0],r[2]],1);
      const lowA=ground(q[0],q[2])-.13,lowB=ground(r[0],r[2])-.13;
      facadePanel(e,"stone",0,e.len,lowA,lowB,lowA+.34,lowB+.34,color(0x9e9987));
      facadePanel(e,"timber",0,e.len,lowA+.34,lowB+.34,y,Y,color(gray));
      for(let i=1;i<5;i++)if(a===3)facadePanel(e,"timber",.08,e.len-.06,lowA+.35+i*.18,lowB+.35+i*.18,
        lowA+.49+i*.18,lowB+.49+i*.18,color(0x99978a),.029,true);
      beam("timber",e.at(0,y-.055,.124),e.at(e.len,Y-.055,.124),.119,0x7f796a);
    }
    const lean=[gable.len*.16,gable.len*.54];
    const pileGround=gable.at(lean[0],0,.92);
    const footing=ground(pileGround[0],pileGround[2]);
    sheet("zinc",gable.at(lean[0],footing+1.51,.025),gable.at(lean[1],footing+1.51,.025),
      gable.at(lean[1],footing+1.18,1.54),gable.at(lean[0],footing+1.18,1.54),0x706c62,"double");
    for(const u of lean)beam("timber",gable.at(u,footing-.16,1.45),gable.at(u,footing+1.19,1.45),.097,0x7b7364);
    const f=edges[6], green=0x668577, trim=0x6d8270;
    for(const [p,y,w] of [[.42,70.47,2.02],[.61,73.22,1.25]]){
      const u=f.len*p,d=.82;
      fixtureBox(f,"plaster",u,y-.080,d*.48,w,.170,d,0xc9baa6);
      for(const k of [-1,1]){
        fixtureBox(f,"iron",u+k*(w*.5-.045),y+.42,d-.043,.068,.89,.078,green);
        fixtureBox(f,"iron",u+k*(w*.5-.045),y+.84,d*.54,.052,.043,d*.92,green);
      }
      for(const h of [.12,.85])fixtureBox(f,"iron",u,y+h,d-.045,w,.058,.044,green);
      for(let j=0,n=Math.ceil(w/.28);j<n;j++){
        const a=u+w*(j/n-.5),b=u+w*((j+1)/n-.5);
        beam("iron",f.at(a,y+.14,d-.046),f.at(b,y+.82,d-.046),.031,green);
        beam("iron",f.at(b,y+.14,d-.046),f.at(a,y+.82,d-.046),.028,green);
      }
      openGlazing(f,u,y+.86,.69,1.43,trim,true);
    }
    window(f,.19,71.56,.62,.90,trim,true);
    window(edges[5],.41,70.37,.66,.88,trim,true);
    fixtureBox(edges[7],"iron",edges[7].len*.16,70.04,.044,.32,.44,.116,0x79918a);
    break;
  }
  case 175: {
    const { ring, edges } = _site;
    const { door, rail } = _h;
    const f=edges[1],w=f.len,left=w*.04,right=w*.98;
    const deck=68.61,bottom=65.48,head=71.35,depth=1.18,oak=0xa47a57;
    const pale=color(0xdad0bc),soffit=0xbfb6a4;
    facadePanel(f,"plaster",left,right,bottom,bottom,head,head,pale,-depth);
    const [x,,z]=f.at(w*.85,0,.29),base=ground(x,z)+.10;
    for(const u of [left,right]){
      fixtureBox(f,"plaster",u,(base+head)*.5,-depth*.5,.28,head-base,depth,pale);
    }
    fixtureBox(f,"plaster",(left+right)*.5,deck-.090,-depth*.5+.018,right-left,.184,depth+.049,soffit);
    fixtureBox(f,"timber",(left+right)*.5,head+.15,-depth*.46,right-left,.32,depth,0x795c47);
    rail(f,left+.23,right-.21,deck,.018,oak);
    const inner=segment([f.at(0,0,-depth)[0],f.at(0,0,-depth)[2]],[f.at(w,0,-depth)[0],f.at(w,0,-depth)[2]],Math.sign(signedArea(ring)));
    door(inner,.75,deck,.72,1.76,0x74533d);
    door(inner,.21,deck,.84,1.89,0x6e4b34);
    for(const [p,y] of [[.46,69.77],[.53,69.77],[.47,67.69],[.55,67.69]]){
      fixtureBox(inner,"plaster",w*p,y,.012,.275,.71,.096,0xbab1a2);
      fixtureBox(inner,"glass",w*p,y,.073,.216,.60,.034,0x535855);
    }
    door(inner,.79,base-.04,.62,1.92,0x6e533d);
    const u=w*.20,low=base-.09,top=68.37;
    fixtureBox(inner,"timber",u,(low+top)*.5,.057,2.13,top-low,.106,0x775947);
    for(let i=1;i<8;i++)fixtureBox(inner,"timber",u,mix(low,top,i/8),.129,2.10,.023,.034,0x604a3a);
    // End wall of bare concrete blocks, between the rendered pier and the old rubble of 22.
    const edge=edges[0],[ex,,ez]=edge.at(edge.len*.5,0,.1);
    facadePanel(edge,"block",0,edge.len,ground(ex,ez)-.5,ground(ex,ez)-.5,72.30,71.66,color(0xa9a59c),.03);
    const curb=segment([72.37,-32.40],[75.16,-29.85],-1);
    const curbBack=segment([75.16,-29.85],[72.37,-32.40],-1);
    for(let j=0;j<7;j++){
      const a=curb.len*j/7,b=curb.len*(j+1)/7;
      const y=u=>{const [x,,z]=curb.at(u,0,-.09);return ground(x,z);};
      facadePanel(curb,"aged",a,b,y(a)-.07,y(b)-.07,y(a)+.53,y(b)+.53,color(0xa8a498),.04);
      facadePanel(curbBack,"aged",curb.len-b,curb.len-a,y(b)-.95,y(a)-.95,y(b)+.53,y(a)+.53,color(0xa8a498),.04);
      beam("stone",curb.at(a,y(a)+.51),curb.at(b,y(b)+.51),.13,0xa7a194);
    }
    const [mx,,mz]=curb.at(.61,0);
    box("paint",mx,ground(mx,mz)+.68,mz,.31,.26,.24,curb.yaw,0x496750);
    break;
  }
  case 22: {
    const { edges } = _site;
    const { window, door, sheet } = _h;
    const e=edges[4],w=e.len,y=66.37,u=w*.53;
    openGlazing(e,u,y+.94,.72,1.83,0xa47654,true);
    for(const d of [-1,1])fixtureBox(e,"timber",u+d*.56,y+.94,.065,.38,1.83,.06,0xa4553c);
    fittedBalcony(e,u,y,2.65,1.18,0x8f755c);
    const [x,,z]=e.at(w*.87,0,.047),groundY=ground(x,z);
    beam("zinc",e.at(w*.87,71.44,.11),e.at(w*.87,groundY+.18,.11),.060,0x8f958a,true);
    const downhill=edges[3],base=65.77,stair=downhill.len*.24,span=2.86,stairDepth=.68;
    const tail=downhill.at(stair+span,0,stairDepth);
    const lower=ground(tail[0],tail[2])+.07;
    if(base-lower>.18){
      const n=Math.ceil((base-lower)/.17);
      for(let j=0;j<n;j++){
        const f=(j+.5)/n;
        fixtureBox(downhill,"timber",stair+span*f,mix(base,lower,f),stairDepth,span/n+.03,.098,.79,0xa08c75);
      }
      for(const d of [stairDepth-.32,stairDepth+.32]){
        const a=downhill.at(stair,base-.08,d),b=downhill.at(stair+span,lower-.071,d);
        beam("timber",a,b,.094,0x82735f);
        beam("timber",[a[0],a[1]+.84,a[2]],[b[0],b[1]+.84,b[2]],.078,0x917d67);
        for(const f of [0,.5,1]){
          const p=a.map((v,i)=>mix(v,b[i],f));
          beam("timber",p,[p[0],p[1]+.83,p[2]],.061,0x8c7863);
        }
      }
    }
    fittedBalcony(downhill,downhill.len*.21,70.88,downhill.len*.30,.96,0xa6815d);
    window(downhill,.19,71.88,.71,.86,0x89654c,true);
    door(downhill,.24,base,.74,1.94,0x916d4f);
    door(downhill,.67,64.06,.72,1.64,0x876447);
    // Road wall: grey lime render worn to a ragged band over ochre rubble, silver boards in the gable.
    const face=segment([70.1,-33.4],[56.9,-39.9],Math.sign(signedArea(_site.ring)));
    const footAt=u=>{const [x,,z]=face.at(u,0,.1);return ground(x,z);};
    const band=u=>[footAt(u)+.72+.13*Math.sin(u*1.9)+.09*Math.sin(u*5.3+1)+.05*Math.sin(u*11),
      70.45+.012*u+.16*Math.sin(u*1.1+2)+.09*Math.sin(u*4.1)+.06*Math.sin(u*9.7)];
    const parts=56,joint=3.1;
    for(let j=0;j<parts;j++){
      const a=face.len*j/parts,b=face.len*(j+1)/parts,A=band(a),B=band(b);
      facadePanel(face,"aged",a,b,A[0],B[0],A[1],B[1],color(a<joint?0xa7a49d:0xb8b2a8),.018);
    }
    // Return of the wall beside the blocks of 175.
    const jog=edges[6];
    facadePanel(jog,"stone",jog.len-1.2,jog.len,footAt(0)-.3,footAt(0)-.3,72.2,72.2,color(0x9b9282),.012);
    // Trace of a walled-up arched door.
    facadePanel(face,"aged",3.3,5.0,footAt(4.1)+.9,footAt(4.1)+.9,69.35,69.35,color(0xc0b8aa),.024);
    fixtureBox(face,"stone",6.4,footAt(6.4)+1.62,.05,.86,.24,.12,0xb3aea2);
    fixtureBox(face,"timber",6.4,footAt(6.4)+1.0,.05,.60,1.02,.07,0x9a5a48);
    const silver=0xa6a29a;
    boardWall(face,3.7,5.9,()=>70.95,()=>72.25,silver,{width:.2,depth:.05,seed:3});
    boardWall(face,.25,9.6,()=>72.12,u=>72.02+.306*u,silver,{width:.21,depth:.06,seed:5});
    boardWall(face,9.7,14.6,()=>72.94,u=>75.0-.31*(u-9.7),silver,{width:.21,depth:.06,seed:1});
    // North-west gable: two standing-seam canopies on brackets, render above, boarded bay standing out.
    const back=edges[9],s=back.len,oak=0x86523a;
    const lowAt=u=>{const [x,,z]=back.at(u,0,.1);return ground(x,z);};
    const topAt=u=>mix(73.36,72.86,u/s);
    facadePanel(back,"aged",0,4.75,70.75,70.75,topAt(0),topAt(4.75),color(0xb29a7c),.03);
    facadePanel(back,"aged",4.75,s,69.6,69.6,72.0,72.0,color(0xbdaa8c),.03);
    fixtureBox(back,"timber",6.5,71.35,.04,.17,.46,.05,0x3a332b);
    boardWall(back,4.95,s,()=>71.82,u=>topAt(u)-.20,0x7f776c,{width:.19,depth:.34,seed:2});
    fixtureBox(back,"timber",4.86,72.26,.18,.24,1.3,.36,0x6f5a47);
    fixtureBox(back,"timber",(4.95+s)*.5,71.8,.2,s-4.95,.16,.34,0x655545);
    for(const [from,to,y,depth,props] of [[-.05,5.05,70.95,1.45,[.75,3.95]],[4.95,8.95,69.72,1.15,[5.3,7.9]]]){
      const fall=depth*.36;
      sheet("zinc",back.at(from,y,.03),back.at(to,y,.03),back.at(to,y-fall,depth),back.at(from,y-fall,depth),0x5f6567,"double");
      fixtureBox(back,"timber",(from+to)*.5,y-fall-.10,depth-.06,to-from-.06,.17,.05,oak);
      beam("zinc",back.at(from,y-fall-.03,depth+.05),back.at(to,y-fall-.03,depth+.05),.055,0xb9bdbd,true);
      for(let u=from+.25;u<to;u+=.8)beam("timber",back.at(u,y-.10,.04),back.at(u,y-fall-.09,depth-.08),.09,oak);
      for(const u of props){
        fixtureBox(back,"timber",u,y-fall-.62,.09,.17,1.35,.17,oak);
        fixtureBox(back,"timber",u,y-fall-.20,depth*.47,.16,.17,depth*.9,oak);
        beam("timber",back.at(u,y-fall-1.12,.14),back.at(u,y-fall-.28,depth*.78),.15,oak);
      }
    }
    const pipe=5.12;
    beam("zinc",back.at(pipe,69.25,.09),back.at(pipe,lowAt(pipe),.09),.045,0xa9adab,true);
    fixtureBox(back,"paint",.62,68.55,.17,.74,.55,.30,0xd9d7cf);
    fixtureBox(back,"aged",2.95,lowAt(2.95)+.62,.03,1.1,1.55,.08,0xb7b1a4);
    fixtureBox(back,"timber",2.95,lowAt(2.95)+.5,.08,.66,1.15,.06,0x7c6853);
    // Lean-to of old boards at the downhill end.
    for(const [i,top] of [[0,[72.7,72.2]],[1,[72.2,72.2]]]){
      const side=edges[i],foot=u=>{const [x,,z]=side.at(u,0,.1);return ground(x,z)-.15;};
      boardWall(side,0,side.len,foot,u=>mix(top[0],top[1],u/side.len),0x776e62,{width:.2,depth:.04,seed:i*4});
    }
    // Four stacks, placed on the PCRS orthophoto.
    for(const [x,z,roof,h,w,shade] of [[60.7,-36.9,75.29,1.15,.42,0xb29a86],[56.6,-33.7,74.48,1.0,.42,0xa89c8e],
      [60.9,-28.3,73.90,1.25,.78,0xd2c9b9],[65.4,-29.3,72.82,1.35,.50,0xc4bbab]]){
      box("plaster",x,roof+(h-.3)*.5,z,w,h+.3,w*.8,.52,shade);
      box("zinc",x,roof+.05,z,w+.16,.12,w*.8+.16,.52,0x8b8f90);
      if(w>.6)box("stone",x,roof+h+.09,z,w+.18,.08,w*.8+.18,.52,0xa8a196);
      else chimneyHead(x,roof+h+.32,z,w,.52,shade);
    }
    break;
  }
  case 73: {
    const { ring, edges } = _site;
    const { batches } = _ctx;
    const { door } = _h;
    const east=edges[0],west=edges[3],deckY=74.93;
    // cxYDtN / 2NwsE4 (2024): the walking-level storey is clad in the same fresh larch as the upper one.
    const wood=0x9b704e,gray=0x8b8576,plaster=color(0xc89e80);
    const low=.66,high=east.len-.18,back=-1.12;
    const [px,,pz]=east.at(east.len*.71,0,.17);
    const floor=ground(px,pz)+.045;
    facadePanel(east,"timber",low,high,floor-.26,floor-.26,deckY,deckY,plaster,back);
    const upperEnd=east.len*.765;
    facadePanel(east,"timber",low,upperEnd,deckY,deckY,77.84,77.74,color(0xcca486),back);
    facadePanel(east,"timber",east.len*.70,high,floor+.04,floor+.04,deckY,deckY,color(0xa48468),back+.018);
    const closed=east.at(upperEnd,0,back),returned=east.at(upperEnd,0,-3.27);
    const part=segment([closed[0],closed[2]],[returned[0],returned[2]],1);
    facadePanel(part,"timber",0,part.len,deckY,deckY,77.73,78.65,color(0x967554));
    beam("timber",east.at(upperEnd,deckY,back+.04),east.at(upperEnd,77.66,back+.04),.145,wood);
    const p=east.at(0,0,back),q=east.at(east.len,0,back),inner=segment([p[0],p[2]],[q[0],q[2]],Math.sign(signedArea(ring)));
    door(inner,.27,floor,1.19,2.15,0x8c674b);
    openGlazing(inner,inner.len*.49,floor+1.26,.73,1.41,wood,true);
    door(inner,.74,floor,1.68,2.29,0x876147);
    openGlazing(inner,inner.len*.43,deckY+.99,1.72,1.61,0x93664a,true);
    const north=edges[1],nw=north.len;
    for(let i=0;i<12;i++){
      const a=nw*i/12,b=nw*(i+1)/12;
      const [x,,z]=north.at(a,0),[X,,Z]=north.at(b,0);
      facadePanel(north,"plaster",a,b,ground(x,z)-.16,ground(X,Z)-.16,deckY,deckY,plaster);
    }
    const opening=nw*.285,roofNorth=u=>mix(77.65,81.10,u/nw);
    facadePanel(north,"timber",opening,nw,deckY,deckY,roofNorth(opening),roofNorth(nw),color(0xa88769));
    beam("timber",north.at(.28,deckY+.025,.04),north.at(.28,roofNorth(.28)-.10,.04),.158,wood);
    beam("timber",north.at(.28,roofNorth(.28)-.72,.071),north.at(.98,roofNorth(.98)-.17,.071),.119,wood);
    const front=[east.at(.22,0,-1.18),east.at(high,0,-1.18),east.at(high,0,1.08),east.at(-.34,0,1.08)];
    const south=segment([87.3,-58.8],[72.1,-63.0],1),returnWest=west.len*.73;
    const along=[south.at(-.19,0,1.08),south.at(south.len+.13,0,1.08),
      south.at(south.len+.13,0,-.55),south.at(-.19,0,-.55)];
    const wrap=[west.at(returnWest,0,-.09),west.at(west.len+.35,0,-.09),
      west.at(west.len+.35,0,1.05),west.at(returnWest,0,1.05)];
    for(const poly of [front,along,wrap]){
      const outline=poly.map(([x,,z])=>[x,z]);
      polygonSurface(outline,batches.timber,color(0x877663),()=>deckY);
      polygonSurface(outline,batches.timber,color(0x706150),()=>deckY-.09,true);
    }
    for(const [e,a,b,d] of [[east,-.30,high,1.05],[south,-.18,south.len+.11,1.05],[west,returnWest,west.len+.34,1.035]]){
      const n=Math.ceil((b-a)/.187);
      fixtureBox(e,"timber",(a+b)*.5,deckY-.105,d,(b-a),.235,.157,0x817059);
      for(let j=0;j<n;j++){
        const u=mix(a,b,(j+.5)/n),height=.86+.044*noise(j*.42);
        fixtureBox(e,"timber",u,deckY+height*.47,d,(b-a)/n-.010,height,.051,
          [0x8f8a7a,0x8c8273,0x9e907e,0x827866][j%4]);
      }
      beam("timber",e.at(a,deckY+.874,d),e.at(b,deckY+.874,d),.094,gray);
      for(const u of [a+.22,mix(a,b,.43),b-.11]){
        const [x,,z]=e.at(u,0,d-.07),y=ground(x,z)-.11;
        beam("timber",e.at(u,y,d-.07),e.at(u,deckY+.04,d-.07),.166,0x82715d);
      }
    }
    for(const f of [.70,.935]){
      const u=east.len*f;
      beam("timber",east.at(u,deckY+.08,.085),east.at(u,77.61,.085),.157,wood);
      beam("timber",east.at(u-.64,77.57,.11),east.at(u,76.90,.11),.137,wood);
    }
    for(const f of [.22,.59,.83])beam("timber",east.at(east.len*f,77.49,-.90),east.at(east.len*f,77.49,.42),.124,wood);
    windowFrame(south,south.len*.48,77.39,.56,.91,0xa77a55,false);
    windowFrame(south,south.len*.45,75.94,1.37,.92,0xa47755,false);
    windowFrame(west,west.len*.57,75.98,1.15,1.32,0xa17457,true);
    const peak=[81.10,81.214,-66.66];
    beam("zinc",peak,[peak[0],82.03,peak[2]],.105,0x979b96,true);
    beam("iron",[peak[0],82.02,peak[2]],[peak[0],82.09,peak[2]],.155,0x7e817a,true);
    const g=segment([63.02,-43.43],[68.40,-42.23],1);
    const rise=u=>{const [x,,z]=g.at(u,0,-.55);return ground(x,z)+.35;};
    const toe=u=>{const [x,,z]=g.at(u,0,.42);return ground(x,z)-.16;};
    ripRap(g,toe,rise,{shade:0xb7b8b4,seed:17000,largest:.4});
    break;
  }
  case 153: {
    const { ring } = _site;
    const { batches } = _ctx;
    const { sheet } = _h;
    const southeast=segment([18.9,-71.0],[26.1,-69.5],Math.sign(signedArea(ring)));
    const w=southeast.len,wood=0x9c714e,charcoal=0x7c725f;
    const gallery=w*.75,level=73.84,span=w*.43;
    const carved=piercedBaluster();
    fittedBalcony(southeast,gallery,level,span,1.12,0xb38e68,carved);
    carved.dispose();
    openGlazing(southeast,gallery,74.83,1.57,1.20,wood,true);
    windowFrame(southeast,w*.324,74.94,.75,.77,charcoal,true);
    windowFrame(southeast,w*.608,78.22,.48,.56,charcoal,true);
    fixtureBox(southeast,"timber",w*.40,73.21,.08,.76,.15,.11,0x917055);
    const canopyY=75.80;
    sheet("zinc",southeast.at(gallery-span*.53,canopyY+.12,.018),southeast.at(gallery+span*.53,canopyY+.12,.018),
      southeast.at(gallery+span*.53,canopyY,.85),southeast.at(gallery-span*.53,canopyY,.85),0x62665f,"double");
    for(const u of [gallery-span*.40,gallery+span*.40]){
      const [x,,z]=southeast.at(u,0,.99);
      beam("timber",southeast.at(u,ground(x,z)-.09,.99),southeast.at(u,level-.17,.99),.139,wood);
    }
    const annex=[[15.64,-71.01],[17.07,-76.83],[20.21,-76.17],[18.87,-70.03]];
    const annRoof=(x,z)=>77.68+.456*(x-18.87)+.077*(z+70.03);
    polygonSurface(annex,batches.zinc,color(0x797d78),annRoof);
    polygonSurface(annex,batches.zinc,color(0x797d78),(x,z)=>annRoof(x,z)-.049,true);
    const orientation=Math.sign(signedArea(annex));
    for(let j=0;j<annex.length;j++){
      const A=annex[j],B=annex[(j+1)%annex.length],e=segment(A,B,orientation);
      if(j===2)continue;
      const a=ground(...A)-.16,b=ground(...B)-.16;
      facadePanel(e,"plaster",0,e.len,a,b,73.32,73.32,color(0xcfc8b7));
      facadePanel(e,"timber",0,e.len,73.32,73.32,annRoof(...A)-.049,annRoof(...B)-.049,color(0xb88e68));
      beam("zinc",e.at(0,annRoof(...A)-.049,.087),e.at(e.len,annRoof(...B)-.049,.087),.109,0x8d8b80);
      if(j===3)windowFrame(e,e.len*.62,75.01,.73,.80,0xa87c55,true);
    }
    const E=[28.03,78.29,-77.00],F=[26.39,78.43,-69.05];
    const outer=p=>[p[0]+1.49,p[1]-.71,p[2]+.30];
    sheet("zinc",E,F,outer(F),outer(E),0x8e9392,"double");
    beam("zinc",outer(E),outer(F),.092,0x9e9d92,true);
    break;
  }
  case 174: {
    const { ring, edges } = _site;
    const { batches } = _ctx;
    const { sheet } = _h;
    const e=edges[3],w=e.len,u=w*.34;
    for(const offset of [-.30,.30]){
      fixtureBox(e,"timber",u+offset,69.79,.039,.55,.41,.08,0xa48d71);
      fixtureBox(e,"glass",u+offset,69.79,.088,.45,.31,.025,0x7b8077);
    }
    fixtureBox(e,"timber",u,69.54,.099,1.21,.074,.155,0x9e856b);
    const gate=segment([-3.8,-56.8],[-4.0,-60.9],Math.sign(signedArea(ring))),g=gate.len;
    const entrance=g*.49,[x,,z]=gate.at(entrance,0,.14),floor=ground(x,z)+.039,head=70.04;
    fixtureBox(gate,"plaster",entrance,(floor+head)*.5,.051,2.43,head-floor+.094,.099,0xc7b9a8);
    fixtureBox(gate,"timber",entrance,(floor+head)*.5,.123,2.22,head-floor,.073,0x936859);
    for(let i=0;i<18;i++)fixtureBox(gate,"timber",entrance+2.20*((i+.5)/18-.5),(floor+head)*.5,.168,
      .021,head-floor-.035,.022,0x7d5749);
    fixtureBox(gate,"iron",entrance+.87,floor+1.18,.183,.072,.107,.042,0x5b5044);
    const peak=[-3.642,71.439,-58.912];
    for(const q of [[-3.527,70.419,-56.549],[-3.753,70.45,-61.173]]){
      const far=[q[0]+.70,q[1]-.028,q[2]+.034],end=[peak[0]+.70,peak[1]-.023,peak[2]+.034];
      sheet("zinc",q,peak,end,far,0x9a9c9d,"double");
      beam("timber",far,end,.097,0x8d6c55);
      for(const f of [.21,.54,.80]){
        const a=q.map((v,j)=>mix(v,peak[j],f)),b=a.map((v,j)=>j===0?v+.69:j===1?v-.138:v);
        a[1]-=.117;beam("timber",a,b,.083,0x876248);
      }
    }
    const access=[[-3.62,-57.11],[-3.83,-60.51],[-1.0,-60.25],[-.91,-53.64],[-3.95,-54.35]];
    groundPolygon(access,batches.dirt,color(0xb2ac9f),.038,.44);
    const [mx,mz]=[-7.02,-55.21],gnd=ground(mx,mz);
    box("timber",mx,gnd+.26,mz,.056,.52,.061,0,0x86806b);
    box("paint",mx,gnd+.60,mz,.295,.32,.23,-.01,0x497448);
    break;
  }
  case 154: {
    const { edges } = _site;
    const { sheet } = _h;
    const e=edges[0],w=e.len,wood=0xa57a55;
    for(let j=0;j<12;j++){
      const a=w*.39*j/12,b=w*.39*(j+1)/12;
      const [x,,z]=e.at(a,0),[X,,Z]=e.at(b,0);
      facadePanel(e,"timber",a,b,ground(x,z)-.05,ground(X,Z)-.05,68.66,68.66,
        color(0x9f8e77).multiplyScalar(.92+noise(j*.57)*.17),.013);
    }
    for(const [f,width,height] of [[.245,2.61,2.20],[.57,.78,1.94]]){
      const u=w*f,[x,,z]=e.at(u,0,.21),base=ground(x,z)+.034;
      const h=Math.min(height,70.92-base);
      fixtureBox(e,"timber",u,base+h*.5,.056,width,h,.107,0xa2866e);
      const n=Math.ceil(width/.14);
      for(let j=0;j<n;j++)fixtureBox(e,"timber",u+width*((j+.5)/n-.5),base+h*.5,.122,width/n-.010,h,.038,
        [0xa39783,0x9e8a72,0xab9d88][j%3]);
      fixtureBox(e,"timber",u,base+h+.080,.107,width+.13,.116,.147,wood);
      if(width>2){
        for(const d of [-1,1])beam("timber",e.at(u+d*width*.47,base+.07,.154),e.at(u+d*width*.09,base+h-.16,.154),.073,0x756856);
      }
    }
    // 154:0, 154:1 (Oct. 2024): red-brown boards kept by the eaves, washed grey towards the ground, each plank
    // to its own height; planks stand over the strip of red render.
    for(let k=0;k<Math.floor(w/.2);k++){
      const u=.1+k*.2,f=u/w;
      if(f>.12&&f<.37||f>.535&&f<.61)continue;
      const [x,,z]=e.at(u,0,.1),low=f>.44?68.62:ground(x,z)+.02,high=69.05+.75*noise(k*1.7)+.3*noise(k*.31);
      fixtureBox(e,"timber",u,(low+high)/2,.026,.188,high-low,.02,[0xa69a89,0x948470,0xb0a596,0x877561][k*7%4]);
    }
    const hatch=w*.429;
    fixtureBox(e,"timber",hatch,68.86,.051,.58,.52,.08,0x9b8b76);
    fixtureBox(e,"timber",hatch,69.116,.118,.64,.066,.11,0x79715e);
    beam("timber",e.at(hatch-.229,68.999,.106),e.at(hatch+.22,68.676,.106),.061,0x7e735e);
    for(const u of [w*.492,w*.520]){
      fixtureBox(e,"iron",u,68.63,.16,.244,.326,.232,0x766f65);
      fixtureBox(e,"paint",u,68.69,.287,.187,.039,.036,0x504c42);
      beam("zinc",e.at(u-.127,68.813,.37),e.at(u+.127,68.813,.37),.038,0x898a7f);
    }
    fixtureBox(e,"paint",w*.342,69.93,.042,.27,.37,.052,0x654f41);
    const roofRise=(x,z)=>73.655+(z-(-42.083-.065*(x+34.321)))*.572-.0042*(x+34.321);
    for(const [x,z] of [[-22.86,-44.08],[-30.96,-43.83]]){
      const y=roofRise(x,z);
      box("plaster",x,y+.42,z,.47,1.21,.41,-.068,0xb1a896);
      for(const a of [-.153,.153])box("iron",x+a,y+1.06,z,.046,.24,.28,-.068,0x66665a);
      box("zinc",x,y+1.2,z,.61,.078,.56,-.068,0x727770);
    }
    const roofEdge=[[-19.09,-47.93],[-34.29,-47.02]];
    gutterEdge(...roofEdge,roofRise,0x777d77);
    for(const z of [-46.36,-45.39,-44.56])for(let k=0;k<20;k++){
      const x=-33.82+k*.746+(z===-45.39?.25:0);
      beam("iron",[x,roofRise(x,z)+.043,z],[x+.10,roofRise(x+.1,z)+.048,z],.047,0x59605e);
    }
    const front=edges[5],fx=front.at(front.len*.46,0,.17),floor=ground(fx[0],fx[2]);
    windowFrame(front,front.len*.41,floor+1.07,.58,.63,0x765846,false);
    const plane=(x,z)=>73.655-(z-(-42.083-.065*(x+34.321)))*.555-.0042*(x+34.321);
    for(const [x,z,w,l,n,rows] of [[-32.04,-41.62,5.12,2.84,5,3],[-26.82,-42.10,4.54,1.83,5,2]]){
      const K=(u,v,h=.071)=>{
        const X=x+u,Z=z-.056*u+v;
        return [X,plane(X,Z)+h,Z];
      };
      sheet("iron",K(0,0),K(w,0),K(w,l),K(0,l),0x737977);
      for(let c=0;c<n;c++)for(let r=0;r<rows;r++){
        const a=w*c/n+.017,b=w*(c+1)/n-.017,d=l*r/rows+.016,e=l*(r+1)/rows-.016;
        const h=.097;
        sheet("glass",K(a,d,h),K(b,d,h),K(b,e,h),K(a,e,h),0x364652);
      }
    }
    break;
  }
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
      fixtureBox(fence,"timber",u,y+h*.5-.03,.02,.107,h,.071,j%4===0?0x9b967f:0x89816a);
    }
    for(const h of [.21,.62])for(let j=1;j<=6;j++){
      const a=fence.len*(j-1)/6,b=fence.len*j/6;
      beam("timber",fence.at(a,foot(a)+h,-.041),fence.at(b,foot(b)+h,-.041),.054,0x807966);
    }
    break;
  }
  case 18: {
    const { ring } = _site;
    const { batches } = _ctx;
    const north=segment([-98.8,-42.20],[-96.40,-42.90],Math.sign(signedArea(ring))),w=north.len;
    fixtureBox(north,"plaster",w*.47,71.52,.042,.44,.50,.115,0xb6b2a6);
    const [x,,z]=north.at(.04,0,.11),floor=ground(x,z);
    beam("zinc",north.at(.035,75.43,.135),north.at(.035,floor+.13,.135),.069,0x858881,true);
    const west=segment([-94.52,-27.4],[-98.31,-38.2],Math.sign(signedArea(ring)));
    laneFront18(west,batches);
    const apron=[[-99.09,-42.48],[-92.59,-44.31],[-91.81,-46.10],[-92.23,-48.74],
      [-97.18,-48.60],[-100.23,-46.33]];
    groundPolygon(apron,batches.asphaltGround,color(0xa9a9a0),.043,.35);
    break;
  }
  case 49: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { window, door, sheet } = _h;
    const north=edges[1],w=north.len,ridge=w*.305;
    const loft=76.09;
    facadePanel(north,"glass",ridge-.88,ridge-.083,loft,loft,loft+.27,loft+.73,color(0x4f5655),.048);
    facadePanel(north,"glass",ridge+.085,ridge+.89,loft,loft,loft+.73,loft+.30,color(0x4f5655),.048);
    beam("timber",north.at(ridge,loft-.083,.092),north.at(ridge,loft+.80,.092),.129,0x826652);
    for(const [a,b] of [[ridge-.89,ridge-.083],[ridge+.085,ridge+.91]]){
      beam("timber",north.at(a,loft-.055,.085),north.at(b,loft-.055,.085),.092,0x8f6c50);
    }
    const west=edges[18];
    for(const f of [.24,.59,.81])window(west,f,66.92,.68,.90,0x8f745d,true);
    const [xL,,zL]=west.at(west.len*.66-.375,0,.09),[xR,,zR]=west.at(west.len*.66+.375,0,.09);
    const laneY=Math.max(ground(xL,zL),ground(xR,zR));
    door(west,.66,laneY+.08,.75,1.95,0x816248);
    const main=edges[15],center=main.len*.51,span=main.len*.94,level=64.61,depth=1.99;
    fixtureBox(main,"plaster",center,level-.13,depth*.47,span,.256,depth,0xb5ac99);
    for(const u of [center-span*.44,center+span*.44]){
      const [x,,z]=main.at(u,0,depth-.18),y=ground(x,z);
      beam("timber",main.at(u,y-.065,depth-.18),main.at(u,level-.18,depth-.18),.173,0xa1947d);
    }
    for(const h of [.19,.66,.97]){
      fixtureBox(main,"iron",center,level+h,depth-.05,span,.048,.051,0x7f8277);
    }
    fixtureBox(main,"glass",center,level+.42,depth-.059,span-.093,.48,.038,0x868a83);
    for(let j=0;j<6;j++)fixtureBox(main,"iron",center+(j/5-.5)*span,level+.48,depth-.034,.071,.99,.075,0x70746b);
    for(const f of [.30,.65])openGlazing(main,main.len*f,65.48,.84,1.45,0x8e735a,true);
    const highY=67.85;
    const overhead=u=>mix(71.99,70.20,u/main.len);
    const left=-.11,right=main.len+.16,lip=1.25;
    sheet("zinc",main.at(left,overhead(left)+.035,-.115),main.at(right,overhead(right)+.035,-.115),
      main.at(right,overhead(right)-.052,lip),main.at(left,overhead(left)-.052,lip),0x8b9399);
    sheet("timber",main.at(left,overhead(left)-.116,-.115),main.at(right,overhead(right)-.116,-.115),
      main.at(right,overhead(right)-.207,lip),main.at(left,overhead(left)-.207,lip),0x95775f,"bottom");
    beam("zinc",main.at(left,overhead(left)-.073,lip),main.at(right,overhead(right)-.073,lip),.095,0x9ca1a0);
    fixtureBox(main,"timber",center,highY-.061,.53,span,.154,1.10,0x8f725b);
    const topShade=0x896952;
    for(let j=0;j<5;j++){
      const u=main.len*(j+.19)/4.45;
      beam("timber",main.at(u,highY-.10,1.03),main.at(u,overhead(u)-.17,1.03),.128,topShade);
      beam("timber",main.at(u,overhead(u)-.18,-.089),main.at(u,overhead(u)-.22,1.10),.13,0xa07957);
    }
    for(const y of [.17,.36,.56,.81])fixtureBox(main,"iron",center,highY+y,1.047,span,.037,.041,0x938b7a);
    for(const f of [.31,.57,.79])openGlazing(main,main.len*f,69.02,.73,1.52,0x8c6449,true);
    const south=edges[10],oak=0x9d7859,u=south.len*.58;
    fittedBalcony(south,u,66.51,south.len*.74,1.01,oak);
    fittedBalcony(south,u,64.29,south.len*.69,.91,0x8d6b52);
    for(const f of [.34,.62,.81])window(south,f,65.28,.65,.85,oak,true);
    for(const f of [.33,.58,.82])openGlazing(south,south.len*f,67.45,.68,1.61,oak,true);
    const e=edges[12];
    fittedBalcony(e,e.len*.50,66.91,e.len*.91,.97,oak);
    laneFront49(edges,batches,sheet);
    const garden=segment([-86.82,-7.36],[-82.59,-8.34],-1);
    const h=u=>{const [x,,z]=garden.at(u,0);return ground(x,z);};
    for(let j=0;j<8;j++){
      const a=garden.len*j/8,b=garden.len*(j+1)/8;
      facadePanel(garden,"stone",a,b,h(a)-.13,h(b)-.13,h(a)+.47,h(b)+.47,color(0xb4b0a3),.019);
    }
    for(const d of [.67,1.27])beam("timber",garden.at(0,h(0)+d),garden.at(garden.len,h(garden.len)+d),.102,0x8e7c66);
    for(const f of [0,.49,1])beam("timber",garden.at(garden.len*f,h(garden.len*f)+.43),garden.at(garden.len*f,h(garden.len*f)+1.33),.112,0x8b7660);
    break;
  }
  case 69: {
    const { ring } = _site;
    const gable=segment([-98.2,-87.8],[-106.3,-86.5],Math.sign(signedArea(ring))),w=gable.len;
    const ridge=w*.55;
    const [gx,,gz]=gable.at(w*.18,0,.10),floor=ground(gx,gz);
    fixtureBox(gable,"timber",w*.18,floor+.72,.067,.84,1.43,.128,0x997e62);
    fixtureBox(gable,"paint",w*.18,floor+.87,.138,.37,.41,.028,0x524a3f);
    const [x,,z]=gable.at(ridge,0,-1.15);
    box("plaster",x,84.84,z,.58,1.72,.53,.16,0xb3ab9a);
    for(const v of [-.176,.176])box("iron",x+v,85.58,z,.050,.25,.32,0,0x666960);
    box("zinc",x,85.76,z,.73,.091,.65,.16,0x81847d);
    buildSaletteHouses(_site,_ctx,_h);
    break;
  }
  case 143: {
    const { edges } = _site;
    const front=edges[5],u=front.len*.46;
    const [x,,z]=front.at(u,0,.14),floor=ground(x,z);
    fixtureBox(front,"timber",u,floor+1.24,.055,1.44,2.44,.106,0x8e7765);
    for(const h of [.45,1.92]){
      fixtureBox(front,"iron",u-.53,floor+h,.120,.22,.055,.036,0x615d57);
    }
    fixtureBox(front,"iron",u+.48,floor+1.07,.126,.065,.12,.039,0x696259);
    break;
  }
  case 147: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { window, door, chimney } = _h;
    const front=segment([-152.9,-85.4],[-142.0,-82.2],-1),w=front.len;
    // 147:0, 147:1 (Oct. 2024): squared grey stone below, red-stained boards and one white band above; the
    // long balcony is a concrete slab behind dark planks pierced with hearts, under a rail of thin bars.
    const deck=75.91, upper=78.41,wood=0x8f4f33,grey=color(0xc8cac8),dark=0x6b4a39;
    for(let i=0;i<8;i++){
      const a=w*i/8,b=w*(i+1)/8;
      const [ax,,az]=front.at(a,0,.07),[bx,,bz]=front.at(b,0,.07);
      facadePanel(front,"stone",a,b,ground(ax,az)-.21,ground(bx,bz)-.21,deck-.105,deck-.105,grey,.039);
    }
    const u=w*.62,[x,,z]=front.at(u,0,.28);
    const threshold=ground(x,z)+.038;
    for(let i=0;i<16;i++){
      fixtureBox(front,"timber",u+(i-7.5)*.18,threshold+1.12,.07,.172,2.25,.06,i%3?0x6d483a:0x7b5443);
    }
    fixtureBox(front,"timber",u,threshold+2.36,.08,3.2,.24,.16,0x6a5140);
    openGlazing(front,w*.32,75.02,1.35,.48,0x6b4a38);
    fixtureBox(front,"timber",w*.32,75.36,.08,1.8,.18,.14,0x6a5140);
    const [lx,,lz]=front.at(w*.12,0,.15),sill=ground(lx,lz)+.035;
    openGlazing(front,w*.12,sill+1.03,.92,2.06,0xa9552e,true);
    fixtureBox(front,"timber",w*.12,sill+.42,.07,.72,.75,.05,0xa9552e);
    const balustrade=(from,to,y,d,tall,shade,hearts)=>{
      fixtureBox(front,"plaster",(from+to)/2,y-.1,d/2,to-from,.18,d,0xc9c6be);
      const n=Math.round((to-from)/.19);
      const line=(at,len,step)=>{for(let i=0;i<len;i++)step(at(i),i);};
      line(i=>front.at(from+(to-from)*(i+.5)/n,y+tall/2,d-.03),n,(p,i)=>
        box("timber",p[0],p[1],p[2],(to-from)/n-.012,tall,.04,front.yaw,color(shade).multiplyScalar(.82+.36*((i*7%5)/4))));
      line(i=>front.at(from+(to-from)*(i+.5)/(n*1.4|0),y+(tall+.95)/2,d-.03),n*1.4|0,p=>
        box("timber",p[0],p[1],p[2],.045,.95-tall,.04,front.yaw,0x8b7362));
      fixtureBox(front,"timber",(from+to)/2,y+.98,d-.03,to-from+.1,.07,.13,0x8b7362);
      const posts=Math.max(2,Math.round((to-from)/1.7));
      for(let i=0;i<=posts;i++)fixtureBox(front,"timber",mix(from,to,i/posts),y+.47,d,.13,1.05,.13,0x5a4335);
      for(const s of [from,to])for(let i=1;i<6;i++){
        const p=front.at(s,y+tall/2,d*(i-.5)/5.5);
        box("timber",p[0],p[1],p[2],.04,tall,d/5.5-.012,front.yaw,shade);
      }
      for(const s of [from,to])fixtureBox(front,"timber",s,y+.98,d/2,.09,.07,d,0x8b7362);
      if(hearts)for(let i=0;i<posts;i++)for(const f of [.3,.7]){
        const v=mix(from,to,(i+f)/posts);
        for(const [dx,dy,r] of [[-.022,.02,.028],[.022,.02,.028],[0,-.004,.028],[0,-.03,.016]]){
          const p=front.at(v+dx,y+tall*.6+dy,d-.008);
          object(sphereGeometry,"paint",p[0],p[1],p[2],r*2,r*2,.012,front.yaw,0xe9e5da);
        }
      }
    };
    balustrade(-.35,w+2.6,deck,1.35,.52,dark,true);
    balustrade(w*.27,w*.78,upper,.98,.55,0x94613f,false);
    facadePanel(front,"plaster",0,w*.93,deck,deck,upper-.12,upper-.12,color(0xf1efe8),.03);
    openGlazing(front,w*.23,deck+1.12,1.5,1.35,wood,true);
    for(const s of [-1,1])closedShutters(front,w*.23+s*1.12,deck+1.12,.62,1.4,wood,{leaves:1});
    openGlazing(front,w*.80,deck+1.03,2.5,1.95,wood,true);
    openGlazing(front,w*.52,upper+1.0,1.5,1.9,wood,true);
    // The stone runs on to the right as the retaining wall of the terrace, level with the balcony.
    {
      const A=front.at(w,0,.03),B=front.at(w+6.2,0,.03),T=segment([A[0],A[2]],[B[0],B[2]],-1);
      const low=v=>{const [px,,pz]=T.at(v,0,.2);return Math.min(deck-.25,ground(px,pz))-.3;};
      for(let k=0;k<4;k++){const a=T.len*k/4,b=T.len*(k+1)/4;facadePanel(T,"stone",a,b,low(a),low(b),deck-.12,deck-.12,grey,.0);}
      fixtureBox(T,"stone",T.len/2,deck-.08,-.22,T.len,.12,.5,0xb4b3ae);
    }
    const ridge=w*.584, slope=u=>u<ridge?mix(79.23,82.28,u/ridge):mix(82.28,80.19,(u-ridge)/(w-ridge));
    for(let i=0;i<11;i++){
      const u=w*(i+.30)/10.55;
      beam("timber",front.at(u,slope(u)-.26,-.046),front.at(u,slope(u)-.32,.34),.093,0x987253);
    }
    const [sx,,sz]=front.at(w*.68,0,.16);
    box("iron",sx,80.21,sz,.21,.24,.14,front.yaw,0x858581);
    const mast=front.at(w*.68,80.20,.21),tip=front.at(w*.68,80.63,.33);
    beam("iron",mast,tip,.047,0x7a7972,true);
    const dish=front.at(w*.69,80.54,.38);
    object(sphereGeometry,"paint",dish[0],dish[1],dish[2],.46,.39,.13,front.yaw+.28,0xd4d6ce);
    const back=segment([-138.8,-92.6],[-149.4,-95.3],-1);
    for(const f of [.23,.42,.66])window(back,f,76.64,.79,.78,0x8a6f59,true);
    door(back,.81,75.39,.92,1.82,0x9c7654);
    const flank=edges[3];
    for(const f of [.24,.51])window(flank,f,76.58,.83,.91,0x917055,true);
    const access=[[-148.4,-84.05],[-145.2,-83.19],[-145.63,-80.80],
      [-146.45,-78.82],[-149.3,-79.04],[-149.35,-81.19]];
    groundPolygon(access,batches.asphaltGround,color(0xd1cfc1),.04,.45);
    chimney(-145.73,-88.68,82.20,0xa4a6a2);
    break;
  }
  case 70: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { sheet } = _h;
    const side=edges[2],w=side.len;
    const [x,,z]=side.at(w*.68,0,.09);
    const base=ground(x,z)+.04;
    fixtureBox(side,"plaster",w*.68,base+1.14,.04,1.89,2.35,.11,0xb7b7a9);
    fixtureBox(side,"timber",w*.68,base+1.10,.112,1.68,2.13,.095,0x5f5244);
    const front=segment([-170.9,-70.3],[-179.1,-72.8],-1),v=front.len;
    for(const f of [.20,.59]){
      const [gx,,gz]=front.at(v*f,0,.25);
      const floor=ground(gx,gz);
      fixtureBox(front,"timber",v*f,floor+1.12,.044,1.73,2.19,.105,0x82664d);
    }
    // Entrance wing under its own low gable, and the deck round the south and east sides (70:0, PCRS).
    {
      const wing=segment([-178.7,-76.4],[-171.9,-74.3],-1),L=wing.len,out=wing.normal[1]<0?1:-1,ridge=L*.52,deep=3.4;
      const top=u=>u<ridge?mix(72.2,73.7,u/ridge):mix(73.7,72.0,(u-ridge)/(L-ridge)),wood=color(0x6b5038);
      const foot=(u,d)=>{const [x,,z]=wing.at(u,0,d);return ground(x,z)-.2;};
      for(const [a,b] of [[0,ridge],[ridge,L]]){
        facadePanel(wing,"timber",a,b,foot(a,0)+.35,foot(b,0)+.35,top(a)-.1,top(b)-.1,wood);
        facadePanel(wing,"plaster",a,b,foot(a,0),foot(b,0),foot(a,0)+.35,foot(b,0)+.35,color(0xb5b1a6),.02);
        const [p,q]=a?[a,b+.55]:[a-.55,b],r=t=>t<ridge?mix(72.2,73.7,t/ridge):mix(73.7,72.0,(t-ridge)/(L-ridge));
        sheet("zinc",wing.at(p,r(p),out*.75),wing.at(q,r(q),out*.75),wing.at(q,r(q),-out*deep),wing.at(p,r(p),-out*deep),0x7f8a8e,"double");
        beam("timber",wing.at(p,r(p)-.12,out*.73),wing.at(q,r(q)-.12,out*.73),.16,0x5d4530);
      }
      const xz=p=>[p[0],p[2]],sign=signedArea(_site.ring)>0?1:-1;
      for(const e of [segment(xz(wing.at(0,0,-out*deep)),xz(wing.at(0,0)),sign),segment(xz(wing.at(L,0)),xz(wing.at(L,0,-out*deep)),sign)]){
        const h=e.a[0]<-175?72.1:71.9,g=u=>{const [x,,z]=e.at(u,0);return ground(x,z)-.2;};
        facadePanel(e,"timber",0,e.len,g(0),g(e.len),h,h,wood);
        const back=segment(e.b,e.a,sign);facadePanel(back,"timber",0,e.len,g(e.len),g(0),h,h,wood,.02);
      }
      fixtureBox(wing,"timber",L*.72,foot(L*.72,0)+1.3,.04,.95,2.1,.07,0x5a4330);
      fixtureBox(wing,"glass",L*.86,71.2,.04,.45,.5,.05,0x39434a);
      const deckY=67.75,terrace=[[-179.6,-63.2],[-172.4,-60.9],[-169.6,-69.9],[-170.9,-70.3],[-173.1,-62.6],[-179.0,-64.4]];
      polygonSurface(terrace,batches.timber,color(0xa79a86),()=>deckY);
      polygonSurface(terrace,batches.timber,color(0x6f6252),()=>deckY-.14,true);
      const area=signedArea(terrace)>0?1:-1;
      for(const k of [0,1,2,5]){
        const e=segment(terrace[k],terrace[(k+1)%6],area),n=Math.max(1,Math.round(e.len/1.5));
        fixtureBox(e,"timber",e.len/2,deckY-.09,.02,e.len,.2,.05,0x7d6d59);
        for(let j=0;j<=n;j++){
          const [x,,z]=e.at(e.len*j/n,0,-.08),lo=ground(x,z)-.15;
          fixtureBox(e,"timber",e.len*j/n,(lo+deckY+1)/2,-.08,.11,deckY+1-lo,.11,0x6e5b46);
        }
        for(const h of [.3,.62,.97])fixtureBox(e,"timber",e.len/2,deckY+h,-.05,e.len,.12,.035,0x927d63);
      }
    }
    break;
  }
  case 102: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { window, door, eaves } = _h;
    const front=edges[1],w=front.len,deck=72.64,trim=0x665445;
    const far=3.01,near=.22;
    const platform=[front.at(-.18,0,-.15),front.at(w+.20,0,-.15),front.at(w+.20,0,far),front.at(-.18,0,far)];
    polygonSurface(platform.map(([x,,z])=>[x,z]),batches.plaster,color(0xc5b9a6),()=>deck);
    for(const h of [far,near])fixtureBox(front,"plaster",w*.50,deck-.16,h,w+.40,.29,.20,0xb6b2a3);
    for(const u of [-.16,w+.15])fixtureBox(front,"plaster",u,deck-.16,(far+near)*.50,.18,.28,far+.12,0xbfb5a4);
    for(const u of [.06,w*.62,w-.09]){
      const [x,,z]=front.at(u,0,far-.12);
      beam("timber",[x,ground(x,z)-.18,z],front.at(u,deck-.23,far-.12),.23,0xa17c5d);
    }
    for(const e of [edges[0],edges[2],edges[3],edges[4]]){
      const [ax,,az]=e.at(0,0),[bx,,bz]=e.at(e.len,0);
      const a=ground(ax,az)-.22,b=ground(bx,bz)-.22;
      facadePanel(e,"aged",0,e.len,Math.min(a,deck-.31),Math.min(b,deck-.31),deck,deck,color(0xb7af9e));
    }
    const lower=69.93;
    facadePanel(front,"plaster",0,w,lower-.20,lower-.20,deck-.01,deck-.01,color(0xbfb4a0),-.045);
    door(front,.21,lower+.06,.93,2.08,0x544d41);
    fixtureBox(front,"paint",w*.45,lower+1.19,.047,2.71,2.23,.088,0x656560);
    for(let i=1;i<=7;i++)fixtureBox(front,"iron",w*.45,lower+.25*i,.097,2.62,.021,.025,0x7a7b73);
    openGlazing(front,w*.68,lower+1.09,.77,1.99,0x736452,true);
    for(const h of [.23,.46,.89])fixtureBox(front,"plaster",w*.50,deck+h,far-.12,w+.16,.077,.066,0xd7cdbb);
    for(let i=0;i<=8;i++)fixtureBox(front,"timber",w*i/8,deck+.47,far-.12,.061,.94,.07,0xbdb6a7);
    for(const u of [.035,w-.035]){
      const p=front.at(u,0,.20),q=front.at(u,0,far-.12);
      const side=segment([p[0],p[2]],[q[0],q[2]],1);
      for(const h of [.23,.46,.89])fixtureBox(side,"plaster",side.len*.50,deck+h,0,side.len,.077,.061,0xd7cdbb);
      for(const f of [0,.49,1])fixtureBox(side,"timber",side.len*f,deck+.47,0,.061,.94,.07,0xbdb6a7);
    }
    const roofAt=(x,z)=>Math.min(80.0572+.4976*(x+23)-.0412*(z+78),80.1026-.5001*(x+23)+.0409*(z+78));
    const wallHeight=u=>{const [x,,z]=front.at(u,0);return roofAt(x,z);};
    const panelA=w*.48,panelB=w*.62;
    const joint=wallHeight((panelA+panelB)*.5)-.28;
    facadePanel(front,"zinc",panelA,panelB,deck,deck,joint-.10,joint,color(0xa2a7a4),.063);
    for(const u of [panelA,panelB])beam("zinc",front.at(u,deck,.095),front.at(u,joint-.06,.095),.04,0xb9bdb7);
    const glazed=(a,b,floor,hA,hB)=>{
      facadePanel(front,"paint",a-.073,b+.073,floor-.08,floor-.08,hA+.08,hB+.08,color(trim),.058);
      facadePanel(front,"glass",a,b,floor,floor,hA,hB,color(0x8293a0),.085);
      const u=(a+b)*.5,y=(hA+hB)*.5;
      beam("timber",front.at(u,floor,.108),front.at(u,y,.108),.051,trim);
      beam("timber",front.at(a,floor+.79,.103),front.at(b,floor+.79,.103),.045,trim);
    };
    for(const [a,b] of [[w*.13,w*.295],[w*.325,w*.471],[w*.644,w*.862]]){
      glazed(a,b,75.46,wallHeight(a)-.59,wallHeight(b)-.59);
    }
    for(const [a,b] of [[.13,.294],[.328,.472],[.638,.854]])glazed(w*a,w*b,72.69,74.50,74.50);
    for(const e of [edges[0],edges[2]]){
      for(const f of [.27,.64])window(e,f,74.87,.67,.70,0x967153);
    }
    eaves([front,edges[0],edges[2]],roofAt,.60);
    box("block",-23.27,80.19,-82.40,.48,.90,.52,0,0xb0ab9f);
    box("zinc",-23.27,80.68,-82.40,.60,.12,.64,0,0x616967);
    break;
  }
  case 110: {
    const { edges } = _site;
    const { door } = _h;
    const south=edges[0];
    facadePanel(south,"timber",.07,south.len-.07,72.31,72.31,72.49,72.49,color(0x7e6857),.033);
    const [x,,z]=south.at(south.len*.64,0,.12),low=ground(x,z)+.08;
    door(south,.64,low,.87,1.75,0x846953);
    break;
  }
  case 113: {
    const { edges } = _site;
    const { window, door, eaves } = _h;
    const front=segment([-206.60,-127.20],[-218.60,-127.30],1),w=front.len,wood=0x80634d;
    for(const [y,span,depth] of [[93.04,.97,1.52],[95.31,.82,1.23]]){
      fittedBalcony(front,w*.51,y,w*span,depth,wood);
      for(const f of [.35,.65])openGlazing(front,w*f,y+.88,.85,1.60,0x856951,true);
    }
    const side=edges[2];
    fittedBalcony(side,side.len*.76,93.04,side.len*.43,1.24,wood);
    window(side,.66,94.21,.82,.95,wood);
    window(front,.53,91.34,.89,.91,0x887258);
    door(front,.20,88.94,.95,1.94,0x8e6d50);
    const roofAt=(x,z)=>Math.min(99.0843+.4045*(x+212)-.0156*(z+132),98.5355-.3971*(x+212)+.003*(z+132));
    eaves([front,side],roofAt,.75);
    box("stone",-212.16,99.40,-129.98,.46,1.34,.46,0,0xaaa392);
    box("zinc",-212.16,100.12,-129.98,.60,.12,.58,0,0x747772);
    break;
  }
  case 90: {
    const { edges } = _site;
    const { door, eaves } = _h;
    const front=segment([-134.60,-55.4],[-138.80,-60.80],-1);
    const w=front.len,mid=w*.53,left=mid-1.74,right=mid+1.74;
    const [x,,z]=front.at(mid,0,.14),low=ground(x,z)-.075,high=low+2.45;
    facadePanel(front,"timber",left,right,low,low,high,high,color(0x877f73),.060,true);
    const pitch=.205,slope=1.08;
    for(let i=-13;i<19;i++){
      const intercept=i*pitch;
      const a=Math.max(0,-intercept/slope),b=Math.min(right-left,(high-low-intercept)/slope);
      if(b-a<.034)continue;
      const y=t=>low+slope*t+intercept;
      beam("timber",front.at(left+a,y(a),.082),front.at(left+b,y(b),.082),.136,
        color(i%2?0xa2998e:0x958d81).multiplyScalar(.83+.31*noise(i+44)),false,.043);
      beam("timber",front.at(left+a,y(a)+.074,.086),front.at(left+b,y(b)+.074,.086),.017,0x6e6459);
    }
    for(const u of [left,mid,right])fixtureBox(front,"timber",u,(low+high)*.5,.102,.12,high-low+.06,.12,0x8a7c69);
    fixtureBox(front,"timber",mid,high+.077,.11,right-left+.25,.14,.18,0x8b7c6a);
    fixtureBox(front,"iron",mid-.12,low+1.02,.183,.17,.055,.061,0x6b6256);
    fixtureBox(front,"plaster",mid,low-.055,.27,right-left+.16,.104,.49,0xb4aa98);
    const hoop=mid-.10, rimY=high+.27;
    for(const side of [-1,1]){
      beam("iron",front.at(hoop+side*.23,rimY+.04,.13),front.at(hoop+side*.23,rimY+.46,.13),.024,0xc5c3b9);
      beam("iron",front.at(hoop-.23,rimY+.25+side*.205,.13),front.at(hoop+.23,rimY+.25+side*.205,.13),.025,0xc5c3b9);
    }
    const rim=t=>front.at(hoop+.205*Math.cos(t),rimY,.36+.205*Math.sin(t));
    for(let i=0;i<16;i++)beam("iron",rim(i*Math.PI/8),rim((i+1)*Math.PI/8),.020,0xb78961,true);
    const side=edges[0];
    const [a,,b]=side.at(side.len*.32,0,.18),foot=ground(a,b)+.04;
    door(side,.32,foot,.84,1.81,0x91826c);
    const roofAt=(x,z)=>Math.min(74.2781+.2528*(x+138)+.3124*(z+56),74.2837-.2614*(x+138)-.2878*(z+56));
    eaves([front,side],roofAt,.44);
    break;
  }
  case 78: {
    const { edges } = _site;
    const { window, door } = _h;
    // The gable end on the lane (view 78:4, Oct. 2024), one line under a deep roof: grey cement render below,
    // the west house grey up to the boards, the east one peach with two carved balconies. `u` runs from the
    // south-east corner; every level was read where the photo's rays meet the wall.
    const back=edges[15],end=edges[4];
    const wood=0x826549,paint=0xaea89e,red=0x6e4a34,louvre=0x7a4c36,white=0xf1efe9;
    const east=segment(edges[5].a,edges[9].b,Math.sign(signedArea(_site.ring)));
    const west=segment(edges[11].a,edges[14].b,Math.sign(signedArea(_site.ring)));
    const W=u=>u-8.6;
    facadePanel(east,"plaster",3.05,east.len,66.86,66.86,71.92,71.92,color(0xd6ab88),.014);
    for(const [a,b,ha,hb] of [[0,1.6,edges[5].a[2],edges[5].b[2]],[1.6,3.05,edges[6].a[2],edges[6].b[2]]])
      facadePanel(east,"plaster",a,b,66.86,66.86,Math.max(71.9,Math.min(ha,72.35)),Math.max(71.9,Math.min(hb,72.9)),color(0xd6ab88),.014);
    const carved=shapedBaluster();
    const gallery=(e,from,to,y,depth,shade)=>{
      fittedBalcony(e,(from+to)/2,y,to-from,depth,shade,carved,false,"timber",false);
      const posts=Math.round((to-from)/1.9);
      for(let q=1;q<posts;q++)fixtureBox(e,"timber",mix(from,to,q/posts),y+.45,depth-.03,.1,.95,.09,shade);
      // Joists under the floor, square ends.
      for(let q=0;q<=posts;q++)fixtureBox(e,"timber",mix(from+.12,to-.12,q/posts),y-.23,depth*.5,.13,.17,depth+.06,0x6b4a33);
    };
    gallery(east,.05,7.92,66.92,1.12,red);
    gallery(east,2.85,7.93,69.05,1.12,red);
    const framed=(e,u,y,ww,hh,shutters)=>{
      fixtureBox(e,"plaster",u,y,.008,ww+.36,hh+.38,.05,white);
      windowFrame(e,u,y,ww,hh,color(white),false);
      if(shutters)for(const s of [-1,1]){
        fixtureBox(e,"timber",u+s*(ww*.5+.46),y,.075,.5,hh+.12,.05,louvre);
        for(let q=0;q<9;q++)fixtureBox(e,"timber",u+s*(ww*.5+.46),y-hh*.44+hh*.88*q/8,.105,.4,.035,.02,0x8a4f31);
      }
    };
    framed(east,1.32,70.5,.92,1.3,true);
    framed(east,5.83,70.55,.78,1.25,false);
    framed(east,5.84,68.1,.78,1.35,false);
    // Closed louvred shutters behind the balcony rails.
    for(const [u,y] of [[1.36,68.1],[4.1,68.0],[7.2,68.0],[7.2,70.2]]){
      fixtureBox(east,"plaster",u,y,.03,1.3,1.75,.05,white);
      for(const s of [-1,1]){fixtureBox(east,"timber",u+s*.26,y-.02,.08,.49,1.6,.05,louvre);for(let q=0;q<10;q++)fixtureBox(east,"timber",u+s*.26,y-.75+q*.16,.11,.4,.04,.02,0x8a4f31);}
    }
    // Curtained loft window in the boards.
    fixtureBox(east,"timber",5.5,73.05,.05,1.5,1.25,.08,0x6a4b36);fixtureBox(east,"paint",5.5,73.05,.09,1.32,1.08,.02,0xb9b4a4);
    // Ground storey: plank door under a proud cement lintel, two deep small windows.
    fixtureBox(east,"timber",5.33,64.98,.02,.95,1.95,.06,0x5f4431);
    for(let q=1;q<6;q++)fixtureBox(east,"timber",4.855+q*.158,64.98,.053,.014,1.9,.01,0x5f3a20);
    fixtureBox(east,"iron",5.62,65.05,.06,.05,.12,.03,0x3a3835);
    fixtureBox(east,"aged",5.9,66.2,.03,5.0,.22,.10,0xb4b3ac);
    for(const [u,y] of [[7.18,65.6],[1.86,65.55]]){
      fixtureBox(east,"aged",u,y,.008,.95,.95,.05,0xc4c3bb);
      windowFrame(east,u,y,.52,.52,color(0x8a5a38),false);
    }
    // West house: concrete balcony with a dark lattice rail, a small carved one, plain shuttered windows.
    const deck=67.6,slab=[W(8.85),W(16.4)],grey=0x4b443d;
    fixtureBox(west,"aged",(slab[0]+slab[1])/2,deck-.11,.52,slab[1]-slab[0],.22,1.04,0xb9b7ad);
    for(const h of [.16,.42,.82])fixtureBox(west,"timber",(slab[0]+slab[1])/2,deck+h,.98,slab[1]-slab[0],.06,.05,grey);
    for(let q=0;q<=6;q++)fixtureBox(west,"timber",mix(slab[0]+.05,slab[1]-.05,q/6),deck+.42,.98,.09,.9,.08,grey);
    for(let q=0;q<44;q++)fixtureBox(west,"timber",mix(slab[0]+.1,slab[1]-.1,q/43),deck+.6,.98,.05,.36,.03,grey);
    for(const u of slab)for(const h of [.16,.42,.82])fixtureBox(west,"timber",u,deck+h,.5,.05,.06,.96,grey);
    openGlazing(west,W(14.6),deck+1.15,3.0,1.5,0xe9e6de,true);
    openGlazing(west,W(10.0),deck+1.0,.85,2.0,0x6d4c36,true);
    gallery(west,W(15.6),W(18.8),69.55,.9,0x7a5a42);
    for(const [u,y,ww,hh] of [[11.9,70.45,.55,.85],[14.4,70.75,.5,.75]]){
      windowFrame(west,W(u),y,ww,hh,color(0x6b4630),false);
      fixtureBox(west,"timber",W(u)+ww*.5+.22,y,.07,.36,hh+.06,.05,0x74452c);
      fixtureBox(west,"timber",W(u)-ww*.5-.22,y,.07,.36,hh+.06,.05,0x74452c);
    }
    windowFrame(west,W(12.4),73.1,.62,.74,color(0xcfd6d8),false);
    windowFrame(west,W(9.9),66.0,.5,.8,color(0x5e4a3a),false);
    // Cellar doors in shade, the tall window of the last room, bare rubble under the balcony where the
    // cement was hacked off (78:0, 78:1).
    fixtureBox(west,"timber",W(11.75),65.72,.0,.8,1.86,.05,0x2f2620);
    fixtureBox(west,"timber",W(18.42),66.1,.0,.62,1.9,.05,0x3b322b);
    fixtureBox(west,"timber",W(15.0),66.2,.03,1.15,1.75,.07,0xa15a2c);
    for(const s of [-1,1])for(let q=0;q<3;q++)fixtureBox(west,"glass",W(15.0)+s*.26,65.7+q*.5,.075,.4,.42,.02,0x8d9698);
    facadePanel(west,"stone",W(15.72),W(18.0),65.35,65.6,67.0,67.05,color(0x7c828c),.03);
    for(const [u,y,ww,hh] of [[18.65,68.55,.42,.95],[19.7,68.45,.36,.75]]){
      fixtureBox(west,"paint",W(u),y,.02,ww+.16,hh+.14,.03,0x77756e);
      windowFrame(west,W(u),y,ww,hh,color(0x8a6a4c),false);
    }
    // Glazed corner over the steps: cream-papered panes above, dark ones below.
    for(let q=0;q<3;q++)for(let r=0;r<3;r++){
      const u=W(21.35)+q*.52,y=68.55+r*.62;
      fixtureBox(west,r?"paint":"glass",u,y,.04,.45,.54,.03,r?0xd8c792:0x4d565a);
    }
    for(let q=0;q<=3;q++)fixtureBox(west,"timber",W(21.09)+q*.52,69.15,.06,.08,1.95,.07,0x5c4636);
    for(let r=0;r<=3;r++)fixtureBox(west,"timber",W(21.87),68.22+r*.62,.06,1.64,.08,.07,0x5c4636);
    carved.dispose();
    window(end,.54,70.83,.79,1.10,0x84654e,true);
    door(back,.63,67.25,1.06,2.17,wood);
    window(edges[0],.53,71.91,.61,.74,paint);
    box("block",105.87,77.30,-12.62,.61,1.52,.62,.10,0xa27b69);
    box("zinc",105.87,78.09,-12.62,.75,.11,.74,.10,0x6e6962);
    break;
  }
  case 96: {
    const { batches } = _ctx;
    const { door, chimney, sheet } = _h;
    const front=segment([-72.65,-57.15],[-65.3,-57.15],-1),east=segment([-65.3,-57.15],[-65.3,-65.5],-1);
    const wood=0x8f5c3d,cream=0xe9e6de,pink=color(0xd0a596),floorAt=(e,u,d=.3)=>{const [x,,z]=e.at(u,0,d);return ground(x,z);};
    // 21:0 / 96:0 (Oct. 2024): the board-storey windows are closed white louvred shutters in cream frames.
    for(const [e,u,y] of [[front,1.77,75.95],[front,5.45,75.95],[east,2.3,75.75],[east,6.1,75.75]]){
      fixtureBox(e,"plaster",u,y,.045,.98,1.5,.09,0xd9d3c4);
      for(const s of [-1,1]){
        fixtureBox(e,"paint",u+s*.2,y,.08,.385,1.34,.05,cream);
        for(let k=0;k<13;k++)fixtureBox(e,"paint",u+s*.2,y-.58+k*.096,.112,.29,.022,.022,0xb9b6ac);
      }
    }
    // Pink roughcast base: behind the stairs up to the landing, then a low plinth.
    const base=(a,b,ya,yb)=>facadePanel(front,"plaster",a,b,floorAt(front,a)-.3,floorAt(front,b)-.3,ya,yb,pink,.028);
    base(.01,2.75,72.3,72.3);base(2.75,6.2,72.3,70.35);base(6.2,front.len-.01,70.35,70.3);
    facadePanel(east,"plaster",.01,east.len,68.6,68.6,70.3,70.3,pink,.028);
    const landing=71.55,u0=.7,u1=2.75,n=13,end=5.95,foot=floorAt(front,end,.6)+.02,d=1.0,slab=0xc3b8a6;
    // Glazed white door on the landing, plank cellar door under it.
    fixtureBox(front,"plaster",1.83,landing+1.23,.04,1.12,2.46,.08,0xeeeae0);
    fixtureBox(front,"paint",1.83,landing+1.12,.09,.86,2.18,.05,0xb98f7c);
    fixtureBox(front,"glass",1.83,landing+1.55,.12,.66,1.12,.02,0xa7b0b2);
    fixtureBox(front,"paint",1.83,landing+.5,.12,.66,.72,.02,0xe3ddd2);
    for(let k=0;k<4;k++)fixtureBox(front,"iron",1.83,landing+.8+k*.13,.145,.68,.02,.02,0xa77f70);
    fixtureBox(front,"plaster",1.76,(landing-.35+floorAt(front,1.76))/2,.035,.98,landing-.35-floorAt(front,1.76),.07,0xe6e0d3);
    door(front,1.76/front.len,floorAt(front,1.76)+.04,.82,landing-.5-floorAt(front,1.76),0xb07a48);
    fixtureBox(front,"plaster",(u0+u1)/2,landing-.09,d/2,u1-u0,.18,d,slab);
    for(let i=0;i<n;i++){
      const run=(end-u1)/n,y=mix(landing,foot,(i+1)/(n+1));
      fixtureBox(front,"stone",u1+(i+.5)*run,y-.09,d/2,run+.05,.18,d,slab);
    }
    const slope=(u)=>mix(landing,foot,(u-u1)/(end-u1));
    for(const s of [d-.01,.03])facadePanel(front,"plaster",u1,end,landing-.5,foot-.5,landing-.06,foot+.02,color(0xb8ab98),s);
    sheet("plaster",front.at(u1,landing-.5,.03),front.at(end,foot-.5,.03),front.at(end,foot-.5,d-.01),front.at(u1,landing-.5,d-.01),0x9c9080,"double");
    // Green-grey railing: a grid of thin bars with small squares half-way up.
    const iron=0x8d9282,rail=(p,q,h=.92)=>{
      for(const [v,r] of [[h,.036],[h*.52,.016],[h*.62,.016],[.08,.02]])beam("iron",[p[0],p[1]+v,p[2]],[q[0],q[1]+v,q[2]],r,iron);
      const count=Math.max(2,Math.round(Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])/.125));
      for(let k=0;k<=count;k++){const f=k/count,x=mix(p[0],q[0],f),y=mix(p[1],q[1],f),z=mix(p[2],q[2],f);beam("iron",[x,y,z],[x,y+h,z],k%count?.013:.034,iron);}
    };
    rail(front.at(u0+.04,landing,.05),front.at(u0+.04,landing,d-.05));
    rail(front.at(u0+.04,landing,d-.05),front.at(u1,landing,d-.05));
    rail(front.at(u1,landing,d-.05),front.at(end,slope(end),d-.05));
    openGlazing(front,5.3,73.22,.68,1.5,wood);
    fixtureBox(front,"plaster",5.3,72.4,.08,.95,.09,.2,0xd8d2c4);
    // Blue water pipe at the west corner, gutter pipe at the east one.
    beam("paint",front.at(.06,floorAt(front,.06),.07),front.at(.06,floorAt(front,.06)+1.1,.07),.07,0x2f6cb0,true);
    beam("zinc",front.at(front.len-.08,floorAt(front,7.2)+.1,.09),front.at(front.len-.08,76.3,.09),.08,0xb9bcbb,true);
    beam("zinc",front.at(front.len-.08,76.3,.09),front.at(front.len+.55,76.9,.85),.08,0xb9bcbb,true);
    // Garage under the east terrace: chevron plank doors, white slab and railing.
    const terrace=[[-65.32,-63.1],[-61.7,-63.1],[-61.7,-56.4],[-65.32,-56.4]],deck=71.6,white=color(0xeae6dc);
    roofSurface(terrace,()=>deck,"plaster",color(0xc9c5ba));
    const rims=surveyWalls(terrace,()=>deck-.022,"plaster",white,68.59);
    for(const e of rims.slice(0,3)){
      fixtureBox(e,"plaster",e.len/2,deck-.06,.05,e.len+.1,.2,.14,0xdfdbd0);
      for(const h of [.34,.64,.93])fixtureBox(e,"iron",e.len/2,deck+h,-.075,e.len,.045,.045,0xb9b9ad);
      const count=Math.ceil(e.len/1.7);
      for(let i=0;i<=count;i++)fixtureBox(e,"iron",Math.min(e.len-.05,.05+e.len*i/count),deck+.48,-.075,.06,.99,.06,0xaeb0a4);
    }
    const G=segment([-65.32,-56.4],[-61.7,-56.4],-1),g=floorAt(G,2)-.02,high=deck-.28;
    fixtureBox(G,"timber",2.1,(g+high)/2,.03,2.5,high-g,.06,0x5b3a28);
    for(const s of [-1,1])for(let k=-5;k<14;k++){
      // Boards laid as a chevron, one leaf mirroring the other.
      const w=1.22,p=.165,y0=g+k*p,a=[2.1+s*.02,y0+w*.62],b=[2.1+s*w,y0];
      if(y0<g||a[1]>high){
        const lo=Math.max(g,y0),hi=Math.min(high,a[1]);if(hi-lo<.05)continue;
        const at=v=>2.1+s*mix(w,.02,(v-y0)/(w*.62));
        beam("timber",G.at(at(hi),hi,.075),G.at(at(lo),lo,.075),p*.8,color(0x7d5238).multiplyScalar(.85+.3*noise(k+9)),false,.03);
      }else beam("timber",G.at(a[0],a[1],.075),G.at(b[0],b[1],.075),p*.8,color(0x7d5238).multiplyScalar(.85+.3*noise(k+9)),false,.03);
    }
    for(const [u,w] of [[.87,.14],[2.1,.07],[3.33,.14]])fixtureBox(G,"timber",u,(g+high)/2,.09,w,high-g,.05,0x6e4731);
    fixtureBox(G,"timber",2.1,high+.03,.09,2.6,.14,.06,0x6e4731);
    // The tarmac of the square runs up to the walls.
    groundPolygon([[-73.2,-57.12],[-73.5,-54.5],[-61.4,-54],[-61.72,-56.42],[-65.2,-57.12]],batches.asphaltGround,color(0xe2e0d9),.035,.5);
    openGlazing(east,2.6,deck+1.02,.95,2.0,wood,true);openGlazing(east,5.8,deck+1.02,.95,2.0,wood,true);
    // Brick stack near the ridge, steel flue on the west slope.
    chimney(-67.9,-62.1,78.75,0xb08a74);
    beam("zinc",[-70.6,78.3,-65.2],[-70.6,80.3,-65.2],.19,0xd6d8d6,true);
    break;
  }
  case 173: {
    const { edges } = _site;
    const eave=segment([94.80,-26.50],[92.20,-22.60],-1);
    for(let i=0;i<5;i++)for(let j=0;j<5;j++){
      const u=.48+j*.78+(i%2)*.23,d=-.57-i*.64;
      const [x,,z]=eave.at(u,0,d);
      const y=70.4051+.3018*(x-96)+.1809*(z+22);
      box("iron",x,y+.065,z,.25,.087,.13,eave.yaw,0x666b66);
    }
    // Road side (173:0, 173:1): grey-brown planks one by one, hatch under a plywood sheet, sill beam, slats
    // laid flat at the corner and the plank door of the cellar.
    const road=edges[0],l=road.len,sill=67.55,roof=u=>mix(68.94,71.3,u/l)-.1;
    const foot=(e,u)=>{const [x,,z]=e.at(u,0,.12);return ground(x,z);};
    boardWall(road,.05,l-.05,()=>sill+.1,roof,0x6d6660,{width:.2,seed:3});
    fixtureBox(road,"timber",l/2,sill,.07,l,.2,.16,0x716a62);
    for(const u of [.08,1.62,l-.1])fixtureBox(road,"timber",u,(foot(road,u)+sill)/2,.07,.2,sill-foot(road,u),.18,0x746c63);
    const slats=9;
    for(let k=0;k<slats;k++)fixtureBox(road,"timber",.85,mix(foot(road,.85)+.12,sill-.2,k/(slats-1)),.05,1.4,.2,.035,color(0x827d76).multiplyScalar(.8+.4*((k*5%7)/6)));
    boardWall(road,1.75,l-.22,u=>foot(road,u)+.05,()=>sill-.1,0x64554a,{width:.14,seed:5,spread:.3,depth:.05});
    for(const [u,y,w,h,shade] of [[3.35,69.35,.85,.62,0xa67c5a],[1.6,68.35,.7,1.0,0x9a8c7c]]){
      if(shade===0xa67c5a)fixtureBox(road,"timber",u,y,.075,w,h,.03,shade);
      boardWall(road,u-w/2,u+w/2,()=>y-(shade===0xa67c5a?1.35:h/2),()=>y-(shade===0xa67c5a?.33:-h/2),0x857f77,{width:.16,depth:.07,seed:9,spread:.35});
      for(const s of [-1,1])fixtureBox(road,"timber",u+s*(w/2+.05),y-.3,.08,.08,1.5,.05,0x6b5a4a);
    }
    // North end: dark-topped boards over a low rendered base.
    for(const e of [edges[5],edges[6]]){
      const wall=e===edges[5]?e.len*.45:0;
      boardWall(e,.03,e.len-.03,u=>foot(e,u)+(u<wall||e===edges[6]?.1:Math.max(.1,66.7-foot(e,u))),()=>68.75,0x625d58,{width:.22,seed:e===edges[5]?1:6});
      if(e===edges[5])facadePanel(e,"aged",wall,e.len,foot(e,wall)-.2,foot(e,e.len)-.2,66.75,66.75,color(0xb5aea2),.06);
    }
    // Stone steps and little gate between 173 and 78.
    const gap=segment([96.3,-18.4],[97.2,-17.0],1),g0=foot(road,l-.1);
    const inward=gap.normal[0]*-.84+gap.normal[1]*.54>0?-1:1;
    for(let k=0;k<4;k++)fixtureBox(gap,"stone",gap.len/2,g0+.02+k*.17,inward*(.15+k*.28),gap.len-.1,.19,.32,0xa5a19a);
    for(let k=0;k<8;k++)fixtureBox(gap,"timber",.22+k*.17,g0+1.15,inward*1.1,.075,.95+.06*(k%2),.025,0x9b9384);
    for(const h of [.9,1.4])fixtureBox(gap,"timber",gap.len/2,g0+h,inward*1.13,1.4,.07,.04,0x8b8272);
    break;
  }
  case 92: {
    const { edges } = _site;
    const { door, chimney } = _h;
    // 9FEW7Cri / umPUcEmp (2024): a low door of horizontal planks near the south corner, a tall sliding barn
    // door on its rail further up the lane, a barred window on the south wall, a block chimney.
    const road=edges[0],south=edges[1];
    {
      const c=3.55,w=2.3,[gx,,gz]=road.at(c,0,.3),b=ground(gx,gz)+.05,h=2.75;
      for(let k=0;k<14;k++)fixtureBox(road,"timber",c-w/2+w*(k+.5)/14,b+h/2,.07,w/14-.01,h,.05,[0x5b4031,0x3d2e28,0x6d4c38,0x352a26][(k*5)%4]);
      fixtureBox(road,"iron",c+1.3,b+h+.1,.09,w+2.7,.05,.05,0x8d7f72);
      for(const s of [-.8,.8])fixtureBox(road,"iron",c+s,b+h-.12,.11,.05,.55,.03,0x54483f);
      const s=3.2;
      windowFrame(south,s,71.72,.98,.95,color(0x6f4a33),false);
      for(let k=0;k<4;k++)fixtureBox(south,"iron",s+(k-1.5)*.22,71.72,.1,.022,.95,.022,0x3b3a38);
      fixtureBox(south,"plaster",s,72.28,.02,1.5,.17,.05,0xa7a9a6);
      chimney(89,-44.7,73.95,0x9a9a94);
    }
    const u=7.45;
    const [x,,z]=road.at(u,0,.30),base=ground(x,z)+.02;
    door(road,u/road.len,base,.98,2.02,0x74523c);
    for(let k=1;k<14;k++)fixtureBox(road,"timber",u,base+k*.145,.135,.96,.012,.012,0x35271f);
    fixtureBox(road,"plaster",u-.2,base+2.24,.02,1.9,.2,.05,0xa7a9a6);
    for(const side of [-1,1])fixtureBox(road,"timber",u+side*.5,base+1.01,.055,.07,2.10,.14,0x61584c);
    fixtureBox(road,"timber",u,base+2.07,.055,1.12,.09,.17,0x62564a);
    break;
  }
  case 98: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { sheet } = _h;
    // _M9IJ / rIJnm9 (2024): the shed is open on the lane over almost its whole length; inside, the
    // public drinking-water fountain feeds two long concrete troughs; block back wall, floor of concrete.
    const road=edges[0],start=road.len*.04,end=road.len*.94;
    {
      const fl=u=>{const [x,,z]=road.at(u,0,-1.5);return ground(x,z);};
      {
        const q=[road.at(start,0,0),road.at(end,0,0),road.at(end,0,-4.5),road.at(start,0,-4.5)].map(([x,,z])=>[x,ground(x,z)+.04,z]);
        const floorShade=color(0x9b998f);
        topTri(batches.plaster,q[0],q[1],q[2],floorShade,[[0,0],[1,0],[1,1]]);
        topTri(batches.plaster,q[0],q[2],q[3],floorShade,[[0,0],[1,1],[0,1]]);
        // inner face of the block back wall and of the two gable walls, seen through the open front
        const topAt=(x,z)=>70.7428+.0013*(x+47)+.1651*(z+55)-.26;
        const top=u=>{const [x,,z]=road.at(u,0,-4.5);return topAt(x,z);};
        const back=segment([road.at(end,0,-4.55)[0],road.at(end,0,-4.55)[2]],[road.at(start,0,-4.55)[0],road.at(start,0,-4.55)[2]],-1);
        const bg=u=>{const [x,,z]=back.at(u,0,0);return ground(x,z)-.1;};
        facadePanel(back,"block",0,back.len,bg(0),bg(back.len),top(end),top(start),color(0xbcbcb4));
        const rOrient=Math.sign(road.normal[0]*road.along[1]-road.normal[1]*road.along[0])||1;
        for(const [u,dir] of [[start,rOrient],[end,-rOrient]]){
          const p0=road.at(u,0,0),p1=road.at(u,0,-4.55);
          const gw=segment([p0[0],p0[2]],[p1[0],p1[2]],dir);
          const gTop=v=>{const [x,,z]=gw.at(v,0);return topAt(x,z);};
          const gBot=v=>{const [x,,z]=gw.at(v,0);return ground(x,z)-.1;};
          facadePanel(gw,"block",0,gw.len,gBot(0),gBot(gw.len),gTop(0),gTop(gw.len),color(0xbcbcb4),.02);
        }
      }
      for(const [u0,u1] of [[road.len*.52,road.len*.66],[road.len*.68,road.len*.82]]){
        const y=fl((u0+u1)/2);
        // Concrete basins with thick mossy rims, dark still water 12 cm below.
        const w=u1-u0,c=(u0+u1)/2,wash=0xb9b5a7;
        for(const s of [-1,1]){
          fixtureBox(road,"plaster",c,y+.33,-.9+s*.39,w,.66,.12,wash);
          fixtureBox(road,"plaster",c+s*(w/2-.06),y+.33,-.9,.12,.655,.9,wash);
        }
        fixtureBox(road,"paint",c,y+.5,-.9,w-.2,.04,.7,0x20291d);
        fixtureBox(road,"iron",c,y+1.05,-1.2,.05,1.1,.05,0x4c4a45);
      }
      // Planks against the block wall, a rusty tipping cart and the orange skip (98:0, 98:1, Oct. 2024).
      for(let k=0;k<5;k++)fixtureBox(road,"timber",(start+end)/2,fl((start+end)/2)+.75+k*.24,-4.4,end-start-.3,.21,.04,color(0x4f463c).multiplyScalar(.85+.1*(k%4)));
      {
        const cu=road.len*.13,cy=fl(cu),au=road.len*.915,ay=fl(au);
        for(const s of [-1,1]){
          fixtureBox(road,"paint",cu,cy+.72,-.95+s*.42,.95,.72,.04,0x94492f);
          fixtureBox(road,"paint",cu+s*.47,cy+.72,-.95,.04,.72,.84,0x8b432b);
          fixtureBox(road,"iron",cu+s*.35,cy+.18,-.95,.08,.36,.7,0x55504a);
          fixtureBox(road,"paint",au,ay+.62,-1.5+s*.36,.9,.42,.04,0x6e4a38);
          fixtureBox(road,"paint",au+s*.44,ay+.62,-1.5,.04,.42,.72,0x64422f);
          fixtureBox(road,"timber",au+s*.36,ay+.2,-1.5,.09,.42,.6,0x6d6152);
        }
        fixtureBox(road,"paint",cu,cy+.42,-.95,.9,.05,.8,0x8f4227);
        fixtureBox(road,"paint",au,ay+.43,-1.5,.86,.05,.7,0x5a3b2b);
      }
      const fu=road.len*.86,fy=fl(fu);
      fixtureBox(road,"plaster",fu,fy+.65,-.55,.42,1.3,.42,0xd4d1c7);
      fixtureBox(road,"iron",fu,fy+1.0,-.32,.05,.05,.25,0x5a5c58);
      fixtureBox(road,"paint",fu,fy+.75,-.33,.24,.14,.01,0x8a3b2c);
    }
    const roofAt=(x,z)=>70.7428+.0013*(x+47)+.1651*(z+55);
    const at=(u,d)=>{const [x,,z]=road.at(u,0,d);return [x,roofAt(x,z)-.11,z];};
    beam("timber",at(start,.02),at(end,.02),.22,0x77695a);
    // Eave plank, and the new sheets laid over the lower half of the rusty roof (PCRS orthophoto).
    beam("timber",at(-.25,.58),at(road.len+.2,.58),.2,0x74665a,false,.045);
    {
      const over=(u,d)=>{const [x,,z]=road.at(u,0,d);return [x,roofAt(x,z)+.03,z];};
      sheet("zinc",over(road.len*.14,-1.75),over(road.len+.15,-1.75),over(road.len+.15,.6),over(road.len*.14,.6),0xd5dadb,"double");
    }
    {
      // Painted block pillar at the upper end.
      const [x,y,z]=at(end-.2,-.05),b=ground(x,z)-.1;
      for(let k=0,h=b;h<y-.1;k++,h+=.2)box("plaster",x,h+.1,z,.4-.02*(k%2),.19,.4-.02*((k+1)%2),.06,k%3?0xd9d6cc:0xc9c5b9);
    }
    for(const u of [start+.08,mix(start,end,.33),mix(start,end,.66)]){
      const [x,y,z]=at(u,.025);
      beam("timber",[x,ground(x,z)-.10,z],[x,y,z],.055,0x84755f,true);
      beam("timber",at(u,.30),at(u,-2.1),.12,0x736655);
    }
    for(const u of [start+.07,end-.07]){
      const [x,,z]=at(u,-.04);
      beam("timber",[x,ground(x,z)+.70,z],at(u+(u<(start+end)/2?.39:-.39),-.04),.08,0x82715b);
    }
    break;
  }
  case 13: {
    const { face, door } = _h;
    const e=face(-.99,-.15),downhill=face(-.29,.96);
    facadePanel(e,"stone",0,e.len,81.43,81.43,83.27,83.52,color(0xb2aea0),.025);
    fixtureBox(e,"paint",e.len*.50,83.02,.045,e.len*.44,.54,.04,0x302d24);
    door(downhill,.61,76.69,3.15,1.97,0x42362d);
    fixtureBox(downhill,"timber",downhill.len*.61,78.74,.20,3.33,.17,.38,0x695444);
    break;
  }
  case 68: {
    // 409ewN / g8488f (2024): at the south end of the pink lane wall a rubble-stone round arch opens on
    // the cellar steps, below the white door of 69; the stone shows in the lower part of the wall.
    const L=segment([-107.6,-79.1],[-108.5,-86.2],1),g=u=>{const [x,,z]=L.at(u,0,.3);return ground(x,z);};
    facadePanel(L,"stone",0,2.7,g(0)-.25,g(2.7)-.25,g(0)+1.25,g(2.7)+1.1,color(0xb9b5aa),.025);
    // 409ewN / -c2rDM / eoPnMS (2024): only the southern 2.7 m of the strip is the pink block; the rest
    // is the open porch of 69 under the same roof: a sunken flagged court at lane level in front of the
    // glazed doors (u 2.7-4.5), a red-railed stair up to a raised porch on a rubble plinth with a small
    // cellar door (u 4.5-7.16), timber posts, and an upper balcony with the same carved red boards.
    {
      const B=segment([-105.4,-79.4],[-106.3,-86.5],1),red=0xa0552e,carved=shapedBaluster();
      const floor=77.9,upper=80.36,eaves=82.42,court=g(3.6)+.02;
      const cross=u=>segment(B.at(u,0).filter((_,k)=>k!==1),L.at(u,0).filter((_,k)=>k!==1),-1);
      // Pink end wall of the block, seen from the porch; boards above the upper balcony.
      const P=cross(2.7);
      facadePanel(P,"plaster",0,P.len,court-.2,court-.2,upper,upper,color(0xd88e99));
      facadePanel(P,"timber",0,P.len,upper,upper,eaves+.3,eaves+.3,color(0xb98a5c));
      fixtureBox(P,"timber",P.len*.42,floor+1.02,.05,.86,2.02,.07,0x6b4a35);
      fixtureBox(P,"timber",P.len*.42,floor+2.16,.22,1.1,.07,.42,0x5d4433);
      fixtureBox(P,"paint",P.len*.78,floor+1.55,.04,.36,.36,.03,0x9c3f35);
      // Back wall of the porch (front of 69): rubble up to the balcony, boards above.
      facadePanel(B,"stone",2.7,7.16,court-.2,court-.2,upper,upper,color(0xb3ab9c),.04);
      facadePanel(B,"timber",2.7,7.16,upper,upper,eaves+.3,eaves+.3,color(0xa47a52),.04);
      // The porch is also open at its north end (eoPnMS): the plinth is a solid rubble block.
      const Nw=segment([-108.5,-86.2],[-106.3,-86.5],1);
      // Court flags, raised porch on its rubble plinth, and the plinth face towards the court.
      fixtureBox(L,"stone",3.6,court,-1.1,1.8,.06,2.2,0xb9b2a5);
      facadePanel(L,"stone",4.5,7.16,g(4.5)-.25,g(7.16)-.25,floor,floor,color(0xb3ab9c),.02);
      fixtureBox(L,"stone",5.83,(court-.2+floor)/2,-1.1,2.66,floor-court+.2,2.2,0xa9a091);
      fixtureBox(L,"timber",6.35,g(6.35)+.47,.05,.72,.9,.06,0x5d4a39);
      // Stair from the court up to the porch along the lane face, red carved rail on its open side.
      const n=8,run=1.55/n,rise=(floor-court)/n;
      for(let k=0;k<n;k++){
        const u=2.95+(k+.5)*run,top=court+(k+1)*rise;
        fixtureBox(L,"stone",u,(court+top)/2,-.55,run+.01,top-court,.9,0xb6afa3);
      }
      // Timber ceiling under the upper balcony and under the roof.
      fixtureBox(L,"timber",4.93,upper-.07,-1.1,4.46,.14,2.2,0x7b5c43);
      fixtureBox(L,"timber",4.93,eaves,-1.1,4.46,.06,2.2,0x6e5442);
      const oak=0x6a5140;
      for(const [u,y0] of [[2.8,court],[4.5,court],[7.05,floor]])
        fixtureBox(L,"timber",u,(y0+eaves)/2,-.1,.19,eaves-y0,.19,oak);
      fixtureBox(Nw,"timber",.12,(floor+eaves)/2,-.1,.19,eaves-floor,.19,oak);
      // Raking braces from the posts to the eaves beam and to the balcony beam (eoPnMS / 409ewN).
      beam("timber",L.at(4.6,eaves-.05,-.06),L.at(6.95,eaves-.05,-.06),.17,oak);
      for(const [u,s] of [[4.5,1],[7.05,-1],[2.8,1]])
        beam("timber",L.at(u+s*.05,eaves-.95,-.1),L.at(u+s*.85,eaves-.08,-.1),.11,oak);
      beam("timber",Nw.at(.15,upper-.95,-.1),Nw.at(1.05,upper-.1,-.1),.11,oak);
      const rail=(S,u0,u1,y0,y1)=>{
        beam("timber",S.at(u0,y0+.95,-.08),S.at(u1,y1+.95,-.08),.07,red);
        beam("timber",S.at(u0,y0+.08,-.08),S.at(u1,y1+.08,-.08),.06,red);
        const k=Math.max(2,Math.round(Math.hypot(u1-u0,y1-y0)/.23));
        for(let j=0;j<k;j++){
          const t=(j+.5)/k,[x,,z]=S.at(mix(u0,u1,t),0,-.08);
          object(carved,"timber",x,mix(y0,y1,t)+.52,z,.2,.78,.045,S.yaw,color(red).multiplyScalar(.92+.16*((j*7)%3)/2));
        }
      };
      rail(L,2.95,4.5,court+.15,floor);
      rail(L,4.6,6.98,floor,floor);
      rail(L,2.85,6.98,upper,upper);
      rail(Nw,.25,2.1,floor,floor);
      rail(Nw,.25,2.1,upper,upper);
      // Glazed double door to the court and red-shuttered window on the porch (back wall of 69).
      openGlazing(B,3.6,court+1.12,1.3,2.2,0x8a6646,true);
      windowFrame(B,6.0,floor+1.45,.8,1.05,0x8a6646);
      for(const s of [-1,1])fixtureBox(B,"timber",6.0+s*.68,floor+1.45,.09,.42,1.12,.06,0x9a3d33);
    }
    // Opening 2.0 m wide, crown about 1.75 m above the lane, sill below the lane (steps down).
    const c=1.6,b=g(c)-.5;
    archFace(L,c,b,2.0,2.25,"glass",0xa29d91,.05,"stone");
    archFace(L,c,b+.04,2.34,2.4,"glass",0x8f8a7f,.035,"stone");
    for(let i=0;i<3;i++)fixtureBox(L,"stone",c,g(c)-.12-i*.17,.18+i*.28,1.9,.09,.3,0xb3afa5);
    // g8488f / 409ewN: the boarded storey over the pink block juts about 0.4 m out over the lane.
    facadePanel(L,"timber",0,2.72,80.36,80.36,82.36,82.36,color(0xb98a5c),.42);
    fixtureBox(L,"timber",1.36,80.31,.21,2.72,.1,.42,0x8a6a4e);
    fixtureBox(L,"timber",.02,81.36,.21,.05,2.0,.42,0xa47a52);
    const J=segment(L.at(0,0,.42).filter((_,k)=>k!==1),L.at(L.len,0,.42).filter((_,k)=>k!==1),1);
    windowFrame(J,1.45,81.45,.5,.62,color(0x9a7450),false);
    // Small deep window in a rough stone surround above the arch.
    fixtureBox(L,"stone",1.55,78.95,.04,.78,.66,.09,0x9d978b);
    fixtureBox(L,"timber",1.55,78.95,.07,.46,.36,.03,0x7a5c42);
    fixtureBox(L,"glass",1.55,78.95,.085,.36,.26,.02,0x2c3236);
    break;
  }
  case 46: {
    const { center, roofTop } = _site;
    const { face, window, door, chimney } = _h;
    const e=face(.45,-.89),w=e.len,back=face(-.42,.91);
    for(const [f,y,h] of [[.24,71.69,.94],[.54,72.73,1.19],[.73,73.11,1.04]]){
      window(e,f,y,.46,h,0xa58160);
    }
    for(const [f,wid,h] of [[.38,.36,2.53],[.93,.42,2.11]]){
      fixtureBox(e,"stone",w*f,71.12+h*.5,.052,wid,h,.105,0xb2a89b);
    }
    window(back,.52,73.69,.45,.91,0x99775e);
    window(back,.68,72.98,.41,.83,0x927357);
    door(back,.32,67.09,.93,1.95,0x6e5543);
    chimney(center[0]+.65,center[1]+.41,roofTop-.63,0xa49787);
    break;
  }
  case 51: {
    const { roofTop } = _site;
    const { face, window, door, chimney, sheet } = _h;
    const e=face(0,1),west=face(-1,0),w=e.len;
    // 51:0, 51:1, 51:2 (Oct. 2024): yellow render, four columns of openings on the valley front. Each has its
    // small concrete balcony with a stepped parapet, but the two middle doors of the first floor share a long
    // one with bars, and the narrow windows of the left column have none.
    const wood=0x9d7a52,body=0xeadcb0,frame=0x8a5230,honey=0xb97f49;
    const cols=[4.05,7.0,9.95,14.2];
    const parapet=(u,y)=>{
      fixtureBox(e,"plaster",u,y-.09,.42,1.5,.2,.86,body);
      fixtureBox(e,"plaster",u,y-.27,.25,1.1,.18,.5,body);
      fixtureBox(e,"plaster",u,y+.2,.80,1.5,.4,.11,body);
      for(const s of [-1,1]){
        fixtureBox(e,"plaster",u+s*.6,y+.36,.80,.3,.72,.12,body);
        fixtureBox(e,"plaster",u+s*.69,y+.28,.42,.11,.56,.78,body);
      }
      beam("iron",e.at(u-.45,y+.68,.80),e.at(u+.45,y+.68,.80),.03,0xd9d2c0,true);
    };
    const opening=(u,y,w,h,closed)=>{
      if(closed)closedShutters(e,u,y,w,h,honey);
      else openGlazing(e,u,y,w,h,frame,h>1.6);
    };
    cols.forEach((u,k)=>{
      opening(u,89.34+.98,.95,1.92,k<2);
      parapet(u,89.34);
      opening(u,86.73+.98,.95,1.92,false);
      if(k===0||k===3)parapet(u,86.73);
    });
    fixtureBox(e,"plaster",8.5,86.64,.47,5.2,.17,.94,body);
    for(const h of [.12,.95])beam("iron",e.at(5.95,86.73+h,.9),e.at(11.05,86.73+h,.9),.035,0xe4e0d4,true);
    for(let k=0;k<=34;k++)beam("iron",e.at(5.95+k*.15,86.8,.9),e.at(5.95+k*.15,87.68,.9),.016,0xe4e0d4,true);
    for(const u of [5.95,11.05])for(const h of [.12,.95])beam("iron",e.at(u,86.73+h,.05),e.at(u,86.73+h,.9),.03,0xe4e0d4,true);
    for(const y of [90.35,87.75]){
      openGlazing(e,1.95,y,.72,1.35,frame);
      fixtureBox(e,"plaster",1.95,y-.78,.09,1.1,.12,.22,0xd6cba8);
    }
    // Ground floor: the shop-like bay under its slab canopy, a window, a door.
    openGlazing(e,3.9,84.75,2.6,1.75,0x6b4630,true);
    fixtureBox(e,"stone",2.0,86.05,.55,2.3,.09,1.15,0x8f8878);
    openGlazing(e,14.2,85.0,1.15,.95,frame);
    openGlazing(e,8.6,84.55,.95,2.0,frame,true);
    facadePanel(e,"aged",0,w,83.0,83.0,83.75,83.75,color(0xb9ad8c),.02);
    // Boards under the lower roof of the right wing.
    facadePanel(e,"timber",12.75,w-.02,92.35,92.35,93.55,93.2,color(0xa7825a),.05);
    const carved=shapedBaluster();
    fittedBalcony(e,7.8,92.59,9.4,.86,wood,carved);
    carved.dispose();
    openGlazing(e,7.4,93.50,.84,1.63,frame,true);
    fittedBalcony(west,west.len*.41,88.82,west.len*.46,.93,0x8e7b64);
    fittedBalcony(west,west.len*.14,88.82,1.30,.79,0x8e7b64);
    for(const f of [.14,.31,.45,.61])openGlazing(west,west.len*f,89.70,.77,1.59,0x806d58,true);
    facadePanel(west,"stone",0,west.len*.60,83.11,83.11,91.59,91.59,color(0xa29b8d),.019);
    const carport=west.len*.716,h=86.81,d=4.50;
    fixtureBox(west,"plaster",carport,h,d*.47,4.94,.24,d,0xd2cabc);
    const entry=carport+2.27;
    for(const depth of [.24,d-.24]){
      const [x,,z]=west.at(entry,0,depth),y=ground(x,z)-.22;
      beam("plaster",[x,y,z],[x,h-.10,z],.20,0xc1b9ab);
    }
    const rear=carport-2.43;
    const pa=west.at(rear,0,0),pb=west.at(rear,0,d-.12);
    const back=segment([pa[0],pa[2]],[pb[0],pb[2]],1);
    facadePanel(back,"stone",0,back.len,84.04,84.03,h-.10,h-.10,color(0x776e61));
    const garden=segment([-101.31,-126.90],[-97.46,-127.91],-1);
    const end0=ground(-101.31,-126.90),end1=ground(-97.46,-127.91);
    facadePanel(garden,"stone",0,garden.len,end0-.30,end1-.30,end0+.48,end1+.48,color(0xaaa094));
    for(const y of [.54,1.26])beam("iron",garden.at(0,end0+y),garden.at(garden.len,end1+y),.034,0x766b60);
    for(const f of [0,.5,1]){
      const y=mix(end0,end1,f),u=garden.len*f;
      beam("iron",garden.at(u,y+.44),garden.at(u,y+1.29),.045,0x766b60);
    }
    const lean=west.len*.095,leanDepth=2.92;
    const near=88.85,far=88.04,halfSpan=1.48;
    sheet("zinc",west.at(lean-halfSpan,near,.025),west.at(lean+halfSpan,near,.025),
      west.at(lean+halfSpan,far,leanDepth),west.at(lean-halfSpan,far,leanDepth),0x807267,"double");
    for(const side of [-1,1]){
      const u=lean+side*(halfSpan-.13);
      const [x,,z]=west.at(u,0,leanDepth-.16);
      const foot=ground(x,z)-.20;
      beam("timber",[x,foot,z],[x,far,z],.16,0x73604e);
    }
    door(west,.48,86.02,.94,2.02,0x66594a);
    window(west,.20,87.38,1.21,1.15,0x756857);
    chimney(-88.25,-137.6,roofTop-.59,0x9f8973);
    break;
  }
  }
  return true;
}
