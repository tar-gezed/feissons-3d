import * as T from "three";
import { trough, waterJet } from "../trough.js";
import { clamp, color, mix, noise, seedRandom, smooth } from "../../core/utils.js";
import { ball, beam, benchAt, bottomTri, box, facadePanel, fixtureBox, groundPolygon, rectEdge, segment, topTri } from "../primitives.js";
import { signBoard } from "../signBoards.js";
import { getBuildingContext } from "../context.js";

export function makeCrossFence(points, context = null) {
  const { ground } = getBuildingContext(context);
  const nodes=[];
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],segments=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.61));
    for(let j=0;j<segments;j++)nodes.push([mix(a[0],b[0],j/segments),mix(a[1],b[1],j/segments)]);
  }
  nodes.push(points.at(-1));
  for(const [x,z] of nodes){
    const y=ground(x,z);
    beam("iron",[x,y-.22,z],[x,y+1.00,z],.037,0x62685e,true);
  }
  for(let i=1;i<nodes.length;i++){
    const a=nodes[i-1],b=nodes[i],segments=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.15);
    const rail=(t,h)=>{const x=mix(a[0],b[0],t),z=mix(a[1],b[1],t);return [x,ground(x,z)+h,z];};
    for(const h of [.08,.50,.96]){
      for(let j=0;j<segments;j++)beam("iron",rail(j/segments,h),rail((j+1)/segments,h),h>.8?.017:.009,0x646960,true);
    }
    for(let j=-3;j<segments;j++){
      const a=clamp(j/segments),b=clamp((j+4)/segments);
      const lo=.09+(a*segments-j)*.215,hi=.09+(b*segments-j)*.215;
      beam("iron",rail(a,lo),rail(b,hi),.0048,0x757b70,true);
      beam("iron",rail(a,1.04-lo),rail(b,1.04-hi),.0048,0x757b70,true);
    }
  }
}

export function addCrossPines(context = null) {
  const { batches, ground } = getBuildingContext(context);
  const random=seedRandom(129106);
  for(const [x,z,h,r] of [[-489.12,-673.62,10.3,2.6],[-484.75,-672.40,9.4,2.23],
    [-485.28,-683.05,8.8,2.62],[-484.72,-678.8,6.5,2.1]]){
    const y=ground(x,z);
    const lean=[.27*(random()-.5),.37*(random()-.5)];
    const point=(t)=>[x+lean[0]*t,y+t*h,z+lean[1]*t];
    for(let i=0;i<8;i++)beam("timber",point(i/8),point((i+1)/8),(.20+h*.013)*(1-.83*i/8),i<4?0x675446:0x78513a,true);
    for(let i=0;i<18;i++){
      const t=.37+i*.033,base=point(t),a=i*2.39+random()*.44;
      const len=r*(1-.74*(t-.32))*(.54+random()*.57);
      const tip=[base[0]+Math.cos(a)*len,base[1]+.25+random()*.54,base[2]+Math.sin(a)*len];
      beam("timber",base,tip,.073*(1-t*.65),0x6b5440,true);
      for(let j=0;j<5;j++){
        const q=(j+1)/6;
        const P=base.map((n,k)=>mix(n,tip[k],q));
        for(const sign of [-1,1]){
          const b=a+sign*(.33+random()*.7),w=(.37+random()*.38)*(1-q*.50);
          const end=[P[0]+Math.cos(b)*w,P[1]+.16+random()*.20,P[2]+Math.sin(b)*w];
          beam("timber",P,end,.014,0x6e6047);
          for(let k=0;k<17;k++){
            const t=random()*.90+.18;
            const root=P.map((v,i)=>mix(v,end[i],t));
            const c=b+(random()-.5)*2.3, l=.07+random()*.17;
            const wide=.012+random()*.025,cs=Math.cos(c),sn=Math.sin(c);
            const mid=[root[0]+cs*l*.5,root[1]+.04,root[2]+sn*l*.5];
            const needle=[root[0]+cs*l,root[1]+.08+random()*.05,root[2]+sn*l];
            const shade=color([0x455732,0x65734a,0x4e6240,0x607448,0x384c2c][k%5]);
            batches.paintThin.tri(root,[mid[0]-sn*wide,mid[1],mid[2]+cs*wide],needle,shade,[[0,0],[.5,1],[1,0]]);
            batches.paintThin.tri(root,needle,[mid[0]+sn*wide,mid[1]+wide,mid[2]-cs*wide],shade,[[0,0],[1,0],[.5,1]]);
          }
        }
      }
    }
  }
}

