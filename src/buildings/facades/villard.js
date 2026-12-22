import { clamp, color, mix, noise, seedRandom } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import {
  archFace, ball, beam, bottomTri, box, facadePanel, fittedBalcony, fixtureBox, flowerBox, groundPolygon, logWall, openGlazing, piercedBaluster, polygonSurface, segment, sign, signedArea, topTri, windowFrame,
} from "../primitives.js";
import { roofHeightAt } from "../roofs.js";
import { boardWall, closedShutters, createFacadeHelpers } from "./helpers.js";
import { villardBarnArches } from "./streetFacadesData.js";

const HANDLED = new Set([1, 3, 11, 26, 27, 28, 37, 40, 41, 42, 55, 65, 82, 84, 88, 103, 105, 111, 117, 128, 130, 132, 135, 139, 155, 159, 160, 166]);

export function buildVillardFacade(model, _site, _ctx) {
  const number = model.number;
  if (!HANDLED.has(number)) return false;
  const _h = createFacadeHelpers(_site, _ctx.batches);
  switch (number) {
  case 65: {
    const { ring } = _site;
    const { batches } = _ctx;
    const { face } = _h;
    const e=face(-.98,.21),w=e.len,y=model.floor;
    const apron=-5.89,from=.32,to=w+2.22,depth=1.48;
    polygonSurface(ring.map(([x,z])=>[x,z]),batches.plaster,color(0xc3bbad),()=>y-.09);
    polygonSurface(ring.map(([x,z])=>[x,z]),batches.plaster,color(0xb0a89a),()=>y-.15,true);
    fixtureBox(e,"plaster",(from+to)/2,y-.06,depth*.45,to-from,.24,depth,0xc2b7a7);
    const guard=(edge,a,b,d)=>{
      const shade=0x777c73,count=Math.ceil((b-a)/1.29);
      for(const lift of [.43,.85]){
        fixtureBox(edge,"iron",(a+b)*.5,y+lift,d,b-a,.035,.038,shade);
      }
      for(let i=0;i<=count;i++){
        fixtureBox(edge,"iron",mix(a,b,i/count),y+.42,d,.041,.88,.043,shade);
      }
    };
    guard(e,from,to,depth-.07);
    const endA=e.at(to-.045,0,depth-.07),endB=e.at(to-.045,0,-.18);
    const end=segment([endA[0],endA[2]],[endB[0],endB[2]],1);
    guard(end,0,end.len,0);
    const entry=w*.253, trim=0x9a9f98;
    fixtureBox(e,"timber",entry,y+.93,.071,.94,1.87,.138,0x79614e);
    fixtureBox(e,"paint",entry,y+.92,.148,.79,1.71,.046,trim);
    fixtureBox(e,"glass",entry,y+1.24,.186,.63,.66,.036,0x76868b);
    fixtureBox(e,"glass",entry,y+.54,.186,.63,.62,.036,0x626d6e);
    fixtureBox(e,"paint",entry,y+1.78,.180,1.00,.13,.09,0xc2c2b6);
    fixtureBox(e,"iron",entry+w*.034,y+.91,.203,.038,.095,.035,0x5a5c57);
    const start=w*.466, stop=w-.09, pane=(stop-start)/4;
    const frame=0x666f6b;
    for(let i=0;i<4;i++){
      const u=start+pane*(i+.5);
      fixtureBox(e,"paint",u,y+.255,.203,pane-.036,.46,.096,0x6d7471);
      fixtureBox(e,"glass",u,y+1.19,.199,pane-.039,1.41,.055,i%2?0x93a1a0:0x879896);
    }
    for(let i=0;i<=4;i++)fixtureBox(e,"iron",start+pane*i,y+.97,.235,.057,1.95,.09,frame);
    for(const h of [.055,.488,1.905])fixtureBox(e,"iron",(start+stop)*.5,y+h,.23,stop-start,.058,.101,frame);
    const backdrop=-3.4;
    const footprint=[e.at(.67,0,backdrop),e.at(w-.05,0,backdrop),e.at(w-.05,0,depth-.03),e.at(.67,0,depth-.03)];
    polygonSurface(footprint.map(([x,,z])=>[x,z]),batches.plaster,color(0x8f887a),()=>apron+.075);
    // 65 (132:0, 166:0, Oct. 2024): the garage bays are open, their back wall lost in the shade.
    fixtureBox(e,"plaster",w*.52,(y+apron)/2,backdrop-.08,w*.94,y-apron,.16,0x9a948a);
    for(const u of [.62,w-.05])fixtureBox(e,"plaster",u,(y+apron)/2,backdrop/2,.16,y-apron,-backdrop+.1,0xa8a196);
    for(const [u,d,ww,hh,dd,shade] of [[1.3,-2.6,.9,1.5,.6,0x6a4a34],[2.4,-2.9,1.3,.8,.5,0x55595a],[5.6,-2.8,1.6,1.1,.6,0x73583f],[7.2,-2.4,.6,1.7,.6,0x4c5560]])
      fixtureBox(e,"timber",u,apron+.08+hh/2,d,ww,hh,dd,shade);
    for(const [a,b] of [[.80,w*.40],[w*.545,w-.30]]){
      fixtureBox(e,"plaster",(a+b)/2,y-.3,-.05,b-a,.24,.2,0x979284);
    }
    for(const u of [.70,w*.43,w*.51,w-.20]){
      fixtureBox(e,"plaster",u,(y+apron)*.5,-.05,.23,y-apron-.13,.12,0x979284);
    }
    for(const u of [.55,w*.477,w-.09]){
      const [x,,z]=e.at(u,0,depth-.13),foot=Math.min(apron,ground(x,z))-.18;
      beam("plaster",[x,foot,z],e.at(u,y-.14,depth-.13),.28,0xbcb2a2);
    }
    const annex=(w+.03+to)/2,span=to-w-.08;
    fixtureBox(e,"timber",annex,(y+apron)/2-.15,depth-.18,span,y-apron-.13,.15,0x7d4a34);
    fixtureBox(e,"timber",to-.06,(y+apron)/2-.15,.43,.15,y-apron-.13,depth+.75,0x6e4331);
    fixtureBox(e,"stone",annex,apron+.08,.43,span,.21,depth+.75,0x8f8274);
    fixtureBox(e,"timber",annex,y-.161,depth-.126,span+.13,.122,.20,0x99795e);
    const left=[e.at(.05,0,-.49),e.at(.52,0,depth-.10)];
    const retaining=segment([left[0][0],left[0][2]],[left[1][0],left[1][2]],-1);
    const retainingBack=segment([left[1][0],left[1][2]],[left[0][0],left[0][2]],-1);
    facadePanel(retaining,"stone",0,retaining.len,apron-.15,apron-.15,y-.15,y-.15,color(0x827668));
    facadePanel(retainingBack,"stone",0,retainingBack.len,apron-.15,apron-.15,y-.15,y-.15,color(0x827668),.03);
    break;
  }
  case 132: {
    const { window, sheet, rail } = _h;
    const front=segment([-40.2,229.9],[-25.7,227.0],-1),w=front.len;
    const ridge=front.len*.354,wood=0xa66f4f,trim=0x79583e;
    const gableHeight=u=>u<ridge?mix(1.04,3.10,u/ridge):mix(3.10,-.14,(u-ridge)/(w-ridge));
    const sill=-.47;
    for(const [a,b] of [[0,ridge],[ridge,w]]){
      facadePanel(front,"timber",a,b,sill,sill,gableHeight(a)-.04,Math.max(sill+.02,gableHeight(b)-.04),color(wood),.057);
    }
    const oak=0xb58360;
    for(const [a,b] of [[-.17,ridge],[ridge,w+.17]]){
      const verge=(u,d,lift)=>front.at(u,gableHeight(u)+lift,d);
      beam("timber",verge(a,.56,-.13),verge(b,.56,-.13),.134,oak);
      const count=Math.ceil((b-a)/.62);
      for(let i=0;i<count;i++){
        const u=mix(a,b,(i+.5)/count);
        beam("timber",verge(u,-.075,-.21),verge(u,.55,-.21),.10,trim);
      }
    }
    const loft=-.27, upperFrom=3.54,upperTo=7.99,upperDepth=.92;
    fixtureBox(front,"timber",(upperFrom+upperTo)*.5,loft-.085,upperDepth*.5,upperTo-upperFrom,.164,upperDepth+.085,wood);
    rail(front,upperFrom,upperTo,loft,upperDepth,oak);
    for(const u of [upperFrom,upperTo]){
      fixtureBox(front,"timber",u,loft+.86,upperDepth*.5,.062,.071,upperDepth,oak);
      for(const f of [.28,.56,.84])fixtureBox(front,"timber",u,loft+.46,upperDepth*f,.048,.79,.052,oak);
      beam("timber",front.at(u,loft-.10,upperDepth-.075),front.at(u,loft-.66,.046),.105,trim);
    }
    openGlazing(front,5.47,loft+.99,1.64,1.57,0xa68161,true);
    fixtureBox(front,"timber",5.47,loft+1.83,.159,1.87,.104,.19,0xa38463);
    fixtureBox(front,"timber",5.47,loft-.111,upperDepth+.019,upperTo-upperFrom+.09,.145,.088,0xb08666);
    const deck=-2.12,from=-3.30,to=12.86,depth=1.64;
    fixtureBox(front,"timber",(from+to)*.5,deck-.126,depth*.5,to-from,.23,depth+.095,0x938270);
    fixtureBox(front,"iron",(from+to)*.5,deck+.88,depth,to-from,.058,.067,0xa8a49a);
    fixtureBox(front,"iron",(from+to)*.5,deck+.12,depth,to-from,.048,.060,0x8b8a80);
    for(let i=0;i<=12;i++)fixtureBox(front,"iron",mix(from,to,i/12),deck+.47,depth,.055,.87,.057,0x82857c);
    for(let i=0;i<=19;i++){
      fixtureBox(front,"timber",mix(6.77,to,i/19),deck+.47,depth+.027,.052,.82,.057,0x9d8065);
    }
    fixtureBox(front,"timber",(6.77+to)*.5,deck+.883,depth+.027,to-6.77,.067,.082,0xa58c73);
    for(const u of [from,to]){
      fixtureBox(front,"iron",u,deck+.88,depth*.5,.055,.058,depth,0x9a9a90);
      for(const d of [.13,.81])fixtureBox(front,"iron",u,deck+.47,d,.047,.87,.053,0x82857c);
    }
    for(const u of [-3.05,-.26,2.45]){
      const [x,,z]=front.at(u,0,depth-.19),bottom=Math.min(deck-.31,ground(x,z)-.15);
      beam("timber",[x,bottom,z],front.at(u,deck-.185,depth-.19),.23,trim);
      beam("timber",front.at(u,bottom+.40,depth-.19),front.at(u+.69,deck-.22,depth-.19),.112,trim);
    }
    for(const u of [8.90,11.90]){
      const [x,,z]=front.at(u,0,depth-.19),bottom=Math.min(deck-.31,ground(x,z)-.18);
      beam("plaster",[x,bottom,z],front.at(u,deck-.18,depth-.19),.22,0xbfb3a2);
    }
    for(const [u,width] of [[3.28,1.12],[7.05,1.82],[10.78,1.06]]){
      openGlazing(front,u,deck+.90,width,1.60,0x8b735f,true);
    }
    window(front,.73,deck-1.41,1.05,.69,0x917053,true);
    window(front,.85,deck-1.42,.68,.69,0x88725a,true);
    const x=-37.84,z=224.83,foot=2.25,crown=3.72;
    const stack=(width,height)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+u*width*.5,height,z+v*width*.5]);
    const lower=stack(.66,foot),upper=stack(.45,crown);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      sheet("zinc",lower[i],lower[j],upper[j],upper[i],0x454a48);
    }
    box("iron",x,crown+.022,z,.52,.085,.52,0,0x4b514e);
    box("iron",x,crown+.153,z,.27,.21,.27,0,0x343b39);
    box("iron",x,crown+.257,z,.37,.071,.37,0,0x4b514e);
    break;
  }
  case 41: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { window, door, sheet } = _h;
    const west=segment([-95.50,310.40],[-95.58,304.41],1),w=west.len;
    const arch=w*.494,r=.86,spring=-19.72;
    const [gx,,gz]=west.at(arch,0,.20);
    const floor=ground(gx,gz)+.045;
    const stone=0xa6afa9;
    const inner=-1.03;
    const uv=[[0,0],[.4,0],[.4,.4],[0,.4]];
    const westFlip=west.along[1]*west.normal[0]-west.along[0]*west.normal[1]>0;
    const stoneQuad=(rev,a,b,c,d,shade)=>rev
      ? batches.stone.quad(d,c,b,a,shade,uv)
      : batches.stone.quad(a,b,c,d,shade,uv);
    const p=(theta,rx,ry,d)=>west.at(arch+rx*Math.cos(theta),spring+ry*Math.sin(theta),d);
    for(let j=0;j<14;j++){
      const t=j*Math.PI/14,q=(j+1)*Math.PI/14, s=color(stone).multiplyScalar(.86+noise(j*.21)*.23);
      stoneQuad(!westFlip,p(t,r,.64,.02),p(q,r,.64,.02),p(q,r+.18,.82,.035),p(t,r+.18,.82,.035),s);
      stoneQuad(westFlip,p(t,r,.64,.016),p(q,r,.64,.016),p(q,r,.64,inner),p(t,r,.64,inner),color(0x9d9380));
      facadePanel(west,"timber",arch+r*Math.cos(q),arch+r*Math.cos(t),spring-.075,spring-.075,
        spring+.64*Math.sin(q),spring+.64*Math.sin(t),color(0x8c6a50),-.37,true);
    }
    for(const u of [arch-r,arch+r]){
      stoneQuad(westFlip?u<arch:u>arch,west.at(u,floor,.017),west.at(u,floor,inner),west.at(u,spring,inner),west.at(u,spring,.017),color(stone));
    }
    facadePanel(west,"stone",arch-r,arch+r,floor-.13,floor-.13,spring,spring,color(0x776f60),inner);
    const inside=segment([-94.47,310.4],[-94.55,304.41],1);
    door(inside,.522,floor,.65,Math.max(.56,spring-floor-.10),0x685040);
    for(const h of [.08,.24,.42])fixtureBox(west,"timber",arch,spring+h,-.364,
      2*r*Math.sqrt(1-(h/.64)**2),.027,.034,0x7b5941);
    const gate=w*.862,gateWidth=1.14;
    const [dx,,dz]=west.at(gate,0,.42),gateFloor=ground(dx,dz);
    const sill=gateFloor+.43,head=sill+2.29;
    for(const u of [gate-gateWidth*.53,gate+gateWidth*.53]){
      fixtureBox(west,"stone",u,(head+sill)*.5,.087,.13,head-sill,.123,0xbeb29c);
    }
    fixtureBox(west,"plaster",gate,head+.065,.087,gateWidth+.29,.166,.16,0xc7bba6);
    for(const off of [-.25,.25])fixtureBox(west,"timber",gate+off*gateWidth,(head+sill)*.5,.067,gateWidth*.49,head-sill,.11,off<0?0x8e7358:0x816650);
    for(const h of [.18,1.25])fixtureBox(west,"timber",gate,sill+h,.139,gateWidth,.067,.067,0x9a7c5e);
    fixtureBox(west,"paint",gate+.23,sill+1.12,.144,.10,.085,.018,0xab9d83);
    for(let j=0;j<3;j++){
      const height=.15*(j+1);
      const depth=.74-j*.20;
      fixtureBox(west,"stone",gate,gateFloor+height*.5,depth*.5,gateWidth+.22,height,depth,0xbdb29f);
    }
    fixtureBox(west,"paint",w*.523,-18.48,.042,.17,.24,.049,0x443b31);
    fixtureBox(west,"paint",w*.68,-20.63,.042,.14,.20,.049,0x55483a);
    const grille=w*.86;
    fixtureBox(west,"paint",grille,-16.92,.036,.98,1.22,.045,0x41362d);
    for(let j=0;j<10;j++)fixtureBox(west,"timber",grille+(j-4.5)*.094,-16.92,.086,.059,1.28,.068,0x7b5742);
    fixtureBox(west,"timber",grille,-17.55,.092,1.11,.10,.13,0x9b795a);
    const left=segment([-95.58,304.41],[-95.60,302.5],1);
    window(left,.26,-19.16,.53,.52,0x865c47);
    window(left,.53,-17.61,.98,.85,0x987058);
    const [lx,,lz]=left.at(left.len*.74,0,.13);
    door(left,.74,ground(lx,lz)+.09,.82,1.91,0x84664e);
    beam("zinc",left.at(.09,-14.82,.12),left.at(.09,ground(lx,lz)+.08,.12),.038,0x959a93,true);
    const south=segment([-75.8,326],[-83.91,329.13],1);
    for(const f of [.3,.72])window(south,f,-22.34,.61,.75,0x997755);
    const lower=edges[27];
    const lowerFlip=lower.along[1]*lower.normal[0]-lower.along[0]*lower.normal[1]>0;
    for(const [index,[u,r,spring,rise]] of villardBarnArches.entries()){
      const [x,,z]=lower.at(u,0,.15);
      const floor=ground(x,z)-.10;
      const inset=index===0?-.80:-.24;
      const archPoint=(a,extra,d)=>lower.at(u+(r+extra)*Math.cos(a),spring+(rise+extra)*Math.sin(a),d);
      for(let j=0;j<14;j++){
        const a=j*Math.PI/14,b=(j+1)*Math.PI/14;
        stoneQuad(!lowerFlip,archPoint(a,0,.035),archPoint(b,0,.035),archPoint(b,.145,.049),archPoint(a,.145,.049),
          color(0xaab0a8).multiplyScalar(.90+noise(j*1.61)*.18));
        stoneQuad(lowerFlip,archPoint(a,0,.029),archPoint(b,0,.029),archPoint(b,0,inset),archPoint(a,0,inset),color(0x999c92));
      }
      for(const sign of [-1,1]){
        const v=u+sign*r;
        stoneQuad(lowerFlip?sign<0:sign>0,lower.at(v,floor,.024),lower.at(v,floor,inset),
          lower.at(v,spring,inset),lower.at(v,spring,.024),color(0xa0a398));
      }
      if(index===0){
        facadePanel(lower,"paint",u-r,u+r,floor,floor,spring+rise,spring+rise,color(0x312d25),inset);
        fixtureBox(lower,"timber",u,floor+.38,.02,r*2-.045,.73,.095,0x91816a);
        for(let row=1;row<4;row++)fixtureBox(lower,"timber",u,floor+.18*row,.075,r*2-.06,.018,.035,0x655b4e);
        beam("timber",lower.at(u-r,spring-.13,-.12),lower.at(u+r,spring-.13,-.12),.13,0x8f7a5e);
      }else{
        facadePanel(lower,"paint",u-r,u+r,floor,floor,spring+rise,spring+rise,color(0x302a22),inset-.055);
        const n=13;
        for(let j=0;j<n;j++){
          const l=-r+2*r*j/n,h=-r+2*r*(j+1)/n;
          const top=v=>spring+rise*Math.sqrt(Math.max(0,1-(v/r)**2))-.065;
          facadePanel(lower,"timber",u+l+.012,u+h-.012,floor,floor,top(l),top(h),
            color([0x8d7259,0x897060,0x9b8166,0x785f4d][j%4]),inset);
        }
        fixtureBox(lower,"paint",u-.18,spring-.27,inset+.02,.39,.53,.04,0x34342d);
        fixtureBox(lower,"timber",u-.18,spring-.55,inset+.05,.50,.085,.12,0x857057);
      }
    }
    const pipe=lower.len-.15;
    const [px,,pz]=lower.at(pipe,0,.12);
    beam("zinc",lower.at(pipe,-17.88,.12),[px,ground(px,pz)+.09,pz],.043,0x8d9593,true);

    const house=segment([-96.6,298.3],[-96.6,291.8],1);
    const deck=-18.20,bayStart=1.23,bayEnd=4.34,out=.76;
    fixtureBox(house,"plaster",(bayStart+bayEnd)*.5,deck-.10,out*.5,bayEnd-bayStart,.20,out,0xc8c4b4);
    const [sx,,sz]=house.at(bayStart+.18,0,out-.08);
    const support=ground(sx,sz)-.06;
    beam("plaster",[sx,support,sz],[sx,deck-.13,sz],.113,0xcfcbb9,true);
    const postColour=0x604e40;
    for(const h of [.12,.91])fixtureBox(house,"timber",(bayStart+bayEnd)*.5,deck+h,out,bayEnd-bayStart,.055,.084,postColour);
    for(let i=0;i<=20;i++){
      const u=mix(bayStart,bayEnd,i/20);
      if(i%10===0){
        fixtureBox(house,"timber",u,deck+.44,out,.078,1.02,.084,postColour);
        continue;
      }
      const widths=[.070,.085,.053,.079,.062];
      const houseFlip=house.along[1]*house.normal[0]-house.along[0]*house.normal[1]>0;
      const bUv=[[0,0],[1,0],[1,1],[0,1]];
      for(let j=0;j<widths.length-1;j++){
        const a=deck+.135+j*.182,b=a+.182;
        const p0=house.at(u-widths[j]*.5,a,out+.034),p1=house.at(u+widths[j]*.5,a,out+.034),
          p2=house.at(u+widths[j+1]*.5,b,out+.034),p3=house.at(u-widths[j+1]*.5,b,out+.034);
        if(houseFlip)batches.timber.quad(p1,p0,p3,p2,color(postColour),bUv);
        else batches.timber.quad(p0,p1,p2,p3,color(postColour),bUv);
        const q0=house.at(u-widths[j]*.5,a,out+.014),q1=house.at(u+widths[j]*.5,a,out+.014),
          q2=house.at(u+widths[j+1]*.5,b,out+.014),q3=house.at(u-widths[j+1]*.5,b,out+.014);
        if(houseFlip)batches.timber.quad(q0,q1,q2,q3,color(postColour),bUv);
        else batches.timber.quad(q1,q0,q3,q2,color(postColour),bUv);
      }
    }
    const access=bayEnd+1.0;
    const [ax,,az]=house.at(access,0,.42);
    const streetLevel=ground(ax,az)+.025;
    const risers=Math.max(2,Math.ceil((deck-streetLevel)/.174));
    for(let i=0;i<risers;i++){
      const u=mix(access,bayEnd,(i+.5)/risers);
      const y=mix(streetLevel,deck,(i+1)/risers);
      const [x,,z]=house.at(u,0,.42);
      const base=Math.min(ground(x,z)-.08,y-.115);
      fixtureBox(house,"stone",u,(base+y)*.5,.42,1.0/risers+.019,y-base,.79,0xb5b0a1);
      fixtureBox(house,"plaster",u,y-.023,.42,1.0/risers+.026,.053,.82,0xc6c2b4);
    }
    for(const u of [2.87,4.01])fixtureBox(house,"plaster",u,deck+1.03,.018,u>3?.50:.68,u>3?.78:2.04,.061,0xcfc9b8);
    door(house,2.87/house.len,deck+.02,.70,1.99,0x967052,.065);
    window(house,1.65/house.len,deck+1.23,.79,1.03,0xa27a56,true);
    window(house,4.01/house.len,deck+1.12,.40,.58,0x8f7257);
    const hoodL=2.27,hoodR=4.45;
    sheet("zinc",house.at(hoodL,-15.67,.03),house.at(hoodR,-15.67,.03),
      house.at(hoodR,-16.04,.97),house.at(hoodL,-16.04,.97),0x546065,"double");
    for(const u of [hoodL+.12,hoodR-.11]){
      beam("timber",house.at(u,-17.15,.12),house.at(u,-16.10,.90),.086,0x705743);
      beam("timber",house.at(u,-15.77,.04),house.at(u,-16.10,.98),.105,0x785b45);
    }
    const upper=segment([-96.60,291.80],[-97.39,284.43],1);
    for(const f of [.31,.59])window(upper,f,-15.58,.72,1.06,0x886b50,true);
    const service=upper.len*.47;
    const [ux,,uz]=upper.at(service,0,.12);
    archFace(upper,service,ground(ux,uz)+.04,.84,1.72,"timber",0xb6ad96,.075);
    const garage=edges[31],garageAt=garage.len*.55;
    const [bx,,bz]=garage.at(garageAt,0,.30);
    const garageFloor=ground(bx,bz)+.18;
    const boards=14,doorWidth=2.35;
    for(let i=0;i<boards;i++){
      const u=garageAt+doorWidth*((i+.5)/boards-.5);
      fixtureBox(garage,"timber",u,garageFloor+1.08,.086,doorWidth/boards-.014,2.15,.121,
        [0x826c58,0x8f7760,0x987d62,0x735d4c][i%4]);
    }
    for(const y of [.18,1.89])fixtureBox(garage,"timber",garageAt,garageFloor+y,.158,doorWidth,.06,.062,0x75614e);
    window(garage,.51,-16.58,1.71,.79,0x967653);
    const rampWidth=doorWidth+.13;
    for(let i=0;i<8;i++){
      const a=garageAt-rampWidth*.5+rampWidth*i/8,b=a+rampWidth/8;
      const lip=u=>{const [x,,z]=garage.at(u,0,.72);return [x,ground(x,z)+.016,z];};
      const p=lip(a),q=lip(b);
      sheet("plaster",p,q,garage.at(b,garageFloor+.043,.03),garage.at(a,garageFloor+.043,.03),0xb9b6a7);
    }
    break;
  }
  case 28: {
    const { window, door, sheet } = _h;
    const north=segment([-112.66,281.85],[-103.8,285.7],1);
    for(const [f,y,width,height] of [[.095,-10.05,.65,.56],[.412,-9.62,.67,.79],[.746,-10.04,.58,.72]]){
      window(north,f,y,width,height,0x9e8267);
    }
    for(const f of [.102,.397])window(north,f,-12.75,.74,.88,0xada08c);
    // Lane elevation, read bay by bay from the 2024 panoramas X1r5UQ, 7H6943, LQu1 and 7Z4tWt
    // aimed square at the wall (tools/review/pairs.py --along): sage render on the north bays with an
    // arched loggia, white roughcast in the middle under a stepped board storey, a long gallery with
    // pierced balusters reached by a short stair, and a tall plank barn door on the south bays.
    const east=segment([-103.8,285.7],[-102.5,301.9],1),el=east.len;
    const foot=u=>{const [x,,z]=east.at(u,0,.3);return ground(x,z)-.12;};
    const sage=color(0x98a283);
    facadePanel(east,"plaster",.03,6.0,foot(.03),foot(6.0),-12.35,-12.35,sage,.025);
    facadePanel(east,"plaster",6.0,9.8,foot(6.0),foot(9.8),-13.5,-13.5,sage,.025);
    facadePanel(east,"plaster",9.8,11.8,-14.02,-14.02,-13.5,-13.5,color(0xe4e0d6),.025);
    fixtureBox(east,"timber",11.8,-13.75,.045,.05,.5,.06,0x6f452e);
    fixtureBox(east,"plaster",3.3,-14.9,.03,1.42,1.5,.05,0xf1efe8);
    window(east,3.3/el,-14.9,1.05,1.12,0x9a6a45);
    fixtureBox(east,"timber",3.3,-14.9,.15,.05,1.12,.05,0x9a6a45);
    window(east,3.1/el,-12.95,.62,.55,0x9a6a45);
    // arched loggia on the sage bays
    const deck=-15.72,loggia=7.65;
    const arc=t=>east.at(loggia+Math.cos(t)*1.22,deck+2.02+Math.sin(t)*1.05,.05);
    for(let i=0;i<14;i++)beam("plaster",arc(Math.PI*i/14),arc(Math.PI*(i+1)/14),.075,0xeeece4);
    for(const s of [-1,1])beam("plaster",east.at(loggia+s*1.22,deck+.05,.05),east.at(loggia+s*1.22,deck+2.02,.05),.075,0xeeece4);
    fittedBalcony(east,loggia,deck,2.62,.78,0x9a6440);
    openGlazing(east,loggia,deck+1.0,.80,1.95,0x8f5f40,true);
    // gallery with pierced balusters, entrance porch and its stair down to the lane
    const gallery=-18.18,g0=9.0,g1=16.05,carved=piercedBaluster();
    fittedBalcony(east,(g0+g1)/2,gallery,g1-g0,1.02,0x9a5f3c,carved,true);
    door(east,10.45/el,gallery+.02,.88,1.98,0x6b4a33);
    fixtureBox(east,"glass",10.45,gallery+1.35,.13,.42,.55,.03,0x4f5a5c);
    const porch=10.45,ph=gallery+2.32;
    for(const s of [-1,1])sheet("timber",east.at(porch+s*.02,ph+.42,.06),east.at(porch+s*.02,ph+.42,1.0),
      east.at(porch+s*.86,ph,1.0),east.at(porch+s*.86,ph,.06),0x5e4230,"double");
    for(const s of [-1,1])beam("timber",east.at(porch+s*.70,ph-.62,.02),east.at(porch+s*.70,ph-.04,.86),.08,0x7a5238);
    beam("timber",east.at(porch-.9,ph-.03,.98),east.at(porch+.9,ph-.03,.98),.07,0x7a5238);
    for(const u of [12.3,15.3]){window(east,u/el,gallery+1.12,.92,1.05,0x8a5b3b);fixtureBox(east,"timber",u,gallery+1.12,.15,.05,1.05,.05,0x8a5b3b);}
    for(const u of [12.05,14.8])window(east,u/el,-14.45,.62,.84,0x7b5034,true);
    const [sx,,sz]=east.at(g0,0,.55),stepsDown=Math.max(2,Math.round((gallery-ground(sx,sz))/.19)),run=.27;
    for(let i=1;i<=stepsDown;i++){
      const u=g0-.12-i*run,top=gallery-(gallery-foot(g0-stepsDown*run)-.12)*i/stepsDown;
      fixtureBox(east,"stone",u,top-.09,.55,run+.02,.18,.92,0xb9b3a6);
      fixtureBox(east,"stone",u,(top+foot(u))/2-.05,.55,run,Math.max(.05,top-foot(u)-.1),.88,0xa9a395);
    }
    beam("timber",east.at(g0,gallery+.92,1.0),east.at(g0-stepsDown*run,foot(g0-stepsDown*run)+1.02,1.0),.045,0x7a5238);
    door(east,13.6/el,foot(13.6)+.1,.86,1.88,0x7a5a42);
    for(let i=0;i<6;i++)fixtureBox(east,"iron",13.6,foot(13.6)+1.3+i*.07,.13,.42,.02,.02,0x3e3a35);
    // tall plank barn door on the south bays (LQu1): two leaves, a glazed upper panel and a wicket light
    const east1=segment([-102.5,301.9],[-101.8,314.9],1),bd=3.05,bf=(()=>{const [x,,z]=east1.at(bd,0,.3);return ground(x,z)-.05;})();
    fixtureBox(east1,"timber",bd,bf+2.15,.06,2.55,4.30,.12,0x8d6446);
    for(let i=1;i<12;i++)fixtureBox(east1,"timber",bd-1.27+i*.212,bf+2.15,.125,.016,4.26,.02,0x5c4232);
    fixtureBox(east1,"timber",bd+.05,bf+2.15,.13,.06,4.26,.03,0x4c3628);
    fixtureBox(east1,"glass",bd+.62,bf+3.35,.13,.82,1.35,.03,0x5d6c72);
    fixtureBox(east1,"glass",bd+.45,bf+1.45,.13,.55,.40,.03,0x5d6c72);
    beam("zinc",east1.at(3.5,-12.95,.12),east1.at(3.5,bf+.1,.12),.05,0xa4aaa6,true);
    const rear=segment([-125.1,306.7],[-115.4,296.3],1);
    for(const [f,y] of [[.23,-18.2],[.66,-17.39]])window(rear,f,y,.50,.63,0x7b7163);
    break;
  }
  case 159: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { window, door } = _h;
    const north=segment([-111.1,237.9],[-103.2,244.6],1);
    const end=segment([-103.2,244.6],[-101.6,242.4],1);
    const northwest=segment([-116.8,245.3],[-111.1,237.9],1);
    const wood=0x907254;
    for(const f of [.34,.59])window(north,f,-5.37,.57,.67,wood);
    window(northwest,.74,-6.31,.64,.79,0x957458,true);
    window(northwest,.23,-9.08,.63,.76,0x876b51,true);
    window(northwest,.51,-8.86,.57,.71,0x8c7053,true);
    const returnWall=segment([-106.0,248.3],[-103.2,244.6],1);
    const approach=segment([-101.6,242.4],[-96.5,246.0],1);
    const apron=[[-106.32,248.64],[-102.75,244.95],[-96.14,246.69],[-95.96,248.02],[-101.27,251.10],[-106.21,250.51]];
    groundPolygon(apron,batches.plaster,color(0x999282),.026,.42);
    const sill=-11.79;
    door(end,.24,sill,.72,1.93,0x9e6c46);
    const approachDoor=north.len*.906,landing=-10.47;

    door(north,.904,landing+.06,.75,1.98,0xa0714e);
    window(north,.773,-9.26,.57,.71,0xa07852,true);
    fixtureBox(north,"plaster",approachDoor,landing-.044,.27,1.22,.12,.56,0xbcb4a4);
    window(approach,.094,-10.78,.61,.76,0xa27a55,true);
    window(returnWall,.69,-10.53,.57,.75,0xa27a55,true);
    fixtureBox(returnWall,"plaster",returnWall.len*.70,-11.99,.12,2.39,.24,.49,0xc8beb0);
    box("plaster",-110.8,-2.44,245.2,.49,1.51,.48,.27,0xa49e91);
    box("zinc",-110.8,-1.70,245.2,.57,.11,.59,.27,0x6c6c64);
    box("iron",-110.44,-2.03,242.1,.18,1.36,.18,.27,0x727570);
    // 2024 Street View OqPqJJ, eUdkw1 and L4sGqd: rubble-stone ground floor, white-rendered first
    // floor and board storey on the house; a long balcony across the south-west gable and the
    // south-east wall, a shorter one under the gable; plain concrete garage annex with roller doors.
    const render=color(0xefeee9);
    for(const i of [0,1,6,7,8,9,10,11]){
      // Edge 1 runs on along the garage annex, whose flat roof is at -10.31: only its first third
      // (wallJoins t < 0.324) belongs to the house; the full-length panel stood 2.9 m above the slab.
      const e=edges[i],end=i===1?e.len*.3242:e.len;
      facadePanel(e,"plaster",0,end,-10.3,-10.3,-7.42,-7.42,render,.02);
    }
    const sw=segment([-108.9,252.0],[-116.8,245.3],1),se=segment([-106.0,248.3],[-108.9,252.0],1);
    const ax=segment([-98.7,254.2],[-106.0,248.3],1),rail=0x857563;
    const foot=(e,u)=>{const [x,,z]=e.at(u,0,.4);return ground(x,z);};
    fittedBalcony(sw,5.17,-10.25,10.6,1.45,rail);
    fittedBalcony(sw,7.6,-7.35,4.0,1.0,rail);
    fittedBalcony(se,2.35,-10.25,4.9,1.45,rail,null,true);
    openGlazing(sw,2.4,-9.22,.82,1.98,0x8c5c3a,true);
    for(const u of [5.0,8.2])window(sw,u/sw.len,-8.95,.88,1.08,0x8c5c3a,true);
    for(const u of [6.6,8.8])window(sw,u/sw.len,-6.35,.70,.88,0x8c5c3a,true);
    window(sw,8.6/sw.len,-11.65,.78,.80,0x7c5a40);
    door(sw,1.5/sw.len,foot(sw,1.5),.90,2.0,0x7a5236);
    closedShutters(se,1.7,-8.95,.95,1.0,0xa5653a,{lintel:0x6b4c38,sill:0xb9b7b0});
    door(se,3.5/se.len,-10.22,.86,2.0,0x8c5c3a);
    window(se,2.4/se.len,-6.35,.70,.88,0x8c5c3a,true);
    for(const [e,u,w,h,shade] of [[se,1.55,2.35,2.1,0x7d5a3e],[ax,3.0,3.2,2.2,0x4f5153]]){
      const b=foot(e,u);
      fixtureBox(e,"paint",u,b+h/2,.05,w,h,.06,shade);
      for(let k=1;k<Math.round(h/.12);k++)fixtureBox(e,"iron",u,b+k*.12,.085,w-.04,.012,.012,0x3c3b39);
      fixtureBox(e,"plaster",u,b+h+.12,.07,w+.3,.24,.12,0xc9c6be);
    }
    door(ax,7.3/ax.len,foot(ax,7.3),.86,2.0,0x7a5236);
    window(ax,6.0/ax.len,foot(ax,6.0)+1.55,.95,1.0,0x7c5a40);
    // Garage annex roof (okPx8e, RhUU0z, eUdkw1): a flat concrete slab used as a terrace, dark
    // membrane over the reconstructed flat roof (-10.31 m), a white concrete upstand on the open
    // edges and a 1 m concrete parapet along the road on the north-east edge.
    const slab=-10.31,slabTop=slab+.035;
    // House front over the terrace (step face of the reconstructed roof, -10.31 to -5.9): white
    // render on the ground storey with a glazed door between two shuttered windows, boards above
    // with two small shuttered windows (okPx8e).
    const terrace=segment([-104.49,250.01],[-99.73,243.26],-1),tl=terrace.len;
    // 159:2: the unrendered block wall rises to -7.3 over the balcony side, the boards come down to the
    // door lintel on the other; closed plank shutters under timber lintels.
    const step=tl*.385,honey=0xa5653a;
    facadePanel(terrace,"aged",.05,step,slab,slab,-7.3,-7.3,render,.03);
    facadePanel(terrace,"aged",step,tl-.05,slab,slab,-8.3,-8.3,render,.03);
    facadePanel(terrace,"timber",step,tl-.05,-8.32,-8.32,-7.2,-7.2,color(0x7a5d45),.06);
    fixtureBox(terrace,"timber",.55,-9.0,.05,.75,1.25,.03,0x2b2724);
    openGlazing(terrace,tl*.55,slabTop+1.04,1.0,2.08,0xb06f3f,true);
    for(const u of [2.3,6.8])closedShutters(terrace,u,-8.92,.95,.95,honey,{lintel:0x6b4c38,sill:0xb9b7b0});
    window(terrace,5.65/tl,-6.86,.72,.78,0x9c663c,true);
    fixtureBox(terrace,"timber",3.5,-9.0,.12,.26,.3,.2,honey);
    fixtureBox(terrace,"timber",3.5,-8.82,.13,.36,.05,.28,0x6b4c38);
    // The old grape press set on the terrace (159:1, 159:2): slatted basket, two iron hoops, screw and wheel.
    {
      const x=-98.2,z=244.9,y=slabTop;
      for(const [i,j] of [[-1,-1],[-1,1],[1,-1],[1,1]])box("timber",x+i*.5,y+.2,z+j*.4,.12,.4,.12,.6,0x6f4c36);
      box("timber",x,y+.44,z,1.35,.12,1.1,.6,0x9a6a48);
      for(let k=0;k<22;k++){
        const a=k*Math.PI/11;
        box("timber",x+Math.cos(a)*.46,y+.86,z+Math.sin(a)*.46,.11,.72,.035,Math.PI/2-a,k%3?0x54403a:0x6a5146);
        for(const h of [.62,1.1])box("iron",x+Math.cos(a)*.485,y+h,z+Math.sin(a)*.485,.14,.045,.012,Math.PI/2-a,0x4a3a35);
      }
      beam("iron",[x,y+.5,z],[x,y+1.75,z],.06,0x5f5a55,true);
      box("timber",x,y+1.28,z,.8,.1,.16,.6,0x6f4c36);
      box("iron",x,y+1.45,z,.3,.16,.3,.6,0x8e3f34);
      beam("iron",[x-.35,y+1.52,z-.2],[x+.35,y+1.52,z+.2],.04,0x8e3f34,true);
    }
    const deck=[[-99.73,243.26],[-96.27,245.7],[-92.68,248.53],[-95.22,252.07],[-98.71,254.68],[-104.49,250.01]];
    polygonSurface(deck,batches.plaster,color(0x6f6e69),()=>slabTop);
    // Weathered grey concrete like the walls below (eUdkw1, okPx8e), not fresh white.
    const concrete=0xadaca6;
    for(let k=1;k<deck.length;k++){
      const e=segment(deck[k-1],deck[k],1);
      const parapet=k<3;
      const h=parapet?1.0:.17,t=parapet?.20:.24;
      fixtureBox(e,"plaster",e.len/2,slab+h/2-.02,-t/2*Math.sign(e.normal[0]*(-98.6-deck[k][0])+e.normal[1]*(249-deck[k][1])||1)*-1,e.len+t,h+.04,t,concrete);
    }
    // eUdkw1: the garage is bare grey concrete and its slab ends in a thick concrete edge flush with the
    // walls; the reconstructed flat roof runs 0.5 m past the walls as a thin sheet. A 0.45 m concrete
    // edge band closes that overhang on every open side (outer face and soffit), and the annex walls
    // (footprint edges 2-5) are dressed in the same grey concrete from the ground to the slab.
    const grey=color(0xa9a8a2);
    for(let k=1;k<deck.length;k++){
      const [a,b]=[deck[k-1],deck[k]],e=segment(a,b,1);
      const out=Math.sign(e.normal[0]*((a[0]+b[0])/2+98.6)+e.normal[1]*((a[1]+b[1])/2-249))||1;
      const E=segment(a,b,out);
      facadePanel(E,"aged",0,E.len,slab-.45,slab-.45,slabTop,slabTop,grey,.0);
      const s=[E.at(0,slab-.45,0),E.at(E.len,slab-.45,0),E.at(E.len,slab-.45,-.6),E.at(0,slab-.45,-.6)];
      bottomTri(batches.plaster,s[0],s[1],s[2],grey);
      bottomTri(batches.plaster,s[0],s[2],s[3],grey);
    }
    for(const i of [2,3,4,5]){
      const e=edges[i],g=u=>{const [x,,z]=e.at(u,0,.4);return ground(x,z);};
      const n=Math.ceil(e.len/1.5);
      for(let k=0;k<n;k++){const a=e.len*k/n,b=e.len*(k+1)/n;facadePanel(e,"aged",a,b,g(a)-.2,g(b)-.2,slab,slab,grey,.025);}
    }
    break;
  }
  case 160: {
    const { edges } = _site;
    const { window, door } = _h;
    const nose=edges[10],side=edges[9],rear=segment([-119.40,223.8],[-125.9,230.3],1);
    const u=nose.len*.43, sill=-10.76, head=-8.56;
    const w=1.73,pale=0xaabac0;
    for(let j=0;j<20;j++){
      fixtureBox(nose,"timber",u+(j-9.5)*w/20,(sill+head)*.5,.073,w/20-.004,head-sill,.101,j%3===0?0xa2b1b6:pale);
    }
    fixtureBox(nose,"timber",u,(head+sill)*.5,.128,.027,head-sill,.031,0x71838a);
    fixtureBox(nose,"plaster",nose.len*.45,head+.16,.10,nose.len*.93,.118,.31,0xa8a79c);
    for(const h of [.29,1.72])fixtureBox(nose,"iron",u,sill+h,.135,w,.034,.036,0x989b8e);
    facadePanel(nose,"block",.045,nose.len-.035,-5.74,-6.05,-3.39,-3.39,color(0xbcb9ae),.023);
    const vent=(e,u,y,w,h)=>{
      fixtureBox(e,"plaster",u,y,.041,w+.17,h+.14,.047,0xb3b0a1);
      fixtureBox(e,"paint",u,y,.076,w,h,.029,0x56574f);
    };
    vent(nose,nose.len*.37,-6.68,.37,.29);
    vent(nose,nose.len*.44,-4.07,.61,.42);
    for(let j=0;j<5;j++)fixtureBox(nose,"iron",nose.len*.44+(j-2)*.088,-4.07,.100,.020,.39,.026,0x8e897a);
    facadePanel(side,"block",.09,side.len-.055,-6.10,-6.25,-3.55,-3.54,color(0xbab8ad),.025);
    for(const pos of [side.len-.47,side.len-1.01,side.len-1.52])vent(side,pos,-6.72,.26,.37);
    window(side,.71,-8.96,.35,.47,0x969c93);
    fixtureBox(side,"plaster",side.len*.64,-8.33,.162,side.len*.70,.11,.34,0xa5a399);
    beam("zinc",side.at(.12,-3.34,.055),side.at(.12,-10.56,.055),.059,0x888c88,true);
    const rearDoor=.48;
    const [x,,z]=rear.at(rear.len*rearDoor,0,.19),s=ground(x,z)+.06;
    door(rear,rearDoor,s+.48,.79,1.80,0x967b61);
    fixtureBox(rear,"timber",rear.len*.31,s+.62,.330,1.40,.12,.48,0x8f775c);
    for(let j=0;j<7;j++){
      const origin=.70+j*.142;
      beam("timber",rear.at(rear.len*.47+origin,s+.13,.31),rear.at(rear.len*.47+origin-.28,s+1.68,.17),.059,0xa59175);
    }
    // 2024 Street View pLE1HE (south-west), 6QaudqS (lane, north-east) and FTfixD (east), with image
    // columns projected on the footprint (tools/review/project.py): a white-rendered west house with
    // pale blue plank doors and a balcony, a block barn with a double barn door, a dark board storey
    // on the south-west side; white render with carved eave brackets and a tall plank door on the lane.
    const e4=segment([-141.6,215.1],[-137.0,219.4],-1),e3=segment([-137.0,219.4],[-125.9,230.3],-1);
    const lane=segment([-146.2,198.1],[-130.4,211.9],1),east=segment([-131.1,212.9],[-119.4,223.8],1);
    const at=(e,u)=>{const [x,,z]=e.at(u,0,.4);return ground(x,z);};
    const blue=0xa9bcc3;
    const planks=(e,u,b,w,h,shade,n)=>{
      fixtureBox(e,"timber",u,b+h/2,.06,w,h,.10,shade);
      for(let k=1;k<n;k++)fixtureBox(e,"timber",u-w/2+k*w/n,b+h/2,.115,.016,h-.04,.014,0x7d8b90);
    };
    planks(e4,1.45,at(e4,1.45),.82,2.05,blue,5);
    planks(e4,5.0,at(e4,5.0),1.25,2.15,blue,8);
    fixtureBox(e4,"timber",5.0,at(e4,5.0)+1.08,.125,.03,2.1,.02,0x6d7a7f);
    window(e4,3.3/e4.len,-11.0,.42,.38,0x8e9a9a);
    fittedBalcony(e4,2.95,-9.1,5.3,1.05,0x6b4c36,piercedBaluster());
    for(const u of [2.0,4.2])window(e4,u/e4.len,-7.05,.72,.95,0x7a5a3e,true);
    const bd=1.75,bb=at(e3,bd);
    planks(e3,bd,bb,2.25,2.25,0x9fadb1,12);
    fixtureBox(e3,"timber",bd,bb+1.12,.13,.035,2.2,.02,0x5f6b6f);
    for(const u of [.9,1.7,2.5])fixtureBox(e3,"glass",u,-10.35,.10,.55,.32,.03,0x46525a);
    for(const u of [1.5,2.6])window(e3,u/e3.len,-6.6,.85,.75,0x6b5340);
    // lane side: tall plank door, small window, far door. The carved eave brackets were removed: placed
    // 1.3 m under the eaves they carried nothing and read as hooks hanging on the wall (owner's review).
    const tall=7.4,tb=at(lane,tall);
    // Z3vkMgUS / DVlwKP9A: panelled doors painted terracotta, the sectional garage door in the same tone.
    closedShutters(lane,tall,tb+1.4,1.5,2.8,0xa9684a,{panels:true});
    windowFrame(lane,9.4,-6.3,.62,.62,color(0x9f6544),false);
    door(lane,15.7/lane.len,at(lane,15.7),.86,2.0,0x5e4632);
    const strap=7.3,sb=at(east,strap);
    fixtureBox(east,"timber",strap,sb+1.35,.06,1.9,2.7,.11,0x6b4a33);
    for(const h of [.45,2.25])fixtureBox(east,"iron",strap-.3,sb+h,.125,1.2,.05,.02,0x2f2c29);
    break;
  }
  case 128: {
    const { edges } = _site;
    const { door, chimney, rail } = _h;
    const front=segment([-50.2,168.9],[-61.4,169.9],1),w=front.len;
    const east=edges[4],oak=0x6f5f50;
    const deck=17.50, upper=20.13;
    const fill=segment([-54.6,169.3],[-56.6,169.5],1);
    const roofAt=(x,z)=>Math.min(-.4392*x+.0017*z-.8862,.4394*x-.0056*z+49.6282);
    const [fx,fz]=fill.a,[bx,bz]=fill.b;
    const ridge=-56.26;
    const k=(ridge-fx)/(bx-fx);
    facadePanel(fill,"timber",0,fill.len*k,19.83,19.83,roofAt(fx,fz),roofAt(ridge,mix(fz,bz,k)),color(0x8e6950),.011);
    facadePanel(fill,"timber",fill.len*k,fill.len,19.83,19.83,roofAt(ridge,mix(fz,bz,k)),roofAt(bx,bz),color(0x8e6950),.011);
    facadePanel(fill,"plaster",0,fill.len,14.46,14.41,19.83,19.83,color(0xf1d9c7),.012);
    // White rendered ground floor under the first balcony (Street View, October 2024).
    const lime=color(0xf4f1e9);
    facadePanel(front,"plaster",0,w,14.30,14.30,17.29,17.29,lime,.017);
    for(const e of [edges[1],east]){
      const n=Math.ceil(e.len/1.5);
      for(let i=0;i<n;i++){
        const a=e.len*i/n,b=e.len*(i+1)/n,p=e.at(a,0,.4),q=e.at(b,0,.4);
        const la=Math.min(17.2,ground(p[0],p[2])-.2),lb=Math.min(17.2,ground(q[0],q[2])-.2);
        facadePanel(e,"plaster",a,b,la,lb,17.29,17.29,lime,.017);
      }
    }
    const balcony=(e,from,to,y,d)=>{
      fixtureBox(e,"plaster",(from+to)*.5,y-.10,d*.49,to-from,.213,d,0xe6ccb9);
      rail(e,from,to,y,d-.057,oak);
    };
    balcony(front,-.20,w+.13,deck,1.43);
    balcony(front,w*.14,w*.84,upper,1.14);
    balcony(east,east.len*.37,east.len+.12,deck,1.42);
    for(const f of [.21,.77]){
      openGlazing(front,w*f,18.62,1.19,1.53,0x987353,true);
      fixtureBox(front,"timber",w*f-.70,18.58,.12,.38,1.52,.084,0xa5805d);
    }
    for(const f of [.29,.59,.73])openGlazing(front,w*f,21.02,.79,1.44,0x735340,true);
    archFace(front,w*.50,17.76,.59,1.24,"glass",0xc0ad95,.098);
    for(const [f,y,width,shade] of [[.21,14.97,2.30,0xc98556],[.77,14.73,2.48,0xb9794d]]){
      door(front,f,y,width,1.95,shade);
    }
    // Low arched porch between the garages (128:0).
    for(let q=0;q<9;q++){
      const x=(q-4)*.2,top=16.45+.3*(1-(x/.9)**2);
      fixtureBox(front,"timber",w*.5+x,(14.45+top)/2,.06,.19,top-14.45,.08,q%2?0x8a5638:0x7c4c31);
      fixtureBox(front,"plaster",w*.5+x*1.12,top+.12,.07,.24,.2,.1,0xe6bd9c);
    }
    for(const s of [-1,1])fixtureBox(front,"plaster",w*.5+s*1.0,15.5,.07,.2,2.2,.1,0xe6bd9c);
    for(const f of [.59,.81])openGlazing(east,east.len*f,18.64,1.08,1.57,0xa17455,true);
    for(const h of [0,.23,.43]){
      for(let j=0;j<11;j++){
        const u=east.len*.64+j*.125;
        beam("timber",east.at(u,16.00+h,.06),east.at(u,16.00+h,.40),.13,0xa48462,true);
      }
    }
    const wall=segment([-45.5,167.6],[-49.7,170.8],-1);
    for(let i=0;i<10;i++){
      const a=wall.at(wall.len*i/10,0),b=wall.at(wall.len*(i+1)/10,0);
      const h=ground(a[0],a[2])-.07,H=ground(b[0],b[2])-.07;
      facadePanel(wall,"aged",wall.len*i/10,wall.len*(i+1)/10,h-.48,H-.48,h+.38,H+.38,color(0xc5c0b3),.01);
    }
    chimney(-53.54,163.73,roofAt(-53.54,163.73)-.05,0x9d9587);
    // White concrete-block wall retaining the flower bed along the north side of the drive, and the
    // shrubs of that bed (Street View 0O6tLN and 8oNLYp).
    const bedLine=[[-31,167.5],[-34.5,168.45],[-38.5,169.65],[-42.5,170.25],[-47,170.3]];
    for(let k=0;k<bedLine.length-1;k++){
      const bedWall=segment(bedLine[k],bedLine[k+1],1),bedBack=segment(bedLine[k+1],bedLine[k],1),blocks=Math.ceil(bedWall.len/1.2);
      const foot=u=>{const [x,,z]=bedWall.at(u,0,.9);return ground(x,z)-.3;};
      const rough=u=>{const [x,,z]=bedWall.at(u,0,-1.4);return Math.max(ground(x,z)+.10,foot(u)+.6);};
      // The courses run straight: the crest follows the bank, not each bump of the terrain.
      const [h0,h1]=[0,bedWall.len].map(u=>{const [x,,z]=bedWall.at(u,0,-1.4);let s=0;for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)s+=ground(x+i*.7,z+j*.7);return s/49+.14;});
      const head=u=>Math.max(mix(h0,h1,u/bedWall.len),mix(h0,h1,u/bedWall.len)*.5+Math.min(rough(u),mix(h0,h1,u/bedWall.len)+.12)*.5);
      for(let i=0;i<blocks;i++){
        const a=bedWall.len*i/blocks,b=bedWall.len*(i+1)/blocks;
        facadePanel(bedWall,"block",a,b,foot(a),foot(b),head(a),head(b),color(0xe7e5dc),0);
        facadePanel(bedBack,"block",bedWall.len-b,bedWall.len-a,foot(b),foot(a),head(b),head(a),color(0xe7e5dc),.22);
        beam("block",bedWall.at(a,head(a),-.11),bedWall.at(b,head(b),-.11),.24,0xdedcd2,false,.06);
      }
    }
    const bloom=seedRandom(1283);
    for(let i=0;i<18;i++){
      const t=bloom()*(bedLine.length-1.001),k=Math.floor(t),f=t-k;
      const x=mix(bedLine[k][0],bedLine[k+1][0],f)+(bloom()-.5)*.8,z=mix(bedLine[k][1],bedLine[k+1][1],f)-1.0-bloom()*3.6,r=.28+bloom()*.34;
      ball("hedge",x,ground(x,z)+r*.6,z,r,r*.85,r,0,[0x4f6a36,0x66783a,0x58703a,0x7b6a44][i%4]);
    }
    break;
  }
  case 55: {
    const { batches } = _ctx;
    const { window, door, chimney, sheet, metalRail } = _h;
    {
      // 8oNLYp (2024), columns projected on the road gable: two honey timber garage doors with a carved
      // medallion, separated by a stone pier, under a timber lintel, opening onto the asphalt forecourt.
      const G=segment([-13.5,174.7],[-22.18,176.64],-1);
      for(const u of [2.5,4.75]){
        const [x,,z]=G.at(u,0,.5),b=ground(x,z)+.02,dw=2.0,dh=2.15;
        fixtureBox(G,"timber",u,b+dh/2,.06,dw,dh,.10,0xa67e5e);
        for(let k=1;k<5;k++)fixtureBox(G,"timber",u-dw/2+k*dw/5,b+dh/2,.115,.02,dh-.06,.012,0x6d5847);
        fixtureBox(G,"timber",u,b+dh/2,.12,.04,dh,.02,0x5d4a3b);
        fixtureBox(G,"timber",u,b+dh*.82,.13,.26,.3,.03,0x5b4637);
        fixtureBox(G,"timber",u,b+dh+.12,.08,dw+.3,.24,.22,0x6a3f29);
        fixtureBox(G,"stone",u,b-.02,.25,dw+.1,.05,.5,0x8d8a82);
      }
    }
    // Valley (south) fronts, seen only from the air (Wikimedia aerial view of the village, 2022): a
    // stone ground storey, a first-floor balcony with a dark glass balustrade across the lower block,
    // boarded walls above with glazed doors, shuttered windows on the east wall.
    {
      const shade=0x7a5a40;
      const roof55=_ctx?.geo?.reconstructedRoofs?.["BATIMENT0000000295082921"]?.mesh;
      for(const [a,b,g,top] of [[[-15.16,191.61],[-9.1,190.1],6.75,12.95],[[-21.3,189.09],[-16.3,188.5],6.85,14.85]]){
        const S=segment(a,b,-1),w=S.len,first=g+2.75;
        const [ax,,az]=S.at(0,0,.3),[bx,,bz]=S.at(w,0,.3);
        facadePanel(S,"stone",0,w,ground(ax,az)-.25,ground(bx,bz)-.25,first,first,color(0xa8a294),.03);
        const topAt=u=>{
          if(!roof55)return top-.05;
          const [ix,,iz]=S.at(u,0,.08);
          const rh=roofHeightAt(roof55,ix,iz);
          return Math.min(top-.05,rh!==null?rh-.14:top-.05);
        };
        const segs=8;
        for(let s=0;s<segs;s++){
          const u0=w*s/segs,u1=w*(s+1)/segs;
          facadePanel(S,"timber",u0,u1,first,first,Math.max(first+.05,topAt(u0)),Math.max(first+.05,topAt(u1)),color(shade),.03);
        }
        fixtureBox(S,"plaster",w/2,first-.08,.8,w-.1,.16,1.6,0xbab4a8);
        fixtureBox(S,"glass",w/2,first+.52,1.57,w-.2,.92,.03,0x3c5272);
        for(const u of [.08,w-.08])fixtureBox(S,"iron",u,first+.5,.8,.05,1.0,1.6,0x4a4d4f);
        fixtureBox(S,"iron",w/2,first+1.0,1.57,w-.1,.05,.06,0x4a4d4f);
        for(const f of [.27,.73])openGlazing(S,w*f,first+1.05,.9,2.0,0x6e4f37,true);
        openGlazing(S,w*.5,g+1.15,1.1,2.1,0x6e4f37,true);
        if(top-first>4.6)openGlazing(S,w*.5,first+3.4,.9,1.4,0x6e4f37,false);
      }
      const E=segment([-9.1,190.1],[-13.23,175.64],-1);
      for(const f of [.2,.45,.7]){
        window(E,f,9.0,.7,.95,0x7a5a40,true);
        window(E,f,11.9,.7,.95,0x7a5a40,true);
      }
    }
    const west=segment([-23.3,176.9],[-21.5,181.7],-1);
    const lower=segment([-23.7,182.1],[-22.2,189.2],-1);
    const east=segment([-9.96,187.08],[-13.23,175.64],-1);
    const y=11.65,iron=0x53575a;
    const patio=[[-27.27,180.14],[-23.01,179.15],[-21.98,183.24],[-26.09,184.57]];
    const corners=patio.map(([x,z])=>[x,y,z]);
    const pUnder=patio.map(([x,z])=>[x,y-.04,z]);
    topTri(batches.plaster,corners[0],corners[1],corners[2],color(0xbdb7aa));
    topTri(batches.plaster,corners[0],corners[2],corners[3],color(0xbdb7aa));
    bottomTri(batches.plaster,pUnder[0],pUnder[1],pUnder[2],color(0x9e988c));
    bottomTri(batches.plaster,pUnder[0],pUnder[2],pUnder[3],color(0x9e988c));
    const wall=(a,b,top,thickness=.34,orient=1)=>{
      const e=segment(a,b,orient);
      const n=Math.ceil(e.len/.39);
      for(let j=0;j<n;j++){
        const l=e.len*j/n,r=e.len*(j+1)/n;
        const [x,,z]=e.at(l,0),[X,,Z]=e.at(r,0);
        facadePanel(e,"stone",l,r,Math.min(top-.25,ground(x,z)-.20),Math.min(top-.25,ground(X,Z)-.20),top,top,color(0xaaa99a),.019);
      }
      fixtureBox(e,"stone",e.len*.5,top-.025,-thickness*.37,e.len+.025,.091,thickness+.11,0xb4afa0);
      return e;
    };
    const pOrient=Math.sign(signedArea(patio))||1;
    const railFace=wall(patio[3],patio[0],y,.34,pOrient);
    metalRail(railFace,.18,railFace.len-.12,y,.015,iron);
    const railSide=wall(patio[2],patio[3],y,.34,pOrient);
    metalRail(railSide,.09,railSide.len-.08,y,.015,iron);
    const stair=segment([-26.20,180.67],[-26.94,177.67],-1);
    const count=8, go=stair.len/count;
    for(let j=0;j<count;j++){
      const u=go*(j+.5),h=y+(j+1)*.162;
      const [x,,z]=stair.at(u,0,.03),b=Math.min(ground(x,z)-.10,h-.23);
      fixtureBox(stair,"stone",u,(b+h)*.5,.03,go+.021,h-b,1.04,0xafa99b);
      fixtureBox(stair,"plaster",u,h+.022,.03,go+.039,.068,1.08,0xbdb7ad);
    }
    const cap=segment([-27.65,177.65],[-24.25,176.97],-1);
    wall(cap.a,cap.b,13.05,.34,-1);
    {
      const capBack=segment(cap.b,cap.a,-1);
      const n=Math.ceil(capBack.len/.39);
      for(let j=0;j<n;j++){
        const l=capBack.len*j/n,r=capBack.len*(j+1)/n;
        const [x,,z]=capBack.at(l,0),[X,,Z]=capBack.at(r,0);
        facadePanel(capBack,"stone",l,r,Math.min(13.05-.25,ground(x,z)-.20),Math.min(13.05-.25,ground(X,Z)-.20),13.05,13.05,color(0xaaa99a),.25);
      }
    }
    // Zinc planters on the road parapet and round the patio (55:0, 2024).
    for(const [x,z,w,h,seed] of [[-26.9,177.5,1.05,13.1,1],[-25.2,177.15,1.05,13.1,2],[-23.2,179.95,1.2,11.65,3],[-22.6,181.9,1.2,11.65,4]]){
      box("paint",x,h+.21,z,w,.42,.42,.2,0x5b6064);
      const P=segment([x-w/2,z+.1*w],[x+w/2,z-.1*w],-1);
      flowerBox(P,w/2,h+.4,0,w*.96,seed===4?[0x8f7a34,0x7c7838]:[0x5f6e30,0x74803c],{box:null,seed:seed*31});
      flowerBox(P,w/2,h+.46,.1,w*.8,[0x56682c,0x667636],{box:null,seed:seed*17+5});
    }
    for(const p of [[-27.55,177.56],[-24.51,176.95],[-27.18,180.47],[-25.17,181.79]]){
      const b=ground(p[0],p[1]),h=Math.max(b+.32,p[1]>180?12.11:13.19);
      box("stone",p[0],(h+b)*.5,p[1],.44,h-b,.44,.20,0xb6b1a2);
      box("stone",p[0],h,p[1],.57,.11,.55,.20,0xc2bcb0);
    }
    const pier=west.len*.28;
    fixtureBox(west,"stone",pier,13.2,.032,1.14,3.16,.141,0xb0ada0);
    window(west,.59,14.59,.67,.70,0x82755f);
    openGlazing(west,west.len*.25,13.70,.69,1.91,0x86735f,true);
    window(lower,.25,12.48,.74,.67,0x806850);
    window(lower,.63,12.59,.51,.58,0x8c7660);
    const awning=segment([-24.64,186.14],[-23.86,190.21],-1),w=awning.len;
    const base=9.94,eave=12.65,ridge=13.53,d=2.43;
    const point=(u,h,offset)=>awning.at(u,h,offset);
    for(const [l,lh,r,rh] of [[-.17,eave,w*.53,ridge],[w*.53,ridge,w+.14,eave]]){
      const p0=point(l,lh,.21),p1=point(r,rh,.21),p2=point(r,rh,-d),p3=point(l,lh,-d);
      const sCol=color(0x4d545a),sUnder=color(0x52575c);
      const sUv=[[0,0],[1,0],[1,1],[0,1]];
      topTri(batches.tiles,p0,p1,p2,sCol,[sUv[0],sUv[1],sUv[2]]);
      topTri(batches.tiles,p0,p2,p3,sCol,[sUv[0],sUv[2],sUv[3]]);
      const dp=q=>[q[0],q[1]-.04,q[2]];
      bottomTri(batches.slate,dp(p0),dp(p1),dp(p2),sUnder,[sUv[0],sUv[1],sUv[2]]);
      bottomTri(batches.slate,dp(p0),dp(p2),dp(p3),sUnder,[sUv[0],sUv[2],sUv[3]]);
      const mx=(p0[0]+p1[0]+p2[0]+p3[0])*.25,mz=(p0[2]+p1[2]+p2[2]+p3[2])*.25;
      for(const [qa,qb] of [[p0,p1],[p1,p2],[p2,p3],[p3,p0]]){
        const nx=qb[2]-qa[2],nz=-(qb[0]-qa[0]),cx=(qa[0]+qb[0])*.5-mx,cz=(qa[2]+qb[2])*.5-mz;
        if(nx*cx+nz*cz<0)batches.slate.quad(qb,qa,dp(qa),dp(qb),sCol);
        else batches.slate.quad(qa,qb,dp(qb),dp(qa),sCol);
      }
      beam("timber",point(l,lh-.052,.21),point(r,rh-.052,.21),.09,0x86745e);
    }
    facadePanel(awning,"timber",-.02,w*.53,base,base,eave-.11,ridge-.12,color(0x9b896f),.033);
    facadePanel(awning,"timber",w*.53,w+.02,base,base,ridge-.12,eave-.11,color(0x9b896f),.033);
    for(const [a,b] of [[-.02,w*.26],[w*.81,w+.02]]){
      const [x,,z]=awning.at(a,0,.066),[X,,Z]=awning.at(b,0,.066);
      facadePanel(awning,"stone",a,b,Math.min(base-.12,ground(x,z)-.12),Math.min(base-.12,ground(X,Z)-.12),
        eave-.19,eave-.19,color(0xaaa89c),.065);
    }
    for(let i=0;i<10;i++){
      const a=-.02+(w+.04)*i/10,b=-.02+(w+.04)*(i+1)/10;
      const [x,,z]=awning.at(a,0,.078),[X,,Z]=awning.at(b,0,.078);
      facadePanel(awning,"stone",a,b,Math.min(base-.20,ground(x,z)-.17),Math.min(base-.20,ground(X,Z)-.17),
        base+.29,base+.29,color(0xa9a596),.081);
    }
    door(awning,.61,base+.052,.77,1.63,0x88755f);
    const annexSide=segment([-24.64,186.14],[-22.46,185.73],1);
    const h0=ground(annexSide.a[0],annexSide.a[1]),h1=ground(annexSide.b[0],annexSide.b[1]);
    facadePanel(annexSide,"stone",0,annexSide.len,h0-.14,h1-.14,eave-.15,eave-.15,color(0xa7a699),.018);
    chimney(-23.25,187.97,12.94,0xaead9e);
    const deck=[[-23.81,189.99],[-19.98,189.08],[-19.17,192.14],[-23.15,193.15]];
    const planes=deck.map(([x,z],j)=>[x,12.25-(j>1?.07:0),z]);
    sheet("zinc",...planes,0x697675,"double");
    const dOrient=Math.sign(signedArea(deck))||1;
    for(let j=0;j<deck.length;j++){
      const a=deck[j],b=deck[(j+1)%deck.length];
      const e=wall(a,b,9.95,.34,dOrient);
      const eIn=segment(b,a,dOrient);
      const n=Math.max(2,Math.round(e.len/1.27));
      for(let k=0;k<=n;k++){
        fixtureBox(e,"iron",k*e.len/n,11.04,-.045,.086,2.18,.097,0x4e5957);
        if(k===n||j===0)continue;
        const l=k*e.len/n+.07,r=(k+1)*e.len/n-.07;
        facadePanel(e,"paint",l,r,9.98,9.98,10.85,10.85,color(0x58625c),-.025);
        facadePanel(eIn,"paint",e.len-r,e.len-l,9.98,9.98,10.85,10.85,color(0x58625c),.058);
        fixtureBox(e,"iron",(l+r)*.5,10.88,-.043,r-l+.14,.059,.073,0x495552);
      }
      beam("iron",e.at(0,12.18,.015),e.at(e.len,12.18,.015),.11,0x56615e);
    }
    const rear=segment([-15.9,191.8],[-9.1,190.1],-1);
    window(rear,.58,9.82,.54,.63,0x795d4a,true);
    for(const f of [.18,.41,.72])window(east,f,12.12,.62,.73,0x8d6d54,true);
    chimney(-15.05,182.69,17.03,0xbcbaac);
    chimney(-12.31,187.25,14.72,0xa9a69a);
    break;
  }
  case 11: {
    const { edges } = _site;
    const { window } = _h;
    const north=segment([-.20,179.5],[8.60,180.90],1);
    const side=edges[5];
    fixtureBox(north,"timber",north.len*.46,12.99,.046,.68,.65,.12,0x9b7551);
    fixtureBox(north,"paint",north.len*.46,12.99,.112,.48,.47,.03,0x665949);
    window(side,.58,10.78,.48,.59,0x8b654d);
    const verge=[[-2.25,163.83],[1.30,162.85],[6.80,162.30],[10.74,163.82]];
    for(let i=1;i<verge.length;i++){
      const e=segment(verge[i-1],verge[i],1),n=Math.ceil(e.len/.55);
      for(let j=0;j<n;j++){
        const l=e.len*j/n,r=e.len*(j+1)/n;
        const [x,,z]=e.at(l,0),[X,,Z]=e.at(r,0);
        const a=ground(x,z),b=ground(X,Z);
        facadePanel(e,"stone",l,r,a-.12,b-.12,a+.14,b+.14,color(0xa59d8c),.02);
        beam("plaster",e.at(l,a+.126,.027),e.at(r,b+.126,.027),.084,0xb5ad9f);
      }
    }
    const x=3.57,z=183.54;
    beam("iron",[x,14.28,z],[x,15.30,z],.178,0x4f5559,true);
    box("iron",x,15.31,z,.31,.077,.29,.13,0x626568);
    break;
  }
  case 82: {
    const { batches } = _ctx;
    const { window, door } = _h;
    const field=segment([90.4,179.9],[69.1,166.3],1);
    const road=segment([76.4,148.7],[107.9,170.0],-1),y=32.21;
    beam("zinc",road.at(0,y-.13,-.18),road.at(road.len,y+.04,-.18),.075,0x63747b,true);
    for(const d of [3.25,6.45,9.30]){
      const onRoof=u=>road.at(u,y+.433*d+.0050*u+.085,d);
      beam("iron",onRoof(.66),onRoof(road.len-.58),.03,0x8a9496);
      for(let u=1.3;u<road.len-1;u+=1.42){
        beam("iron",onRoof(u),road.at(u,y+.433*d+.0050*u-.055,d-.35),.028,0x646c6b);
      }
    }
    for(const [x,z,h] of [[79.65,156.86,34.30],[89.52,163.48,34.41]]){
      box("plaster",x,h+.28,z,.36,.76,.48,.59,0xc8c4b6);
      box("zinc",x,h+.704,z,.47,.086,.57,.59,0x747b78);
    }
    const fascia=segment([99.6,191.7],[88.3,184.2],1);
    const trim=segment([109.1,176.7],[99.6,191.7],1);
    for(const e of [fascia,trim]){
      const eave=e===trim?29.54:29.36;
      beam("timber",e.at(.12,eave-.13,.07),e.at(e.len-.10,eave-.14,.07),.17,0x84624d);
      const posts=Math.ceil(e.len/3.65);
      for(let j=0;j<=posts;j++){
        if(e===trim&&j===posts)continue;
        const u=mix(.25,e.len-.29,j/posts), p=e.at(u,0,-.13),foot=ground(p[0],p[2])+.06;
        fixtureBox(e,"stone",u,foot-.07,-.13,.32,.23,.30,0xa9a291);
        beam("timber",e.at(u,foot,-.13),e.at(u,eave-.11,-.13),.24,0x88604a);
        if(j<posts)beam("timber",e.at(u,eave-.76,-.13),e.at(u+.65,eave-.18,-.13),.098,0x846449);
      }
    }
    const corner=[99.58,191.69], baseY=ground(...corner);
    const bend=[99.42,28.82,191.77],wall=[99.19,28.59,191.63];
    beam("zinc",[99.66,29.40,191.80],bend,.102,0x798987,true);
    beam("zinc",bend,wall,.102,0x798987,true);
    beam("zinc",wall,[wall[0],baseY+.13,wall[2]],.097,0x778780,true);
    // Under the east canopy (c1SbMO, 2024): white render with a row of stable windows, two doors and
    // a white end wall; boards only above the canopy.
    const back=segment([106.0,173.60],[92.0,181.45],1);
    facadePanel(back,"plaster",0,back.len,25.01,25.22,28.6,28.6,color(0xe6e2d8));
    facadePanel(back,"timber",0,.65,28.6,28.6,31.52,31.65,color(0x82604d));
    facadePanel(back,"timber",.65,back.len,28.6,28.6,32.32,31.9,color(0x82604d));
    door(back,.34,25.28,2.33,2.96,0x736455);
    door(back,.12,25.28,.95,2.05,0x7a6a58);
    for(const f of [.47,.58,.69,.80,.91])window(back,f,26.9,.78,.7,0x6d6a62);
    for(const f of [.21,.42,.63,.82]){
      const u=f*field.len;
      fixtureBox(field,"stone",u,27.48,.053,.24,2.42,.117,0xb7b1a1);
    }
    // pnulw5 / spsYL- (2024): the white panel runs down to the concrete base, which carries a row of
    // small stable windows; one door at the west end.
    // 82:0 (Oct. 2024): dark brown boards, red-brown under the eaves.
    for(const [a,b,seed] of [[.004,.218,3],[.392,.996,11]])boardWall(field,field.len*a,field.len*b,()=>28.25,()=>33.72,0x6f4735,{width:.23,depth:.045,seed,spread:.55,back:0x2a1d17});
    facadePanel(field,"plaster",field.len*.22,field.len*.39,28.15,28.15,33.68,33.68,color(0xd9d8d3),.036);
    for(let k=0;k<11;k++){
      const f=.07+k*.083,[x,,z]=field.at(field.len*f,0,.17);
      window(field,f,Math.max(ground(x,z)+.75,26.75),.62,.48,0x6d6a62);
    }
    {
      const [x,,z]=field.at(field.len*.95,0,.17);
      door(field,.95,ground(x,z)+.07,1.1,1.95,0x8a7663);
    }
    const apron=[[100.0,191.91],[98.7,199.0],[94.6,199.6],[91.7,190.9],[83.6,184.2],
      [69.3,175.3],[65.8,170.9],[69.15,166.9],[89.8,180.17]];
    groundPolygon(apron,batches.dirt,color(0xaaa395),.027,.60);
    const workingFloor=[[88.3,184.2],[91.4,179.52],[105.43,174.3],[108.69,176.6],
      [99.64,191.26],[95.15,188.29]];
    groundPolygon(workingFloor,batches.dirt,color(0xb7ae9d),.032,.46);
    const store=segment([103.5,178.1],[101.86,181.19],1);
    const [sx,,sz]=store.at(store.len*.51,0),floor=ground(sx,sz);
    for(let row=0;row<5;row++)for(let j=0;j<14;j++){
      const u=.17+j*.141+(row%2)*.054,h=floor+.12+row*.149;
      beam("timber",store.at(u,h,-.48),store.at(u,h,.079),.121+(j%4)*.019,0x8c6c50,true);
    }
    break;
  }
  case 84: {
    const { edges } = _site;
    const { window, sheet } = _h;
    const front=segment([68.1,216.8],[76.6,223.4],1),w=front.len;
    const side=edges[2];
    facadePanel(front,"stone",0,w,19.2,19.9,23.26,23.05,color(0x9f9e8e),.019);
    window(front,.44,25.87,.54,.72,0x977452);
    window(front,.52,23.98,.83,.69,0x977655,true);
    facadePanel(side,"stone",.10,side.len-.10,22.09,21.90,25.10,25.06,color(0xede8d9),.043);
    for(const f of [.32,.62]){
      const u=f*side.len;
      fixtureBox(side,"stone",u,24.55,.064,1.41,1.20,.10,0xe7dece);
      window(side,f,24.55,.85,.88,0x9c7252,true);
    }
    const entry=segment([78.55,223.07],[74.73,230.17],1);
    const width=entry.len,posts=[.29,1.86,4.93,width-.27];
    const grade=u=>{const [x,,z]=entry.at(u,0);return ground(x,z);};
    for(const u of posts){
      const h=grade(u);
      fixtureBox(entry,"stone",u,h+.49,0,.36,1.03,.36,0xb8b0a1);
      fixtureBox(entry,"stone",u,h+1.021,0,.47,.11,.46,0xccc4af);
    }
    const gateFrom=posts[1]+.19,gateTo=posts[2]-.19,center=(gateFrom+gateTo)*.5;
    for(const [a,b] of [[gateFrom,center-.035],[center+.035,gateTo]]){
      const u=(a+b)*.5,base=grade(u)+.095;
      for(let j=0;j<7;j++){
        const w=mix(a+.056,b-.056,j/6);
        fixtureBox(entry,"timber",w,base+.365,.027,.115,.74+(j%4)*.022,.064,0x9c7959);
      }
      for(const lift of [.15,.65])fixtureBox(entry,"timber",u,base+lift,-.008,b-a,.089,.096,0x866b54);
      beam("timber",entry.at(a+.047,base+.17,-.044),entry.at(b-.047,base+.63,-.044),.081,0x80664c);
    }
    for(const [a,b] of [[posts[0]+.18,posts[1]-.19],[posts[2]+.19,posts[3]-.18]]){
      for(const lift of [.23,.49,.76]){
        beam("timber",entry.at(a,grade(a)+lift,.012),entry.at(b,grade(b)+lift+.046,.012),.104,0xab8c6c,false,.076);
      }
    }
    const skylight=(u,v,lift)=>{
      const x=74.57-.566*u+.824*v,z=223.60+.824*u+.566*v;
      return [x,111.1877-.36871*x-.25644*z+lift,z];
    };
    const roofWindow=(w,h,lift,material,shade)=>{
      const p=skylight(-w/2,-h/2,lift),q=skylight(w/2,-h/2,lift);
      const r=skylight(w/2,h/2,lift),s=skylight(-w/2,h/2,lift);
      sheet(material,p,q,r,s,shade);
    };
    roofWindow(.92,1.18,.071,"zinc",0x727a76);
    roofWindow(.66,.92,.092,"glass",0x435867);
    box("iron",68.86,28.61,223.21,.27,.78,.25,.35,0x545955);
    box("zinc",68.86,28.99,223.21,.53,.087,.48,.35,0x6e7270);
    break;
  }
  case 155: {

    const face=segment([136.7,196.2],[133.2,186.8],1);
    const faceIn=segment([133.2,186.8],[136.7,196.2],1);
    const w=face.len,joist=36.09,eaves=36.15;
    const baseAt=u=>{const [x,,z]=face.at(u,0,-.12);return ground(x,z);};
    const [b0,b1]=[baseAt(0),baseAt(w)];
    facadePanel(face,"timber",.01,w-.01,b0-.20,b1-.20,36.00,36.00,color(0x625445),-.83);
    facadePanel(faceIn,"timber",.01,w-.01,b1-.20,b0-.20,36.00,36.00,color(0x625445),.86);
    // Cribs of crossed logs hold the ends of each pile.
    const timber=0x9b795a;
    [[.02,3.02],[3.62,6.12],[6.76,w-.02]].forEach(([l,r],k)=>
      logWall(face,l,r,u=>baseAt(u)+.03,u=>joist-.20-.10*Math.abs(Math.sin(u*1.3+k)),.16,15527+k));
    const random=seedRandom(15527);
    for(const u of [3.32,6.44]){
      const bu=baseAt(u);
      for(let row=0;row<18;row++){
        const y=bu+.09+.118*row;
        if(y>joist-.25)continue;
        if(row%2)for(const s of [-1,1])beam("timber",face.at(u+s*.19,y,-.25),face.at(u+s*.19,y,.20),.10+random()*.03,0x8d755c,true);
        else beam("timber",face.at(u-.30,y,.13),face.at(u+.30,y+random()*.02,.13),.095+random()*.04,[0x7d6752,0x9a8065,0x6c5a48][row%3],true);
      }
    }
    for(const u of [.10,3.25,6.40,w-.10]){
      beam("timber",face.at(u,baseAt(u)-.25,-.17),face.at(u,joist,-.17),.16,timber);
    }
    beam("timber",face.at(.04,joist-.08,-.09),face.at(w-.04,joist-.08,-.09),.18,0x84654e);
    beam("timber",face.at(.04,eaves-.15,-.06),face.at(w*.51,37.60,-.06),.16,timber);
    beam("timber",face.at(w*.51,37.60,-.06),face.at(w-.04,eaves-.15,-.06),.16,timber);
    beam("timber",face.at(w*.51,joist-.08,-.06),face.at(w*.51,37.58,-.06),.16,0x896a50);
    for(const f of [.17,.37,.62,.83]){
      const u=w*f,top=eaves-.15+(37.60-(eaves-.15))*(1-Math.abs(2*f-1));
      beam("timber",face.at(u,top-.24,-.066),face.at(u,top-.29,.37),.142,0x967455,true);
    }
    const lower=segment([131.90,195.95],[128.86,185.15],1);
    for(let j=0;j<22;j++){
      const l=lower.len*j/22,r=lower.len*(j+1)/22;
      const [x,,z]=lower.at(l,0),[X,,Z]=lower.at(r,0);
      const b=ground(x,z),B=ground(X,Z);
      facadePanel(lower,"aged",l,r,b-.24,B-.24,b+.46,B+.46,color(0xaaa99d));
      beam("stone",lower.at(l,b+.46,.035),lower.at(r,B+.46,.035),.11,0xa39f90);
    }
    break;
  }
  case 135: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { door, sheet, rail } = _h;
    const west=segment([153.9,180.6],[149.9,170.9],1),w=west.len;
    const south=edges[0],railHeight=39.15;
    const entry=w*.645,near=west.at(entry,0,.23),threshold=ground(near[0],near[2])+.055;
    fixtureBox(west,"stone",entry,threshold+1.11,.059,1.89,2.23,.18,0xb1a991);
    door(west,.645,threshold,1.64,2.04,0x8c6648,.163);
    const platform=[[154.0,180.59],[162.57,176.76],[164.60,181.05],[156.06,185.16]];
    sheet("plaster",...platform.map(([x,z])=>[x,railHeight,z]),0xb0a999);
    for(let i=1;i<platform.length;i++){
      const e=segment(platform[i],platform[(i+1)%platform.length],1);
      const groundAt=u=>{const [x,,z]=e.at(u,0);return Math.min(railHeight-.21,ground(x,z)-.14);};
      const n=Math.ceil(e.len/.46);
      for(let j=0;j<n;j++){
        const l=e.len*j/n,r=e.len*(j+1)/n;
        facadePanel(e,"stone",l,r,groundAt(l),groundAt(r),railHeight-.095,railHeight-.095,color(0xa7a898),.018);
      }
      fixtureBox(e,"plaster",e.len*.5,railHeight-.07,-.09,e.len,.14,.31,0xb6ad9b);
      rail(e,.14,e.len-.14,railHeight,.022,0x85684e);
      for(const u of [.12,e.len-.12])fixtureBox(e,"timber",u,railHeight+.43,.042,.113,.89,.11,0x755a44);
    }
    const [x,,z]=south.at(south.len*.46,0);
    const floor=ground(x,z);
    if(railHeight>floor+.20)openGlazing(south,south.len*.46,railHeight+.98,.72,1.82,0x84664d,true);
    const drive=[[140.4,160.9],[145.1,164.0],[151.0,170.4],[153.6,180.62],[155.1,185.0],
      [151.8,188.0],[148.0,184.9],[149.16,177.25],[147.4,170.1],[143.17,166.96]];
    groundPolygon(drive,batches.plaster,color(0xa6a293),.023,.52);
    break;
  }
  case 130: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { window, door, chimney, sheet, metalRail } = _h;
    const [north,northEnd,,westUpper,westLower,southWest,southCenter,southLong,,court]=edges;
    const oak=0x947155;
    const scatter=seedRandom(13041);
    const exposedStone=(e,left,right,base,peak,amount)=>{
      for(let i=0;i<amount;i++){
        const u=mix(left,right,scatter()),h=mix(base,peak,scatter());
        const rx=.03+scatter()*.115,ry=.016+scatter()*.045;
        const shade=color([0xaeb1b0,0xcbc7bb,0x9a9f9e,0xd2b98f,0xb8bbb4][Math.floor(scatter()*5)]);
        const ring=[],n=7,turn=scatter();
        for(let k=0;k<n;k++){
          const t=(k+turn+(scatter()-.5)*.5)/n*Math.PI*2,q=.75+scatter()*.45;
          ring.push(e.at(u+Math.cos(t)*rx*q,h+Math.sin(t)*ry*q,.034));
        }
        const mid=e.at(u,h,.046);
        const along=e.along[1]*e.normal[0]-e.along[0]*e.normal[1];
        for(let k=0;k<n;k++){
          const p=ring[k],q=ring[(k+1)%n];
          (batches.rock??batches.stone).tri(mid,along>0?q:p,along>0?p:q,shade,[[0,0],[.11,0],[.11,.08]]);
        }
      }
    };
    const painted=0xa09c8e;
    const lowerDoor=(e,f,w,h,shade)=>{
      const [x,,z]=e.at(e.len*f,0,.18);
      door(e,f,ground(x,z)+.045,w,h,shade);
    };
    const plasterAboveStone=(e,l,r,bottom,top,shade)=>{
      facadePanel(e,"plaster",l,r,bottom,bottom,top,top,color(shade),.022);
    };
    const steelGallery=(e,u,y,w,depth)=>{
      fixtureBox(e,"plaster",u,y-.105,depth*.48,w,.19,depth,0xc4c0ae);
      metalRail(e,u-w/2,u+w/2,y,depth-.035,painted);
      for(const side of [-1,1]){
        const a=u+w*.47*side,turn=segment(
          [e.at(a,0,.025)[0],e.at(a,0,.025)[2]],
          [e.at(a,0,depth)[0],e.at(a,0,depth)[2]],side
        );
        metalRail(turn,0,turn.len,y,0,painted);
      }
    };
    fittedBalcony(southWest,southWest.len*.60,-5.55,southWest.len*.89,.84,0x9b7859);
    openGlazing(southWest,southWest.len*.60,-4.60,.93,1.55,oak,true);
    fixtureBox(southWest,"plaster",southWest.len*.47,-3.74,.05,.26,.32,.032,0xccc9b9);
    steelGallery(southCenter,southCenter.len*.50,-5.82,southCenter.len*.83,.96);
    openGlazing(southCenter,southCenter.len*.60,-4.83,.79,1.68,oak,true);
    const w=southLong.len,corner=w*.423;
    steelGallery(southLong,w*.359,-6.58,1.75,.81);
    openGlazing(southLong,w*.359,-5.59,.71,1.69,oak,true);
    window(southLong,.239,-5.78,.82,1.08,oak,true);
    facadePanel(southLong,"stone",corner,w,-9.60,-9.65,-3.22,-3.22,color(0xb4aa95),.033);
    const boards=[.423,.51,.59,.64,.69,.75,.82,.89,.95,1];
    const steps=[-5.0,-5.75,-6.06,-5.18,-5.24,-5.84,-5.91,-5.28,-5.13,-5.18];
    for(let j=1;j<boards.length;j++){
      facadePanel(southLong,"timber",w*boards[j-1],w*boards[j],steps[j-1],steps[j],-3.18,-3.18,color(0x85674e),.052);
    }
    window(southLong,.69,-8.57,.67,.53,0x807363);
    window(southLong,.88,-8.58,.60,.65,0x797466);
    window(southWest,.73,-7.32,.59,.69,0x735f4e);
    window(southWest,.40,-2.14,.49,.37,0x685446);
    // Terrace of 130:1 (Oct. 2024): deep deck of bleached planks on round concrete piers, three heavy rails.
    const terrace=-5.83,depth=2.75,l=.55,r=westUpper.len+2.3,grey=0x9b958a;
    fixtureBox(westUpper,"plaster",(l+r)/2,terrace-.2,depth*.48,r-l,.2,depth-.1,0xaaa598);
    for(let k=0;k<16;k++)fixtureBox(westUpper,"timber",(l+r)/2,terrace-.03,(k+.5)*depth/16,r-l+.12,.045,depth/16-.014,color(grey).multiplyScalar(.82+.26*((k*5%7)/6)));
    const railing=(p,q,posts)=>{
      const at=(k,h)=>[mix(p[0],q[0],k),terrace+h,mix(p[2],q[2],k)];
      for(const h of [.28,.58])beam("timber",at(0,h),at(1,h),.15,grey,false,.045);
      beam("timber",at(0,.97),at(1,.97),.16,0x8b857a,false,.06);
      for(let k=0;k<=posts;k++)beam("timber",at(k/posts,-.25),at(k/posts,1.02),.12,0x857e72);
    };
    railing(westUpper.at(l,0,depth-.08),westUpper.at(r,0,depth-.08),4);
    railing(westUpper.at(l,0,.95),westUpper.at(l,0,depth-.08),1);
    railing(westUpper.at(r,0,.3),westUpper.at(r,0,depth-.08),2);
    for(const u of [l+.5,(l+r)/2,r-.4]){
      const a=westUpper.at(u,0,depth-.35),y=ground(a[0],a[2])-.15;
      beam("plaster",[a[0],y,a[2]],westUpper.at(u,terrace-.28,depth-.35),.17,0xb2ada1,true);
    }
    const roof130=_ctx.geo.reconstructedRoofs?.BATIMENT0000000216583899?.mesh;
    const under=(e,u,fallback)=>{
      const [px,,pz]=e.at(u,0,.06),cover=roof130?roofHeightAt(roof130,px,pz):null;
      return cover===null?fallback:cover-.2;
    };
    // Red-brown boards of the first floor, slate-grey joinery with its roller boxes.
    const slate=0x3c4646;
    facadePanel(westUpper,"timber",.95,westUpper.len,-3.45,-3.45,under(westUpper,.95,-1.2),under(westUpper,westUpper.len-.05,-1.2),color(0x9c6040),.05);
    facadePanel(westUpper,"plaster",0,westUpper.len,-9.2,-9.6,-3.45,-3.45,color(0xc6bba5),.02);
    facadePanel(westUpper,"plaster",0,.95,-3.45,-3.45,under(westUpper,.05,-1.2),under(westUpper,.95,-1.2),color(0xc6bba5),.02);
    exposedStone(westUpper,.05,.75,-5.4,-1.1,46);
    sheet("zinc",westUpper.at(.95,-3.32,.05),westUpper.at(westUpper.len,-3.32,.05),westUpper.at(westUpper.len,-3.5,.3),westUpper.at(.95,-3.5,.3),0xa7a9a5,"double");
    for(const u of [1.75,4.05]){
      windowFrame(westUpper,u,-2.15,.98,.82,color(slate),false);
      fixtureBox(westUpper,"paint",u,-1.66,.12,1.12,.17,.16,slate);
    }
    windowFrame(westUpper,1.75,-4.55,.95,.95,color(slate),false);
    fixtureBox(westUpper,"paint",1.75,-3.98,.12,1.15,.18,.16,slate);
    openGlazing(westUpper,3.95,-4.75,1.05,2.0,slate,true);
    fixtureBox(westUpper,"paint",3.95,-3.68,.12,1.25,.18,.16,slate);
    window(westLower,.37,-4.34,.59,.53,0x635c54);
    const lowerArch=westLower.len*.42;
    archFace(westLower,lowerArch,-9.17,.76,1.59,"paint",0x615d54,.045);
    for(const y of [-8.91,-8.70,-8.50,-8.30]){
      fixtureBox(westLower,"iron",lowerArch,y,.072,.72,.023,.04,0x6e6860);
    }
    lowerDoor(westUpper,.45,.73,1.69,0x705c49);
    const mainDoor=north.len*.61;
    plasterAboveStone(north,0,north.len,-6.27,-2.48,0xd6cab1);
    plasterAboveStone(northEnd,0,northEnd.len,-6.31,-2.46,0xd6cab1);
    facadePanel(north,"timber",.02,north.len*.355,-4.30,-4.30,-2.40,-2.40,color(0x8b7967),.045);
    lowerDoor(north,.188,.99,2.02,0xa8643a);
    const [x,,z]=north.at(mainDoor,0,.15),floor=ground(x,z)+.061;
    fixtureBox(north,"plaster",mainDoor,floor+1.04,.095,1.10,2.12,.17,0xd4cbb8);
    fixtureBox(north,"paint",mainDoor+.035,floor+1.01,.19,.82,1.94,.041,0x252724);
    exposedStone(north,mainDoor+.83,north.len-.10,-5.35,-2.64,170);
    exposedStone(northEnd,.08,northEnd.len-.1,-5.4,-2.71,150);
    // 130:0 (Oct. 2024): worn cement skirting, higher towards the west; boards washed silver, red under the eaves.
    const dado=batches.aged?"aged":"plaster";
    facadePanel(north,dado,mainDoor+.7,north.len,-6.4,-6.6,-5.6,-5.55,color(0xb5ad9f),.029);
    facadePanel(northEnd,dado,0,northEnd.len,-6.8,-7.3,-5.55,-5.5,color(0xb5ad9f),.029);
    for(const [e,from,to] of [[north,2.95,north.len],[northEnd,0,northEnd.len]])boardWall(e,from,to,()=>-2.5,u=>under(e,u,-1),0xd3d1cb,{width:.2,depth:.05,seed:3,spread:.3,back:null});
    const hinge=north.at(mainDoor-.51,0,.19);
    const outer=north.at(mainDoor-.54,0,.94);
    const leaf=segment([hinge[0],hinge[2]],[outer[0],outer[2]],-1);
    fixtureBox(leaf,"timber",leaf.len*.49,floor+.96,0,leaf.len,1.92,.075,0xc4783f);
    for(const y of [.18,1.13,1.78])fixtureBox(leaf,"timber",leaf.len*.49,floor+y,.048,leaf.len,.061,.05,0x78563d);
    beam("timber",leaf.at(0,floor+.19,.050),leaf.at(leaf.len,floor+1.13,.05),.050,0x78563d);
    window(north,.188,-2.44,.73,1.04,0x786450);
    window(north,.64,-1.68,.51,.51,0x766959);
    for(const [u,v0,v1] of [[.72,-1.34,-.94],[.78,-1.04,-.69]]){
      beam("timber",north.at(north.len*(u-.10),v0,.08),north.at(north.len*(u+.11),v1,.08),.047,0x6f5546);
    }
    const u=court.len*.78;
    const [gx,,gz]=court.at(u,0,.21),sill=ground(gx,gz)+.05,top=sill+2.55;
    archFace(court,u,sill,1.60,2.48,"timber",0xa0927c,.064);
    for(const h of [.28,1.05,1.61])fixtureBox(court,"timber",u,sill+h,.094,1.47,.069,.043,0x6d655a);
    fixtureBox(court,"iron",u,sill+1.00,.117,.032,1.89,.025,0x534e46);
    const l0=u-1.10,r0=u+1.10;
    sheet("zinc",court.at(l0,top+.88,-.02),court.at(r0,top+.88,-.02),
      court.at(r0,top+.46,.81),court.at(l0,top+.46,.81),0x92999c,"double");
    beam("zinc",court.at(l0,top+.45,.81),court.at(r0,top+.45,.81),.048,0x777b7a);
    for(const q of [l0+.09,r0-.09]){
      beam("timber",court.at(q,top+.04,.08),court.at(q,top+.41,.72),.073,0x82715e);
    }
    chimney(-67.3,238.9,.32,0xa8a394);
    chimney(-67.7,242.7,.31,0xa09887);
    break;
  }
  case 166: {
    const { edges } = _site;
    const { window } = _h;
    const downhill=edges[3],east=edges[2];
    window(downhill,.63,-8.77,.51,.56,0x817464);
    window(east,.45,-8.22,.63,.65,0x6f6253);
    break;
  }
  case 42: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { window } = _h;
    const front=segment([-86.2,274.8],[-75.9,272.6],1),w=front.len;
    const h=-13.05;
    const inner=segment([-85.61,277.51],[-75.30,275.31],1);
    const groundLevel=(e,u,d=0)=>{
      const [x,,z]=e.at(u,0,d);
      return ground(x,z);
    };
    facadePanel(inner,"stone",.07,w-.05,-16.18,-16.22,-12.45,-12.37,color(0x7d7568));
    const slab=[front.at(.30,0,.66),front.at(w-.11,0,.66),inner.at(w-.11,0,-.03),inner.at(.30,0,-.03)];
    groundPolygon(slab.map(([x,,z])=>[x,z]),batches.plaster,color(0xb0ab9b),.028,.42);
    const u=5.20,pedestal=groundLevel(front,u);
    fixtureBox(front,"stone",u,(h+pedestal)*.5,-.07,.28,h-pedestal,.39,0xa79a84);
    fixtureBox(front,"paint",u,h-.76,.131,.22,.69,.022,0xc4c0a8);
    for(const [y,shade] of [[-.55,0x5c737d],[-.69,0x917354],[-.91,0x65685d]]){
      fixtureBox(front,"paint",u,h+y,.147,.17,.076,.012,shade);
    }
    for(const [x0,x1] of [[3.2,5.04],[5.37,9.35]]){
      beam("timber",front.at(x0,h+.026,-.09),front.at(x1,h+.026,-.09),.112,0x635746);
    }
    const east=segment([-74.5,278.3],[-71.7,283.5],1);
    facadePanel(east,"timber",0,east.len*.73,-13.60,-13.60,-10.93,-11.03,color(0x735a49),.045);
    window(east,.29,-12.10,.73,.61,0x9d866a);
    const stack=segment([-75.90,272.60],[-74.96,277.16],1),random=seedRandom(4271);
    for(let row=0;row<7;row++){
      for(let j=0;j<9;j++){
        const u=.24+(j+.36+row%2*.22)*.251,r=.103+random()*.135;
        const y=groundLevel(stack,u,.23)+.15+row*.156+(random()-.5)*.078;
        beam("timber",stack.at(u,y,.05),stack.at(u,y,.39),r,random()<.35?0x795a43:0x977554,true);
        beam("timber",stack.at(u,y,.382),stack.at(u,y,.397),r*.71,0xaf916c,true);
      }
    }
    const drive=[[-86.37,273.93],[-85.94,271.92],[-82.17,270.0],[-77.34,270.0],
      [-75.52,271.74],[-75.97,272.75],[-86.18,274.92]];
    groundPolygon(drive,batches.plaster,color(0xa8a497),.025,.44);
    fixtureBox(front,"stone",5.02,(h+pedestal)*.5,-.03,.19,h-pedestal,.26,0xa3937f);
    const back=edges[10];
    window(back,.52,-12.79,.62,.64,0x87765e,true);
    break;
  }
  case 139: {
    const { edges } = _site;
    const front=segment([-39.5,264.0],[-35.2,261.9],-1),w=front.len;
    const floor=-17.72;
    fixtureBox(front,"paint",w*.46,-15.79,.027,.086,.21,.044,0x453f37);
    fixtureBox(front,"timber",w*.58,-16.43,.036,.49,.17,.038,0x88745b);
    const random=seedRandom(13986);
    for(let row=0;row<6;row++){
      const count=21-row%2;
      for(let j=0;j<count;j++){
        const u=.30+(w-.61)*(j+.5+row%2*.37)/count;
        const y=floor+.16+row*.133+(random()-.5)*.07;
        const d=.37+random()*.055;
        beam("timber",front.at(u,y,.026),front.at(u,y,d),.12+random()*.071,
          random()<.35?0x6d543d:0x866345,true);
        beam("timber",front.at(u,y,d-.003),front.at(u,y,d+.008),.077+random()*.056,
          random()<.46?0x9b7957:0xb3946c,true);
      }
    }
    fixtureBox(front,"zinc",w*.50,floor+1.04,.26,w-.36,.055,.60,0x9f9c8b);
    const west=edges.find(e=>e.normal[0]<-.7&&e.len>3);
    if(west){
      const sill=-17.6,top=-14.97,u=west.len*.48;
      fixtureBox(west,"timber",u,(sill+top)*.5,.055,west.len*.96,top-sill+.5,.10,0x5d4a3e);
      fixtureBox(west,"timber",u,-16.15,.111,west.len*.98,.13,.14,0x8a7f72);
      for(const f of [.14,.83])fixtureBox(west,"timber",west.len*f,(sill+top)*.5,.105,.093,top-sill,.117,0x4a3c33);
    }
    break;
  }
  case 117: {
    const { edges } = _site;
    const { eaves } = _h;
    const front=segment([-136.77,240.56],[-140.52,236.50],-1),w=front.len;
    const sill=-14.95,head=-11.72,first=.60,last=w-.39,doorWidth=last-first;
    const shades=[0x7c7769,0x958a77,0x897866,0xa29881,0x756a58,0x9c8268,0x898375];
    for(let j=0;j<28;j++){
      const u=first+(j+.5)*doorWidth/28,depth=.087+(j%3)*.009;
      fixtureBox(front,"timber",u,(sill+head)/2,depth,doorWidth/28-.012,head-sill,.105,shades[j%shades.length]);
      facadePanel(front,"timber",u-.073,u+.073,sill,sill,sill+.81,sill+.64,color(0x9d9a85),depth+.056);
    }
    fixtureBox(front,"timber",(first+last)/2,sill+.035,.114,doorWidth+.10,.10,.17,0x827667);
    fixtureBox(front,"timber",w*.50,head+.11,.105,w-.13,.21,.24,0x9c8770);
    fixtureBox(front,"iron",(first+last)/2,head-.105,.178,doorWidth+.06,.044,.048,0x686964);
    fixtureBox(front,"iron",(first+last)/2,sill+.54,.183,.073,1.08,.055,0xb0ad99);
    for(const u of [first,last])fixtureBox(front,"timber",u,sill+1.59,.127,.12,3.18,.15,0x716453);
    const roofAt=(x,z)=>Math.min(-9.743-.4011*(x+140)-.4217*(z-240),-8.9099+.4*(x+140)+.4142*(z-240));
    eaves(edges.filter(e=>e.len>1.45),roofAt,.43);
    break;
  }
  case 103: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { window, door, metalRail, eaves } = _h;
    const front=segment([-155.2,170.2],[-146.2,180.4],-1);
    const uphill=segment([-137.9,172.5],[-146.6,162.6],-1);
    const side=segment([-146.2,180.4],[-137.9,172.5],-1);
    const wood=0xa47b55;
    const deck=-3.15,w=front.len,a=.62,b=w-.31,d=1.31;
    fixtureBox(front,"plaster",(a+b)/2,deck-.13,d*.49,b-a,.25,d,0xc6c3b5);
    metalRail(front,w*.58,w-.40,deck,d-.06,0xbfbfb1);
    for(const f of [.27,.68]){
      openGlazing(front,w*f,deck+.99,1.22,1.93,wood,true);
      window(front,f,1.18,.95,1.09,wood,true);
    }
    const over=-.44;
    fixtureBox(front,"plaster",w*.50,over-.13,.18,w*.87,.27,.47,0xb4b5a6);
    for(let i=0;i<9;i++){
      const u=w*(.105+i*.098);
      beam("timber",front.at(u,over-.17,-.11),front.at(u,over-.08,1.04),.12,0xa08060);
    }
    const garageY=-5.98;
    fixtureBox(front,"paint",w*.78,garageY+1.02,.046,2.74,2.03,.075,0xc6c5b9);
    for(let i=1;i<7;i++)fixtureBox(front,"paint",w*.78,garageY+i*.28,.094,2.67,.020,.032,0x9a9e96);
    door(front,.38,-5.97,.90,1.92,0x937659);
    const apron=segment([-156.07,171.29],[-148.48,180.21],-1);
    const apronFlip=apron.along[1]*apron.normal[0]-apron.along[0]*apron.normal[1]>0;
    for(const [start,span] of [[.15,3.57],[4.03,2.86],[7.16,2.05]]){
      const u=start+span*.5;
      const [x,,z]=apron.at(u,0,.12),base=ground(x,z)+.035;
      fixtureBox(apron,"timber",u,base+.62,-.21,span,1.20,.41,0x75614d);
      fixtureBox(apron,"zinc",u,base+1.27,-.18,span+.24,.075,.65,0x93968b);
      const columns=Math.floor(span/.19);
      for(let i=0;i<columns;i++)for(let j=0;j<6;j++){
        const x=start+.10+(i+(j%2)*.20)*.19,h=base+.13+j*.185;
        const size=.135+noise(i*17+j*5)*.050;
        const end=.08+noise(i*11+j*29)*.046,r=size*.49;
        const shade=color(0xbda17e).multiplyScalar(.72+noise(i*32+j*7)*.43);
        beam("timber",apron.at(x,h,-.065),apron.at(x,h,end),size,0x675647,true);
        for(let k=0;k<7;k++){
          const a=k*Math.PI*2/7,b=(k+1)*Math.PI*2/7;
          const p=t=>apron.at(x+r*Math.cos(t),h+r*Math.sin(t),end+.011);
          const uvc=[.5,.5],uva=[.5+.48*Math.cos(a),.5+.48*Math.sin(a)],uvb=[.5+.48*Math.cos(b),.5+.48*Math.sin(b)];
          if(apronFlip)batches.logEnd.tri(apron.at(x,h,end+.011),p(b),p(a),shade,[uvc,uvb,uva]);
          else batches.logEnd.tri(apron.at(x,h,end+.011),p(a),p(b),shade,[uvc,uva,uvb]);
        }
      }
    }
    const [x,,z]=uphill.at(uphill.len*.64,0,.12),sill=ground(x,z)+.13;
    fixtureBox(uphill,"paint",uphill.len*.64,sill+1.02,.071,.84,2.03,.13,0xcfcec4);
    fixtureBox(uphill,"iron",uphill.len*.64+.29,sill+1.01,.154,.062,.075,.04,0x6f716a);
    window(uphill,.46,1.94,.68,.78,0x8e795e);
    window(edges[1],.26,2.62,.74,.87,wood,true);
    window(edges[1],.66,-.42,.77,.94,wood,true);
    window(side,.39,-1.03,.87,.89,wood);
    window(side,.52,1.27,.77,.85,wood);
    for(const [x,z,lo,hi] of [[-149.58,167.72,4.29,5.68],[-143.14,175.03,4.28,5.80]]){
      box("plaster",x,(lo+hi)*.5,z,.45,hi-lo,.48,.78,0xb9b3a2);
      box("zinc",x,hi,z,.56,.10,.57,.78,0x737670);
    }
    const roofAt=(x,z)=>{
      const a=x+146,b=z-171;
      return -.7546*a+.6562*b>2.0538?
        Math.min(3.984+.2926*a+.3247*b,3.9656-.2836*a-.327*b):
        Math.min(6.5074+.2894*a+.3283*b,6.5015-.2874*a-.3298*b);
    };
    eaves([front,uphill,side],roofAt,.65);
    break;
  }
  case 111: {
    const { window, door, sheet } = _h;
    const front=segment([-91.60,204.0],[-97.20,199.6],1),w=front.len;
    const [x,,z]=front.at(w*.64,0,.16),foot=ground(x,z)+.035;
    door(front,.64,foot,.87,1.74,0x8a9190);
    window(front,.34,foot+1.17,.57,.57,0x87755f);
    fixtureBox(front,"timber",w*.50,foot+.094,.12,w*.94,.08,.17,0x9e9180);
    const entrance=segment([-89.80,201.0],[-91.60,204.0],1),width=entrance.len;
    const left=width-1.88,right=width-.28,lintel=7.34,eave=7.69;
    const groundAt=(u,d=0)=>{ const [x,,z]=entrance.at(u,0,d);return ground(x,z); };
    const shade=color(0x837567);
    for(const [a,b] of [[0,left],[right,width]]){
      facadePanel(entrance,"timber",a,b,groundAt(a)-.16,groundAt(b)-.16,eave,eave,shade);
    }
    facadePanel(entrance,"timber",left,right,lintel,lintel,eave,eave,shade);
    const floor=5.36,back=-1.82;
    const deck=[entrance.at(left,floor,.06),entrance.at(right,floor,.06),
      entrance.at(right,floor,back),entrance.at(left,floor,back)];
    sheet("stone",...deck,0x777161,"top");
    const deckEdge=segment([deck[0][0],deck[0][2]],[deck[1][0],deck[1][2]],1);
    facadePanel(deckEdge,"stone",0,deckEdge.len,floor-.12,floor-.12,floor,floor,color(0x6b6557));
    facadePanel(entrance,"timber",left,right,floor-.06,floor-.06,lintel+.055,lintel+.055,color(0x453d34),back);
    facadePanel(entrance,"paint",left+.23,right-.40,floor+.19,floor+.22,lintel-.29,lintel-.33,color(0x4c6661),back+.09);
    beam("timber",entrance.at(.02,lintel+.015,.11),entrance.at(width-.03,lintel+.015,.11),.163,0x706255);
    for(const u of [left+.035,right-.026,.14]){
      beam("timber",entrance.at(u,Math.min(floor,groundAt(u))-.12,.064),entrance.at(u,eave-.05,.064),.147,0x776552);
    }
    beam("timber",entrance.at(right-.065,lintel-.49,.052),entrance.at(right-.48,lintel-.02,.052),.090,0x746351);
    for(let i=0;i<6;i++){
      const u=.11+i*(left-.14)/6;
      const y=groundAt(u);
      beam("timber",entrance.at(u,y+.08,.035),entrance.at(u,lintel-.12,.035),.034,i%2?0x6b5d4e:0x8d7e6e);
    }
    for(const [u,dir] of [[left,-1],[right,1]]){
      const a=entrance.at(u,0,back),b=entrance.at(u,0,-.032);
      const wall=segment([a[0],a[2]],[b[0],b[2]],dir);
      facadePanel(wall,"timber",0,wall.len,floor-.10,floor-.10,lintel+.13,lintel+.13,color(0x54493d));
    }
    const gable=segment([-95.20,196.9],[-89.80,201.0],1);
    const ridge=gable.len*.464;
    facadePanel(gable,"zinc",.04,ridge,7.11,7.11,7.72,8.28,color(0xaaa9a4),.073);
    facadePanel(gable,"zinc",ridge,gable.len-.09,7.11,7.11,8.28,7.68,color(0xa7a8a2),.073);
    const fence=segment([-88.83,207.19],[-83.27,204.27],1);
    for(let k=0;k<4;k++){
      const u=.14+(fence.len-.27)*k/3;
      const p=fence.at(u,0),h=ground(p[0],p[2]);
      beam("timber",fence.at(u,h-.15),fence.at(u,h+.70),.077,0x857663);
      if(k<3){
        const next=u+(fence.len-.27)/3,p=fence.at(next,0);
        beam("timber",fence.at(u,h+.61),fence.at(next,ground(p[0],p[2])+.61),.059,0x817361);
      }
    }
    break;
  }
  case 105: {
    const { edges } = _site;
    const { batches } = _ctx;
    const { window, door, rail, eaves } = _h;
    const front=segment([-146.4,188.0],[-141.9,193.0],-1);
    const main=edges[5],side=edges[6],wood=0x88674f;
    const carving=piercedBaluster();
    const gallery=(e,f,y,span,d)=>{
      const u=e.len*f;
      fittedBalcony(e,u,y,span,d,wood,carving);
      fixtureBox(e,"timber",u,y-.17,d*.49,span+.07,.245,d+.03,0x6f5440);
    };
    gallery(front,.50,-3.36,3.78,1.03);
    openGlazing(front,front.len*.50,-2.42,.99,1.54,wood,true);
    window(front,.50,-5.50,.98,1.02,0xa07857,true);
    gallery(main,.54,-3.99,main.len*.98,1.44);
    gallery(main,.53,-1.54,main.len*.60,1.05);
    for(const [f,y] of [[.47,-3.02],[.54,-.66]])openGlazing(main,main.len*f,y,.96,1.52,0x947253,true);
    door(main,.52,-7.08,1.91,2.17,0x8c6c52);
    gallery(side,.21,-3.99,side.len*.40,1.35);
    const deck=-3.99,corner=main.at(main.len,deck,0);
    const a=main.at(main.len,deck,1.38),b=side.at(0,deck,1.29);
    const c=[a[0]+b[0]-corner[0],deck,a[2]+b[2]-corner[2]];
    for(const y of [deck-.045,deck-.27]){
      polygonSurface([corner,a,c,b].map(([x,,z])=>[x,z]),batches.timber,color(0x6f5440),()=>y);
    }
    for(const [p,q] of [[a,c],[c,b]]){
      const railEnd=segment([p[0],p[2]],[q[0],q[2]],1);
      facadePanel(railEnd,"timber",0,railEnd.len,deck-.27,deck-.27,deck-.045,deck-.045,color(0x6f5440));
      rail(railEnd,0,railEnd.len,deck,0,wood);
    }
    const roofAt=(x,z)=>{
      const a=x+138,b=z-187;
      if(-.8486*a+.529*b>3.6169)return Math.min(.4741+.3212*a+.3479*b,-.9997-.3226*a-.3376*b);
      return Math.min(2.3258+.3075*a+.3381*b,3.0616-.3093*a-.3427*b);
    };
    eaves([front,main,side],roofAt,.64);
    openGlazing(side,side.len*.23,-3.08,.96,1.56,0x917157,true);
    door(side,.20,-6.69,.93,1.87,0x967658);
    window(side,.63,-2.99,.72,.85,0x997a60);
    for(const [x,z,low,high] of [[-135.94,188.18,1.91,3.60],[-138.05,185.83,1.79,3.51]]){
      box("plaster",x,(low+high)*.50,z,.57,high-low,.51,-.75,0xc1b8a7);
      box("zinc",x,high,z,.65,.10,.61,-.75,0x777a74);
    }
    const rear=edges[0];
    window(rear,.34,-1.98,.53,.63,0x866c56);
    window(edges[7],.64,-1.47,.68,.81,0x8c6f55);
    carving.dispose();
    break;
  }
  case 88: {
    const { face, window, door } = _h;
    const front=face(-.91,.41),side=face(.40,.92),w=front.len;
    const wood=0x816149,railWood=0x705245,carving=piercedBaluster();
    fittedBalcony(front,w*.50,35.80,w*.96,1.30,railWood,carving);
    fittedBalcony(front,w*.37,38.26,w*.55,.98,railWood,carving);
    const glazed=(fraction,y,span,height,shutters=true)=>{
      const u=w*fraction;
      fixtureBox(front,"timber",u,y,.076,span+.18,height+.16,.133,0x71533c);
      fixtureBox(front,"glass",u,y,.156,span,height,.036,0x7290a2);
      fixtureBox(front,"timber",u,y,.181,.067,height,.059,wood);
      if(shutters)for(const direction of [-1,1]){
        const leaf=span*.40,center=u+direction*(span*.5+leaf*.5+.108);
        fixtureBox(front,"timber",center,y,.095,leaf,height*.98,.105,0x997557);
        for(const lift of [-.31,.28]){
          fixtureBox(front,"timber",center,y+lift*height,.161,leaf,.047,.047,0x856249);
        }
        beam("timber",front.at(center-leaf*.43,y-height*.30,.16),
          front.at(center+leaf*.43,y+height*.27,.16),.049,0x89694f);
      }
    };
    glazed(.20,36.73,1.02,1.63);
    glazed(.49,36.70,1.12,1.57);
    glazed(.80,36.55,1.45,1.24,false);
    glazed(.245,39.10,1.05,1.42);
    glazed(.49,39.06,.91,1.41,false);
    const [gx,,gz]=front.at(w*.235,0,.23);
    const threshold=Math.max(32.86,ground(gx,gz)+.025);
    const opening=w*.235;
    fixtureBox(front,"stone",opening,threshold+1.16,.054,2.95,2.39,.115,0xb6ad9d);
    door(front,.235,threshold,2.63,2.23,0x80644f);
    fixtureBox(front,"timber",opening,threshold+2.26,.162,2.84,.136,.176,0x7e6754);
    window(front,.56,34.26,.85,.83,0x8b6b55);
    const entry=w*.665;
    fixtureBox(front,"timber",entry,threshold+1.06,.071,.91,2.12,.153,0x775741);
    fixtureBox(front,"glass",entry,threshold+1.45,.164,.65,1.13,.042,0x617c8a);
    fixtureBox(front,"timber",entry,threshold+1.45,.187,.049,1.13,.045,wood);
    fixtureBox(front,"timber",entry,threshold+.44,.168,.63,.65,.044,0x88644c);
    fittedBalcony(side,side.len*.30,35.82,side.len*.59,1.02,railWood,carving);
    openGlazing(side,side.len*.29,36.72,.94,1.68,wood,true);
    window(side,.74,37.24,.83,.83,wood);
    const verge=front.len*.440;
    const roofHeight=u=>u<verge?mix(39.93,41.74,u/verge):mix(41.74,38.99,(u-verge)/(w-verge));
    for(let k=0;k<=8;k++){
      const u=mix(.23,w-.25,k/8),y=roofHeight(u)-.20;
      beam("timber",front.at(u,y,-.065),front.at(u,y-.041,.53),.159,0x79563d);
    }
    const retaining=[[135.46,201.60],[139.75,202.21],[143.35,203.02],[145.02,203.67]];
    for(let i=0;i<retaining.length-1;i++){
      const wall=segment(retaining[i],retaining[i+1],1),pieces=Math.ceil(wall.len/.50);
      for(let k=0;k<pieces;k++){
        const a=wall.len*k/pieces,b=wall.len*(k+1)/pieces;
        const grade=u=>{const [x,,z]=wall.at(u,0);return ground(x,z);};
        const h=grade(a),H=grade(b);
        const rise=u=>i===2?mix(.79,.41,u/wall.len):.73;
        facadePanel(wall,"stone",a,b,h-.20,H-.20,h+rise(a),H+rise(b),color(0xd7cfc0));
        facadePanel(wall,"stone",a,b,h-.20,H-.20,h+rise(a),H+rise(b),color(0xb3a694),-.28);
        beam("stone",wall.at(a,h+rise(a),-.14),wall.at(b,H+rise(b),-.14),.28,0xc6bbad,false,.086);
      }
    }
    break;
  }
  case 1: {
    const { center, roofTop } = _site;
    const { batches } = _ctx;
    const { face, window, door, chimney, sheet } = _h;
    const e=face(.49,-.87);
    // Window of glass blocks under an old beam (1:0).
    fixtureBox(e,"paint",e.len*.68,-12.72,.03,1.2,1.2,.05,0x8b8c86);
    for(let q=0;q<5;q++)for(let r=0;r<5;r++)fixtureBox(e,"glass",e.len*.68+(q-2)*.22,-12.72+(r-2)*.22,.06,.195,.195,.03,0x9da7a4);
    fixtureBox(e,"timber",e.len*.68,-11.98,.105,1.75,.2,.18,0x5a4e42);
    for(const wall of [e,face(-.56,-.83)])fixtureBox(wall,"timber",wall.len/2,-10.3,.05,wall.len+.06,.24,.12,0x83583e);
    window(e,.24,-9.67,.88,.78,0x60402a,true);
    window(e,.48,-9.65,.63,.79,0x704830,true);
    fixtureBox(e,"timber",e.len*.68,-9.62,.068,.84,.79,.093,0x825a3b);
    const side=face(-.56,-.83);
    // Stair on the north-west wall (161:0): masonry steps, then planks closed by tall grey boards up to a
    // landing on posts that runs past the corner.
    const start=1.16,run=5.35,depth=1.02,end=-1.05,grey=0x8f8d88;
    const [x,,z]=side.at(run,0,.57),lo=ground(x,z)+.02,hi=-12.3,n=22,turn=3.7,knee=lo+1.32;
    const rake=u=>u>turn?mix(knee,lo,(u-turn)/(run-turn)):mix(hi,knee,(u-start)/(turn-start));
    const treads=[...Array.from({length:7},(_,i)=>mix(run,turn,(i+.5)/7)),...Array.from({length:n-7},(_,i)=>mix(turn,start,(i+.5)/(n-7)))];
    for(const u of treads){
      const y=rake(u)+.09,p=side.at(u,0,depth*.5),masonry=u>turn,going=masonry?(run-turn)/7:(turn-start)/(n-7);
      const base=masonry?Math.min(y-.18,ground(p[0],p[2])-.1):y-.05;
      fixtureBox(side,masonry?"aged":"timber",u,(base+y)*.5,depth*.5,going+.03,y-base,depth+(masonry?.28:0),masonry?0xa8a69f:0x857a6d);
    }
    for(const d of [.06,depth-.05])beam("timber",side.at(turn+.1,rake(turn+.1)-.12,d),side.at(start,hi-.12,d),.12,0x75695c);
    boardWall(side,start,turn+.12,u=>rake(u)-.2,u=>rake(u)+1.0,grey,{width:.12,depth,seed:2,spread:.25,back:null});
    boardWall(side,end,start,()=>hi-.2,()=>hi+1.0,grey,{width:.12,depth,seed:4,spread:.25,back:null});
    beam("timber",side.at(turn+.15,rake(turn+.15)+1.03,depth+.02),side.at(start,hi+1.03,depth+.02),.09,0x9b9992);
    beam("timber",side.at(start,hi+1.03,depth+.02),side.at(end,hi+1.03,depth+.02),.09,0x9b9992);
    fixtureBox(side,"timber",(start+end)/2,hi-.06,.34,start-end,.12,depth+.36,0x857a6d);
    for(let k=0;k<9;k++)fixtureBox(side,"timber",end+.015,hi+.4,depth*(k+.5)/9,.03,1.2,.1,k%2?grey:0x82807b);
    // Brown slats under the landing, posts.
    for(let k=0;k<11;k++)fixtureBox(side,"timber",mix(end+.06,.45,k/10),hi-.86,depth-.04,.07,1.3,.03,0x8c5a34);
    for(let k=0;k<7;k++)fixtureBox(side,"timber",end+.03,hi-.86,mix(.1,depth-.1,k/6),.03,1.3,.07,0x8c5a34);
    for(const u of [end+.1,start-.05]){
      const p=side.at(u,0,depth-.1),foot=ground(p[0],p[2])-.1;
      fixtureBox(side,"timber",u,(foot+hi)/2-.06,depth-.1,.14,hi-foot-.12,.14,0x6f6357);
    }
    // Plank box against the first flight, with its grey rail.
    const boxFoot=u=>{const p=side.at(u,0,1.45);return ground(p[0],p[2]);};
    boardWall(side,2.25,turn,u=>boxFoot(u)+.04,()=>boxFoot(3)+1.12,0x9b6a50,{width:.13,depth:1.42,seed:7,spread:.3,back:null});
    fixtureBox(side,"timber",2.98,boxFoot(3)+1.17,1.44,1.6,.08,.1,0x97958f);
    for(const u of [2.25,turn])fixtureBox(side,"timber",u,boxFoot(u)+.55,1.4,.1,1.2,.1,0x7e7468);
    // Low cement kerb holding the bank.
    const kerb=[[-119.2,264.9],[-120.6,265.6],[-122.4,266.3],[-124.4,267.9]].map(([kx,kz])=>[kx,ground(kx,kz)+.12,kz]);
    for(let k=1;k<kerb.length;k++)beam("aged",kerb[k-1],kerb[k],.24,0xb0aea6);
    door(side,.12,hi,.85,1.98,0x6c6156);
    window(side,.45,-12.95,.52,.9,0x4d3a2f);
    fixtureBox(side,"paint",3.95,-12.35,.05,.2,.34,.1,0xd9d6cc);
    beam("paint",side.at(4.15,-10.3,.05),side.at(4.05,-12.2,.05),.04,0xcfc2b2,true);
    chimney(center[0]-.9,center[1]+1.75,roofTop-.56,0x9e9485);
    // Garden elevation (161:3 and 161:4, columns projected on the wall; `u` from the road corner): red garage
    // door on the road terrace, white render under honey boards, upper balcony with its stair, lower gallery
    // of pierced planks over a rubble base. The wall bends by 0.37 m at the second vertex.
    const g0=segment([-106.7,269.2],[-109.5,273.9],1),g1=segment([-109.5,273.9],[-115.4,281.8],1),k=g0.len;
    const on=u=>u<k?[g0,u]:[g1,u-k],white=color(0xf1ede5),honey=color(0xc98a56),far=k+g1.len;
    const gfoot=u=>{const [e,v]=on(u),[x,,z]=e.at(v,0,.35);return ground(x,z)-.12;};
    const win=(u,y,w,h,wood,sh)=>{const [e,v]=on(u);windowFrame(e,v,y,w,h,wood,sh);};
    const fx=(u,...rest)=>{const [e,v]=on(u);fixtureBox(e,rest[0],v,...rest.slice(1));};
    const panel=(kind,from,to,low,high,tint)=>{
      for(const [e,a,b] of [[g0,Math.max(0,from),Math.min(k,to)],[g1,Math.max(0,from-k),Math.min(g1.len,to-k)]]){
        if(b-a<.05)continue;
        const s=e===g1?k:0;
        facadePanel(e,kind,a,b,low??gfoot(a+s),low??gfoot(b+s),high,high,tint,.02);
      }
    };
    panel("plaster",0,7.2,null,-11.15,white);
    panel("plaster",7.2,far,null,-12.3,white);
    panel("timber",7.2,far,-12.7,-11.1,honey);
    // Garage door, small window, loft vent.
    const road=gfoot(1.5)+.12;
    fx(1.5,"timber",(road-11.6)/2,.05,2.7,-11.6-road,.08,0xcf7468);
    for(let q=0;q<13;q++)fx(.22+q*.213,"paint",(road-11.6)/2,.092,.014,-11.65-road,.01,0x7d3a33);
    fx(1.5,"timber",-11.55,.06,2.9,.12,.12,0xcf7468);
    fx(5.05,"plaster",-11.55,.03,.75,.85,.05,0xf4f2ec);
    win(5.05,-11.55,.5,.62,0x6b4a36);
    fx(5.45,"timber",-10.0,.06,.86,.95,.06,0x6e4a33);
    for(let r=0;r<8;r++)fx(5.45,"timber",-10.39+r*.11,.095,.74,.05,.02,0x8a6044);
    // Upper balcony: door with its fan light, honey window.
    const deck=-12.2;
    fx(7.62,"timber",deck+.98,.06,.95,1.96,.12,0xa5613f);
    for(let q=0;q<5;q++)beam("timber",on(7.62)[0].at(on(7.62)[1],deck+1.42,.13),on(7.62)[0].at(on(7.62)[1]+.3*Math.cos(Math.PI*q/4),deck+1.42+.3*Math.sin(Math.PI*q/4),.13),.025,0xf0e6d8);
    fx(7.62,"glass",deck+1.56,.122,.6,.3,.02,0xb9b4a4);
    fx(9.8,"timber",-11.15,.05,1.2,1.3,.1,0xc08552);
    win(9.8,-11.15,.86,1.0,0xb87a48);
    fittedBalcony(g1,7.45-k,deck,3.8,1.15,0xc08b5c,null,true);
    const landing=gfoot(3)+.12,riser=Math.max(2,Math.round((deck-landing)/.18));
    for(let i=1;i<=riser;i++){
      const f=i/riser,[e,v]=on(mix(5.55,2.95,f)),y=mix(deck,landing,f);
      fixtureBox(e,"timber",v,y-.03,.6,.3,.05,.95,0xb98657);
    }
    const flight=(f,h,d)=>g0.at(mix(5.55,2.95,f),mix(deck,landing,f)+h,d);
    for(const d of [.14,1.06])beam("timber",flight(0,-.1,d),flight(1,-.08,d),.09,0xa87548);
    for(const h of [.15,.92])beam("timber",flight(0,h,1.1),flight(1,h,1.1),.07,0xc08b5c);
    for(let q=0;q<=16;q++)beam("timber",flight(q/16,.1,1.1),flight(q/16,.92,1.1),q%8?.06:.1,0xc08b5c);
    // Carved braces of the eave: a post against the boards, a thick strut and a tie.
    for(const u of [.35,4.5,8.6,11.9]){
      const [e,v]=on(u),[x,,z]=e.at(v,0,.75),top=-6.04-.474*Math.abs((x+111.9)*-.801+(z-266.23)*-.598)-.22;
      fixtureBox(e,"timber",v,top-.45,.1,.17,1.3,.14,0xa5683f);
      beam("timber",e.at(v,top-.95,.12),e.at(v,top-.08,.78),.15,0xa5683f);
      beam("timber",e.at(v,top+.02,.05),e.at(v,top-.02,.86),.14,0xa5683f);
    }
    // Ground storey: shuttered window, glazed door, gallery of pierced planks, rubble base, cellar door.
    win(9.95,-13.75,.72,1.0,0x8a5535);
    for(const s of [-1,1])fx(9.95+s*.78,"timber",-13.75,.075,.68,1.12,.05,0x7d4630);
    const lower=-15.5,carved=piercedBaluster();
    fx(7.9,"timber",lower+1.02,.05,.92,2.04,.12,0xa56a42);
    for(const s of [-1,1])for(let r=0;r<2;r++)fx(7.9+s*.17,"glass",lower+1.35+r*.4,.115,.28,.34,.02,0xc8c6bc);
    fittedBalcony(g1,10.6-k,lower,6.4,1.3,0x9a5a38,carved);
    for(const u of [10.6,13.6]){
      const [x,,z]=g1.at(u-k,0,1.12),foot=ground(x,z)-.1;
      box("plaster",x,(foot+lower-.15)/2,z,.32,lower-.15-foot,.32,g1.yaw,0xe9e5dc);
    }
    facadePanel(g1,"stone",7.5-k,10-k,gfoot(7.5),gfoot(10),lower-.2,lower-.2,color(0xb9b3a6),1.1);
    fx(5.35,"aged",gfoot(5.35)+1.12,.02,1.25,2.2,.07,0xd8d3c8);
    fx(5.35,"timber",gfoot(5.35)+1.05,.06,.85,1.9,.1,0x8b5a3c);
    fx(5.6,"iron",gfoot(5.35)+1.05,.13,.06,.11,.04,0x625951);
    // Road terrace held by a curved rubble wall under a paling of brown planks (PCRS, 161:3, 161:4).
    const bank=[[-108.35,271.75],[-107.2,271.95],[-106.2,272.15],[-105.2,272.7],[-104.2,273.3],[-102.9,273.5]];
    const terrace=(x,z)=>Math.max(ground(x,z)+.012,mix(ground(x,270.2)+.01,x<-105?-14.72:mix(-14.72,-15.15,(x+105)/2.2),clamp((z-270.2)/1.8,0,1)));
    for(let q=1;q<bank.length;q++)for(let r=0;r<4;r++){
      const at=(i,f)=>{const [bx,bz]=bank[i],hx=Math.max(bx,-107.3+(f<.5?0:-1.1*(f-.5)*2)),x=mix(hx,bx,f),z=mix(270.1,bz-.05,f);return [x,terrace(x,z),z];};
      const [a,b,c,d]=[at(q-1,r/4),at(q,r/4),at(q,(r+1)/4),at(q-1,(r+1)/4)],uv=v=>[v[0]*.38,v[2]*.38];
      topTri(batches.asphalt,a,d,c,color(0x8f8e8b),[uv(a),uv(d),uv(c)]);
      topTri(batches.asphalt,a,c,b,color(0x8f8e8b),[uv(a),uv(c),uv(b)]);
    }
    const pales=[];
    for(let q=1;q<bank.length;q++){
      const e=segment(bank[q-1],bank[q],1),out=e.normal[1]>0?1:-1,parts=Math.max(2,Math.round(e.len/.5));
      for(let r=0;r<parts;r++){
        const u=e.len*(r+.5)/parts,[x,,z]=e.at(u,0,out*.4),[ix,,iz]=e.at(u,0,-out*.1),top=terrace(ix,iz)+.1,foot=ground(x,z)-.35;
        fixtureBox(e,"stone",u,(top+foot)/2,out*.12,e.len/parts+.02,top-foot,.36,0xc3bcae);
        fixtureBox(e,"aged",u,top+.04,out*.12,e.len/parts+.02,.08,.42,0xc9c5ba);
      }
      for(let u=pales.length?.05:.1;u<e.len;u+=.19){
        const [ix,,iz]=e.at(u,0,-out*.1),y=terrace(ix,iz)+.2,n=pales.push(u);
        fixtureBox(e,"timber",u,y+.56,out*.2,.15,1.08+.02*(n%3),.028,n%2?0x8f6a50:0x7d5c46);
        if(n%10===1)fixtureBox(e,"timber",u,y+.52,out*.12,.1,1.2,.1,0x5e4534);
      }
      for(const h of [.4,.95]){
        const end=v=>{const [ix,,iz]=e.at(v,0,-out*.1);return e.at(v,terrace(ix,iz)+h,out*.15);};
        beam("timber",end(0),end(e.len),.07,0x5e4534);
      }
    }
    fixtureBox(segment([-102.95,272.2],[-102.75,273.6],1),"stone",.7,-15.15,0,1.4,.9,.42,0xbdb7aa);
    // Flagstones from the gallery to the road, cartwheel and slabs against the base.
    for(let n=0;n<44;n++){
      const f=(n%11)/10,row=Math.floor(n/11),x=mix(-108.6,-103.4,f)+.28*Math.sin(n*5.1)+row*.1,z=mix(273.9,278.7,f)+(row-1.5)*.62+.2*Math.cos(n*3.3);
      box("stone",x,ground(x,z)+.02,z,.5+.16*Math.sin(n*2.3),.05,.42+.12*Math.cos(n*1.3),.6+.6*Math.sin(n*3.1),[0xb5b1a6,0xa39f95,0xc3beb1][n%3]);
    }
    for(const [u,lift] of [[8.7,.5],[9.6,.5]]){
      const [x,,z]=g1.at(u-k,0,1.62),y=ground(x,z);
      beam("paint",g1.at(u-k-.42,y+lift,1.42),g1.at(u-k+.42,y+lift,1.42),.05,0xd9dcdc);
      fixtureBox(g1,"paint",u-k,y+lift,1.38,.88,1.0,.05,0xd3d7d8);
    }
    carved.dispose();
    // Trampoline in its net, stacked logs along the kerb (161:7).
    const [tx,tz]=[-106.6,280.6],bed=ground(tx,tz)+.85,round=(q,r,y)=>[tx+r*Math.cos(q*Math.PI/6),y,tz+r*Math.sin(q*Math.PI/6)];
    for(let q=0;q<12;q++){
      beam("paint",round(q,1.75,bed),round(q+1,1.75,bed),.09,0x2c3a4a);
      beam("paint",round(q,1.7,bed+1.75),round(q+1,1.7,bed+1.75),.04,0x23262a);
      topTri(batches.paint,[tx,bed-.04,tz],round(q+1,1.7,bed),round(q,1.7,bed),color(0x1c1e22));
      if(q%2===0){const [px,,pz]=round(q,1.78,0);beam("paint",[px,ground(px,pz)-.05,pz],round(q,1.72,bed+1.78),.05,0x3a3d42,true);}
      for(let r=1;r<9;r++)beam("paint",round(q,1.71,bed+r*.195),round(q+1,1.71,bed+r*.195),.007,0x3a3e43);
      for(let r=0;r<5;r++)beam("paint",round(q+r/5,1.71,bed),round(q+r/5,1.71,bed+1.75),.007,0x3a3e43);
    }
    for(let r=0;r<3;r++)beam("timber",[-103.4,ground(-103.4,278.2)+.14+r*.2,278.2],[-103.9,ground(-103.9,282)+.14+r*.2,282],.2,[0xa58a68,0x957b5c,0xb0946f][r],true);
    // Lean-tos of old planks along the north-west wall and the wood heap under the cherry tree (161:0, PCRS).
    const nw=segment([-120.5,267.8],[-124.7,273.45],1),out=nw.normal[0]<0?1:-1;
    const lean=(u0,u1,d0,d1,high,low,kind,shade)=>{
      const at=(u,d)=>{const p=nw.at(u,0,out*d);return ground(p[0],p[2]);};
      sheet(kind,nw.at(u0-.15,low,out*(d1+.2)),nw.at(u1+.15,low,out*(d1+.2)),nw.at(u1+.15,high,out*d0),nw.at(u0-.15,high,out*d0),shade,"double");
      for(const u of [u0,(u0+u1)/2,u1])for(const d of [d0+.15,d1])fixtureBox(nw,"timber",u,(at(u,d)+low)/2,out*d,.13,low-at(u,d)+.1,.13,0x5f544a);
      for(let k=0;k<9;k++)for(let r=0;r<6;r++){
        const u=mix(u0+.15,u1-.15,k/8),y=at(u,d0+.5)+.1+r*.19;
        if(y<low-.2)beam("timber",nw.at(u,y,out*(d0+.2)),nw.at(u+.05*(r%3-1),y+.02,out*(d1-.25-(k*r%4)*.09)),.16-.02*(k%3),[0x8b7a66,0x9a8b78,0x75675a][(k+r)%3],k%2===0);
      }
    };
    lean(.7,2.9,.15,1.7,-14.35,-14.85,"timber",0x77736c);
    lean(4.3,6.9,.6,2.6,-14.9,-15.4,"zinc",0xa3a5a4);
    for(let k=0;k<26;k++){
      const a=k*2.4,r=.4+1.5*Math.sqrt((k*7%26)/26),px=-124.2+r*Math.cos(a)*1.3,pz=265.6+r*Math.sin(a)*.8,dir=.6+.5*Math.sin(k*3.7),len=.7+.5*((k*5)%7)/6;
      const h=(q)=>ground(px+q*Math.cos(dir),pz+q*Math.sin(dir))+.07+.16*(k%4)/3;
      beam("timber",[px-len*Math.cos(dir),h(-len),pz-len*Math.sin(dir)],[px+len*Math.cos(dir),h(len),pz+len*Math.sin(dir)],k%3?.07:.17,[0x8a8178,0x6d6157,0x9a8d7c][k%3],k%3===0);
    }
    for(let k=0;k<7;k++){
      const px=-124.6+k*.13,pz=264.6-k*.05;
      beam("timber",[px,ground(px,pz)+.02,pz],[-123.25+k*.03,ground(-123,263.3)+2.6+.12*(k%3),263.45],.1,0x57504a);
    }
    break;
  }
  case 3: {
    const { center, roofTop } = _site;
    const { batches } = _ctx;
    const { face, window, chimney, sheet, metalRail } = _h;
    const uphill=face(-.43,-.90),downhill=face(.42,.91),side=face(.91,-.42);
    const wood=0x8b5f46;
    window(uphill,.77,-17.42,.79,.91,wood);
    const u=uphill.len*.52,porchY=-18.56;
    fixtureBox(uphill,"plaster",u,porchY-.15,.92,2.35,.25,1.76,0xcec2ac);
    fixtureBox(uphill,"glass",u,porchY+1.13,.13,1.37,1.96,.052,0x546970);
    fittedBalcony(uphill,u,porchY,2.24,1.22,wood);
    for(const sign of [-1,1]){
      fixtureBox(uphill,"timber",u+sign*1.07,porchY+1.11,1.08,.13,2.25,.13,wood);
      const p=uphill.at(u+sign*1.19,porchY+2.11,1.51),q=uphill.at(u+sign*1.19,porchY+2.11,-.06);
      const a=uphill.at(u,porchY+2.63,1.51),b=uphill.at(u,porchY+2.63,-.06);
      sheet("zinc",p,q,b,a,0x839093,"double");
      beam("timber",p,a,.105,0x82684f);
      beam("timber",p,q,.092,0x82684f);
      const foot=uphill.at(u+sign*.99,porchY-1.10,.07);
      beam("timber",foot,uphill.at(u+sign*.99,porchY-.13,1.36),.119,0x79624d);
    }
    window(side,.68,-17.10,.81,.86,wood);
    openGlazing(side,side.len*.66,-20.01,.92,1.83,wood,true);
    window(side,.30,-19.85,1.12,1.03,wood);
    const deck=-21.08;
    // fabnS8 / SiJxNk (Oct. 2024): a paved terrace on a rendered base along the east wall, its plank
    // railing on the downhill (south) edge; the deck used to float over the slope at its south end.
    // Savoie PCRS: the terrace also covers a double garage and reaches the steps down from the road.
    const yard=[[-49.9,275.6],[-47.3,279.4],[-40.9,277.8],[-40.6,284.4],[-46.6,286.1],[-51,276.4]];
    polygonSurface(yard,batches.asphalt,color(0x9a9893),()=>deck);
    polygonSurface(yard,batches.plaster,color(0x8d8a84),()=>deck-.2,true);
    {
      const planks=[0x8a6143,0x7b563c,0x966c4b,0x84603f];
      for(let i=1;i<4;i++){
        const e=segment(yard[i],yard[i+1],signedArea(yard)>0?1:-1),front=i===3;
        const n=Math.ceil(e.len/.8);
        for(let k=0;k<n;k++){
          const a=e.len*k/n,b=e.len*(k+1)/n,foot=u=>{const [x,,z]=e.at(u,0,.3);return Math.min(ground(x,z),deck-.2)-.25;};
          facadePanel(e,"plaster",a,b,front?deck-.55:foot(a),front?deck-.55:foot(b),deck+.05,deck+.05,color(0xe4e1d9),.03);
        }
        // Plank railing on black posts.
        for(let k=0;k<=Math.ceil(e.len/1.6);k++)beam("iron",e.at(e.len*k/Math.ceil(e.len/1.6),deck,-.06),e.at(e.len*k/Math.ceil(e.len/1.6),deck+1.02,-.06),.045,0x2b2a28);
        for(const h of [.22,.86])beam("iron",e.at(0,deck+h,-.05),e.at(e.len,deck+h,-.05),.035,0x2b2a28);
        for(let u=.08,k=0;u<e.len-.05;u+=.135,k++)fixtureBox(e,"timber",u,deck+.56,-.01,.105,.84+.03*(k%3),.022,front?[0xcfcac0,0xbdb7ab,0xd9d5cc,0xc5bfb4][(k*7)%4]:planks[(k*7)%4]);
        if(!front)continue;
        // Two garage bays between white posts: the west door ajar, the east one open on the dark.
        const footY=u=>{const [x,,z]=e.at(u,0,.3);return ground(x,z)-.1;};
        for(let k=0;k<6;k++)facadePanel(e,"paint",e.len*k/6,e.len*(k+1)/6,footY(e.len*k/6),footY(e.len*(k+1)/6),deck-.5,deck-.5,color(0x15120f),-.02);
        for(const u of [.12,e.len*.5,e.len-.12])fixtureBox(e,"plaster",u,(footY(u)+deck-.5)/2,.05,.24,deck-.5-footY(u),.26,0xe6e3dc);
        const l=e.len*.56,r=e.len*.93,lo=Math.max(footY(l),footY(r))+.16;
        for(let k=0;k<11;k++){
          const w=(r-l)/11;
          fixtureBox(e,"timber",l+w*(k+.5),(lo+deck-.62)/2,.1+k*.028,w-.012,deck-.62-lo,.04,[0xc9835a,0xba764f,0xd18c62][k%3]);
        }
      }
    }
    // Striped fabric awning over the terrace window, rolled out on its two arms.
    const awning=side.len*.30;
    for(let k=0;k<8;k++){
      const a=awning-1.22+k*2.44/8,b=a+2.44/8;
      sheet("paint",side.at(a,-19.04,.04),side.at(b,-19.04,.04),side.at(b,-19.37,1.12),side.at(a,-19.37,1.12),k%2?0xe9e4d6:0x7a5a43,"double");
    }
    for(const direction of [-1,1]){
      const x=awning+direction*1.18;
      beam("iron",side.at(x,-19.70,.06),side.at(x,-19.35,1.12),.037,0x8f7c63);
    }
    for(const f of [.176,.514,.824]){
      window(downhill,f,-17.4,1.3,1.02,wood);
      const x=downhill.len*f;
      const a=downhill.at(x-.7,-16.86,.12),b=downhill.at(x+.7,-16.86,.12);
      const c=downhill.at(x+.7,-17.5,.52),d=downhill.at(x-.7,-17.5,.52);
      sheet("timber",a,b,c,d,0x9b7a58,"double");
    }
    window(downhill,.19,-19.9,1.2,1.15,wood);
    openGlazing(downhill,downhill.len*.64,-20.1,1.35,1.95,wood,true);
    const l=downhill.len*.31,r=downhill.len*.99,y=-21.17,depth=2.15;
    fixtureBox(downhill,"plaster",(l+r)/2,y-.11,depth/2,r-l,.23,depth,0xd7cbbb);
    metalRail(downhill,l,r,y,depth,0xe6e4de);
    for(const s of [0,1])metalRail(segment(downhill.at(s?r:l,0,0).filter((_,k)=>k!==1),downhill.at(s?r:l,0,depth).filter((_,k)=>k!==1),s?-1:1),0,depth,y,0,0xe6e4de);
    // Oct. 2024 (view from the yard): under the white railing, a brick-red band, piers of pale rubble, the
    // cellar door and the double garage door; the log store only covers the west half.
    const footAt=u=>{const [x,,z]=downhill.at(u,0,.3);return Math.min(ground(x,z),y-2.6);};
    {
      const w=downhill.len,panel=(m,a,b,lo,hi,c,s)=>facadePanel(downhill,m,w*a,w*b,lo??footAt(w*a)-.15,lo??footAt(w*b)-.15,hi,hi,color(c),s);
      panel("plaster",.44,.97,y-.62,y-.22,0xb98a6d,.045);
      for(const [a,b] of [[.44,.53],[.62,.68],[.94,.97]])panel("stone",a,b,null,y-.62,0xd9d3c4,.05);
      for(const [a,b,c] of [[.53,.62,0x9a7353],[.68,.94,0xa57c58]]){
        panel("timber",a,b,null,y-.62,c,.035);
        const n=a<.6?1:4;
        for(let k=0;k<=n;k++)fixtureBox(downhill,"timber",w*mix(a,b,k/n),(footAt(w*a)+y-.62)/2,.05,.07,y-.62-footAt(w*a),.05,0x68462f);
      }
      fixtureBox(downhill,"glass",w*.575,y-1.45,.05,.42,.75,.03,0x343e48);
    }
    // Log store (Sh1AwQ, rkezi0, PCRS): 5 x 5 m, rusted sheet against the house, grey sheet in front, two
    // solar panels, and a front of fresh vertical boards standing on the low wall.
    {
      const w0=-.1,w1=5.35,out=4.95,floor=-24.95;
      const roofY=d=>mix(-21.95,-23.18,d/out),p=(u,y,d)=>downhill.at(u,y,d);
      const strip=(m,c,d0,d1,lift=0)=>sheet(m,p(w0-.2,roofY(d1)+lift,d1),p(w1+.2,roofY(d1)+lift,d1),p(w1+.2,roofY(d0)+lift,d0),p(w0-.2,roofY(d0)+lift,d0),c,"double");
      strip("rustedZinc",0xa8674a,.05,2.75,.03);
      strip("zinc",0x9ba09b,2.6,out+.3);
      const N=10;
      for(let k=0;k<N;k++){
        const w=(w1-w0)/N;
        fixtureBox(downhill,"timber",w0+w*(k+.5),(floor+roofY(out))/2-.03,out-.05,w-.055,roofY(out)-floor-.1,.05,[0xfff0d0,0xf6e2bb,0xffeccb][k%3]);
      for(let k=0;k<=N;k++)fixtureBox(downhill,"timber",mix(w0,w1,k/N),(floor+roofY(out))/2-.03,out-.085,.1,roofY(out)-floor-.1,.03,0x9a7a52);
      }
      for(const u of [w0,w1])for(const d of [.15,out*.5,out-.12])fixtureBox(downhill,"timber",u,(floor+roofY(d))/2,d,.14,roofY(d)-floor-.05,.14,0xb08f66);
      for(const u of [w0,w1])beam("timber",p(u,roofY(.1)-.08,.1),p(u,roofY(out)-.08,out),.12,0x9c7c58);
      const orient=signedArea(_site.ring)>0?1:-1,xz=q=>[q[0],q[2]];
      const sides=[segment(xz(p(w1-.05,0,out-.1)),xz(p(w1-.05,0,.1)),orient),segment(xz(p(w0+.05,0,.1)),xz(p(w0+.05,0,out-.1)),orient)];
      sides.forEach((e,k)=>logWall(e,.1,e.len-.1,()=>floor+.1,u=>roofY(k?u+.1:out-.1-u)-.2,.02,310+k));
      const flat=(u,d,lift)=>p(u,roofY(d)+lift,d);
      for(const u of [2.5,3.95]){
        sheet("glass",flat(u,2.45,.28),flat(u+1.36,2.45,.28),flat(u+1.36,.55,.62),flat(u,.55,.62),0x2b3d59,"double");
        for(const [a,b] of [[[u,2.45,.29],[u+1.36,2.45,.29]],[[u,.55,.63],[u+1.36,.55,.63]],[[u,2.45,.29],[u,.55,.63]],[[u+1.36,2.45,.29],[u+1.36,.55,.63]]])beam("zinc",flat(...a),flat(...b),.05,0xb9bec0);
        for(const s of [.15,1.2])beam("iron",flat(u+s,.6,0),flat(u+s,.6,.6),.035,0x8c8f90);
      }
      // Pale green trailer parked beside the logs.
      const g=(u,d)=>{const [x,,z]=p(u,0,d);return ground(x,z);},ty=g(6.3,3.6);
      fixtureBox(downhill,"paint",6.35,ty+.5,3.6,1.1,.05,1.9,0x5f8f8c);
      for(const s of [-.53,.53])fixtureBox(downhill,"paint",6.35+s,ty+.68,3.6,.035,.34,1.9,0x6fa19d);
      for(const s of [-.93,.93])fixtureBox(downhill,"paint",6.35,ty+.68,3.6+s,1.1,.34,.035,0x6fa19d);
      for(const s of [-.62,.62]){const [x,y,z]=p(6.35+s,ty+.24,3.5);ball("iron",x,y,z,.09,.24,.24,.44,0x262523);}
    }
    chimney(center[0]+.7,center[1]+1.47,roofTop-.43,0x938775);
    break;
  }
  case 26: {
    const { face, window, door, chimney } = _h;
    const upper=face(.78,-.62),side=face(-.59,-.81);
    const y=-11.57, wood=0x786458;
    door(upper,.64,y,2.08,2.25,0x6f6252);
    // JEnTYS / m0DXS1 (2024): concrete-block road gable up to the roof; the right bay is closed by
    // grey corrugated sheet held by three weathered rails.
    fixtureBox(upper,"zinc",upper.len*.30,y+1.18,.08,2.10,2.32,.095,0xa3a7a5);
    for(let k=1;k<21;k++)fixtureBox(upper,"zinc",upper.len*.30-1.05+k*.10,y+1.18,.13,.022,2.3,.014,0x7d8280);
    for(const f of [.13,.46])fixtureBox(upper,"timber",upper.len*f,y+1.15,.16,.13,2.40,.10,0x837765);
    for(const dy of [.07,1.19,2.29])fixtureBox(upper,"timber",upper.len*.30,y+dy,.17,2.23,.145,.105,0x837765);
    const edge=segment([-159.83,203.33],[-154.85,202.44],-1);
    const crest=(u)=>{const [x,,z]=edge.at(u,0,-.22);return ground(x,z)+.065;};
    const toe=(u)=>{const [x,,z]=edge.at(u,0,.37);return Math.min(ground(x,z)-.15,crest(u)-.37);};
    for(let i=0;i<10;i++){
      const a=edge.len*i/10,b=edge.len*(i+1)/10;
      facadePanel(edge,"stone",a,b,toe(a),toe(b),crest(a),crest(b),color(0x8a8474),.07);
      beam("stone",edge.at(a,crest(a),-.02),edge.at(b,crest(b),-.02),.12,0x969085);
    }
    for(const u of [.12,1.80,3.48,4.83]){
      const h=crest(u);
      beam("timber",edge.at(u,h-.05,-.11),edge.at(u,h+.79,-.11),.11,0x675745);
    }
    for(const h of [.34,.71])beam("timber",edge.at(.08,crest(.08)+h,-.11),edge.at(4.86,crest(4.86)+h,-.11),.082,0x76634f);
    for(const f of [.13,.34,.58,.82]){
      const u=upper.len*f;
      beam("timber",upper.at(u,-7.24,-.05),upper.at(u,-7.29,.40),.106,0x685848);
    }
    const southeast=face(.59,.81);
    window(southeast,.55,-10.04,.87,1.18,0xb2a68f);
    fixtureBox(southeast,"timber",southeast.len*.27,-10.14,.08,.84,1.16,.11,0x8a5847);
    door(southeast,.58,-16.78,.91,1.85,wood);
    window(southeast,.29,-15.60,.53,.77,wood);
    for(const e of [southeast,side])facadePanel(e,"block",0,e.len,-13.36,-13.36,-13.08,-13.08,color(0xe4e0d0),.025);
    chimney(-166.63,201.08,-7.85,0xada493);
    break;
  }
  case 27: {
    const { batches } = _ctx;
    const { face, window, door } = _h;
    const east=face(.96,-.27),north=face(.17,-.98),south=face(.03,1);
    const garage=-28.83,w=east.len;
    fixtureBox(east,"block",w*.62,garage+1.25,.045,3.40,2.63,.095,0xaaa69a);
    door(east,.62,garage,3.05,2.24,0x6c6559,.14);
    for(const f of [-.48,0,.48])fixtureBox(east,"timber",w*.62+f*3.05,garage+1.14,.24,.073,2.31,.088,0x7e776a);
    for(let i=1;i<14;i++)fixtureBox(east,"timber",w*.62-1.52+i*.218,garage+1.12,.215,.018,2.20,.02,0x575148);
    window(east,.22,-24.58,.56,.65,0x876e54);
    door(north,.74,-26.05,3.55,3.37,0x996952,.12);
    fixtureBox(north,"block",north.len*.74,-22.68,.095,3.74,.19,.17,0xb7ae9e);
    for(const f of [-.49,.49])fixtureBox(north,"block",north.len*.74+3.71*f,-24.37,.13,.17,3.37,.18,0xa9a498);
    face(-1,-.07);const floor=-26.14;
    const deck=[[-108.64,325.15],[-105.05,325.72],[-105.31,330.51],[-108.99,329.76]];
    polygonSurface(deck,batches.block,color(0xb1aa9b),()=>floor);
    for(let i=0;i<deck.length;i++){
      const a=deck[i],b=deck[(i+1)%deck.length],e=segment(a,b,1);
      facadePanel(e,"stone",0,e.len,Math.min(floor-.17,ground(...a)-.25),
        Math.min(floor-.17,ground(...b)-.25),floor,floor,color(0xa89d8b));
    }
    for(const [x,z,top] of [[-108.41,325.49,-24.56],[-105.15,325.98,-23.67]]){
      box("timber",x,(floor+top)/2,z,.15,top-floor,.17,.12,0x796957);
    }
    beam("timber",[-108.46,-24.59,325.47],[-105.08,-23.71,326.00],.16,0x7c6a56);
    // 2024 Street View WOFY45/HPncx6/OsHs3A: the road elevation is a block storey with two
    // two-light windows under a red-brown board storey with two small windows, the west one barred.
    const sw=south.len,frame=0x7d5a40;
    for(const [u,ww,hh] of [[sw*.72,.84,1.02],[sw*.33,.78,.98]]){
      window(south,u/sw,-27.62,ww,hh,frame);
      fixtureBox(south,"timber",u,-27.62,.15,.045,hh,.05,frame);
    }
    for(const [u,y] of [[sw*.76,-25.18],[sw*.40,-25.12]])window(south,u/sw,y,.66,.78,0x6e4a35);
    for(let i=0;i<5;i++)fixtureBox(south,"iron",sw*.76-.24+i*.12,-25.18,.17,.022,.76,.022,0x3f403d);
    fixtureBox(south,"block",sw*.5,-26.47,.06,sw,.07,.14,0xa29d91);
    beam("zinc",south.at(0,-22.98,.18),south.at(sw+.08,-23.37,.18),.07,0xa9b1ae);
    beam("zinc",south.at(sw-.12,-23.37,.18),south.at(sw-.12,-23.37,.10),.05,0xa9b1ae);
    const [px,,pz]=south.at(sw-.12,0,.10);
    beam("zinc",south.at(sw-.12,-23.37,.10),[px,ground(px,pz)+.05,pz],.05,0xa9b1ae,true);
    break;
  }
  case 37: {
    const { ring } = _site;
    const { batches } = _ctx;
    const { face, door } = _h;
    const floor=model.floor;
    polygonSurface(ring.map(([x,z])=>[x,z]),batches.timber,color(0x655244),()=>floor-.02);
    polygonSurface(ring.map(([x,z])=>[x,z]),batches.timber,color(0x554437),()=>floor-.08,true);
    // 2024 Street View QzTm5t, rkezi0 and yOwysK: the road gable has its open garage bay on the
    // right-hand half under a framed upper triangle (tie beam, king post, struts) carrying a
    // basketball board; the lane side has a plank door and a downpipe at the road corner.
    const e=face(-.83,-.56),gl=e.len,open=gl*.66;
    fixtureBox(e,"paint",open,floor+1.04,.052,2.32,2.08,.06,0x2f2a25);
    for(const f of [-.5,.5])fixtureBox(e,"timber",open+f*2.32,floor+1.05,.117,.13,2.10,.15,0x8e6a49);
    beam("timber",e.at(-.12,floor+2.14,.10),e.at(gl+.12,floor+2.14,.10),.09,0x86603f);
    const tie=-24.18,apex=-22.78;
    beam("timber",e.at(-.25,tie,.12),e.at(gl+.25,tie,.12),.10,0x83603f);
    beam("timber",e.at(gl/2,tie,.13),e.at(gl/2,apex-.12,.13),.08,0x83603f);
    for(const s of [-1,1])beam("timber",e.at(gl/2,tie+.05,.13),e.at(gl/2+s*1.55,tie+(apex-tie)*.46,.13),.07,0x83603f);
    fixtureBox(e,"paint",gl*.58,tie+.55,.17,.72,.50,.03,0xe9ebe7);
    fixtureBox(e,"iron",gl*.58,tie+.42,.42,.40,.02,.40,0xd0612a);
    for(const u of [.14,gl-.14]){
      const [px,,pz]=e.at(u,0,.11);
      beam("zinc",e.at(u,tie-.02,.11),[px,ground(px,pz)+.05,pz],.045,0xa7aeab,true);
    }
    const lane=face(.60,-.80);
    door(lane,.30,floor+.02,.86,1.92,0x7c5536);
    const side=face(-.58,.81);
    for(const f of [.16,.53,.86]){
      const [x,,z]=side.at(side.len*f,0,-.26),y=ground(x,z)-.21;
      beam("timber",[x,y,z],[x,floor+.13,z],.26,0x675340);
      const u=side.len*f+(f>.7?-.75:.75);
      beam("timber",[x,floor-.95,z],side.at(u,floor-.12,-.26),.14,0x705945);
    }
    const other=face(.82,.58);
    for(const f of [.29,.74]){
      const [x,,z]=other.at(other.len*f,0,-.23),y=ground(x,z)-.18;
      beam("timber",[x,y,z],[x,floor+.10,z],.24,0x675340);
    }
    const alley=face(.60,-.80);
    fixtureBox(alley,"timber",alley.len*.48,floor-.14,-.08,alley.len*.91,.28,.33,0x7e634f);
    break;
  }
  case 40: {
    const { face, window, door } = _h;
    // Street View Wg7TZo / DcE6HI / iWeUCX (Oct. 2024). The face named `south` is the east front.
    const west=face(-1,0),south=face(.99,-.13);
    const wood=0x9c795b;
    for(const y of [-14.31,-11.61])for(const f of [.29,.72])window(west,f,y,.59,1.08,wood,true);
    // North wall on the lane: one low, wide shuttered window a third of the way from the east
    // corner, a round no-parking disc on its east shutter and a white house plaque above.
    const north=segment([-98.1,274.9],[-91.4,274.3],1);
    windowFrame(north,4.2,-13.68,1.05,.57,color(wood),true);
    sign(north,5.03,-13.66,.175,.30,.30,(ctx,W,H)=>{
      ctx.fillStyle="#8a6a4c";ctx.fillRect(0,0,W,H);
      const r=H*.46;ctx.fillStyle="#c8232c";ctx.beginPath();ctx.arc(W/2,H/2,r,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#1f4ea3";ctx.beginPath();ctx.arc(W/2,H/2,r*.78,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle="#c8232c";ctx.lineWidth=r*.24;ctx.beginPath();
      ctx.moveTo(W/2-r*.55,H/2-r*.55);ctx.lineTo(W/2+r*.55,H/2+r*.55);ctx.stroke();
    });
    fixtureBox(north,"paint",6.05,-12.25,.03,.52,.34,.02,0xf1efe8);
    // East front: a low terrace with a board railing across the front at the entrance door, a
    // single balcony at the second floor with a plank door, a ladder from it to a loft hatch under
    // the eaves, and two raking struts under the deep east overhang.
    const ash=0x6f5440,w=south.len,g=-17.0;
    fittedBalcony(south,w*.5,-16.47,w*.96,1.55,ash);
    for(const q of [-.48,.48])fixtureBox(south,"timber",w*(.5+q),(g+.1-16.55)/2,1.5,.11,-16.55-g+.1,.11,ash);
    door(south,.30,-16.47,.92,2.02,0xcfc9ba);
    fixtureBox(south,"glass",w*.30,-15.0,.135,.46,.52,.03,0x4c5458);
    window(south,.70,-15.25,.42,.52,wood);
    window(south,.09,-12.45,.40,.95,wood,true);
    fittedBalcony(south,w*.52,-13.05,2.3,1.0,ash);
    door(south,.52,-13.05,.82,1.92,0xd8d3c6);
    fixtureBox(south,"glass",w*.52,-11.75,.135,.46,.48,.03,0x4c5458);
    for(const s of [-.21,.21]){
      const foot=south.at(w*.64+s,-12.08,.42),top=south.at(w*.67+s,-9.62,.09);
      beam("timber",foot,top,.055,0x9a8466);
    }
    for(let k=1;k<9;k++){
      const t=k/9;
      beam("timber",south.at(w*.64-.21+w*.03*t,mix(-12.08,-9.62,t),mix(.42,.09,t)),south.at(w*.64+.21+w*.03*t,mix(-12.08,-9.62,t),mix(.42,.09,t)),.035,0x9a8466);
    }
    fixtureBox(south,"paint",w*.67,-9.75,.025,.72,.62,.03,0x2f2a25);
    for(const u of [.18,w-.18]){
      // Under the rebuilt roof (roofs/40.json): the north hip brings the eave down to about -9.7 m, so
      // the struts stop 0.2 m under it and reach 0.9 m out under the east overhang.
      beam("timber",south.at(u,-11.2,.04),south.at(u,-9.95,.9),.13,0x5f4836);
    }
    const x=-93.46,z=279.39,foot=-7.48,cap=-5.36;
    box("block",x,(cap+foot)/2,z,.68,cap-foot,.61,.12,0xb1aa99);
    box("zinc",x,cap+.03,z,.81,.12,.72,.12,0x827d72);
    break;
  }
  }
  return true;
}
