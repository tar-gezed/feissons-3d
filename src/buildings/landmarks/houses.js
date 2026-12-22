import * as T from "three";
import { color, mix, noise, vector } from "../../core/utils.js";
import {
  ball,
  beam,
  bottomTri,
  box,
  facadePanel,
  fittedBalcony,
  fixtureBox,
  groundPolygon,
  gutterEdge,
  openGlazing,
  polygonSurface,
  rectEdge,
  roofSurface,
  segment,
  signedArea,
  topTri,
  windowFrame,
} from "../primitives.js";
import { addReconstructedRoof, emitOrientedStep, planesHeightAt } from "../roofs.js";
import { bindBuildings, getBuildingContext } from "../context.js";

export function addFarmAboveVillard(ctx = null) {
  const { geo, batches, ground } = ctx ? bindBuildings(ctx) : getBuildingContext();
  const {planes,walls,steps}=geo.farm101;
  const toWorld=([x,z,y])=>[x,y,z];
  const uv=([x,y,z])=>[(x*.5522+z*.8337)*.27,(-x*.8337+z*.5522)*.31+y*.08];
  // Savoie PCRS 5 cm: mid blue-grey steel sheet on every plane (the darker planes read navy).
  const roofColors=[0x8a9ba6,0x9aa9b2,0x8e9fa9,0x9aa9b2,0x92a3ad,0x95a5af,0x90a0aa];
  const measuredSlopes=[
    [-.0019,-.3098,47.0816],[-.0019,-.3031,44.1685],
    [-.0013,-.2943,46.1162],[-.0003,-.2871,39.9351]
  ];
  const rows=[
    [0,-20.87,11.88,-8.05,-3.88,20],[0,15.82,39.10,-8.05,-3.88,14],
    [1,-46.95,-17.75,.48,4.53,18],[1,-47.02,-17.75,7.06,11.16,18],
    [2,-10.25,13.73,3.27,7.62,15],[2,-10.25,13.73,11.49,15.77,15],
    [2,16.08,34.89,.44,3.28,12],[3,17.31,35.71,7.57,11.54,12]
  ];
  // The orthophoto resolves discrete dark strips across the south-facing sheets.
  // Their construction is unclear from above, so reproduce the visible footprints.
  for(const [plane,u0,u1,v0,v1,count] of rows){
    const [a,b,c]=measuredSlopes[plane];
    const at=(u,v,lift)=>[255.4+.5522*u-.8337*v,a*u+b*v+c+lift,344.5+.8337*u+.5522*v];
    const patch=(ua,ub,va,vb,lift,shade)=>{
      const p=at(ua,va,lift),q=at(ub,va,lift),r=at(ub,vb,lift),s=at(ua,vb,lift);
      topTri(batches.paint,p,q,r,shade,[[0,0],[1,0],[1,1]]);
      topTri(batches.paint,p,r,s,shade,[[0,0],[1,1],[0,1]]);
    };
    const width=(u1-u0)/count;
    for(let j=0;j<count;j++){
      const lo=u0+width*j+.12,hi=u0+width*(j+1)-.10;
      patch(lo,hi,v0,v1,.069,color(0x8e959b));
      patch(lo+.045,hi-.045,v0+.052,v1-.052,.082,color(0x414c5a).multiplyScalar(.90+.17*noise(j*3.2+v0)));
    }
  }
  const drop=([x,y,z])=>[x,y-.06,z];
  const roofEdges=new Map();
  const edgeKey=(p,q)=>{const ka=p.map(v=>v.toFixed(3)).join(","),kb=q.map(v=>v.toFixed(3)).join(",");return ka<kb?`${ka}|${kb}`:`${kb}|${ka}`;};
  for(const [j,vertices] of planes.entries()){
    const shade=color(roofColors[j]);
    const underShade=shade.clone().multiplyScalar(.8);
    for(let i=0;i<vertices.length;i+=9){
      const a=toWorld(vertices.slice(i,i+3)),b=toWorld(vertices.slice(i+3,i+6)),c=toWorld(vertices.slice(i+6,i+9));
      topTri(batches.zinc,a,b,c,shade,[uv(a),uv(b),uv(c)]);
      bottomTri(batches.zinc,drop(a),drop(b),drop(c),underShade,[uv(a),uv(b),uv(c)]);
      for(const [p,q] of [[a,b],[b,c],[c,a]]){
        const k=edgeKey(p,q);
        if(roofEdges.has(k))roofEdges.delete(k);
        else roofEdges.set(k,[p,q,shade]);
      }
    }
  }
  for(const [a,b,shade] of roofEdges.values()){
    const c=drop(b),d=drop(a);
    const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz);
    let flip=false,skip=false;
    if(len>1e-6){
      const nx=dz/len,nz=-dx/len,mx=(a[0]+b[0])*.5,mz=(a[2]+b[2])*.5;
      for(const dist of [.08,.25,.55]){
        const hP=planesHeightAt(planes,mx+nx*dist,mz+nz*dist),hM=planesHeightAt(planes,mx-nx*dist,mz-nz*dist);
        if((hP!==null)!==(hM!==null)){flip=hP!==null;break;}
        if(hP!==null&&hM!==null){if(Math.abs(hP-hM)>.08){flip=hP>hM;break;}if(dist===.08)skip=true;}
      }
    }
    if(!skip)batches.zinc.quad(...(flip?[b,a,d,c]:[a,b,c,d]),shade);
  }
  const stepHeightAt=(x,z)=>planesHeightAt(planes,x,z);
  for(const vertices of steps){
    emitOrientedStep(batches.zinc,vertices.map(toWorld),color(0x81868c),stepHeightAt);
  }
  for(const [a,b,j] of walls){
    let e=segment(a,b,1);
    if(e.len<.04)continue;
    const mx=(a[0]+b[0])*.5,mz=(a[1]+b[1])*.5;
    let flip=false;
    for(const dist of [.9,1.8,.35]){
      const hP=planesHeightAt(planes,mx+e.normal[0]*dist,mz+e.normal[1]*dist);
      const hM=planesHeightAt(planes,mx-e.normal[0]*dist,mz-e.normal[1]*dist);
      if((hP!==null)!==(hM!==null)){flip=hP!==null;break;}
      if(hP!==null&&hM!==null&&Math.abs(hP-hM)>.08){flip=hP>hM;break;}
    }
    if(flip)e=segment(a,b,-1);
    const ya=Math.min(a[2]-.18,ground(a[0],a[1])-.25),yb=Math.min(b[2]-.18,ground(b[0],b[1])-.25);
    const topA=a[2],topB=b[2],skirtA=Math.min(topA,ya+1.14),skirtB=Math.min(topB,yb+1.14);
    facadePanel(e,"stone",0,e.len,ya,yb,skirtA,skirtB,color(0xb3afa2));
    facadePanel(e,"zinc",0,e.len,skirtA,skirtB,topA,topB,color(j<2?0xa8aaa3:0xa9a69e));
    beam("zinc",e.at(0,topA-.09,.13),e.at(e.len,topB-.09,.13),.10,0x92999a);
  }
}