export function crossPlatform(context = null) {
  const { geo, batches, architecture, ground, physical } = getBuildingContext(context);
  const [x,z]=geo.landmarks.cross,y=ground(x,z);
  const yaw=.23, height=3.72, armY=2.67;
  const xy=(a,b)=>[x+Math.cos(yaw)*a+Math.sin(yaw)*b,z-Math.sin(yaw)*a+Math.cos(yaw)*b];
  const place=(a,b,h)=>{const [xx,zz]=xy(a,b);return [xx,y+h,zz];};
  const west=[[-489.08,-671.15],[-489.05,-673.85],[-488.72,-676.50],[-488.97,-678.85],[-489.16,-680.45],[-489.11,-681.90],[-488.68,-682.82]];
  const east=[[-485.18,-670.80],[-485.35,-673.72],[-485.51,-676.16],[-485.75,-678.60],[-485.79,-680.72],[-485.83,-681.88],[-486.31,-682.86]];
  const tip=[[-488.14,-683.30],[-487.39,-683.43],[-486.79,-683.21]];
  const pad=[...west,...tip,...east.slice().reverse()];
  groundPolygon(pad,batches.gravelGround,color(0xc1ad8f),.019,.23);
  box("timber",x,y+height*.5-.018,z,.237,height,.228,yaw,0x504942);
  box("timber",x,y+armY,z,1.72,.201,.224,yaw,0x494744);
  for(const u of [-.079,.074]){
    beam("timber",place(u,.119,.68),place(u,.119,height-.12),.007,0x797068);
  }
  box("iron",x,y+.265,z,.254,.57,.253,yaw,0xa9a8a2);
  for(const h of [.13,.48]){
    box("iron",x,y+h,z,.276,.054,.275,yaw,0x575553);
    for(const a of [-.082,.082])beam("iron",place(a,.131,h),place(a,.151,h),.022,0x766658,true);
  }
  const [tx,tz]=[-488.40,-681.57];
  const ty=ground(tx,tz), top=188.625;
  const at=(a,b,h)=>[tx+a*.94+b*.34,h,tz-a*.34+b*.94];
  const shape=[[-.54,.17],[.54,.17],...Array.from({length:15},(_,i)=>{
    const a=i*Math.PI/14;return [.54*Math.cos(a),.17-.65*Math.sin(a)];
  })];
  for(let i=1;i<shape.length;i++){
    const [a,b]=shape[i-1],[c,d]=shape[i];
    if(Math.hypot(a-c,b-d)<.01)continue;
    const shade=color(0xb9aa95).lerp(color(0x837c70),noise(i*8.9)*.39);
    batches.stone.quad(at(a,b,ty-.095),at(c,d,ty-.095),at(c,d,top-.073),at(a,b,top-.073),shade);
    batches.iron.quad(at(a*1.065,b*1.065,top-.076),at(c*1.065,d*1.065,top-.076),at(c*1.065,d*1.065,top),at(a*1.065,b*1.065,top),color(0x886554));
    topTri(batches.paint,at(0,0,top),at(a*1.065,b*1.065,top),at(c*1.065,d*1.065,top),color(0xe3dfcb),[[.5,.5],[0,0],[1,1]]);
  }
  const chart=document.createElement("canvas");chart.width=600;chart.height=410;
  const ctx=chart.getContext("2d"),cw=chart.width,ch=chart.height;
  ctx.fillStyle="#e6e0c6";ctx.fillRect(0,0,cw,ch);
  ctx.beginPath();ctx.ellipse(cw*.5,ch*.94,cw*.478,ch*.89,0,Math.PI,2*Math.PI);
  ctx.closePath();ctx.fillStyle="#708864";ctx.fill();
  ctx.beginPath();ctx.ellipse(cw*.5,ch*.93,cw*.387,ch*.66,0,Math.PI,2*Math.PI);
  ctx.closePath();ctx.fillStyle="#e6e0c6";ctx.fill();
  const rnd=seedRandom(1389);
  for(let row=0;row<4;row++){
    const y=ch*.53+row*29;
    ctx.beginPath();ctx.moveTo(69+row*8,y+16);
    for(let i=0;i<28;i++)ctx.lineTo(69+row*8+i*(460-row*12)/27,y-(i%3?11:29)*rnd());
    ctx.lineTo(531-row*8,y+32);ctx.lineTo(69+row*8,y+32);ctx.closePath();
    ctx.fillStyle=["#beb6a6","#b3aa99","#a59c8d","#998e81"][row];ctx.fill();
    ctx.strokeStyle="#655d50";ctx.lineWidth=1;ctx.stroke();
  }
  ctx.fillStyle="#625749";ctx.textAlign="center";ctx.font="bold 18px Georgia";
  ctx.fillText("TABLE D’ORIENTATION",cw*.5,ch*.735);
  ctx.font="12px Georgia";ctx.fillText("LA CROIX DE FEISSONS",cw*.5,ch*.797);
  const tex=new T.CanvasTexture(chart);tex.colorSpace=T.SRGBColorSpace;
  const cap=new T.BufferGeometry(),vertices=[],uv=[];
  const add=(a,b)=>{
    vertices.push(...at(0,0,top+.005),...at(a[0]*1.061,a[1]*1.061,top+.005),...at(b[0]*1.061,b[1]*1.061,top+.005));
    for(const [u,v] of [[0,0],a,b])uv.push(.5+u/1.10,(.18-v)/.66);
  };
  for(let i=1;i<shape.length;i++)add(shape[i-1],shape[i]);
  cap.setAttribute("position",new T.Float32BufferAttribute(vertices,3));cap.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  cap.computeVertexNormals();
  const tableChart=new T.Mesh(cap,physical({map:tex,roughness:.72,side:T.FrontSide}));
  tableChart.receiveShadow=true;architecture.add(tableChart);
  for(let i=0;i<39;i++){
    const a=(i+.2)/39*Math.PI,j=i%6;
    const pos=at(.53*Math.cos(a),.15-.63*Math.sin(a),ty+.12+j*.124);
    ball("stone",...pos,.068+noise(i*.3)*.06,.050+noise(i*.7)*.024,.074,.3*i,
      [0xab9b82,0x8c8779,0xbfb29b,0x8e8271][i%4]);
  }
  makeCrossFence([...west, ...tip, ...east.slice().reverse()], context);
  const seat=[-486.09,-678.68];
  benchAt(...seat,-Math.PI/2,ground(...seat));
  for(const [x,z,yaw] of [[-485.11,-669.88,.29],[-485.50,-671.26,.29]]){
    const y=ground(x,z);
    box("timber",x,y+.40,z,.113,.92,.105,yaw,0x9f8b71);
  }
  for(const h of [.29,.53,.77]){
    beam("timber",[-485.11,ground(-485.11,-669.88)+h,-669.88],[-485.50,ground(-485.50,-671.26)+h,-671.26],.072,0xa9977d);
  }
  addCrossPines(context);
}

