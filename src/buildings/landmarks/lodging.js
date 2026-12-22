import * as T from "three";
import { clamp, color, mix, seedRandom } from "../../core/utils.js";
import {
  archFace,
  ball,
  beam,
  bottomTri,
  box,
  facadePanel,
  faceToward,
  fittedBalcony,
  flowerBox,
  fixtureBox,
  mergedEdges,
  object,
  openGlazing,
  piercedBaluster,
  segment,
  sphereGeometry,
  setDoor,
  textSign,
  topTri,
  windowFrame,
} from "../primitives.js";
import { carpentryWorkshopId } from "../roofs.js";
import { basin } from "./heritage.js";
import { getBuildingContext } from "../context.js";
import { lodgingIds, lodgingById } from "./ids.js";
import { boardWall, closedShutters, plankBalcony } from "../facades/helpers.js";

export { lodgingIds, lodgingById };

export function addLodgingFronts(sites, ctx = null) {
  const { geo, batches, architecture, ground, anisotropy, physical } = getBuildingContext(ctx);
  const yodine=sites.get("yodine");
  if(yodine){
    const e=faceToward(yodine,[0,1]),w=e.len;
    // Honey larch balconies and boards (Street View 2023-2024, chaletdelayodine.com), not dark brown.
    const dark=0xb07444;
    for(const [f,h,span,depth] of [[.28,59.15,.54,1.08],[.50,61.37,.968,1.10],[.50,63.86,.963,1.06],[.51,66.33,.66,.93]]){
      // 112:0 to 112:3 (Oct. 2024): uneven planks, silvered and streaked, hanging below each deck.
      const low=h<60;
      plankBalcony(e,w*f,h,w*span,depth,low?[0xb98a62,0xc4966c,0xa97a54]:[0xb07a52,0x91603f,0xbf9670,0xa38c76,0x84563c],
        {frame:0x94603c,seed:Math.round(h*7),corbels:low?0:h<62?6:0});
      const count=span>.9?5:span>.6?4:3;
      for(let i=0;i<count;i++){
        const u=w*(f-span*.43+span*.86*(i+.5)/count);
        if(low)closedShutters(e,u,h+1.02,1.2,1.95,0xc79a62);
        else openGlazing(e,u,h+.98,span>.9?1.26:1.03,1.87,dark,true);
      }
      for(let i=1;i<count;i++){
        const u=w*(f-span*.48+span*.96*i/count);
        fixtureBox(e,"timber",u,h+1.08,depth*.96,.122,2.22,.126,0x987055);
      }
    }
    const u=w*.50;
    fixtureBox(e,"paint",u,69.12,.11,.31,.31,.055,0xc4c1a9);
    const east=faceToward(yodine,[.98,0]);
    for(const [h,f,ww,hh] of [[66.15,.25,1.22,.63],[66.12,.62,1.31,.63],[63.75,.31,.87,.88],
      [63.72,.68,.82,.87],[60.42,.39,.87,1.18]]){
      windowFrame(east,east.len*f,h,ww,hh,color(0x926749),false);
    }
    const west=faceToward(yodine,[-1,0]);
    for(const h of [62.55,64.79])for(const f of [.29,.63]){
      windowFrame(west,west.len*f,h,.90,1.19,color(0x896346),false);
    }
    const westP=west.at(west.len*.40,0,.14),westGround=ground(westP[0],westP[2]);
    if(westGround<61.1)openGlazing(west,west.len*.40,Math.max(60.07,westGround+1.0),.91,1.88,0x82614b,true);
    const rear=faceToward(yodine,[0,-1]);
    for(const f of [.26,.62])windowFrame(rear,rear.len*f,65.82,.72,.78,color(0x806452),false);
    // Ground floor of the road (south) front, from Street View V0HAc4hH, 2iQTcbvG and jtmMMuhA (2024)
    // with image columns projected on the drawn wall (the roof-profile walls stand 1.15 m south of the
    // BD TOPO footprint), the east part anchored on the east corner. F runs east -> west, u = 14.05 - x.
    {
      const F=segment([14.05,-8.05],[-6.31,-8.15],1),g=u=>{const [x,,z]=F.at(u,0,.5);return ground(x,z);};
      const deck=58.45,larch=0x9a6a45,brown=0x7a5236;
      // East part (x 2.3-13.9): light granite cladding up to the balcony, not the stretched box texture.
      for(let k=0;k<6;k++){
        const a=.15+k*(11.6/6),b=a+11.6/6;
        facadePanel(F,"stone",a,b,g(a)-.15,g(b)-.15,deck,deck,color(0xdcdbd6),.05);
      }
      // White sectional garage door (x 8.0-10.3) in a timber lintel, four panels.
      {
        const u=4.9,y0=g(u)+.02,hh=2.12;
        fixtureBox(F,"timber",u,y0+hh+.1,.08,2.55,.18,.12,brown);
        fixtureBox(F,"paint",u,y0+hh/2,.07,2.35,hh,.05,0xecebe6);
        for(let i=1;i<4;i++)fixtureBox(F,"paint",u,y0+hh*i/4,.1,2.35,.025,.012,0xbdbfbb);
        fixtureBox(F,"paint",u+1.0,y0+.95,.1,.035,.18,.02,0x8a8d8c);
      }
      // Window with its flower box (x 6.5-7.7), the timber door (x 12.4-13.4), green mailbox.
      windowFrame(F,6.95,57.75,1.15,.72,color(brown),false);
      flowerBox(F,6.95,57.29,.24,1.15);
      fixtureBox(F,"timber",1.15,g(1.15)+1.05,.07,1.0,2.1,.08,brown);
      fixtureBox(F,"paint",2.4,57.55,.1,.28,.36,.16,0x3e7a4c);
      // West part (white render): glazed double door of the gite (x -1.8-0.0), its timber door and
      // notice board, and the painted sign.
      openGlazing(F,15.48,g(15.48)+1.1,1.47,2.15,brown,true);
      // psfAJA: timber panels under the glass and white curtains behind it.
      for(const s of [-.36,.36]){fixtureBox(F,"timber",15.48+s,g(15.48)+.48,.17,.66,.86,.04,0x6f4a30);fixtureBox(F,"paint",15.48+s,g(15.48)+1.5,.14,.6,1.15,.01,0xe9e8e2);}
      fixtureBox(F,"timber",12.55,g(12.55)+1.05,.07,.95,2.1,.08,brown);
      fixtureBox(F,"timber",13.95,57.7,.1,.9,.7,.08,0x6b4b33);
      fixtureBox(F,"timber",13.95,58.12,.22,1.1,.08,.36,0x5a3e2a);
      // psfAJA (Oct. 2024): the painted sign sits just above the glazed door; the first floor above it
      // has two windows with brown shutters and flower boxes, and a white plaque between them.
      const decal=(e,u,y,d,ww,hh,draw)=>{
        const c=document.createElement("canvas");c.width=1024;c.height=Math.round(1024*hh/ww);
        draw(c.getContext("2d"),c.width,c.height);
        const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=anisotropy(4);
        const m=new T.Mesh(new T.PlaneGeometry(ww,hh),physical({map:tex,transparent:true,alphaTest:.35,side:T.FrontSide,roughness:.85}));
        const rev=-e.along[1]*e.normal[0]+e.along[0]*e.normal[1]<0;
        m.position.set(...e.at(u,y,d));m.rotation.y=e.yaw+(rev?Math.PI:0);m.receiveShadow=true;architecture.add(m);
      };
      // Three white panels in one row just above the doors and under the first-floor windows (Street View
      // May 2023 and the owner's photo), lilac-grey lettering with lilac arrows:
      // "ENTRÉE ÉTÉ / SUMMER - BAR RESTAURANT TERRASSE" (arrow left), "GÎTE DE SÉJOURS / HOLIDAY GITE -
      // CHAMBRES / ROOMS", "ENTRÉE HIVER / WINTER - CASIERS À SKI / SKI LOCKERS" (arrow down).
      const panel=(u,ww,l1,l2,arrow)=>{
        decal(F,u,58.56,.03,ww-.02,.40,(c,W,H)=>{
          const tx=arrow==="left"?W*.58:arrow==="down"?W*.45:W*.5,tw=W*(arrow?.78:.92);
          c.fillStyle="#6c6283";c.textAlign="center";c.textBaseline="middle";
          c.font="500 "+Math.round(H*.36)+"px Arial";c.fillText(l1,tx,H*.36,tw);
          c.font="500 "+Math.round(H*.24)+"px Arial";c.fillText(l2,tx,H*.72,tw);
          c.strokeStyle="#9a86b8";c.lineWidth=H*.06;c.lineCap="round";c.beginPath();
          if(arrow==="left"){c.moveTo(W*.04,H/2);c.lineTo(W*.13,H/2);c.moveTo(W*.04,H/2);c.lineTo(W*.075,H*.3);c.moveTo(W*.04,H/2);c.lineTo(W*.075,H*.7);}
          if(arrow==="down"){const x=W*.93;c.moveTo(x,H*.2);c.lineTo(x,H*.8);c.moveTo(x,H*.8);c.lineTo(x-H*.15,H*.6);c.moveTo(x,H*.8);c.lineTo(x+H*.15,H*.6);}
          c.stroke();
        });
      };
      panel(17.8,2.66,"ENTRÉE ÉTÉ / SUMMER","BAR RESTAURANT TERRASSE","left");
      panel(14.84,3.04,"GÎTE DE SÉJOURS / HOLIDAY GITE","CHAMBRES / ROOMS",null);
      panel(12.27,1.86,"ENTRÉE HIVER / WINTER","CASIERS À SKI / SKI LOCKERS","down");
      for(const u of [17.09,12.76]){
        // French windows to the floor behind a small plank guard, flower box on its rail.
        windowFrame(F,u,59.72,.86,1.75,color(0x6b4b33),true);
        for(const h of [.05,.82])fixtureBox(F,"timber",u,58.85+h,.2,1.0,.06,.06,0x5e4130);
        for(let k=0;k<7;k++)fixtureBox(F,"timber",u-.42+k*.14,59.28,.2,.08,.78,.025,0x6b4b33);
        flowerBox(F,u,59.76,.28,.72,[0xc22f3a,0xd8566f],{box:0x7a5a43,seed:Math.round(u*3)});
      }
      // Logo plaque of the Chalet de la Yodine between the two windows (Street View 2021-2024 and
      // chaletdelayodine.com): white board, lilac cloud, the leaping sheep, "Chalet de la Yodine" in white
      // script, "GÎTE DE SÉJOURS + SAVOIE" in dark capitals; a small floodlight above it.
      fixtureBox(F,"paint",14.6,59.38,.035,1.06,1.16,.03,0xf2f1ee);
      decal(F,14.6,59.38,.055,1.04,1.14,(c,W,H)=>{
        const s=W/840;c.fillStyle="#f4f3f1";c.fillRect(0,0,W,H);c.translate(0,(H-600*s)/2);
        c.fillStyle="#a689c0";
        for(const [x,y,r] of [[170,300,150],[330,230,165],[520,230,170],[680,320,140],[560,440,150],[340,450,155],[160,440,120],[720,450,100],[210,60,150],[460,30,160],[690,90,130],[230,610,150],[480,640,160],[700,590,120],[120,180,110],[760,200,90]]){
          c.beginPath();c.arc(x*s,y*s,r*s,0,Math.PI*2);c.fill();
        }
        c.lineWidth=6*s;c.strokeStyle="#1b1b1b";c.fillStyle="#fff";
        c.beginPath();
        for(let k=0;k<14;k++){const a=k/14*Math.PI*2;c.moveTo((380+105*Math.cos(a))*s+26*s,(190+48*Math.sin(a))*s);c.arc((380+105*Math.cos(a))*s,(190+48*Math.sin(a))*s,26*s,0,Math.PI*2);}
        c.fill();
        c.beginPath();c.ellipse(380*s,190*s,112*s,55*s,0,0,Math.PI*2);c.fill();c.stroke();
        c.fillStyle="#1b1b1b";
        for(const [x,y,a] of [[300,250,.6],[340,262,.3],[430,258,-.2],[470,246,-.5]]){c.save();c.translate(x*s,y*s);c.rotate(a);c.beginPath();c.ellipse(0,0,30*s,12*s,0,0,Math.PI*2);c.fill();c.restore();}
        c.fillStyle="#fff";c.beginPath();c.ellipse(505*s,150*s,42*s,40*s,0,0,Math.PI*2);c.fill();c.stroke();
        c.fillStyle="#1b1b1b";c.beginPath();c.ellipse(545*s,150*s,16*s,30*s,-.3,0,Math.PI*2);c.fill();
        c.beginPath();c.ellipse(470*s,142*s,14*s,26*s,.4,0,Math.PI*2);c.fill();
        c.beginPath();c.arc(500*s,140*s,5*s,0,Math.PI*2);c.arc(522*s,140*s,5*s,0,Math.PI*2);c.fill();
        c.fillStyle="#ffffff";c.textAlign="center";c.textBaseline="middle";
        c.font="italic 400 "+Math.round(118*s)+"px 'Brush Script MT','Segoe Script',cursive";
        c.fillText("Chalet de la Yodine",420*s,395*s,780*s);
        c.fillStyle="#2b2340";c.font="700 "+Math.round(50*s)+"px Arial";
        c.fillText("GÎTE DE SÉJOURS",255*s,495*s,330*s);c.fillText("SAVOIE",640*s,495*s,190*s);
        c.fillRect(468*s,474*s,40*s,42*s);c.fillStyle="#fff";c.fillRect(483*s,479*s,10*s,32*s);c.fillRect(473*s,489*s,30*s,10*s);
      });
      fixtureBox(F,"iron",14.6,60.16,.12,.22,.18,.16,0x2b2a28);
      // Larch stair along the wall, rising west from the street (x -1.8) to the terrace (x -5.4).
      const sA=16.35,sB=20.25,top=59.2,low=g(sA)+.02,n=Math.max(2,Math.round((top-low)/.18)),run=(sB-sA)/n,sd=.62;
      for(let i=0;i<n;i++){
        const y=low+(i+1)*(top-low)/n;
        fixtureBox(F,"timber",sA+run*(i+.5),y-.04,sd,run+.05,.08,1.0,larch);
        // Notched side stringers, one block per step (beam() would roll a flat board).
        for(const d of [sd-.53,sd+.53])fixtureBox(F,"timber",sA+run*(i+.5),y-.2,d,run+.02,.34,.06,0x7d5638);
      }
      const boards=(S,u0,u1,y0,y1,d)=>{
        const k=Math.max(2,Math.round(Math.abs(u1-u0)/.16));
        for(let j=0;j<k;j++){const t=(j+.5)/k;fixtureBox(S,"timber",mix(u0,u1,t),mix(y0,y1,t)+.5,d,.1,.92,.025,larch);}
        beam("timber",S.at(u0,y0+.98,d),S.at(u1,y1+.98,d),.07,0x8a5d3c);
      };
      boards(F,sA+.1,sB,low,top,sd+.5);
      // Garage block between the gite and house 158 (x -10.2 to -6.3): render, larch garage door
      // (x -9.1 to -6.75), and the terrace on its flat roof at the stair head, larch railing, planters.
      // The block's front is on its Savoie PCRS outline (z -8.08, the gite wall plane). The flight stands
      // 0.1-1.1 m in front of that plane, so it ends on a larch landing (x -6.2 to -7.4) that bridges to
      // the terrace edge, on two posts; the terrace rail is open where the landing meets it.
      const zG=-8.08,G=segment([-6.31,zG],[-10.2,zG],1),gg=ground(-8.2,-7.6);
      for(let k=0;k<3;k++){
        const a=k*1.3,b=a+1.3;
        facadePanel(G,"plaster",a,b,gg-.2,gg-.2,top-.12,top-.12,color(0xeeece6),.02);
      }
      box("plaster",-8.25,(gg+top)/2-.1,(zG-12.45)/2,3.85,top-gg+.2,12.45+zG,G.yaw,0xe7e5de);
      fixtureBox(G,"timber",1.6,gg+1.1,.06,2.35,2.2,.06,0x7b5135);
      for(let i=1;i<9;i++)fixtureBox(G,"timber",.43+i*.26,gg+1.1,.095,.02,2.2,.01,0x5c3c26);
      box("plaster",-8.25,top-.06,(zG-12.6)/2,4.05,.14,12.6+zG,G.yaw,0xc9c6bd);
      boards(G,1.25,3.8,top,top,.12);
      {
        const L=segment([-6.15,zG],[-7.4,zG],1),ld=1.06;
        fixtureBox(L,"timber",L.len/2,top-.04,-ld/2,L.len,.08,ld,larch);
        fixtureBox(L,"timber",L.len/2,top-.2,-ld+.04,L.len,.26,.08,0x7d5638);
        for(const u of [.08,L.len-.08]){const [x,,z]=L.at(u,0,-ld+.06);const y=ground(x,z);box("timber",x,(y+top-.1)/2,z,.12,top-.1-y,.12,L.yaw,0x7d5638);}
        boards(L,L.len,0,top,top,-ld+.04);
        const W=segment(L.at(L.len,0,-ld).filter((_,i)=>i!==1),L.at(L.len,0,0).filter((_,i)=>i!==1),1);
        boards(W,0,W.len,top,top,0);
      }
      for(const u of [1.0,2.9])fixtureBox(G,"timber",u,top+.2,.5,.9,.3,.32,0x6f4a30);
      for(const u of [1.0,2.9])ball("hedge",...G.at(u,top+.5,.5),.35,.32,.22,0,0x4f6a36);
    }
    // East annex (Savoie PCRS 5 cm: rust sheet roof x 14.8-19.6, z -17.8 to -9.8; jtmMMuhA): a timber
    // garage on a concrete-block base against the east wall, double plank door on the road side.
    {
      const x0=14.1,x1=19.3,zf=-9.4,zb=-17.8,gf=Math.min(ground(x0,zf+.3),ground(x1,zf+.3)),eave=gf+2.95,back=gf+3.55;
      const gl=Math.min(gf,ground(x1+.3,zb),ground(x1+.3,(zf+zb)/2),ground(x0,zb-.3),ground(x1+.3,zf));
      const S=segment([x1,zf],[x0,zf],1),E=segment([x1,zb],[x1,zf],1),Nn=segment([x0,zb],[x1,zb],1);
      const plinth=gf+.85;
      for(const [W,y1a,y1b] of [[S,eave,eave],[E,back,eave],[Nn,back,back]]){
        facadePanel(W,"block",0,W.len,gl-1.2,gl-1.2,plinth,plinth,color(0xb4b1a8));
        facadePanel(W,"timber",0,W.len,plinth,plinth,y1a,y1b,color(0x7a5a40));
      }
      fixtureBox(S,"timber",3.4,gf+1.15,.05,2.6,2.3,.07,0x6e5039);
      for(let i=1;i<12;i++)fixtureBox(S,"timber",2.1+i*.217,gf+1.15,.09,.018,2.3,.01,0x4d3727);
      fixtureBox(S,"timber",3.4,gf+1.15,.1,.05,2.3,.02,0x3d2c1f);
      for(const du of [-.55,.55])ball("paint",...S.at(3.4+du,gf+1.75,.1),.06,.06,.02,0,0xeeeeea);
      const roof=(x,z,dy=0)=>[x,mix(eave,back,(zf-z)/(zf-zb))+.08+dy,z];
      const corners=[[x0-.05,zf+.35],[x1+.3,zf+.35],[x1+.3,zb-.3],[x0-.05,zb-.3]].map(([x,z])=>roof(x,z));
      const topTint=color(0x8f5f4c),botTint=color(0x7a5a4a),uvs=[[0,0],[1,0],[1,1],[0,1]];
      topTri(batches.zinc,corners[0],corners[1],corners[2],topTint,[uvs[0],uvs[1],uvs[2]]);
      topTri(batches.zinc,corners[0],corners[2],corners[3],topTint,[uvs[0],uvs[2],uvs[3]]);
      const under=corners.map(([x,y,z])=>[x,y-.04,z]);
      bottomTri(batches.zinc,under[0],under[1],under[2],botTint,[uvs[0],uvs[1],uvs[2]]);
      bottomTri(batches.zinc,under[0],under[2],under[3],botTint,[uvs[0],uvs[2],uvs[3]]);
      beam("zinc",corners[0],corners[1],.04,0xa7aaa8,false,.16);
    }
  }
  const next=sites.get("next");
  if(next){
    const e=faceToward(next,[0,1]), w=e.len;
    const p=e.at(w*.50,0,.26), y=ground(p[0],p[2])+.03;
    fixtureBox(e,"plaster",w*.48,y+.93,.057,w*.93,1.90,.10,0xc8b9a5);
    fixtureBox(e,"stone",w*.455,y+1.065,.107,w*.745,2.21,.13,0x8e8476);
    fixtureBox(e,"paint",w*.455,y+1.045,.177,w*.684,2.02,.061,0x8a7768);
    for(let row=0;row<7;row++)fixtureBox(e,"timber",w*.455,y+.16+row*.268,.217,w*.680,.031,.031,0x77675b);
    fixtureBox(e,"paint",w*.89,y+1.08,.195,.64,1.92,.066,0x626762);
    fixtureBox(e,"glass",w*.89,y+1.37,.239,.43,.68,.031,0x3e4848);
    for(const [h,span,depth] of [[y+2.36,.93,.95],[y+4.43,.64,.72]]){
      fittedBalcony(e,w*.47,h,w*span,depth,0x7f8d97,null,false,"iron");
      if(span>.8)fixtureBox(e,"stone",w*.47,h-.11,depth*.46,w*span+.11,.234,depth+.08,0xb3b7af);
      for(const f of [.32,.58]){
        fixtureBox(e,"timber",w*f,h+.96,.088,1.34,1.73,.101,0x665349);
        fixtureBox(e,"paint",w*f,h+.96,.146,1.17,1.57,.054,0x8a8177);
        for(let i=0;i<12;i++)fixtureBox(e,"iron",w*f,h+.27+i*.121,.178,1.15,.013,.013,0x999087);
      }
    }
    const west=faceToward(next,[-1,0]);
    for(const f of [.25,.69])windowFrame(west,west.len*f,y+3.62,.80,1.03,color(0x7d6554),true);
  }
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
  const west=sites.get("schoolWest");
  if(west){
    // South front measured on qFhOdK7N (Oct. 2024): cream render, two concrete balconies with dark plank guards,
    // glazed doors to the garden, small windows in the boards of the gable.
    const south=segment([-50.7,31.4],[-38.1,24.2],-1),frame=0x5f4334,plank=0x6a4b39;
    const lawn=u=>{const [x,,z]=south.at(u,0,.2);return ground(x,z)+.08;};
    for(const [u0,u1,floor] of [[2.2,13.4,58.7],[3.2,13.2,56.0]]){
      const middle=(u0+u1)/2,span=u1-u0;
      fixtureBox(south,"plaster",middle,floor-.11,.55,span,.22,1.1,0xe9dfca);
      for(const h of [.2,.86])fixtureBox(south,"timber",middle,floor+h,1.03,span,.07,.05,plank);
      fixtureBox(south,"timber",middle,floor+1.03,1.05,span+.04,.05,.12,plank);
      for(let i=0,n=Math.round(span/.165);i<n;i++)fixtureBox(south,"timber",u0+span*(i+.5)/n,floor+.53,1.075,.105,.93,.025,color(plank).multiplyScalar(.82+.3*(i*7%5)/4));
      for(const u of [u0+.04,u1-.04]){
        for(const h of [.2,.86])fixtureBox(south,"timber",u,floor+h,.52,.05,.07,1.04,plank);
        fixtureBox(south,"timber",u,floor+1.03,.53,.1,.05,1.08,plank);
        for(let i=0;i<6;i++)fixtureBox(south,"timber",u+(u<middle?-.035:.035),floor+.53,.1+i*.165,.025,.93,.105,color(plank).multiplyScalar(.86+.2*(i%3)/2));
      }
    }
    for(const [a,b] of [[3.45,4.69],[7.0,8.15],[9.2,10.37],[11.53,12.68]])openGlazing(south,(a+b)/2,57.12,b-a,2.2,frame,true);
    for(const [a,b] of [[3.54,4.49],[6.94,8.18],[11.53,12.57]])openGlazing(south,(a+b)/2,59.85,b-a,2.25,frame,true);
    openGlazing(south,3.14,lawn(3.14)+1.08,1.7,2.12,frame,true);
    openGlazing(south,12.05,lawn(12.05)+1.08,1.03,2.12,frame,true);
    for(const [u,y,ww,hh] of [[8.35,54.68,.55,.75],[2.0,57.88,.62,.74],[2.7,60.85,.5,.6],[7.56,63.15,.95,1.0],[10.82,63.0,.62,.95]])windowFrame(south,u,y,ww,hh,color(frame),false);
    closedShutters(south,4.22,63.2,.8,1.05,0x74503c,{leaves:1});
    for(let i=0;i<6;i++)fixtureBox(south,"timber",7.34,64.5+i*.09,.09,.4,.05,.03,0x8f8073);
    fixtureBox(south,"timber",1.47,56.55,.04,.82,.28,.05,0x7b4a35);
    // Lane (north) wall and east entrance, from Street View MRh4PN and UvUQ2P (2024) with image columns
    // projected on the footprint (tools/review/project.py), altitudes referenced to the wall foot.
    const north=segment([-57.4,20.6],[-44.9,11.6],1),eave=u=>62.44-.475*Math.max(0,u-7.8);
    boardWall(north,7.85,13.5,()=>57.4,u=>eave(u)+.07,0x7a4d38,{width:.15,depth:.045,seed:4,spread:.55});
    beam("timber",north.at(7.9,59.75,.09),north.at(13.4,59.75,.09),.05,0x8f8478);
    windowFrame(north,8.8,59.95,.6,.7,color(0x5a4030),false);
    for(let r=0;r<5;r++)fixtureBox(north,"timber",9.9,58.2+r*.07,.1,.3,.04,.03,0x9a8b78);
    for(const u of [6.7,4.5])windowFrame(north,u,57.95,.8,.65,color(0x6a4a34),false);
    windowFrame(north,6.65,59.45,.62,.8,color(0x7a5a44),false);
    fixtureBox(north,"timber",10.9,56.95,.06,.42,.36,.03,0x9a6a40);
    // West wall (l5l04WEE, MKbOq9u8): door of the municipal garage in the lean-to, dark boards with two zinc strips
    // and small windows, low door and window of the cellar.
    const lane=segment([-57.4,20.6],[-50.7,31.4],-1),dark=0x4f382c,yard=u=>{const [x,,z]=lane.at(u,0,.3);return ground(x,z);};
    const sill1=yard(1.7);
    setDoor(lane,1.7,sill1,2.46,2.85,color(dark));
    for(const y of [58.6,61.0])fixtureBox(lane,"zinc",5.4,y,.02,4,.035,.05,0xb9bfc2);
    windowFrame(lane,5.65,57.82,.6,.88,color(0x6a4630),false);
    windowFrame(lane,5.4,60.18,.56,.82,color(0x6a4630),false);
    windowFrame(lane,9.15,57.88,.52,.74,color(0x6a4630),false);
    windowFrame(lane,7.1,55.3,.38,.62,color(0x4a3a30),false);
    setDoor(lane,6.1,yard(6.1),.8,1.85,color(0x5b5147));
    const east=segment([-42.8,15.2],[-39.98,20.59],1),sill=55.05,du=.55;
    fixtureBox(east,"timber",du,sill+1.0,.06,.92,2.0,.10,0x5a3d2a);
    fixtureBox(east,"glass",du,sill+1.45,.12,.5,.7,.02,0x3d4446);
    windowFrame(segment([-44.9,11.6],[-43.86,13.38],1),.95,57.9,.5,.6,color(0x6a4a34),false);
    const riser=Math.max(2,Math.round((sill-54.4)/.17));
    for(let i=0;i<riser;i++){
      const y=sill-(i+1)*(sill-54.4)/riser;
      fixtureBox(east,"iron",du,y+.04,.25+i*.30,1.15,.05,.30,0x3b3d3c);
      fixtureBox(east,"stone",du,(y+54.2)/2,.25+i*.30,1.15,Math.max(.05,y-54.2),.30,0x9d988d);
    }
  }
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
  if(workshop){
    const {trim}=geo.reconstructedRoofs[carpentryWorkshopId];
    for(const {gable,gutters} of trim){
      for(let i=0;i<2;i++){
        const a=gable[i],b=gable[i+1],n=Math.round(Math.hypot(b[0]-a[0],b[2]-a[2])/.78);
        for(let j=0;j<n;j++){
          const t=(j+.5)/n,p=a.map((v,k)=>mix(v,b[k],t));
          beam("timber",[p[0]-.02,p[1]-.17,p[2]-.03],[p[0]+.22,p[1]-.16,p[2]-.68],.103,0x8c6448);
        }
      }
      for(const [a,b] of gutters){
        beam("zinc",[a[0],a[1]-.096,a[2]],[b[0],b[1]-.096,b[2]],.105,0x9fa6a0,true);
      }
    }
    const frontage=mergedEdges(workshop.edges).filter(e=>e.normal[1]>.38&&e.len>4);
    // The taller wing's truck door faces the shared yard, perpendicular to
    // the two gables. The shutter pairs face the road on the taller gable.
    const gable=frontage.find(e=>(e.a[0]+e.b[0])*.5>22);
    const westReturn=workshop.edges.find(e=>e.normal[0]<-.88&&e.normal[1]<.4&&e.a[0]>18&&e.b[0]>18);
    for(const e of [...frontage.filter(e=>e!==gable),...(westReturn?[westReturn]:[])]){
      const [x,,z]=e.at(e.len*.5,0,.10),y=ground(x,z);
      const low=e!==westReturn;
      const soffit=low?(e.a[2]+e.b[2])*.5-.11:52.05;
      const width=Math.min(e.len*.53,low?4.5:4.05);
      const h=Math.min(low?2.81:3.24,soffit-y-.25);
      if(h<1.92)continue;
      const u=e.len*(low?.58:.57);
      fixtureBox(e,"timber",u,y+h*.5,.072,width+.14,h+.15,.128,0x796554);
      if(low){
        fixtureBox(e,"paint",u,y+h*.5,.149,width,h,.081,0xe4e6e0);
        for(let i=1;i<7;i++)fixtureBox(e,"iron",u,y+h*i/7,.198,width-.06,.013,.013,0xa1a5a0);
        textSign(e,u,y+h*.67,.205,width*.78,.36,"APARICIO CHARPENTE","#47463d","#e3e4d9");
      }else{
        fixtureBox(e,"timber",u,y+h*.5,.161,width,h,.104,0x8c654a);
        for(const d of [-1,1])fixtureBox(e,"glass",u+d*width*.24,y+h*.68,.224,width*.31,.65,.043,0x49504c);
      }
    }
    for(const side of frontage.filter(e=>(e.a[0]+e.b[0])*.5>22))for(const f of [.27,.67]){
      const [x,,z]=side.at(side.len*f,0,.1);
      const eave=mix(side.a[2],side.b[2],f);
      const h=Math.min(eave-.85,ground(x,z)+4.06);
      fixtureBox(side,"timber",side.len*f,h,.090,1.46,1.11,.090,0x946b44);
      for(const d of [-1,1]){
        fixtureBox(side,"paint",side.len*f+d*.334,h,.155,.616,.97,.054,0x7b856d);
        fixtureBox(side,"timber",side.len*f+d*.334,h,.19,.037,.93,.026,0x9b774e);
      }
    }
  }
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
      box("plaster",x,presbytery.roofTop+.38,z,.68,1.63,.68,-Math.atan2(presbytery.axis[1],presbytery.axis[0]),0xe8e6dc);
      box("slate",x,presbytery.roofTop+1.24,z,.82,.10,.82,-Math.atan2(presbytery.axis[1],presbytery.axis[0]),0x686764);
    }
  }
}