export function addRoadsideBasin140(ctx = null) {
  const { batches, ground } = getBuildingContext(ctx);
  // The footprint is IGN BD TOPO; the open south face, basins, gate and metal roof
  // are resolved by the 2024 Street View panoramas I0BsssgAAj and cxVDCIrfwNDD.
  const front=segment([4.00,75.80],[-1.90,72.70],1),span=front.len;
  const at=(u,y,d)=>front.at(u,y,d);
  const floor=u=>{const [x,,z]=at(u,0,.66);return ground(x,z)+.17;};
  const eave=u=>37.82+.30*u/span,ridge=u=>eave(u)+.43;
  const roofPoint=(u,d,y)=>at(u,y,d);
  // The pale swept concrete apron ends at the darker tarmac of the lane.
  const apron=[[0,-2.53],[span,-2.53],[span,.91],[0,.91]]
    .map(([u,d])=>{const [x,,z]=at(u,0,d);return [x,z];});
  groundPolygon(apron,batches.plaster,color(0xc6c5bb),.053,.43);
  for(const [near,far,low,high] of [[.53,-1.24,eave,ridge],[-1.24,-2.93,ridge,eave]]){
    const a=roofPoint(-.42,near,low(-.42)),b=roofPoint(span+.42,near,low(span+.42));
    const c=roofPoint(span+.42,far,high(span+.42)),d=roofPoint(-.42,far,high(-.42));
    const tint=color(0xb2b8b3);
    topTri(batches.zinc,a,b,c,tint,[[0,0],[span*.45,0],[span*.45,1.1]]);
    topTri(batches.zinc,a,c,d,tint,[[0,0],[span*.45,1.1],[0,1.1]]);
    const u0=a,u1=b,w=q=>[q[0],q[1]-.09,q[2]],uShade=color(0x76695a);
    bottomTri(batches.timber,w(u0),w(u1),w(c),uShade,[[0,0],[span*.45,0],[span*.45,1.1]]);
    bottomTri(batches.timber,w(u0),w(c),w(d),uShade,[[0,0],[span*.45,1.1],[0,1.1]]);
    const mx=(a[0]+b[0]+c[0]+d[0])*.25,mz=(a[2]+b[2]+c[2]+d[2])*.25;
    for(const [p,q] of [[a,b],[b,c],[c,d],[d,a]]){
      const nx=q[2]-p[2],nz=-(q[0]-p[0]),cx=(p[0]+q[0])*.5-mx,cz=(p[2]+q[2])*.5-mz;
      if(nx*cx+nz*cz<0)batches.zinc.quad(q,p,w(p),w(q),tint);
      else batches.zinc.quad(p,q,w(q),w(p),tint);
    }
  }
  beam("zinc",at(-.42,eave(-.42)-.06,.56),at(span+.42,eave(span+.42)-.06,.56),.104,0xb7c2c0);
  beam("zinc",at(-.42,ridge(-.42)+.03,-1.24),at(span+.42,ridge(span+.42)+.03,-1.24),.075,0xc1c8c3);
  for(const u of [.22,span-.22]){
    beam("timber",at(u,floor(u)-.10,-.08),at(u,eave(u)-.05,-.08),.17,0x746754,true);
    beam("timber",at(u,floor(u)+.85,-2.24),at(u,eave(u)-.09,-2.24),.16,0x746754,true);
    beam("timber",at(u,floor(u)+1.32,-.08),at(u+(u<span/2?.55:-.55),eave(u)-.08,-.08),.105,0x8c7961);
    beam("timber",at(u,eave(u)-.13,.29),at(u,ridge(u)-.14,-1.24),.095,0x82715c);
    beam("timber",at(u,ridge(u)-.14,-1.24),at(u,eave(u)-.14,-2.65),.095,0x82715c);
  }
  beam("zinc",at(.22,eave(.22)-.10,.55),at(.22,floor(.22)+.08,.55),.060,0xaab6b5,true);
  facadePanel(front,"stone",.12,span-.12,floor(.12)-.12,floor(span-.12)-.12,
    floor(.12)+1.12,floor(span-.12)+1.12,color(0xaaa99e),-2.30);
  facadePanel(front,"timber",span*.50,span-.10,floor(span*.50)+1.10,floor(span-.10)+1.10,
    eave(span*.50)-.15,eave(span-.10)-.15,color(0x776b59),-2.32);
  for(let i=0;i<11;i++){
    const u=span*(.18+i*.068),[x,,z]=at(u,0,-2.32);
    ball("hedge",x,floor(u)+1.38+(i%3)*.14,z,.49+(i%2)*.10,.43+(i%4)*.07,.09,0,i%2?0x374b34:0x435439);
  }
  const mid=span*.47,basinY=floor(mid)+.26,basinW=span*.55;
  fixtureBox(front,"stone",mid,basinY-.16,-.83,basinW,.20,.90,0xd4d1c6);
  fixtureBox(front,"stone",mid,basinY+.09,-.39,basinW,.45,.15,0xc9c8bc);
  fixtureBox(front,"stone",mid,basinY+.09,-1.27,basinW,.45,.15,0xc9c8bc);
  for(const side of [-1,1])fixtureBox(front,"stone",mid+side*basinW*.48,basinY+.09,-.83,.16,.45,.92,0xc9c8bc);
  fixtureBox(front,"stone",mid,basinY+.25,-.83,basinW-.22,.018,.69,0x343c37);
  for(const u of [span*.16,span*.78]){
    beam("iron",at(u,floor(u)+1.11,-2.14),at(u,floor(u)+1.11,-.93),.024,0x717974,true);
    beam("water",at(u,floor(u)+1.09,-.93),at(u,basinY+.27,-.93),.009,0xa7b8aa,true);
  }
  const gate=span*.88,gateFloor=floor(gate);
  for(const u of [span*.78,span-.12])fixtureBox(front,"stone",u,gateFloor+.58,.24,.22,1.22,.27,0xc8c6ba);
  fixtureBox(front,"timber",span*.89,gateFloor+.42,.29,span*.18,.67,.035,0x5b4b3b);
  fixtureBox(front,"plaster",span*.78,gateFloor+.75,.41,.145,.44,.025,0x97533f);
  for(const h of [.14,1.07])beam("iron",at(span*.80,gateFloor+h,.29),at(span-.13,gateFloor+h,.29),.042,0xa2a6a0);
  for(const [a,b] of [[.80,.98],[.98,.80]])beam("iron",at(span*a,gateFloor+.13,.30),at(span*b,gateFloor+1.05,.30),.027,0xb1b4ad);
}

