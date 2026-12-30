// Diamond mesh of crimped wire, on rails and posts of its own (landmarks/belvedere.js). The wires are drawn by the shader on
// a plain ribbon: 3 mm of wire is under a pixel from two metres on, where real cylinders flicker. Each pixel gets the exact
// share that the wires cover, so that the same mesh holds from one metre to the other side of the valley.
import * as T from "three";
import { physical } from "../materials/materials.js";
import { getBuildingContext } from "./context.js";

/** Metres, width and height of a diamond. */
const CELL = [0.062, 0.086];

/** `plain`: sheet of expanded metal in a frame, flat and cut level with it, without loops nor lacing. */
const material = (CELL, plain) =>
  physical(
    { color: 0x8c8f8c, roughness: 0.5, metalness: 0.35, transparent: true, depthWrite: false, side: T.DoubleSide, vertexColors: true },
    {
      key: `wire mesh ${CELL} ${plain}`,
      vertex: "attribute float top;varying vec3 vMesh;\n",
      transform: "vMesh=vec3(uv,top);",
      declarations: `varying vec3 vMesh;
const float WIRE=.00165,PI2=6.2831853;
// Share of a stretch of width w around x covered by bars of half width r, one per unit.
float wBars(float x,float w,float r){
  vec2 y=vec2(x-.5*w,x+.5*w)+.5,n=floor(y),s=n*2.*r+clamp(y-n-.5,-r,r);
  return clamp((s.y-s.x)/w,0.,1.);
}`,
      fragment: `{
  vec2 p=vMesh.xy;
  // The crimps stand out of the plane: seen from the side, each wire zigzags.
  vec3 wDx=dFdx(vWorld),wDy=dFdy(vWorld),wN=normalize(cross(wDx,wDy)),wEye=normalize(vWorld-cameraPosition);
  vec2 wUx=dFdx(p),wUy=dFdy(p);
  float wDet=wUx.x*wUy.y-wUx.y*wUy.x,wFace=max(abs(dot(wN,wEye)),.12);
  vec3 wAlong=normalize(wUy.y*wDx-wUx.y*wDy)*sign(wDet);
  vec2 wLean=vec2(dot(wEye,wAlong),wEye.y)/wFace;
  vec2 q=vec2(p.x/${CELL[0]}+p.y/${CELL[1]},p.x/${CELL[0]}-p.y/${CELL[1]});
  vec2 wide=max(vec2(length(vec2(dFdx(q.x),dFdy(q.x))),length(vec2(dFdx(q.y),dFdy(q.y)))),1e-4);
  float over=${plain ? "0." : ".0042"},unit=length(vec2(1./${CELL[0]},1./${CELL[1]}));
  vec2 wave=over*vec2(cos(PI2*.5*q.y),-cos(PI2*.5*q.x));
  q+=vec2((wLean.x/${CELL[0]}+wLean.y/${CELL[1]})*wave.x,(wLean.x/${CELL[0]}-wLean.y/${CELL[1]})*wave.y);
  float thick=WIRE*unit*min(1./wFace,4.);
  vec2 cover=vec2(wBars(q.x,wide.x,thick),wBars(q.y,wide.y,thick));
  float across=max(length(vec2(dFdx(p.x),dFdy(p.x))),length(vec2(dFdx(p.y),dFdy(p.y)))),rise=p.y-vMesh.z;
  float cut=clamp(.5-rise/across,0.,1.);
  // Above the rail, each pair of wires is bent into a loop; two lacing wires run just under it.
  vec2 loop=vec2(abs(fract(p.x/${CELL[0]}+.25)-.5)*${CELL[0]},rise);
  float ring=abs(length(loop/vec2(${CELL[0]}*.27,.034))-1.)*${CELL[0]}*.27;
  float loops=${plain ? "0." : "1."}*(1.-cut)*clamp((WIRE+.5*across-ring)/across,0.,1.)*min(1.,2.*WIRE/across);
  float lacing=0.;
  for(int i=0;i<${plain ? 0 : 2};i++){float d=abs(rise+.055+.017*float(i)+.003*sin(p.x*9.+float(i)*2.));lacing=max(lacing,clamp((WIRE*.8+.5*across-d)/across,0.,1.)*min(1.,1.6*WIRE/across));}
  float alpha=max(1.-(1.-cover.x*cut)*(1.-cover.y*cut),max(loops,lacing));
  float rust=smoothstep(.55,.9,fract(sin(dot(floor(p*vec2(9.,5.)),vec2(12.9898,78.233)))*43758.5453))*.5;
  diffuseColor.rgb*=mix(vec3(1.),vec3(.95,.62,.42),rust);
  diffuseColor.a=alpha;
  if(alpha<.004)discard;
}`,
    }
  );

/** Ribbon of mesh along `line`, points [x, foot, top, z] close enough for its curve; `top`: where the wires turn over the rail. */
export function wireMesh(line, shade = 0xffffff, { cell = CELL, plain = false } = {}) {
  const { architecture } = getBuildingContext(), position = [], uv = [], top = [], color = [], index = [], tone = new T.Color(shade);
  let run = 0;
  line.forEach(([x, low, high, z], i) => {
    if (i) run += Math.hypot(x - line[i - 1][0], z - line[i - 1][3]);
    for (const y of [low, high + 0.045]) {
      position.push(x, y, z);
      uv.push(run, y - low);
      top.push(high - low);
      color.push(tone.r, tone.g, tone.b);
    }
    if (i) index.push(2 * i - 2, 2 * i, 2 * i + 1, 2 * i - 2, 2 * i + 1, 2 * i - 1);
  });
  const g = new T.BufferGeometry();
  for (const [name, values, size] of [["position", position, 3], ["uv", uv, 2], ["top", top, 1], ["color", color, 3]]) g.setAttribute(name, new T.Float32BufferAttribute(values, size));
  g.setIndex(index);
  g.computeVertexNormals();
  const mesh = new T.Mesh(g, material(cell, plain));
  mesh.name = "wire mesh";
  mesh.receiveShadow = true;
  architecture.add(mesh);
}
