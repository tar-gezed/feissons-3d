import * as T from "three";
import { trough, waterJet } from "../trough.js";
import { beam, box, rectEdge, segment } from "../primitives.js";
import { signBoard } from "../signBoards.js";
import { getBuildingContext } from "../context.js";
import { cupuleSite } from "../cupuleStone.js";
import { woodShed } from "./villardWoodShed.js";

/** Finger post behind the cupule stone (buildings/cupuleStone.js). */
export function cupuleSign(context = null) {
  const { geo, terrainGrids } = getBuildingContext(context);
  const {theta,toWorld,forestFloor}=cupuleSite(geo,terrainGrids.get("stone"));
  const [signX,signZ]=toWorld(.66,-1.42),signY=forestFloor(signX,signZ);
  const signEdge=rectEdge(signX,signZ,.60,-theta);
  box("timber",signX,signY+.49,signZ,.094,1.08,.095,-theta,0x826345);
  box("timber",...signEdge.at(.30,signY+.99,.073),.60,.245,.044,-theta,0x8e806b);
  signBoard("cupules",signEdge,.30,signY+.99,.097);
}

import { coveredBasins } from "./ids.js";

export { coveredBasins };

// Wood shed 44 beside the Villard oven shelter (villardWoodShed.js) and, on the bank west of it, the
// "FEISSONS s/ SALINS - Le Villard" entry sign on two green posts with its flush D 89 plate, and the
// children warning triangle over its "4 ARRETS" plate mounted on the roadside (left) post.
export function addVillardWoodShed(context = null) {
  const { architecture, ground, anisotropy, physical } = getBuildingContext(context);
  woodShed();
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
  signBoard("children",S,wLeft,yTri,.006,{thick:.012,scale:.97,rear:0x969994});
  signBoard("fourStops",S,wLeft,yArr,.006,{thick:.012,scale:1.2,rear:0x969994});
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