export function addVillardTrackShelter(ctx = null) {
  const { batches, ground } = getBuildingContext(ctx);
  // PCRS eaves and the three distinct IGN LiDAR HD roof planes, in the scene frame.
  const north=(x,z)=>21.1624+.32092*(x-37)+.66519*(z-235);
  const south=(x,z)=>21.3673-.36058*(x-37)-.76323*(z-235);
  const lean=(x,z)=>19.6553-.24185*(x-37)+.11472*(z-235);
  const at=(p,height)=>[p[0],height(...p),p[1]];
  const ridge=x=>[x,235+(.2049-.6815*(x-37))/1.42842];
  const roof=(corners,height,shade)=>{
    const vertices=corners.map(p=>at(p,height)),base=vertices[0];
    const along=vector(vertices[1][0]-base[0],0,vertices[1][2]-base[2]).normalize();
    const uv=vertices.map(([x,_y,z])=>{
      const dx=x-base[0],dz=z-base[2];
      return [dx*along.x+dz*along.z,(-dx*along.z+dz*along.x)*1.22];
    });
    for(const [a,b,c] of [[0,1,2],[0,2,3]]){
      topTri(batches.zinc,vertices[a],vertices[b],vertices[c],color(shade),[uv[a],uv[b],uv[c]]);
      const drop=([x,y,z])=>[x,y-.06,z];
      bottomTri(batches.timber,drop(vertices[a]),drop(vertices[b]),drop(vertices[c]),color(0x5b4b3c),[uv[a],uv[b],uv[c]]);
    }
    for(let i=0;i<4;i++){
      const a=vertices[i],b=vertices[(i+1)%4];
      beam("timber",[a[0],a[1]-.066,a[2]],[b[0],b[1]-.066,b[2]],.074,0x6a5a4b);
    }
  };
  roof([[32.69,233.70],[38.21,231.40],ridge(39.6),ridge(33.65)],north,0x9cabb5);
  roof([ridge(33.65),ridge(39.6),[41.02,237.35],[35.25,239.76]],south,0xc0c8cb);
  roof([[38.24,231.57],[41.08,230.91],[42.34,235.71],[40.64,236.67]],lean,0x83959e);
  const walls=(points,height)=>{
    const direction=Math.sign(signedArea(points));
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length],edge=segment(a,b,direction);
      const floor=p=>ground(...p)+.20;
      facadePanel(edge,"stone",0,edge.len,floor(a)-.38,floor(b)-.38,floor(a),floor(b),color(0x9b917f));
      facadePanel(edge,"timber",0,edge.len,floor(a),floor(b),height(...a)-.043,height(...b)-.043,color(0x7d6854));
    }
  };
  const height=(x,z)=>Math.min(north(x,z),south(x,z));
  walls([[33.25,233.89],[38.11,231.88],ridge(39.16),[40.25,237.08],[35.41,239.13],ridge(34.07)],height);
  walls([[38.47,231.94],[40.84,231.42],[41.87,235.53],[39.72,236.60]],lean);
  // West gable (Wikimedia aerial view of the village): a light plank door in the middle and a small
  // window above it under the ridge.
  // The wall runs through ridge(34.07), 0.27 m west of the straight line between the gable corners:
  // the gable line is drawn through that point.
  const gable=segment([35.16,239.23],[33.0,233.99],1),u=gable.len/2,[gx,,gz]=gable.at(u,0,.3),g=ground(gx,gz)+.2;
  fixtureBox(gable,"timber",u,g+.95,.05,.95,1.9,.07,0xa8774a);
  for(let k=0;k<5;k++)fixtureBox(gable,"timber",u-.38+k*.19,g+.95,.09,.012,1.86,.012,0x6d4b2e);
  fixtureBox(gable,"timber",u,g+1.95,.06,1.15,.12,.12,0x5e4734);
  windowFrame(gable,u,g+2.75,.5,.55,color(0x6a5a4b),false);
}
export function addAboveD89bChalet(ctx = null) {
  const { ground } = getBuildingContext(ctx);
  // Chalet 12. The folded roof was fitted to the IGN LiDAR HD returns; the eaves, chimney
  // and glazing panel are located from the PCRS. The downhill facade follows Street View.
  const at=(u,v)=>[152.81+.506*u+.8625*v,126.04+.8625*u-.506*v];
  const north=(x,z)=>52.17833+.23365*(x-161)+.38632*(z-130);
  const south=(x,z)=>51.77125-.23192*(x-161)-.38960*(z-130);
  const height=(x,z)=>Math.min(north(x,z),south(x,z));
  const ridge=v=>{
    const [x,z]=at(0,v);
    return (south(x,z)-north(x,z))/(.46557*.506+.77592*.8625);
  };
  const end=13.64,depth=12.04;
  const a=at(0,0),b=at(0,depth),c=at(end,depth),d=at(end,0),r=at(ridge(0),0),s=at(ridge(depth),depth);
  const wood=0x805c46,trim=0x624838,plaster=color(0xe7e1d4),stone=color(0xa49b8c);
  roofSurface([a,b,s,r],north,"tiles",color(0x5a6067));
  roofSurface([r,s,c,d],south,"tiles",color(0x666c70));
  for(const [points,plane] of [[[a,b,s,r],north],[[r,s,c,d],south]]){
    roofSurface(points,(x,z)=>plane(x,z)-.074,"timber",color(0x81654f),true);
  }
  gutterEdge(a,b,north,0x737a7b);gutterEdge(d,c,south,0x737a7b);
  const pos=(p,h)=>[p[0],h,p[1]];
  for(const [p,q] of [[a,r],[r,d],[b,s],[s,c]]){
    beam("timber",pos(p,height(...p)-.067),pos(q,height(...q)-.067),.134,trim);
  }
  const roofDetails=[[156.82,125.30,.46,.43,.54],[165.64,127.98,.57,.54,.75]];
  for(const [x,z,w,t,h] of roofDetails){
    const y=height(x,z);
    box("plaster",x,y+h*.29,z,w,h*1.28,t,.53,0xb9b1a0);
    box("zinc",x,y+h*.92,z,w+.14,.095,t+.14,.53,0x626665);
  }
  for(let i=0;i<3;i++){
    const u=9.59+i*.63;
    roofSurface([at(u,5.2),at(u+.57,5.2),at(u+.57,7.58),at(u,7.58)],
      (x,z)=>height(x,z)+.028,"paint",color(0x3b4851));
  }
  const f=1.65,back=10.87,u0=.97,u1=12.55;
  const front=segment(at(u0,f),at(u1,f),-1),W=front.len;
  const waist=47.41,deck=45.12,upperDeck=47.63,garageFace=.67;
  const wallCorners=[at(u0,f),at(u1,f),at(u1,back),at(u0,back)];
  for(let j=0;j<4;j++){
    const p=wallCorners[j],q=wallCorners[(j+1)%4],e=segment(p,q,-1);
    const base=[ground(...p)-.22,ground(...q)-.22];
    if(j===0){
      const split=4.47;
      const xz=e.at(split,0);
      const g=ground(xz[0],xz[2])-.20;
      facadePanel(e,"plaster",0,split,base[0],g,waist,waist,plaster);
      const G=e.at(split,0,garageFace),H=e.at(W,0,garageFace);
      facadePanel(e,"stone",split,W,ground(G[0],G[2])-.22,ground(H[0],H[2])-.22,
        deck-.09,deck-.09,stone,garageFace);
      for(const [u,direction] of [[split,-1],[W,1]]){
        const A=e.at(u,0),B=e.at(u,0,garageFace);
        const endWall=segment([A[0],A[2]],[B[0],B[2]],direction);
        facadePanel(endWall,"stone",0,endWall.len,ground(A[0],A[2])-.2,ground(B[0],B[2])-.2,
          deck-.09,deck-.09,stone);
      }
      facadePanel(e,"plaster",split,W,deck-.09,deck-.09,waist,waist,plaster);
    }else facadePanel(e,"plaster",0,e.len,...base,waist,waist,plaster);
    const knots=j%2?[0,e.len]:[0,(j===0?ridge(f)-u0:u1-ridge(back)),e.len];
    for(let i=1;i<knots.length;i++){
      const u=knots[i-1],v=knots[i],X=e.at(u,0),Z=e.at(v,0);
      facadePanel(e,"timber",u,v,waist,waist,height(X[0],X[2])-.045,height(Z[0],Z[2])-.045,color(wood));
    }
  }
  fittedBalcony(front,3.73,upperDeck,6.85,1.12,trim);
  fittedBalcony(front,8.02,deck,7.02,1.59,trim,null,true);
  windowFrame(front,1.82,46.18,1.18,1.33,trim);
  openGlazing(front,6.00,46.12,.93,1.96,trim,true);
  windowFrame(front,9.28,46.16,1.17,1.25,trim);
  openGlazing(front,5.62,48.65,.99,1.86,trim,true);
  const gableMax=height(...at(ridge(f),f));
  const crossbar=49.92;
  fixtureBox(front,"timber",5.65,crossbar,.102,8.35,.16,.18,trim);
  fixtureBox(front,"timber",5.65,(crossbar+gableMax)*.5-.11,.11,.163,gableMax-crossbar-.24,.18,trim);
  beam("timber",front.at(3.16,crossbar,.143),front.at(5.62,51.15,.143),.146,trim);
  beam("timber",front.at(8.15,crossbar,.143),front.at(5.65,51.15,.143),.146,trim);
  for(let i=0;i<5;i++){
    const y=48.40+i*.214;
    fixtureBox(front,"paint",2.83,y,.044,2.40-i*.275,.106,.043,0x414948);
    fixtureBox(front,"timber",2.83,y+.090,.104,2.49-i*.275,.075,.074,trim);
  }
  for(const w of [6.18,9.04]){
    const [x,,z]=front.at(w,0,garageFace),bottom=ground(x,z)-.075,top=deck-.22;
    if(top-bottom<.70)continue;
    fixtureBox(front,"timber",w,(bottom+top)*.5,garageFace+.066,2.45,top-bottom,.147,trim);
    for(const side of [-1,1]){
      fixtureBox(front,"paint",w+side*.56,top-.37,garageFace+.145,.54,.27,.027,0x3c5158);
    }
  }
  const stairStart=.43,stairEnd=4.56,offset=.93;
  const [x,,z]=front.at(stairStart,0,offset),foot=ground(x,z)+.017;
  const count=Math.ceil((deck-foot)/.167),run=(stairEnd-stairStart)/count;
  const stairY=i=>foot+(deck-foot)*i/count;
  for(let i=0;i<count;i++){
    const u=stairStart+(i+.5)*run,y=stairY(i+1);
    const [x,,z]=front.at(u,0,offset);
    const underside=Math.min(stairY(i)-.18,ground(x,z)-.03);
    fixtureBox(front,"stone",u,(y+underside)*.5,offset,run+.015,y-underside,1.32,0xb2a89a);
    fixtureBox(front,"stone",u,y-.025,offset,run+.036,.068,1.39,0xbab1a2);
  }
  for(let i=0;i<=count;i++){
    const u=stairStart+run*i,y=stairY(i);
    fixtureBox(front,"timber",u,y+.455,1.57,i%4?.062:.108,.90,.094,trim);
  }
  beam("timber",front.at(stairStart,foot+.90,1.57),front.at(stairEnd,deck+.90,1.57),.095,trim);
  for(const u of [.55,1.8,3.05,4.35,5.70,7.15,8.53,9.95,11.25,12.64]){
    const p=at(u,0),q=at(u,1.80);
    beam("timber",pos(p,height(...p)-.18),pos(q,height(...q)-.18),.096,trim);
  }
}
export function addLowerLaneWorkshop(ctx = null) {
  const { batches, ground } = getBuildingContext(ctx);
  // Workshop 167. The PCRS eaves enclose a larger roof than the cadastral outline.
  // The standing seams and partly open garage are visible from 7DOlno and egeor5.
  const west=(x,z)=>37.69973+.45467*(x+14)-.05795*(z-104);
  const east=(x,z)=>37.25832-.44959*(x+14)+.05281*(z-104);
  const height=(x,z)=>Math.min(west(x,z),east(x,z));
  const ridge=z=>[-14+(-.44141+.11076*(z-104))/.90426,z];
  const a=[-18.46,97.43],b=[-11.10,96.69],c=[-9.42,111.24],d=[-17.18,112.33],cut=[-19.12,99.04];
  const N=ridge(97.00),S=ridge(111.77);
  const trim=0x745c48,beige=color(0xbbafa0),timber=color(0xa77551);
  const xyz=([x,z],y)=>[x,y,z];
  for(const [arr,plane] of [[[a,N,S,d,cut],west],[[N,b,c,S],east]]){
    const triangles=T.ShapeUtils.triangulateShape(arr.map(p=>new T.Vector2(...p)),[]);
    const vertices=arr.map(p=>xyz(p,plane(...p)));
    const uv=arr.map(([x,z])=>[(z+x*.122)*.96,x*.68]);
    for(const [i,j,k] of triangles)topTri(batches.zinc,vertices[i],vertices[j],vertices[k],color(0x7e8885),[uv[i],uv[j],uv[k]]);
    roofSurface(arr,(x,z)=>plane(x,z)-.064,"timber",color(trim),true);
  }
  gutterEdge(b,c,east,0x8c9690);
  for(let i=1;i<25;i++){
    const f=i/25;
    const point=([x,z])=>[x,east(x,z)+.014,z];
    beam("zinc",point([mix(N[0],S[0],f),mix(N[1],S[1],f)]),
      point([mix(b[0],c[0],f),mix(b[1],c[1],f)]),.027,0x718079,false,.030);
  }
  for(const [p,q] of [[a,N],[N,b],[c,S],[S,d],[d,cut],[cut,a]]){
    beam("timber",xyz(p,height(...p)-.057),xyz(q,height(...q)-.057),.115,trim);
  }
  const vent=[-17.25,104.33],ventY=west(...vent);
  box("plaster",...xyz(vent,ventY+.17),.38,.62,.41,0,0xbcb9ac);
  box("zinc",...xyz(vent,ventY+.45),.48,.081,.50,0,0x656b63);
  const frontStart=[-11.82,97.43],frontEnd=[-10.35,110.74];
  const outline=[[-17.83,98.03],ridge(97.66),frontStart,frontEnd,ridge(111.17),[-16.88,111.46],[-18.36,99.14]];
  const e=segment(frontStart,frontEnd,1);
  const sill=31.27,head=33.36,L=1.69,R=4.68;
  const floor=(e,u,depth=0)=>{const [x,,z]=e.at(u,0,depth);return ground(x,z)-.18;};
  for(let j=0;j<outline.length;j++){
    if(j===2)continue;
    const a=outline[j],b=outline[(j+1)%outline.length],s=segment(a,b,1);
    facadePanel(s,"stone",0,s.len,floor(s,0),floor(s,s.len),head,head,beige);
    facadePanel(s,"timber",0,s.len,head,head,height(...a)-.062,height(...b)-.062,timber);
  }
  for(const [u,v] of [[0,L],[R,e.len]])facadePanel(e,"stone",u,v,floor(e,u),floor(e,v),head,head,beige);
  facadePanel(e,"timber",0,e.len,head,head,east(...frontStart)-.063,east(...frontEnd)-.063,timber);
  facadePanel(e,"paint",L,R,sill,sill,head,head,color(0x34332d),-1.32);
  const eFlip=e.along[1]*e.normal[0]-e.along[0]*e.normal[1]>0;
  for(const u of [L,R]){
    const at=(y,n)=>e.at(u,y,n);
    if(eFlip?u===L:u===R)batches.stone.quad(at(head,0),at(head,-1.32),at(sill,-1.32),at(sill,0),beige);
    else batches.stone.quad(at(sill,0),at(sill,-1.32),at(head,-1.32),at(head,0),beige);
  }
  fixtureBox(e,"plaster",(L+R)*.5,sill-.042,-.58,R-L,.105,1.45,0xaba69a);
  fixtureBox(e,"timber",(L+R)*.5,head+.041,.064,R-L+.29,.14,.194,0x827463);
  const threshold=[e.at(L,0,-1.33),e.at(R,0,-1.33),e.at(R,0,.18),e.at(L,0,.18)].map(([x,,z])=>[x,z]);
  roofSurface(threshold,(x,z)=>Math.max(sill-.012,ground(x,z)+.012),"plaster",color(0xaaa59b));
  openGlazing(e,3.27,34.58,1.00,.74,0x6f5542);
  for(const u of [.67,5.75]){
    const [x,,z]=e.at(u,0,.074);
    beam("zinc",e.at(u,east(x,z)-.09,.074),[x,ground(x,z)+.06,z],.057,0x81877c,true);
  }
}
export function addLaneEndChalet(ctx = null) {
  const { ground } = getBuildingContext(ctx);
  // Chalet 23 at the end of the gravel lane. Eaves and hardscape follow the PCRS, with heights
  // from the IGN terrain and building returns. Street View shows only fragments behind trees.
  const north=(x,z)=>52.93843+.17601*(x-180)+.47014*(z-163);
  const south=(x,z)=>52.93082-.17555*(x-180)-.46658*(z-163);
  const height=(x,z)=>Math.min(north(x,z),south(x,z));
  const ridge=(x)=>[x,163+(-.00761-.35156*(x-180))/.93672];
  const northWest=[171.91,159.02],northEast=[183.12,154.75],southWest=[176.39,170.93],southEast=[187.60,166.71];
  const ridgeWest=ridge(174.04),ridgeEast=ridge(185.24);
  const timber=0x836449,trim=0x725340,stone=color(0xaaa79b),render=color(0xe1dcd0);
  const pos=([x,z],h)=>[x,h,z];
  for(const [pts,plane,shade] of [[[northWest,northEast,ridgeEast,ridgeWest],north,0x797f83],
        [[ridgeWest,ridgeEast,southEast,southWest],south,0x888d90]]){
    roofSurface(pts,plane,"tiles",color(shade));
    roofSurface(pts,(x,z)=>plane(x,z)-.067,"timber",color(trim),true);
  }
  gutterEdge(northWest,northEast,north,0x828987);
  gutterEdge(southWest,southEast,south,0x828987);
  for(const [a,b] of [[northWest,ridgeWest],[ridgeWest,southWest],[northEast,ridgeEast],[ridgeEast,southEast]]){
    beam("timber",pos(a,height(...a)-.052),pos(b,height(...b)-.052),.145,trim);
  }
  const chimney=[181.15,163.28],chimneyY=height(...chimney);
  box("plaster",...pos(chimney,chimneyY+.29),.69,.91,.63,.35,0xb3ad9e);
  box("zinc",...pos(chimney,chimneyY+.76),.82,.12,.73,.35,0x676964);
  const corners=[[172.97,159.39],[183.00,155.58],ridge(184.49),[186.60,166.40],[176.64,170.11],ridge(174.68)];
  const edges=corners.map((a,i)=>segment(a,corners[(i+1)%corners.length],1));
  for(const [,e] of edges.entries()){
    const a=ground(...e.a)-.18,b=ground(...e.b)-.18;
    facadePanel(e,"stone",0,e.len,a,b,Math.max(a,45.22),Math.max(b,45.22),stone);
    facadePanel(e,"plaster",0,e.len,Math.max(a,45.22),Math.max(b,45.22),47.54,47.54,render);
    facadePanel(e,"timber",0,e.len,47.54,47.54,height(...e.a)-.069,height(...e.b)-.069,color(timber));
  }
  const driveway=segment(corners[4],corners[0],1);
  const cp=driveway.at(driveway.len*.49,0,.10),floor=ground(cp[0],cp[2])+.022;
  fixtureBox(driveway,"stone",driveway.len*.49,floor+1.14,.039,3.17,2.31,.18,0xb2ad9f);
  fixtureBox(driveway,"timber",driveway.len*.49,floor+1.09,.13,2.94,2.17,.078,0x79543d);
  for(const p of [-.71,.71])fixtureBox(driveway,"timber",driveway.len*.49+p,floor+1.08,.178,1.37,2.06,.034,0x886047);
  fixtureBox(driveway,"iron",driveway.len*.49,floor+1.06,.202,.091,.032,.033,0x4d4d46);
  const terraceY=45.48;
  const patioSide=edges[3],ptw=patioSide.len;
  openGlazing(patioSide,ptw*.47,terraceY+1.06,1.46,1.99,trim,true);
  windowFrame(patioSide,ptw*.73,terraceY+1.29,1.12,1.18,trim);
  const patioEdge=[[176.64,170.08],[177.81,173.44],[178.51,174.82],[185.82,172.67]];
  for(let i=1;i<patioEdge.length;i++){
    const e=segment(patioEdge[i-1],patioEdge[i],-1);
    const n=Math.ceil(e.len/.65);
    for(let j=0;j<n;j++){
      const a=j*e.len/n,b=(j+1)*e.len/n,p=e.at(a,0),q=e.at(b,0);
      const ya=ground(p[0],p[2])-.22,yb=ground(q[0],q[2])-.22;
      facadePanel(e,"stone",a,b,ya,yb,terraceY+.09,terraceY+.09,stone);
      beam("stone",e.at(a,terraceY+.094,-.10),e.at(b,terraceY+.094,-.10),.098,0xbab0a0,false,.31);
    }
  }
  // Thin covered corner of the south terrace, visible in the PCRS next to the patio paving.
  const awning=[[185.11,169.03],[187.51,168.22],[188.61,171.65],[186.12,172.51]];
  const cover=(x,z)=>48.04-.23*(z-169)-.041*(x-185);
  roofSurface(awning,cover,"zinc",color(0xb1b8ae));
  roofSurface(awning,(x,z)=>cover(x,z)-.04,"zinc",color(0x989f96),true);
  for(const p of [awning[1],awning[2],awning[3]]){
    beam("timber",pos(p,ground(...p)-.025),pos(p,cover(...p)-.052),.108,trim);
  }
  const northBorder=[[172.85,151.43],[177.17,152.80],[181.02,154.16]];
  for(let i=1;i<northBorder.length;i++){
    const a=northBorder[i-1],b=northBorder[i];
    beam("timber",pos(a,ground(...a)+.24),pos(b,ground(...b)+.24),.43,0x79735f,false,.19);
  }
}
export function addVillardOrchardChalet(ctx = null) {
  const { ground } = getBuildingContext(ctx);
  // Roof planes from IGN LiDAR HD, eaves from the Savoie PCRS, visible details from October 2024
  // Street View stations 0O6tLN, 8oNLYp and iupHTK.
  const west=(x,z)=>30.71882+.40396*(x+52)-.01973*(z-133);
  const east=(x,z)=>30.74707-.39849*(x+52)+.01931*(z-133);
  const height=(x,z)=>Math.min(west(x,z),east(x,z));
  const ridge=z=>[-52+(.02825+.03904*(z-133))/.80245,z];
  const northwest=[-58.46,127.97],northeast=[-45.71,127.35];
  const southwest=[-58.23,138.06],southeast=[-45.49,137.52];
  const ridgeNorth=ridge(127.65),ridgeSouth=ridge(137.79);
  const fascia=0x766353,cladding=0x995b43,trim=0x7c4b34,render=color(0xe2dfd1);
  roofSurface([northwest,ridgeNorth,ridgeSouth,southwest],west,"tiles",color(0x968c84));
  roofSurface([ridgeNorth,northeast,southeast,ridgeSouth],east,"tiles",color(0xa59f98));
  roofSurface([northwest,ridgeNorth,ridgeSouth,southwest],(x,z)=>west(x,z)-.07,"timber",color(0x7e5c45),true);
  roofSurface([ridgeNorth,northeast,southeast,ridgeSouth],(x,z)=>east(x,z)-.07,"timber",color(0x7e5c45),true);
  const edgeRoof=(a,b,mat,width,tint)=>{
    const at=([x,z])=>[x,height(x,z)-.06,z];
    beam(mat,at(a),at(b),width,tint);
  };
  edgeRoof(northwest,southwest,"zinc",.135,0x9ba29b);
  edgeRoof(northeast,southeast,"zinc",.135,0x9ba29b);
  for(const [a,b] of [[northwest,ridgeNorth],[ridgeNorth,northeast],[southwest,ridgeSouth],[ridgeSouth,southeast]]){
    edgeRoof(a,b,"timber",.145,fascia);
  }
  for(const [x,z,w,d,h] of [[-50.72,129.01,.40,.48,.47],[-49.0,135.50,.63,.60,.83]]){
    const y=height(x,z);
    box("plaster",x,y+h*.26,z,w,h*1.42,d,0,0xdbd9ce);
    box("zinc",x,y+h*.98,z,w+.14,.11,d+.14,0,0x646766);
  }
  const corners=[[-55.20,136.60],ridge(136.40),[-45.96,136.07],[-46.10,128.52],ridge(128.82),[-55.50,129.00]];
  const walls=corners.map((a,i)=>segment(a,corners[(i+1)%corners.length],-1));
  const waist=23.52;
  for(const e of walls){
    const a=e.at(0,0),b=e.at(e.len,0);
    facadePanel(e,"plaster",0,e.len,ground(a[0],a[2])-.22,ground(b[0],b[2])-.22,waist,waist,render);
    facadePanel(e,"timber",0,e.len,waist,waist,height(a[0],a[2])-.08,height(b[0],b[2])-.08,
      color(cladding),0,true);
  }
  const front=segment(corners[0],corners[2],-1);
  const deck=23.88;
  const porch=[[-57.79,137.97],[-50.08,137.57],[-50.17,136.19],[-55.28,136.47],[-55.49,133.84],[-58.10,134.00]];
  roofSurface(porch,()=>deck,"timber",color(0xa18a70));
  roofSurface(porch,()=>deck-.145,"timber",color(trim),true);
  const rail=(points,y)=>{
    for(let i=1;i<points.length;i++){
      const e=segment(points[i-1],points[i],1);
      fixtureBox(e,"timber",e.len*.5,y-.068,0,e.len,.153,.105,trim);
      for(const h of [.115,.89]) fixtureBox(e,"timber",e.len*.5,y+h,0,e.len,.070,.077,0x665c52);
      const n=Math.ceil(e.len/.165);
      for(let j=0;j<=n;j++)fixtureBox(e,"iron",e.len*j/n,y+.49,0,j%5?.022:.036,.760,.036,0x565652);
    }
  };
  rail([porch[5],porch[0],porch[1],porch[2]],deck);
  const terrace=[[ -59.99,128.12],[-55.49,127.97],[-55.38,131.77],[-59.93,131.98]],terraceY=24.49;
  roofSurface(terrace,()=>terraceY,"timber",color(0xa38b71));
  for(const [a,b] of [[terrace[3],terrace[0]],[terrace[2],terrace[3]]]){
    const edge=segment(a,b,1);
    facadePanel(edge,"stone",0,edge.len,ground(...a)-.20,ground(...b)-.20,terraceY-.036,terraceY-.036,color(0xa7a096));
  }
  rail([terrace[0],terrace[3],[-58.03,131.88]],terraceY);
  const landing=segment([-58.10,134.00],[-56.60,133.92],1);
  for(let i=1;i<=3;i++){
    const level=[24.13,24.32,terraceY][i-1];
    const distance=.68*(i-.5);
    const [x,,z]=landing.at(landing.len*.5,0,distance),low=Math.min(deck-.16,ground(x,z)-.12);
    fixtureBox(landing,"stone",landing.len*.5,(level+low)*.5,distance,landing.len,level-low,.68,0xb6ae9e);
  }
  const westSide=walls[5];
  openGlazing(westSide,westSide.len*.32,terraceY+1.03,1.48,1.96,trim,true);
  for(const [x,z] of [[-57.79,137.97],[-58.09,134.08]]){
    const grade=ground(x,z);
    box("stone",x,grade+.10,z,.40,.31,.41,0,0xaba08d);
    beam("timber",[x,grade+.24,z],[x,height(x,z)-.15,z],.173,0xa77454);
  }
  const edge=segment(porch[0],porch[1],-1);
  for(const t of [.29,.61,.91]){
    const [x,,z]=edge.at(edge.len*t,0);
    beam("timber",[x,ground(x,z)-.035,z],[x,deck-.13,z],.135,trim);
  }
  openGlazing(front,2.53,deck+1.03,3.19,1.94,trim,true);
  fixtureBox(front,"timber",2.53,deck+1.76,.166,3.31,.092,.075,trim);
  for(const x of [1.3,2.52,3.76])fixtureBox(front,"timber",x,deck+1.04,.17,.074,1.92,.075,trim);
  const tallY=26.69;
  fixtureBox(front,"timber",7.93,tallY,.051,1.39,2.75,.14,trim);
  fixtureBox(front,"glass",7.93,tallY,.129,1.18,2.59,.024,0x47535b);
  const side=walls[2];
  for(const w of [2.60,4.22,5.98])windowFrame(side,w,24.98,.72,1.01,trim,true);
  fixtureBox(front,"timber",2.96,27.85,.025,3.50,1.27,.135,trim);
  fixtureBox(front,"glass",1.98,27.83,.102,1.19,.98,.027,0x7c8380);
  for(let i=0;i<6;i++)fixtureBox(front,"paint",1.50+i*.145,27.79,.114,.086,.77,.003,0xb2ada0);
  for(const w of [2.95,3.86])fixtureBox(front,"timber",w,27.83,.097,.82,1.06,.067,0xb17051);
  for(const w of [1.25,2.7,4.2,5.64]){
    fixtureBox(front,"timber",w,26.65,.105,.104,.73,.13,0xa66a48);
  }
  for(const y of [26.29,26.99])fixtureBox(front,"timber",3.88,y,.085,6.34,.135,.17,0xa26949);
  for(const x of [-57.95,-56.72,-55.46,-54.17,-52.88,-51.33,-49.99,-48.55,-47.10,-45.75]){
    const z=137.8-(x+52)*.042;
    beam("timber",[x,height(x,z-1.07)-.19,z-1.07],[x,height(x,z)-.18,z],.098,trim);
  }
  // DSM cross-sections and PCRS eaves identify the low garage roof. Drone and Commons views
  // show the closed timber frontage across the head of the apron and the adjoining recess.
  const garage=[[-44.60,127.26],[-36.43,126.96],[-36.29,129.26],[-44.45,129.60]];
  const garageRidge=[[-44.52,128.24],[-36.35,127.94]];
  const garageHeight=(x,z)=>25.52+.013*(x+44.52)-.52*Math.abs(z-(128.24-.037*(x+44.52)));
  roofSurface([garage[0],garage[1],garageRidge[1],garageRidge[0]],garageHeight,"slate",color(0x988784));
  roofSurface([garageRidge[0],garageRidge[1],garage[2],garage[3]],garageHeight,"slate",color(0xa89994));
  roofSurface([garage[0],garage[1],garageRidge[1],garageRidge[0]],(x,z)=>garageHeight(x,z)-.06,"timber",color(0x7e5c45),true);
  roofSurface([garageRidge[0],garageRidge[1],garage[2],garage[3]],(x,z)=>garageHeight(x,z)-.06,"timber",color(0x7e5c45),true);
  const shell=[[-44.43,127.48],[-36.66,127.17],[-36.53,129.05],[-44.31,129.39]];
  const outline=[shell[0],shell[1],[-36.60,127.96],shell[2],shell[3],[-44.38,128.23]];
  const threshold=22.03;
  for(let i=0;i<outline.length;i++){
    const a=outline[i],b=outline[(i+1)%outline.length],e=segment(a,b,1);
    const niche=i===3?.10:0;
    facadePanel(e,"timber",0,e.len,Math.min(ground(...a)-.12,threshold-.10),Math.min(ground(...b)-.12,threshold-.10),
      garageHeight(...a)-.065,garageHeight(...b)-.065,color(i===3?0x7d5140:0x89715f),-niche);
  }
  const apronFront=segment(shell[3],shell[2],-1);
  fixtureBox(apronFront,"timber",4.47,23.15,.026,3.36,2.19,.143,0x664437);
  for(let j=0;j<2;j++) fixtureBox(apronFront,"timber",4.47+(j-.5)*1.68,23.15,.107,1.61,2.06,.032,0x795445);
  fixtureBox(apronFront,"paint",4.53,23.03,.127,.041,.115,.031,0x51443f);
  for(const w of [.59,7.43]){
    const [x,,z]=apronFront.at(w,0,.072);
    const y0=ground(x,z)-.06,y1=garageHeight(x,z)-.14;
    beam("timber",[x,y0,z],[x,y1,z],.137,0xb2a08d);
  }
  gutterEdge(garage[3],garage[2],garageHeight,0x8b817d);

  const edging=(points,h,finish,depth=.34)=>{
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],e=segment(a,b,-1);
      const top=p=>ground(p[0],p[1]-.30)+h;
      const ya=top(a),yb=top(b);
      const eb=segment(b,a,-1);
      facadePanel(e,"stone",0,e.len,ground(...a)-.46,ground(...b)-.46,ya,yb,color(finish));
      facadePanel(eb,"stone",0,eb.len,ground(...b)-.46,ground(...a)-.46,yb,ya,color(finish),depth);
      beam("stone",e.at(0,ya,-depth*.5),e.at(e.len,yb,-depth*.5),.093,0xccbfaa,false,depth+.035);
    }
  };
  edging([[-66.45,152.12],[-64.02,152.13],[-60.8,152.02],[-57.9,151.83],[-55.35,151.61],[-52.39,151.41],[-49.62,151.67]],.19,0xbcb4a5);
  edging([[-42.1,151.77],[-40.55,152.11],[-38.16,152.03],[-35.2,151.72]],.21,0xbeb5a6);
  edging([[-57.84,140.10],[-56.59,139.52],[-54.94,139.27],[-52.1,139.24],[-49.83,138.93],[-47.76,138.30]],.18,0xb7aa94);
  // Broad shallow garden risers on the west side of the bend. Height follows the LiDAR treads;
  // each individual stone course is inferred from the visible leading edges in the aerial photo.
  for(const [x,z,w,rotation] of [[-60.62,147.12,4.12,-.12],[-60.56,145.62,4.23,-.14],[-60.30,144.05,4.23,-.16]]){
    const e=rectEdge(x,z,w,rotation);
    for(let j=0;j<8;j++){
      const u=(j+.5)*w/8,[a,,b]=e.at(u,0);
      const y=ground(a,b-.22)+.052;
      fixtureBox(e,"stone",u,y-.151,0,w/8+.006,.302,.54,0xcdc0aa);
      fixtureBox(e,"stone",u,y+.013,0,w/8+.007,.050,.58,0xd3c7b1);
    }
  }
  for(const [x,z,r,h,tint] of [[-52.12,145.17,1.18,.91,0x65723a],[-63.48,145.22,.99,.81,0x68753f],
      [-56.92,139.19,.52,.65,0x57623a],[-55.65,138.73,.51,.52,0x6d7748],
      [-54.03,138.78,.57,.48,0x747849],[-52.63,138.59,.58,.47,0x646d42],[-50.98,138.38,.65,.48,0x777c4d],
      [-41.18,150.41,.49,.42,0x713f40],[-45.48,149.52,.36,.38,0x55633c],
      [-63.93,140.93,1.1,1.06,0x56603b],[-60.43,140.0,.98,1.79,0x475438],
      [-60.69,138.59,1.06,1.90,0x53613b],[-61.66,134.93,.95,1.64,0x5a6241],
      [-64.77,131.77,.96,1.30,0x5b6b45],[-65.27,130.52,1.04,1.36,0x626e3f],[-66.02,129.09,1.09,1.35,0x53683d],
      [-37.07,135.95,.43,1.25,0x607945],[-36.99,134.69,.44,1.34,0x606d43],[-36.82,133.65,.44,1.25,0x65764a]]){
    const y=ground(x,z);
    for(let i=0;i<23;i++){
      const a=i*2.3998,f=i?(.39+.29*noise(x+i)):0,d=r*(.24+.17*noise(z+i));
      const shade=color(tint).multiplyScalar(.78+.31*noise(i*3.311+x));
      ball("paint",x+r*f*Math.cos(a),y+h*(.39+.34*noise(z+i)),z+r*f*Math.sin(a),d,h*(.22+.14*noise(x+i)),d,a,shade);
    }
  }
}
// Chalet at the foot of Le Villard (BD TOPO BATIMENT0000000334738873, audit number 56).
// The BD TOPO footprint only covers the central block. The walls here follow the roof outline of the
// IGN LiDAR HD building returns: five planes fitted in the building frame (u east, v south, origin at
// the north-west corner of the mapped footprint) with 3-6 cm rms. Overhangs, openings and materials
// come from the October 2024 Street View panoramas; the south and west sides are not visible from
// the road and are kept plain.
export function addLowerVillardChalet(ctx = null) {
  const { batches, ground } = getBuildingContext(ctx);
  const origin=[-110.3,344.2],axis=[.9767,.2144],across=[-.2144,.9767];
  const at=(u,v)=>[origin[0]+axis[0]*u+across[0]*v,origin[1]+axis[1]*u+across[1]*v];
  const xyz=(u,v,y)=>{const [x,z]=at(u,v);return [x,y,z];};
  const east=u=>-.3762*u-21.953, west=u=>.3945*u-26.871, wingWest=u=>.39*u-28.849;
  const north=v=>.3969*v-26.609, south=v=>-.4374*v-23.247;
  const mainRoof=(u,v)=>u>6.38?east(u):v<8.35?Math.max(west(u),Math.min(north(v),south(v))):west(u);
  const wingRoof=u=>u>9?east(u):wingWest(u);
  const render=color(0xf6f4ec),schist=color(0x9aa1a7),larch=color(0xe0a56c),lauze=color(0x949aa2);
  const trim=0xc0a07c,gutter=0x5c463a,joinery=0x8a5f41,court=-30.22,deck=-29.96;
  const yaw=-Math.atan2(axis[1],axis[0]);
  const outline=[[-3.45,.55],[5.95,.55],[5.95,-2.7],[12.1,-2.7],[12.1,7.65],[-3.45,7.65]];
  const orient=Math.sign(signedArea(outline.map(([u,v])=>at(u,v))));
  // One wall: `bands` lists [material, shade, top] from the ground up for the distance w along the
  // wall; a null top means the roof underside. `cuts` are the distances where the bands change.
  const face=(a,b,top,bands,cuts=[])=>{
    const e=segment(at(...a),at(...b),orient),n=Math.max(1,Math.ceil(e.len/1.2));
    const stops=[...new Set([...Array.from({length:n+1},(_,i)=>i/n),...cuts.map(w=>w/e.len)])].sort((p,q)=>p-q);
    const uv=t=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
    const foot=t=>{const [x,z]=at(...uv(t));return ground(x,z)-.25;};
    const head=t=>top(...uv(t))-.10;
    for(let i=0;i<stops.length-1;i++){
      const s=stops[i],t=stops[i+1];
      if(t-s<1e-5)continue;
      let la=foot(s),lb=foot(t);
      for(const [mat,shade,level] of bands((s+t)*.5*e.len)){
        const ha=Math.max(la,level==null?head(s):Math.min(level,head(s)));
        const hb=Math.max(lb,level==null?head(t):Math.min(level,head(t)));
        if(ha>la+.01||hb>lb+.01)facadePanel(e,mat,e.len*s,e.len*t,la,lb,ha,hb,shade);
        la=ha;lb=hb;
      }
    }
    return e;
  };
  const white=()=>[["plaster",render,null]];
  // Garage front: rendered wall, schist wainscot between the door and the wing.
  const garage=face(outline[0],outline[1],mainRoof,w=>w>6.0?[["stone",schist,-29.14],["plaster",render,null]]:white(),[6.0]);
  // West wall of the north wing: schist quoin at the corner, wainscot along the rest.
  const wingSide=face(outline[1],outline[2],u=>wingRoof(u),w=>w>2.25?[["stone",schist,null]]:[["stone",schist,-29.14],["plaster",render,null]],[2.25]);
  // North gable of the wing: schist with a boarded panel between two piers.
  const gable=face(outline[2],outline[3],u=>wingRoof(u),w=>w>.95&&w<4.65?[["stone",schist,-29.16],["timber",larch,null]]:[["stone",schist,null]],[.95,3.05,4.65]);
  // East front: schist pier and wainscot at the corner, vertical larch boards beyond.
  const front=face(outline[3],outline[4],u=>east(u),w=>w<1.2?[["stone",schist,null]]:w<2.5?[["stone",schist,-29.2],["timber",larch,null]]:[["timber",larch,null]],[1.2,2.5]);
  const rear=face(outline[4],outline[5],mainRoof,w=>w<11?[["plaster",render,deck-.14],["timber",larch,null]]:white(),[5.72,11]);
  const end=face(outline[5],outline[0],mainRoof,white,[3.62]);
  // Main gable above the wing roof.
  {
    const e=segment(at(5.95,.55),at(9.0,.55),orient),n=6;
    for(let i=0;i<n;i++){
      const a=mix(5.95,9.0,i/n),b=mix(5.95,9.0,(i+1)/n);
      facadePanel(e,"timber",a-5.95,b-5.95,wingRoof(a)-.05,wingRoof(b)-.05,mainRoof(a,.55)-.10,mainRoof(b,.55)-.10,larch);
    }
  }
  fixtureBox(garage,"stone",(6.0+garage.len)/2,-29.12,.045,garage.len-6.0,.05,.11,0xb9bbb6);
  fixtureBox(wingSide,"stone",2.25/2,-29.12,.045,2.25,.05,.11,0xb9bbb6);

  // Roof: five planes, soffit boards, fascias, gutters and the lauze ridges.
  const roofPolys=[
    [[9,-4.1],[12.98,-4.1],[12.98,10.04],[6.38,10.04],[6.38,-.2],[9,-.2]],
    [[5.22,-4.1],[9,-4.1],[9,.5],[5.22,.5]],
    [[.46,-.27],[6.38,-.27],[6.38,10.04],[.19,10.04],[.19,8.05],[4.72,4.03]],
    [[-4.26,-.27],[.46,-.27],[4.72,4.03],[-4.26,4.03]],
    [[-4.26,4.03],[4.72,4.03],[.19,8.05],[.19,8.42],[-4.26,8.42]],
  ];
  const inRoof=(u,v)=>roofPolys.some(poly=>{
    let inside=false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const [ax,az]=poly[i],[bx,bz]=poly[j];
      if((az>v)!==(bz>v)&&u<(bx-ax)*(v-az)/(bz-az)+ax)inside=!inside;
    }
    return inside;
  });
  const sheet=(poly,h,downU)=>{
    const top=poly.map(([u,v])=>xyz(u,v,h(u,v))),under=top.map(([x,y,z])=>[x,y-.16,z]);
    const uv=poly.map(([u,v])=>downU?[v*.21,u*.225]:[u*.21,v*.225]);
    for(const [i,j,k] of T.ShapeUtils.triangulateShape(poly.map(([u,v])=>new T.Vector2(u,v)),[])){
      topTri(batches.tiles,top[i],top[j],top[k],lauze,[uv[i],uv[j],uv[k]]);
      bottomTri(batches.timber,under[i],under[j],under[k],color(0x9a7a5c),[uv[i],uv[j],uv[k]]);
    }
  };
  sheet(roofPolys[0],u=>east(u),true);
  sheet(roofPolys[1],u=>wingWest(u),true);
  sheet(roofPolys[2],u=>west(u),true);
  sheet(roofPolys[3],(u,v)=>north(v),false);
  sheet(roofPolys[4],(u,v)=>south(v),false);
  const edge=(a,b,h,eave)=>{
    const du=b[0]-a[0],dv=b[1]-a[1],len=Math.hypot(du,dv)||1;
    const nu=dv/len,nv=-du/len,mu=(a[0]+b[0])*.5,mv=(a[1]+b[1])*.5;
    const inPlus=inRoof(mu+nu*.25,mv+nv*.25),inMinus=inRoof(mu-nu*.25,mv-nv*.25);
    let p=xyz(...a,h(...a)),q=xyz(...b,h(...b));
    if(inPlus!==inMinus){
      const [ix,iz]=at(mu+(inPlus?nu:-nu)*.25,mv+(inPlus?nv:-nv)*.25);
      const nx=q[2]-p[2],nz=-(q[0]-p[0]);
      if(nx*(ix-p[0])+nz*(iz-p[2])>0){const t=p;p=q;q=t;}
    }
    batches.timber.quad(p,q,[q[0],q[1]-.21,q[2]],[p[0],p[1]-.21,p[2]],color(trim));
    if(eave)beam("paint",[p[0],p[1]-.10,p[2]],[q[0],q[1]-.10,q[2]],.075,gutter,true);
  };
  const E=u=>east(u),Wm=u=>west(u),Ww=u=>wingWest(u),N=(u,v)=>north(v),S=(u,v)=>south(v);
  edge([12.98,-4.1],[12.98,10.04],E,true);edge([9,-4.1],[12.98,-4.1],E);edge([6.38,10.04],[12.98,10.04],E);
  edge([5.22,-4.1],[5.22,-.2],Ww,true);edge([5.22,-4.1],[9,-4.1],Ww);
  edge([.19,10.04],[6.38,10.04],Wm);edge([.19,8.42],[.19,10.04],Wm,true);edge([.46,-.27],[6.38,-.27],Wm);edge([6.38,-.27],[9,-.2],E);
  edge([-4.26,-.27],[.46,-.27],N,true);edge([-4.26,-.27],[-4.26,4.03],N);
  edge([-4.26,8.42],[.19,8.42],S,true);edge([-4.26,4.03],[-4.26,8.42],S);
  beam("tiles",xyz(6.38,-.2,east(6.38)+.03),xyz(6.38,10.04,east(6.38)+.03),.26,0x949aa2,false,.09);
  beam("tiles",xyz(9,-4.1,east(9)+.03),xyz(9,-.2,east(9)+.03),.26,0x949aa2,false,.09);
  beam("tiles",xyz(-4.26,4.03,north(4.03)+.03),xyz(4.72,4.03,north(4.03)+.03),.26,0x949aa2,false,.09);
  // Scalloped boards hanging under the gable verges of the wing and of the main roof.
  const scallops=(a,b,h)=>{
    const n=Math.max(2,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/.30));
    for(let i=0;i<n;i++){
      const u=mix(a[0],b[0],(i+.5)/n),v=mix(a[1],b[1],(i+.5)/n),[x,z]=at(u,v);
      box("timber",x,h(u,v)-.27,z,.24,.13,.035,yaw,trim);
    }
  };
  scallops([5.29,-4.1],[9,-4.1],Ww);scallops([9,-4.1],[12.91,-4.1],E);scallops([.46,-.2],[5.29,-.2],Wm);
  // Purlin ends under the gable verges.
  for(const u of [1.45,3.15,4.85])beam("timber",xyz(u,.5,west(u)-.27),xyz(u,-.2,west(u)-.27),.15,0x8d6b4e,false,.19);
  for(const u of [5.6,9,12.5])beam("timber",xyz(u,-2.6,wingRoof(u)-.27),xyz(u,-4.05,wingRoof(u)-.27),.15,0x8d6b4e,false,.19);
  for(const v of [.2,4.03,7.9]){
    const h=Math.min(north(v),south(v))-.27;
    beam("timber",xyz(-3.4,v,h),xyz(-4.2,v,h),.15,0x8d6b4e,false,.19);
  }
  // Log snow guards on the east slope and above the garage.
  for(const u of [10.25,12.2]){
    beam("timber",xyz(u,-3.7,east(u)+.15),xyz(u,9.7,east(u)+.15),.065,0xb7a78d,true);
    for(let v=-3.3;v<9.7;v+=1.6)beam("iron",xyz(u+.03,v,east(u)),xyz(u+.03,v,east(u)+.13),.03,0x4b4743);
  }
  beam("timber",xyz(-3.9,.45,north(.45)+.15),xyz(.5,.45,north(.45)+.15),.065,0xb7a78d,true);
  for(let u=-3.5;u<=.2;u+=1.2)beam("iron",xyz(u,.45,north(.45)),xyz(u,.45,north(.45)+.14),.03,0x4b4743);
  // Chimneys: the schist one is in the LiDAR returns; the rendered one only shows in the 2024 views.
  for(const [u,v,side,top,mat,shade] of [[4.1,1.4,.56,-23.72,"stone",0x8d959d],[6.45,-1.7,.40,-24.5,"plaster",0xe6e2d8]]){
    const foot=(v<.5?wingRoof(u):mainRoof(u,v))-.25,[x,z]=at(u,v);
    box(mat,x,(foot+top)*.5,z,side,top-foot,side,yaw,shade);
    box("slate",x,top+.17,z,side+.26,.06,side+.26,yaw,0x6f7275);
    for(const [du,dv] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const [px,pz]=at(u+du*side*.42,v+dv*side*.42);
      box(mat,px,top+.07,pz,.09,.14,.09,yaw,shade);
    }
  }
  // Downpipes at the wing corners.
  for(const [u,v] of [[5.83,-2.82],[12.22,-2.82]]){
    beam("paint",xyz(u,v,wingRoof(u)-.3),xyz(u,v,court+.9),.045,gutter,true);
    beam("paint",xyz(u,v,court+.9),xyz(u,v,court),.05,0xe4e1d8,true);
  }

  // Garage door, windows and the boarded gable panel.
  const doorAt=4.45,doorW=2.85,doorH=2.32;
  fixtureBox(garage,"timber",doorAt,court+doorH*.5+.03,.03,doorW+.24,doorH+.14,.10,0xa37a55);
  fixtureBox(garage,"paint",doorAt,court+doorH*.5,.07,doorW,doorH,.06,0xa9693c);
  for(let i=1;i<4;i++)fixtureBox(garage,"paint",doorAt,court+doorH*i/4,.102,doorW,.022,.012,0x7c4a2a);
  fixtureBox(garage,"plaster",doorAt,court+.02,.28,doorW+.2,.05,.55,0xb9b6ac);
  windowFrame(garage,1.05,-28.25,.46,.98,joinery,false);
  windowFrame(wingSide,1.25,-28.42,.62,.80,joinery,false);
  for(let i=0;i<4;i++)fixtureBox(wingSide,"iron",1.25-.21+i*.14,-28.42,.15,.018,.78,.018,0x3d3a36);
  fixtureBox(gable,"timber",2.8,-29.14,.05,3.74,.07,.10,trim);
  fixtureBox(gable,"paint",5.35,-28.5,.03,.16,.12,.02,0xa23a2c);
  // East front: two windows, the door and the low schist screen beside it.
  windowFrame(front,1.9,court+1.62,.72,1.02,joinery,false);
  fixtureBox(front,"timber",3.9,court+1.06,.03,1.06,2.16,.10,0xa37a55);
  fixtureBox(front,"timber",3.9,court+1.03,.075,.9,2.06,.06,0x7a5237);
  fixtureBox(front,"iron",4.22,court+1.02,.12,.03,.13,.04,0x4c4844);
  windowFrame(front,7.05,court+1.62,.80,1.05,joinery,false);
  fixtureBox(front,"stone",5.1,court+.57,.55,.32,1.14,1.1,0x8f98a1);
  fixtureBox(front,"stone",5.1,court+1.16,.55,.40,.05,1.18,0xb9bbb6);
  // Rear and west sides (not visible from the road): balcony doors and plain windows.
  for(const w of [2.2,5.2,8.4])openGlazing(rear,w,deck+1.06,w===5.2?1.5:.9,2.02,0x8a6a50,true);
  for(const w of [2.6,6.6])windowFrame(rear,w,deck-2.3,.9,1.0,joinery,false);
  windowFrame(rear,13.3,deck+1.3,.8,1.0,joinery,false);
  windowFrame(end,3.6,deck+1.2,.8,1.0,joinery,false);

  // Terrace in front of the east door, level with the court, on a concrete-block wall.
  const terrace=[[12.1,-1.5],[15.5,-1.1],[15.5,7.65],[12.1,7.65]];
  polygonSurface(terrace.map(([u,v])=>at(u,v)),batches.plaster,color(0xa9a59a),()=>court);
  polygonSurface(terrace.map(([u,v])=>at(u,v)),batches.plaster,color(0x88847a),()=>court-.16,true);
  for(const [a,b] of [[terrace[0],terrace[1]],[terrace[1],terrace[2]],[terrace[2],terrace[3]]]){
    const e=segment(at(...a),at(...b),1),eb=segment(at(...b),at(...a),1),n=Math.ceil(e.len/1.2);
    for(let i=0;i<n;i++){
      const s=e.len*i/n,t=e.len*(i+1)/n,p=e.at(s,0),q=e.at(t,0);
      const la=Math.min(court-.1,ground(p[0],p[2])-.2),lb=Math.min(court-.1,ground(q[0],q[2])-.2);
      facadePanel(e,"block",s,t,la,lb,court+.01,court+.01,color(0xb4b2a8),0);
      facadePanel(eb,"block",e.len-t,e.len-s,lb,la,court+.01,court+.01,color(0xb4b2a8),.2);
    }
  }
  // Granite kerb between the garage court and the apron in front of the wing gable.
  {
    const kerb=segment(at(6.3,-3.0),at(12.0,-9.2),1),n=8;
    const level=w=>{const [x,,z]=kerb.at(w,0);return ground(x,z);};
    for(let i=0;i<n;i++){
      const a=kerb.len*i/n,b=kerb.len*(i+1)/n-.03;
      beam("stone",kerb.at(a,level(a)+.04),kerb.at(b,level(b)+.04),.13,0xc9c8c1,false,.16);
    }
  }
  // Timber rail with planters and the cart wheel along the terrace edge.
  const railEdge=segment(at(15.3,-.6),at(15.3,6.2),1);
  beam("timber",railEdge.at(0,court+.82),railEdge.at(railEdge.len,court+.82),.14,0xa58a68,false,.07);
  for(let i=0;i<=4;i++)beam("timber",railEdge.at(railEdge.len*i/4,court),railEdge.at(railEdge.len*i/4,court+.86),.09,0x9a7f60);
  for(const w of [1.0,2.6,5.3]){
    fixtureBox(railEdge,"paint",w,court+.2,-.3,.95,.36,.34,0x4a4d4c);
    fixtureBox(railEdge,"hedge",w,court+.44,-.3,.85,.2,.26,0x4f6a35);
  }
  {
    const centre=3.85,height=court+.56,r=.5,spokes=10;
    const rim=i=>{const a=i/spokes*Math.PI*2;return railEdge.at(centre+Math.cos(a)*r,height+Math.sin(a)*r,-.12);};
    for(let i=0;i<spokes;i++){
      beam("timber",rim(i),rim(i+1),.055,0x8a5a3a,false,.05);
      beam("timber",railEdge.at(centre,height,-.12),rim(i),.03,0x8a5a3a,false,.03);
    }
    beam("timber",railEdge.at(centre,height,-.18),railEdge.at(centre,height,-.06),.09,0x6f4a32,true);
  }
  // Bench against the corner pier.
  fixtureBox(front,"timber",.7,court+.45,.42,1.55,.05,.38,0xd9d4c6);
  fixtureBox(front,"timber",.7,court+.72,.22,1.55,.24,.04,0xd9d4c6);
  for(const w of [.05,1.35])fixtureBox(front,"timber",w,court+.22,.42,.06,.44,.34,0xcfc9ba);
  // South balcony: deck on posts with a timber guard and a glazed return at the east end.
  const balcony=[[1.3,7.65],[12.0,7.65],[12.0,11.12],[1.3,11.12]].map(([u,v])=>at(u,v));
  polygonSurface(balcony,batches.timber,color(0xab9274),()=>deck);
  polygonSurface(balcony,batches.timber,color(0x7f6950),()=>deck-.16,true);
  const bOrient=Math.sign(signedArea(balcony))||1;
  for(let i=0;i<balcony.length;i++){
    const e=segment(balcony[i],balcony[(i+1)%balcony.length],bOrient);
    facadePanel(e,"timber",0,e.len,deck-.16,deck-.16,deck,deck,color(0x8b6f54));
  }
  const picket=(e)=>{
    fixtureBox(e,"timber",e.len/2,deck+.98,0,e.len,.07,.09,0x9b7c5d);
    for(let i=0,n=Math.ceil(e.len/.24);i<=n;i++)fixtureBox(e,"timber",e.len*i/n,deck+.5,0,.10,.92,.03,0xa5825f);
  };
  const guard=segment(at(1.3,11.08),at(12.0,11.08),1);
  fixtureBox(guard,"timber",guard.len/2,deck-.08,0,guard.len,.18,.09,0x8b6f54);
  picket(guard);
  picket(segment(at(1.3,7.7),at(1.3,11.08),1));
  const glazed=segment(at(12.0,7.7),at(12.0,11.08),1);
  fixtureBox(glazed,"balustradeGlass",glazed.len/2,deck+.52,0,glazed.len,.92,.02,0xcfe0da);
  fixtureBox(glazed,"iron",glazed.len/2,deck+1.0,0,glazed.len,.04,.05,0x8b918d);
  for(const u of [1.4,6.65,11.9]){
    const [x,z]=at(u,11.0),foot=ground(x,z)-.2;
    box("timber",x,(foot+deck-.16)*.5,z,.17,deck-.16-foot,.17,yaw,0x8b6f54);
  }
}