export function cupuleStones(context = null) {
  const { geo, batches, terrainGrids } = getBuildingContext(context);
  const [cx,cz]=geo.landmarks.cupules;
  const {outline,pits,grooves}=geo.stoneSurvey;
  const rng=seedRandom(362013),theta=-.79,c=Math.cos(theta),s=Math.sin(theta);
  const toWorld=(u,v)=>[cx+c*u-s*v,cz+s*u+c*v];
  const stoneGrid=terrainGrids.get("stone");
  function forestFloor(x,z){
    // Interpolate the same half-metre triangles used by the Charpine terrain mesh.
    const [ax,az]=stoneGrid.box;
    const i=Math.floor((x-ax)*2),j=Math.floor((z-az)*2);
    const f=(x-ax)*2-i,g=(z-az)*2-j,k=i+j*stoneGrid.w;
    const h=stoneGrid.heights,w=stoneGrid.w;
    const a=h[k],b=h[k+1],d=h[k+w],e=h[k+w+1];
    if(Math.abs(a-e)<Math.abs(d-b)){
      return f<g?a+g*(d-a)+f*(e-d):a+f*(b-a)+g*(e-b);
    }
    return f+g<1?a+f*(b-a)+g*(d-a):e+(1-f)*(d-e)+(1-g)*(b-e);
  }
  const rockDatum=forestFloor(cx,cz);
  const rawMarks=grooves.flatMap(path=>path.map((p,i)=>[p[0],p[1],path[(i+1)%path.length][0],path[(i+1)%path.length][1]]));
  const markData=new Float64Array(rawMarks.length*5);
  for(let i=0;i<rawMarks.length;i++){
    const [ax,az,bx,bz]=rawMarks[i];
    const dx=bx-ax,dz=bz-az;
    const o=i*5;
    markData[o]=ax;markData[o+1]=az;markData[o+2]=dx;markData[o+3]=dz;markData[o+4]=dx*dx+dz*dz||1;
  }
  const markLen=markData.length;
  const lichenTarget=color(0xe1dccb);
  const shadeScratch=color(0x9fa1a4);
  function stoneNoise(x,z){
    const a=Math.floor(x),b=Math.floor(z);
    const f=smooth(0,1,x-a),g=smooth(0,1,z-b);
    const n=(i,j)=>noise(i*31+j*81.17);
    return mix(mix(n(a,b),n(a+1,b),f),mix(n(a,b+1),n(a+1,b+1),f),g);
  }
  function rockPoint(u,v,r){
    // Preserve the traced engravings in the survey coordinates while shaping the front edge.
    const front=smooth(-.39,.45,v)*(.23-.52*smooth(.08,.88,u)-.22*smooth(.38,.92,-u));
    const [x,z]=toWorld(u,v+front);
    const surface=rockDatum+.135+.063*u+.159*(v+front);
    let y=Math.max(surface,forestFloor(x,z)+.059)+.009*Math.sin(u*11+v*4)+.005*Math.sin(v*24+u*10)-.025*r**10;
    let stain=1;
    for(let pi=0;pi<pits.length;pi++){
      const pit=pits[pi];
      const f=Math.hypot(pit[0]-u,pit[1]-v)/pit[2];
      if(f<1){y-=pit[2]*.46*(1-f*f)**1.55;stain=Math.min(stain,.69+.31*f);}
    }
    let d=Infinity;
    for(let m=0;m<markLen;m+=5){
      const a=markData[m],b=markData[m+1],dx=markData[m+2],dz=markData[m+3];
      const f=clamp(((u-a)*dx+(v-b)*dz)/markData[m+4]);
      const dist=Math.hypot(u-a-f*dx,v-b-f*dz);
      if(dist<d)d=dist;
    }
    if(d<.007){y-=.0032*(1-d/.007);stain*=.89+.11*d/.007;}
    const grit=stoneNoise(u*83,v*87);
    const lichen=smooth(.58,.76,stoneNoise(u*33,v*30)*.50+stoneNoise(u*11,v*13)*.39+grit*.11);
    shadeScratch.setHex(0x9fa1a4).lerp(lichenTarget,lichen*.73+grit*.12).multiplyScalar(stain);
    return {p:[x,y,z],shade:{r:shadeScratch.r,g:shadeScratch.g,b:shadeScratch.b},uv:[u*.66,v*.66]};
  }
  const bands=77,sides=176,rows=[];
  for(let j=0;j<=bands;j++){
    const row=[];
    for(let i=0;i<sides;i++){
      const a=i/sides*outline.length,k=Math.floor(a),t=a-k,f=j/bands;
      const p=outline[k],q=outline[(k+1)%outline.length];
      row.push(rockPoint(f*mix(p[0],q[0],t),f*mix(p[1],q[1],t),f));
    }
    rows.push(row);
  }
  for(let j=0;j<bands;j++)for(let i=0;i<sides;i++){
    const k=(i+1)%sides,a=rows[j][i],b=rows[j+1][i],c=rows[j+1][k],d=rows[j][k];
    topTri(batches.sandstone,a.p,b.p,c.p,b.shade,[a.uv,b.uv,c.uv]);
    if(j>0)topTri(batches.sandstone,a.p,c.p,d.p,d.shade,[a.uv,c.uv,d.uv]);
  }
  const rim=rows[bands];
  const foot=rim.map(({p:[x,_y,z]},i)=>{
    const shrink=.016+noise(i*.19)*.021;
    const fx=mix(x,cx,shrink),fz=mix(z,cz,shrink);
    return [fx,forestFloor(fx,fz)-.09,fz];
  });
  for(let i=0;i<sides;i++){
    const j=(i+1)%sides;
    const a=rim[i].p,b=rim[j].p;
    const shade=color(0x9a9a8e).lerp(color(0x65675e),noise(i*.31)*.70);
    const av=[mix(a[0],foot[i][0],.46),mix(a[1],foot[i][1],.39),mix(a[2],foot[i][2],.46)];
    const bv=[mix(b[0],foot[j][0],.46),mix(b[1],foot[j][1],.39),mix(b[2],foot[j][2],.46)];
    batches.sandstone.quad(a,b,bv,av,shade,[rim[i].uv,rim[j].uv,[rim[j].uv[0],rim[j].uv[1]+.035],[rim[i].uv[0],rim[i].uv[1]+.035]]);
    batches.sandstone.quad(av,bv,foot[j],foot[i],shade.clone().multiplyScalar(.93));
  }
  const [signX,signZ]=toWorld(-.02,-1.11),signY=forestFloor(signX,signZ);
  const signEdge=rectEdge(signX,signZ,.60,-theta);
  box("timber",signX,signY+.49,signZ,.094,1.08,.095,-theta,0x826345);
  box("timber",...signEdge.at(.30,signY+.99,.073),.60,.245,.044,-theta,0x8e806b);
  signBoard("cupules",signEdge,.30,signY+.99,.097);
  for(const [u,v,w,h,yaw] of [[.57,-1.01,.29,.21,.62],[-.9,-.64,.21,.09,.6],[1.25,-1.55,.25,.11,2.2],
      [-1.37,-.74,.22,.09,1.6],[-1.52,.43,.24,.09,2.6],[1.06,.68,.14,.05,-.3],[.48,-2.21,.23,.12,1.2]]){
    const [x,z]=toWorld(u,v),gy=forestFloor(x,z);
    ball("sandstone",x,gy-.028,z,w,h,w*.70,yaw,0x8d9386);
  }
  const root=[[.31,.98],[.44,.83],[.56,.83],[.71,.96],[.86,1.17],[1.06,1.34]];
  for(let i=1;i<root.length;i++){
    const [x,z]=toWorld(...root[i-1]),[X,Z]=toWorld(...root[i]);
    beam("timber",[x,forestFloor(x,z)+.012,z],[X,forestFloor(X,Z)+.010,Z],.041-i*.003,0x746553,true);
  }
  // Representative bare stems seen beyond the sign; the forest outside the clearing uses the survey.
  for(let i=0;i<19;i++){
    const u=(rng()-.5)*(i<7?6.2:13.1),v=-2.6-rng()*(i<7?2.8:8.0);
    const [x,z]=toWorld(u,v),y=forestFloor(x,z),h=2.9+rng()*4.2;
    const leanX=(rng()-.5)*.8,leanZ=(rng()-.5)*.8,diameter=.051+rng()*.082;
    const at=f=>[x+leanX*f,y+h*f,z+leanZ*f];
    const bark=[0xaba99e,0xb4b1a4,0x9e9d8f,0x898a82][i%4];
    let base=[x,y-.06,z];
    for(let j=0;j<4;j++){
      const top=at((j+1)*.25);
      beam("timber",base,[top[0],top[1]+.025,top[2]],diameter*(1-j*.17),bark,true);
      base=top;
    }
    for(const f of [.40,.64,.82]){
      const a=rng()*Math.PI*2,l=.34+rng()*.74,b=at(f);
      beam("timber",b,[b[0]+Math.cos(a)*l,b[1]+l*.77,b[2]+Math.sin(a)*l],diameter*.25,bark,true);
    }
  }
  const rockOutline=rim.filter((p,i)=>i%4===0).map(({p})=>p);
  const onRock=(x,z)=>{
    let inside=false;
    for(let i=0,j=rockOutline.length-1;i<rockOutline.length;j=i++){
      const [a,,b]=rockOutline[i],[c,,d]=rockOutline[j];
      if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;
    }
    return inside;
  };
  for(let i=0;i<15600;i++){
    const angle=rng()*Math.PI*2,radius=.40+rng()**1.48*(i<10400?4.9:9.0);
    const [x,z]=toWorld(Math.cos(angle)*radius,Math.sin(angle)*radius);
    if(onRock(x,z))continue;
    const gy=forestFloor(x,z);
    const size=.014+rng()*.024,width=size*(.40+rng()*.30),turn=rng()*Math.PI*2;
    const dx=Math.cos(turn),dz=Math.sin(turn);
    const point=(length,across,h)=>[x+dx*length-dz*across,gy+h,z+dz*length+dx*across];
    const a=point(-size,0,.005),b=point(0,-width,.009),c=point(size,0,.015),d=point(0,width,.007);
    const shade=color([0xb78253,0x8e603c,0xc79b66,0x8b684c,0xa5744c,0xcaaa7e][i%6]);
    const fold=point(.15*size,0,.015+rng()*.008);
    topTri(batches.paint,a,b,fold,shade,[[0,.5],[.5,0],[.5,.5]]);
    topTri(batches.paint,b,c,fold,shade,[[.5,0],[1,.5],[.5,.5]]);
    topTri(batches.paint,a,fold,d,shade.clone().multiplyScalar(.79),[[0,.5],[.5,.5],[.5,1]]);
    topTri(batches.paint,fold,c,d,shade.clone().multiplyScalar(.79),[[.5,.5],[1,.5],[.5,1]]);
  }
}