export function addVirageChalet(ctx = null) {
  const { geo, batches, ground } = getBuildingContext(ctx);
  const origin=[130.68,15],axis=[.913,.408],across=[-.408,.913];
  const at=(u,v)=>[origin[0]+axis[0]*u+across[0]*v,origin[1]+axis[1]*u+across[1]*v];
  const xyz=(u,v,y)=>{const [x,z]=at(u,v);return [x,y,z];};
  const outline=[[0,-2.96],[2.04,-3.10],[2.10,-3.68],[13.93,-3.93],[13.86,4.38],
    [13.65,8.64],[0,8.64]].map(([u,v])=>at(u,v));
  // WUeMuJ / vAi1NJ (Oct. 2024, close): new pale honey larch boards and bright white render; the
  // timber texture darkens its tint, so the boards are set lighter than they look.
  const plaster=color(0xeeedea),boards=color(0xe6b47c),wood=0xa47b56;
  const slab=65.72,terrace=62.55;
  const height=v=>67.58+(v<0?.487:-.425)*v;
  const orient=Math.sign(signedArea(outline));
  for(let i=0;i<outline.length;i++){
    const e=segment(outline[i],outline[(i+1)%outline.length],orient);
    const count=Math.max(2,Math.ceil(e.len/.54));
    const roofAt=(x,z)=>{
      const v=(x-origin[0])*across[0]+(z-origin[1])*across[1];
      return Math.max(slab-.23,height(v)-.10);
    };
    for(let k=0;k<count;k++){
      const a=e.len*k/count,b=e.len*(k+1)/count;
      const P=e.at(a,0),Q=e.at(b,0);
      const lowerA=ground(P[0],P[2])-.17,lowerB=ground(Q[0],Q[2])-.17;
      const highA=roofAt(P[0],P[2]),highB=roofAt(Q[0],Q[2]);
      if(i===6){
        const v=8.64-(a+b)*.5;
        if(v<3.76){
          facadePanel(e,"plaster",a,b,lowerA,lowerB,slab-.22,slab-.22,plaster);
          facadePanel(e,"timber",a,b,slab-.22,slab-.22,highA,highB,boards);
        }else{
          facadePanel(e,"plaster",a,b,lowerA,lowerB,terrace,terrace,plaster);
          facadePanel(e,"timber",a,b,terrace,terrace,highA,highB,boards);
        }
      }else if(i===5){
        facadePanel(e,"plaster",a,b,lowerA,lowerB,terrace,terrace,plaster);
        facadePanel(e,"timber",a,b,terrace,terrace,highA,highB,boards);
      }else if(i===2&&a<e.len*.49){
        facadePanel(e,"plaster",a,b,lowerA,lowerB,highA,highB,plaster);
      }else facadePanel(e,"timber",a,b,lowerA,lowerB,highA,highB,boards);
    }
  }
  const roof=geo.reconstructedRoofs["BATIMENT0000000216583868"];
  const uv=([x,_y,z])=>[(x*.408-z*.913)*.49,(x*.913+z*.408)*.27];
  addReconstructedRoof(roof, "zinc", color(0x858b8a), color(0xa1a29a), boards, uv, false, null, ctx);
  const lowRoof=[[-.59,-3.19],[.22,-3.19],[.29,4.45],[13.98,4.45],[13.87,12.30],[-.63,12.20]];
  const flat=lowRoof.map(([u,v])=>at(u,v));
  polygonSurface(flat,batches.paint,color(0x555958),()=>slab);
  const triangles=T.ShapeUtils.triangulateShape(flat.map(([x,z])=>new T.Vector2(x,z)),[]);
  const soffit=flat.map(([x,z])=>[x,slab-.249,z]);
  for(const [i,j,k] of triangles){
    const a=soffit[i],b=soffit[j],c=soffit[k];
    const uv=[[a[0],a[2]],[b[0],b[2]],[c[0],c[2]]];
    const cross=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
    if(cross>0)batches.paint.tri(a,c,b,color(0x74746a),[uv[0],uv[2],uv[1]]);
    else batches.paint.tri(a,b,c,color(0x74746a),uv);
  }
  for(let i=0;i<lowRoof.length;i++){
    const e=segment(at(...lowRoof[i]),at(...lowRoof[(i+1)%lowRoof.length]),1);
    facadePanel(e,"zinc",0,e.len,slab-.25,slab-.25,slab,slab,color(0x4c5150),.012);
  }
  const balcony=[[-.55,4.06],[.05,4.06],[.05,8.61],[13.86,8.61],[14.10,11.93],[-.57,11.93]].map(([u,v])=>at(u,v));
  polygonSurface(balcony,batches.plaster,color(0x9a9587),()=>terrace);
  polygonSurface(balcony,batches.plaster,color(0x7c786c),()=>terrace-.22,true);
  const vOrient=Math.sign(signedArea(balcony))||1;
  for(let i=0;i<balcony.length;i++){
    const e=segment(balcony[i],balcony[(i+1)%balcony.length],vOrient);
    facadePanel(e,"plaster",0,e.len,terrace-.22,terrace-.22,terrace,terrace,color(0x8a8579));
  }
  for(const [i,j] of [[0,5],[5,4],[4,3]]){
    const e=segment(balcony[i],balcony[j],1);
    const R=e.len;
    fixtureBox(e,"iron",R*.50,terrace-.135,0,R,.27,.086,0x5d635f);
    const n=Math.ceil(R/1.36);
    for(let k=0;k<=n;k++){
      const u=k*R/n;
      beam("iron",e.at(u,terrace-.025,.018),e.at(u,terrace+.96,.018),.043,0x89918a,true);
    }
    for(const h of [.27,.48,.69,.91])beam("iron",e.at(0,terrace+h,.018),e.at(R,terrace+h,.018),h>.9?.034:.019,0x929993,true);
  }
  for(const u of [-.39,6.30,13.73]){
    const [x,z]=at(u,11.83),bottom=ground(x,z)-.08;
    box("plaster",x,(bottom+slab-.23)*.5,z,.226,slab-.23-bottom,.226,-.42,0xb9b8ab);
  }
  const west=segment(at(0,8.64),at(0,-2.96),1);
  for(const [v,y,w,h] of [[-.65,64.51,.70,.92],[1.86,64.42,1.25,1.00],[6.0,64.24,1.09,.73],[5.82,61.84,.88,.69]]){
    const u=8.64-v;
    fixtureBox(west,"timber",u,y,.044,w+.10,h+.103,.092,0xa28b70);
    fixtureBox(west,"timber",u,y,.104,w,h,.064,0x8a6b50);
    for(let j=1;j<=7;j++)fixtureBox(west,"timber",u,y+(j/8-.5)*h,.143,w,.027,.025,0x735b47);
  }
  windowFrame(west,8.64-.12,66.39,.48,.75,0x8d7158,false);
  const east=segment(at(13.88,-3.91),at(13.70,8.75),1);
  const floor=63.11,doorAt=2.07,doorW=3.05,doorH=2.39;
  fixtureBox(east,"timber",doorAt,floor+doorH*.5,.033,doorW+.31,doorH+.12,.126,0x8e644a);
  fixtureBox(east,"timber",doorAt,floor+doorH*.5,.116,doorW,doorH,.072,0xaa8161);
  for(let i=1;i<7;i++)fixtureBox(east,"timber",doorAt,floor+doorH*i/7,.160,doorW,.019,.029,0x8a6c52);
  for(const s of [-1,0,1])fixtureBox(east,"glass",doorAt+s*doorW*.306,floor+doorH-.25,.161,doorW*.291,.30,.024,0x535d60);
  fixtureBox(east,"plaster",4.56,64.17,.031,1.05,2.16,.113,0xcfc6b4);
  fixtureBox(east,"timber",4.56,64.13,.105,.78,2.02,.083,0x8e674d);
  windowFrame(east,4.38,66.40,.43,.76,0x896d54,false);
  fixtureBox(east,"timber",east.len*.80,64.53,.051,.52,.75,.101,0x987454);
  for(const [u,v] of [[-.24,-2.87],[13.91,-3.89]]){
    const [x,z]=at(u,v),h=height(v);
    beam("zinc",[x,h-.21,z],[x,ground(x,z)+.14,z],.070,0x8d928b,true);
  }
  for(const dir of [-1,1]){
    const limit=dir<0?3.9:4.48;
    for(let i=1;i<7;i++){
      const v=dir*limit*i/7;
      beam("timber",xyz(13.64,v,height(v)-.25),xyz(14.19,v,height(v)-.25),.124,wood);
    }
  }
  const stair=segment(at(-.80,4.02),at(-.79,1.69),1);
  const start=terrace-.035,p=stair.at(stair.len,0);
  const bottom=ground(p[0],p[2])+.13;
  if(start-bottom>.2){
    const count=Math.max(3,Math.ceil((start-bottom)/.18));
    for(let i=0;i<count;i++){
      const f=(i+.5)/count;
      fixtureBox(stair,"zinc",stair.len*f,mix(start,bottom,f),0,stair.len/count+.034,.072,.78,0x666b65);
    }
    for(const d of [-.37,.37])beam("iron",stair.at(0,start-.06,d),stair.at(stair.len,bottom-.06,d),.088,0x5b625d);
  }
  const apron=[[13.90,-4.09],[16.10,-4.27],[17.0,-3.77],[17.45,6.23],[16.70,6.72],[13.93,6.61]].map(([u,v])=>at(u,v));
  groundPolygon(apron,batches.dirt,color(0xb3aea0),.074,.43);
  const curb=segment(at(14.17,6.72),at(16.70,6.82),1);
  for(let i=0;i<6;i++){
    const a=curb.len*i/6,b=curb.len*(i+1)/6;
    const level=u=>{const [x,,z]=curb.at(u,0,.05);return ground(x,z);};
    facadePanel(curb,"plaster",a,b,level(a)-.25,level(b)-.25,level(a)+.21,level(b)+.21,color(0xb6b2a5));
    beam("plaster",curb.at(a,level(a)+.19),curb.at(b,level(b)+.19),.105,0xb8b4a7);
  }
}