import { coveredBasins } from "./ids.js";

export { coveredBasins };

// Woodshed 44 beside the Villard oven shelter (BD TOPO BATIMENT0000000216583933), rebuilt as one designed
// lean-to. The BD TOPO footprint lies 2 m north of it, under the walnut tree; the Savoie PCRS 5 cm and
// Street View VDHGHQ / WP0wsJ (Oct. 2024) put it on the road edge, dug into the bank: an open west bay
// stacked with firewood behind a rusty pipe post, a rendered concrete pillar, then a closed east bay
// of weathered vertical planks with a white round plate. A mono-pitch roof rises gently towards the
// bank: rusted corrugated sheet over the bay, grey sheet over the closed part. On the bank west of it
// stand the "FEISSONS s/ SALINS - Le Villard" entry sign on two green posts with its flush D 89 plate,
// and the children warning triangle over its "4 ARRETS" plate mounted on the roadside (left) post.
export function addVillardWoodShed(context = null) {
  const { batches, architecture, ground, anisotropy, physical } = getBuildingContext(context);
  const A=[-56.55,262.45],d=[.9947,-.1024];
  const L=segment(A,[A[0]+d[0],A[1]+d[1]],-1),P=(u,y,v)=>L.at(u,y,v),xz=p=>[p[0],p[2]];
  const U1=6.8,UP=3.55,VN=-2.7,VS=0,floorBay=-16.95,floor=-17.35,eave=-14.92,back=-14.52;
  const roofY=v=>eave+(back-eave)*(VS-v)/(VS-VN);
  const board=color(0x7d6b57),dark=0x56483a,rust=0x7a4f37;
  const edge=(v,a,b)=>segment(xz(P(a,0,v)),xz(P(b,0,v)),-1);
  const across=u=>segment(xz(P(u,0,VS)),xz(P(u,0,VN)),1);
  // Board walls: back against the bank, both ends, the closed east bay. Planks run down to the floor.
  const back0=edge(VN+.03,0,U1),back1=edge(VN+.01,U1,0);
  for(const [a,b,f] of [[0,UP,floorBay],[UP,U1,floor]]){
    facadePanel(back0,"timber",a,b,f-.1,f-.1,roofY(VN)-.06,roofY(VN)-.06,board);
    facadePanel(back1,"timber",U1-b,U1-a,f-.1,f-.1,roofY(VN)-.06,roofY(VN)-.06,board);
  }
  for(const [u,inOff,f,east] of [[.03,.02,floorBay,false],[U1-.03,-.02,floor,true]]){
    const a0=across(u),a1=across(u+inOff);
    const e=east?segment(a0.b,a0.a,1):a0;
    const rb=east?a1:segment(a1.b,a1.a,1);
    facadePanel(e,"timber",0,e.len,f-.1,f-.1,east?roofY(VN)-.06:roofY(VS)-.06,east?roofY(VS)-.06:roofY(VN)-.06,board);
    facadePanel(rb,"timber",0,rb.len,f-.1,f-.1,east?roofY(VS)-.06:roofY(VN)-.06,east?roofY(VN)-.06:roofY(VS)-.06,board);
  }
  const front=edge(VS-.03,0,U1),frontIn=edge(VS-.05,U1,0);
  facadePanel(front,"timber",UP+.2,U1,floor-.12,floor-.12,eave-.22,eave-.22,color(0x86735d));
  facadePanel(frontIn,"timber",0,U1-UP-.2,floor-.12,floor-.12,eave-.22,eave-.22,board);
  for(let k=0;k<16;k++){
    const u=UP+.2+(k+.5)*(U1-UP-.2)/16;
    fixtureBox(front,"timber",u,(floor+eave-.24)/2,.02,.018,eave-.24-floor,.02,dark);
  }
  fixtureBox(front,"timber",(UP+U1)/2+.1,eave-.36,.06,U1-UP-.1,.14,.06,0x5d4d3e);
  for(const u of [4.25,5.9])fixtureBox(front,"iron",u,eave-.32,.09,.09,.22,.05,0x9a9a92);
  beam("paint",front.at(4.95,eave-.62,.02),front.at(4.95,eave-.62,.04),.13,0xd9d7d0,true);
  // Rendered concrete pillar between the bays, rusty pipe post and header beam on the open bay.
  fixtureBox(L,"plaster",UP+.08,(floor+eave)/2,VS-.18,.3,eave-floor,.3,0x8f8c84);
  beam("iron",P(1.85,floorBay,VS-.12),P(1.85,eave-.2,VS-.12),.045,rust,true);
  fixtureBox(L,"timber",UP/2,eave-.12,VS-.12,UP+.1,.2,.14,0x5f4f40);
  fixtureBox(L,"timber",U1/2,roofY(VS+.33)-.1,VS+.33,U1+.5,.18,.04,0x77664f);
  // Roof sheets, rusty west and grey east, with a board underside (the open bay is seen from below).
  for(const [u0,u1,mat,shade] of [[-.55,UP+.08,"rustedZinc",0x86695a],[UP+.08,U1+.3,"zinc",0x7d817c]]){
    const v0=VS+.35,v1=VN-.6,q=[P(u0,roofY(v0),v0),P(u1,roofY(v0),v0),P(u1,roofY(v1),v1),P(u0,roofY(v1),v1)];
    const uv=q.map(([x,,z])=>[x*.42,z*.39]);
    topTri(batches[mat],q[0],q[1],q[2],color(shade),[uv[0],uv[1],uv[2]]);
    topTri(batches[mat],q[0],q[2],q[3],color(shade),[uv[0],uv[2],uv[3]]);
    const w=q.map(p=>[p[0],p[1]-.04,p[2]]);
    bottomTri(batches.timber,w[0],w[1],w[2],color(0x5c4c3d),[uv[0],uv[1],uv[2]]);
    bottomTri(batches.timber,w[0],w[2],w[3],color(0x5c4c3d),[uv[0],uv[2],uv[3]]);
    for(const [a,b,aw,bw] of [[q[0],q[1],w[0],w[1]],[q[1],q[2],w[1],w[2]],[q[2],q[3],w[2],w[3]],[q[3],q[0],w[3],w[0]]]){
      batches[mat].quad(b,a,aw,bw,color(shade));
    }
  }
  // Firewood in the open bay: logs laid front to back, ends to the road, on a pair of sleepers.
  const random=seedRandom(44044);
  for(const v of [VN+.5,VS-.6])fixtureBox(L,"timber",2.05,floorBay+.05,v,2.4,.1,.1,0x4a3d31);
  for(let row=0;row<7;row++){
    let u=.95+(row%2)*.07+row*.04;
    while(u<UP-.32-row*.05){
      const r=.07+random()*.06,len=1.6+random()*.5,h=floorBay+.1+r+row*.155;
      if(h+r>eave-.35)break;
      const v1=VS-.3-random()*.15,v0=v1-len,n=7,shade=color(0xb8a48c).multiplyScalar(.6+random()*.4);
      const ring=[];for(let k=0;k<n;k++){const a=k/n*Math.PI*2,rr=r*(.8+random()*.3);ring.push([Math.cos(a)*rr,Math.sin(a)*rr]);}
      for(let k=0;k<n;k++){
        const a=ring[k],b=ring[(k+1)%n],p=(c,v)=>P(u+c[0],h+c[1],v);
        batches.timber.quad(p(a,v0),p(b,v0),p(b,v1),p(a,v1),color(0x6e5b48));
        const uvA=[.5+a[0]/(r*2.3),.5+a[1]/(r*2.3)],uvB=[.5+b[0]/(r*2.3),.5+b[1]/(r*2.3)];
        batches.logEnd.tri(P(u,h,v1+.006),p(a,v1),p(b,v1),shade,[[.5,.5],uvA,uvB]);
      }
      u+=r*2.05;
    }
  }
  // Road signs on two green posts on the bank (PCRS 5 cm: sign line around [-57.85,263.74] to [-56.88,262.56]).
  const S=segment([-57.85,263.74],[-56.88,262.56],-1),sx=S.len/2;
  const wLeft=sx-.44,wRight=sx+.44;
  // Heights from VDHGHQ / WP0wsJqQ: D 89 flush on FEISSONS s/ SALINS, A13a + 4 ARRETS on the left post.
  const yMain=-14.55,yD89=-14.195,yTri=-15.12,yArr=-15.565,yPostTop=-14.19;
  for(const w of [wLeft,wRight]){
    const [px,,pz]=S.at(w,0,-.044);
    beam("iron",[px,Math.min(ground(px,pz),-16.6)-.35,pz],[px,yPostTop,pz],.028,0x2d4a36,true);
  }
  for(const yRail of [yMain-.14,yMain+.14])
    beam("iron",S.at(wLeft-.06,yRail,-.022),S.at(wRight+.06,yRail,-.022),.012,0x4b4a43);
  for(const yClip of [yTri-.14,yTri+.04,yArr])
    beam("iron",S.at(wLeft-.045,yClip,-.022),S.at(wLeft+.045,yClip,-.022),.01,0x6e706c);
  const round=(ctx,x,y,w,h,r)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,r);};
  const roundShape=(w,h,rt,rb)=>{
    const hw=w/2,hh=h/2,s=new T.Shape();
    s.moveTo(-hw+rb,-hh);s.lineTo(hw-rb,-hh);s.quadraticCurveTo(hw,-hh,hw,-hh+rb);
    s.lineTo(hw,hh-rt);s.quadraticCurveTo(hw,hh,hw-rt,hh);
    s.lineTo(-hw+rt,hh);s.quadraticCurveTo(-hw,hh,-hw,hh-rt);
    s.lineTo(-hw,-hh+rb);s.quadraticCurveTo(-hw,-hh,-hw+rb,-hh);
    return s;
  };
  const plate=(w,y,ww,hh,draw,{cw=512,backColor="#969994",thick=.006,boxRadius=0,boxBottomRadius=0}={})=>{
    const c=document.createElement("canvas");c.width=cw;c.height=Math.round(cw*hh/ww);
    draw(c.getContext("2d"),c.width,c.height);
    const back=document.createElement("canvas");back.width=c.width;back.height=c.height;
    const b=back.getContext("2d");b.drawImage(c,0,0);b.globalCompositeOperation="source-in";b.fillStyle=backColor;b.fillRect(0,0,c.width,c.height);
    if(thick>=.012){
      const d=thick*2-.004,rt=boxRadius||hh*.08,rb=boxBottomRadius||rt;
      const g=new T.ExtrudeGeometry(roundShape(ww-.004,hh-.004,rt,rb),{depth:d,bevelEnabled:false,curveSegments:6});
      g.translate(0,0,-d/2);
      const body=new T.Mesh(g,physical({color:0x4f4c43,roughness:.82,shadowSide:T.DoubleSide}));
      body.position.set(...S.at(w,y,0));body.rotation.y=S.yaw;
      body.castShadow=true;body.receiveShadow=true;architecture.add(body);
    }
    for(const [cv,flip] of [[c,0],[back,Math.PI]]){
      const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=anisotropy(4);
      const mesh=new T.Mesh(new T.PlaneGeometry(ww,hh),physical({map:tex,alphaTest:.5,side:T.FrontSide,roughness:.62}));
      mesh.position.set(...S.at(w,y,flip?-thick:thick));mesh.rotation.y=S.yaw+flip;
      mesh.receiveShadow=true;architecture.add(mesh);
    }
  };
  plate(sx,yD89,.48,.22,(ctx,W,H)=>{
    ctx.fillStyle="#5a554a";round(ctx,0,0,W,H,[H*.16,H*.16,H*.04,H*.04]);ctx.fill();
    ctx.strokeStyle="#3f3b33";ctx.lineWidth=H*.03;round(ctx,H*.02,H*.02,W-H*.04,H-H*.04,[H*.14,H*.14,H*.03,H*.03]);ctx.stroke();
    ctx.fillStyle="#efe098";round(ctx,W*.045,H*.09,W*.91,H*.82,[H*.10,H*.10,H*.03,H*.03]);ctx.fill();
    ctx.fillStyle="#2d2720";ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.font="bold "+H*.65+"px 'Arial Narrow',Arial,sans-serif";
    ctx.save();ctx.translate(W/2,H*.54);ctx.scale(.88,1);ctx.fillText("D 89",0,0);ctx.restore();
  },{backColor:"#555346",thick:.014,boxRadius:.035,boxBottomRadius:.008});
  plate(sx,yMain,1.55,.50,(ctx,W,H)=>{
    ctx.fillStyle="#59554b";round(ctx,0,0,W,H,H*.09);ctx.fill();
    ctx.strokeStyle="#444139";ctx.lineWidth=H*.02;round(ctx,H*.01,H*.01,W-H*.02,H-H*.02,H*.08);ctx.stroke();
    ctx.fillStyle="#f3f2ec";round(ctx,H*.055,H*.055,W-H*.11,H-H*.11,H*.065);ctx.fill();
    ctx.strokeStyle="#cc2b29";ctx.lineWidth=H*.064;round(ctx,H*.105,H*.105,W-H*.21,H-H*.21,H*.045);ctx.stroke();
    ctx.fillStyle="#26282a";ctx.textBaseline="alphabetic";ctx.textAlign="left";
    const big="bold "+H*.36+"px 'Arial Narrow',Arial,sans-serif",sup="bold "+H*.16+"px 'Arial Narrow',Arial,sans-serif";
    ctx.font=big;const wF=ctx.measureText("FEISSONS").width,wSa=ctx.measureText("SALINS").width;
    ctx.font=sup;const wSup=ctx.measureText("S").width;
    const gap=H*.08,slashW=H*.14,wMid=wSup+slashW*.55,total=wF+gap+wMid+gap+wSa;
    const maxW=W-H*.44,sxText=Math.min(.88,maxW/total);
    ctx.save();ctx.translate(W/2,0);ctx.scale(sxText,1);
    let x=-total/2;
    ctx.font=big;ctx.fillText("FEISSONS",x,H*.51);x+=wF+gap;
    ctx.font=sup;ctx.fillText("S",x,H*.36);
    ctx.strokeStyle="#26282a";ctx.lineWidth=H*.024;ctx.lineCap="round";
    ctx.beginPath();ctx.moveTo(x+wSup+slashW*.45,H*.24);ctx.lineTo(x+wSup*.35,H*.53);ctx.stroke();
    x+=wMid+gap;
    ctx.font=big;ctx.fillText("SALINS",x,H*.51);
    ctx.restore();
    // "Le Villard" in italic condensed sans-serif with generous tracking.
    const sub="Le Villard",track=H*.036;
    ctx.font="italic 600 "+H*.23+"px 'Arial Narrow',Arial,sans-serif";ctx.fillStyle="#2c2e30";
    let subW=0;for(let i=0;i<sub.length;i++)subW+=ctx.measureText(sub[i]).width+(i<sub.length-1?track:0);
    ctx.save();ctx.translate(W/2,0);ctx.scale(.90,1);
    let cx=-subW/2;
    for(const ch of sub){ctx.fillText(ch,cx,H*.80);cx+=ctx.measureText(ch).width+track;}
    ctx.restore();
  },{cw:1024,backColor:"#555346",thick:.014,boxRadius:.045});
  plate(wLeft,yTri,.68,.59,(ctx,W,H)=>{
    const tri=(pts,r)=>{
      ctx.beginPath();
      for(let i=0;i<3;i++){
        const p0=pts[(i+2)%3],p1=pts[i],p2=pts[(i+1)%3];
        if(i===0){const dx=p1[0]-p0[0],dy=p1[1]-p0[1],l=Math.hypot(dx,dy);ctx.moveTo(p0[0]+dx/l*r,p0[1]+dy/l*r);}
        ctx.arcTo(p1[0],p1[1],p2[0],p2[1],r);
      }
      ctx.closePath();
    };
    const inset=(pts,d)=>pts.map((p,i)=>{
      const a=pts[(i+2)%3],b=pts[(i+1)%3],va=[a[0]-p[0],a[1]-p[1]],vb=[b[0]-p[0],b[1]-p[1]];
      const la=Math.hypot(...va),lb=Math.hypot(...vb);
      const bx=va[0]/la+vb[0]/lb,by=va[1]/la+vb[1]/lb,bl=Math.hypot(bx,by),k=d/Math.sin(Math.acos((va[0]*vb[0]+va[1]*vb[1])/(la*lb))/2);
      return [p[0]+bx/bl*k,p[1]+by/bl*k];
    });
    const outer=[[W/2,H*.02],[W*.975,H*.975],[W*.025,H*.975]];
    const redPts=inset(outer,H*.034),inner=inset(outer,H*.112);
    ctx.fillStyle="#f5f4f0";tri(outer,H*.07);ctx.fill();
    ctx.fillStyle="#d6352c";tri(redPts,H*.045);ctx.fill();
    ctx.fillStyle="#f5f4f0";tri(inner,H*.022);ctx.fill();
    // French A13a two children walking hand in hand: taller boy left, smaller girl in flared skirt right.
    ctx.fillStyle="#1e2022";ctx.strokeStyle="#1e2022";ctx.lineCap="round";ctx.lineJoin="round";
    ctx.beginPath();ctx.arc(W*.44,H*.455,H*.040,0,Math.PI*2);ctx.fill();
    ctx.lineWidth=H*.042;ctx.beginPath();ctx.moveTo(W*.435,H*.510);ctx.lineTo(W*.435,H*.650);ctx.stroke();
    ctx.lineWidth=H*.028;ctx.beginPath();
    ctx.moveTo(W*.425,H*.530);ctx.lineTo(W*.350,H*.615);
    ctx.moveTo(W*.445,H*.530);ctx.lineTo(W*.512,H*.595);
    ctx.moveTo(W*.428,H*.645);ctx.lineTo(W*.392,H*.805);
    ctx.moveTo(W*.442,H*.645);ctx.lineTo(W*.485,H*.795);ctx.stroke();
    ctx.beginPath();ctx.arc(W*.575,H*.530,H*.032,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.moveTo(W*.560,H*.568);ctx.lineTo(W*.590,H*.568);ctx.lineTo(W*.616,H*.710);ctx.lineTo(W*.535,H*.710);ctx.closePath();ctx.fill();
    ctx.lineWidth=H*.022;ctx.beginPath();
    ctx.moveTo(W*.560,H*.580);ctx.lineTo(W*.512,H*.595);
    ctx.moveTo(W*.590,H*.580);ctx.lineTo(W*.632,H*.638);
    ctx.moveTo(W*.560,H*.705);ctx.lineTo(W*.532,H*.805);
    ctx.moveTo(W*.592,H*.705);ctx.lineTo(W*.622,H*.795);ctx.stroke();
  });
  plate(wLeft,yArr,.70,.21,(ctx,W,H)=>{
    ctx.fillStyle="#f5f4f0";round(ctx,0,0,W,H,H*.18);ctx.fill();
    ctx.strokeStyle="#c6c6c0";ctx.lineWidth=H*.025;round(ctx,H*.015,H*.015,W-H*.03,H-H*.03,H*.165);ctx.stroke();
    ctx.fillStyle="#242628";ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.font="bold "+H*.64+"px 'Arial Narrow',Arial,sans-serif";
    const sxArr=Math.min(.92,(W*.88)/ctx.measureText("4 ARRETS").width);
    ctx.save();ctx.translate(W/2,H*.54);ctx.scale(sxArr,1);ctx.fillText("4 ARRETS",0,0);ctx.restore();
  });
}

/** Fountain that no photograph shows: stone trough on a rubble base, spout on a post of larch, as in the pastures around. */
export function basin(x, z, context = null) {
  const { ground } = getBuildingContext(context), yaw = 0.12, low = ground(x, z), rim = low + 0.62, [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  const at = (u, v, y) => [x + c * (u - 1.1) + s * (v - 0.36), y, z - s * (u - 1.1) + c * (v - 0.36)];
  box("stone", x, low + 0.05, z, 1.86, 0.36, 0.6, yaw, 0x8d8a82);
  trough(at, { length: 2.2, width: 0.72, top: rim, foot: low + 0.22, wall: 0.11, lean: 0.05, floor: rim - 0.3, water: rim - 0.07, spout: [at(1.1, 0.42)[0], at(1.1, 0.42)[2]], shade: 0x8f8c82, inside: 0x4c4b3c });
  beam("timber", at(1.1, 0.88, low - 0.3), at(1.12, 0.88, low + 1.18), 0.085, 0x9a8a72, true);
  beam("paint", at(1.11, 0.9, low + 0.98), at(1.1, 0.42, low + 0.94), 0.022, 0x6a4a38, true);
  waterJet(at(1.1, 0.42, low + 0.92), at(1.1, 0.42, rim - 0.07));
}
