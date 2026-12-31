import { foliageDither } from "../foliage/dither.js";
import * as T from "three";
import { mix, smooth, seedRandom } from "../core/utils.js";
import { WEAR } from "./wear.js";
import { quality } from "../core/quality.js";
import { loadHedgeLeaves } from "../foliage/foliageCards.js";
import { groundLayersUniform, loadDecodedTexture } from "../core/textureArray.js";
import { patchShaderSource } from "../core/threeCompat.js";
import { sunDirection } from "../world/grids.js";
import { PAINTED } from "../world/salette.js";
import glslNoise from "../shaders/noise.glsl?raw";
import skyHorizonGLSL from "../shaders/skyHorizon.glsl?raw";
import hazeGLSL from "../shaders/haze.glsl?raw";
import { paneDrawGLSL, viewGLSL, viewTransform, viewUniforms, viewVertex } from "../world/paneViews.js";
import { bounceGLSL, bounceUniforms } from "../world/bounceBake.js";
import groundTonesGLSL from "../shaders/groundTones.glsl?raw";
import asphaltGLSL from "../shaders/asphalt.glsl?raw";

// Light in the shade, on the desktop profiles at the level measured on Street View: about a seventh of the sunlit
// ground. Upright faces keep less of it (surfaceBounce).
const shadeBalance = quality.groundLayers ? "vec3(1.80,1.54,1.18)" : "vec3(1.24,1.02,.74)";

// The sky seen past the eaves and the houses around: diffuse light by its share, reflections a little more.
const skyShare = `#ifdef USE_COLOR_ALPHA
reflectedLight.indirectDiffuse*=vColor.a;reflectedLight.indirectSpecular*=vColor.a*vColor.a;
#endif
`;

// A vertex costs what it hands over to the pixels, far more than what it computes (docs/maintenance.md). The place in the
// world is found again from the place in the view, and the three maps of a surface share one set of coordinates.
const VIEW = "varying vec3 vViewPosition;";
const leanHaze = hazeGLSL.replace("varying vec3 vWorld;", VIEW + "\n#define vWorld (cameraPosition-vViewPosition*mat3(viewMatrix))");
const sharedUv = /varying vec2 (vNormalMapUv|vRoughnessMapUv);/g;
function leanVaryings(shader, material) {
  const lambertian = "#include <lights_lambert_pars_fragment>";
  shader.fragmentShader = shader.fragmentShader
    .replace(VIEW, "")
    .replace(lambertian, () => T.ShaderChunk.lights_lambert_pars_fragment.replace(VIEW, ""));
  if (!material.map || (material.normalMap?.channel ?? 0) || (material.roughnessMap?.channel ?? 0)) return;
  shader.vertexShader = shader.vertexShader.replace("#include <uv_pars_vertex>", () => T.ShaderChunk.uv_pars_vertex.replace(sharedUv, "vec2 $1;"));
  shader.fragmentShader =
    "#define vNormalMapUv vMapUv\n#define vRoughnessMapUv vMapUv\n" +
    shader.fragmentShader.replace("#include <uv_pars_fragment>", () => T.ShaderChunk.uv_pars_fragment.replace(sharedUv, ""));
}
function alpineMaterial(MaterialCtor, options, customization = {}, defaultKey = "alpine-fog") {
  const mat = new MaterialCtor(options);
  const {
    vertex = "",
    transform = "",
    declarations = "",
    normalMaps = "",
    fragment = "",
    colorFragment = "",
    alphaTestChunk = "",
    lightsEnd = "",
    sways = false,
    uniforms = {},
    defines = null,
    key = "",
  } = customization;
  if (defines) mat.defines = { ...mat.defines, ...defines };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uSun: { value: sunDirection } }, uniforms);
    leanVaryings(shader, mat);
    shader.vertexShader = "vec3 vWorld;\n" + vertex + shader.vertexShader;
    shader.vertexShader = patchShaderSource(
      shader.vertexShader,
      "#include <begin_vertex>",
      [
        "#include <begin_vertex>",
        transform,
        "vec4 world = vec4(transformed,1.);",
        "#ifdef USE_INSTANCING",
        "world=instanceMatrix*world;",
        "#endif",
        "vWorld=(modelMatrix*world).xyz;",
      ].join("\n"),
      "alpineMaterial:begin_vertex"
    );
    shader.fragmentShader = skyHorizonGLSL + "\n" + leanHaze + "\n" + declarations + "\n" + shader.fragmentShader;
    if (normalMaps) {
      shader.fragmentShader = patchShaderSource(
        shader.fragmentShader,
        "#include <normal_fragment_maps>",
        "#include <normal_fragment_maps>\n" + normalMaps,
        "alpineMaterial:normal_fragment_maps"
      );
    }
    if (fragment) {
      shader.fragmentShader = patchShaderSource(
        shader.fragmentShader,
        "#include <map_fragment>",
        "#include <map_fragment>\n" + fragment,
        "alpineMaterial:map_fragment"
      );
    }
    // Buildings with a traced sky (buildings/shadeStore.js) keep its share beside their colour: no transparency.
    shader.fragmentShader = patchShaderSource(
      shader.fragmentShader,
      "#include <color_fragment>",
      "#ifdef USE_COLOR_ALPHA\ndiffuseColor.rgb*=vColor.rgb;\n#else\n#include <color_fragment>\n#endif\n" + colorFragment,
      "alpineMaterial:color_fragment"
    );
    if (alphaTestChunk) {
      shader.fragmentShader = patchShaderSource(
        shader.fragmentShader,
        "#include <alphatest_fragment>",
        alphaTestChunk,
        "alpineMaterial:alphatest_fragment"
      );
    }
    // The sky's blue is balanced by the light of the sunlit slopes all around: on the photos, shade is
    // a cool grey, not blue.
    shader.fragmentShader = patchShaderSource(
      shader.fragmentShader,
      "#include <lights_fragment_end>",
      `#include <lights_fragment_end>\nreflectedLight.indirectDiffuse*=${shadeBalance};\n${skyShare}` + lightsEnd,
      "alpineMaterial:lights_fragment_end"
    );
    shader.fragmentShader = patchShaderSource(
      shader.fragmentShader,
      "#include <opaque_fragment>",
      // Moved by the wind: a hole in the alpha channel keeps the temporal anti-aliasing from trusting its history.
      "outgoingLight=atmosphere(outgoingLight);\n#include <opaque_fragment>" + (sways ? "\ngl_FragColor.a=0.;" : ""),
      "alpineMaterial:opaque_fragment"
    );
  };
  mat.customProgramCacheKey = () => key || defaultKey;
  return mat;
}

export function physical(options, customization = {}) {
  return alpineMaterial(T.MeshStandardMaterial, options, customization, "alpine-fog");
}

export function lambert(options, customization = {}) {
  return alpineMaterial(T.MeshLambertMaterial, options, customization, "alpine-fog-lambert");
}

const ALBEDO_TYPES = [
  "plaster",
  "stone",
  "block",
  "timber",
  "freshTimber",
  "zinc",
  "slate",
  "asphalt",
  "dirt",
  "sandstone",
];

async function loadMaterialTextures(type, anisotropy, renderer = null) {
  const [albedo, normal, roughness] = await Promise.all([
    loadDecodedTexture(`assets/textures/${type}_albedo.webp`),
    loadDecodedTexture(`assets/textures/${type}_normal.webp`),
    loadDecodedTexture(`assets/textures/${type}_roughness.webp`),
  ]);
  albedo.wrapS = albedo.wrapT = T.RepeatWrapping;
  albedo.colorSpace = T.SRGBColorSpace;
  albedo.anisotropy = anisotropy(8);

  normal.wrapS = normal.wrapT = T.RepeatWrapping;
  normal.colorSpace = T.NoColorSpace;
  normal.anisotropy = anisotropy(8);

  roughness.wrapS = roughness.wrapT = T.RepeatWrapping;
  roughness.colorSpace = T.NoColorSpace;
  roughness.anisotropy = anisotropy(4);

  for (const tex of [albedo, normal, roughness]) {
    if (quality.releaseCpuCopies) {
      tex.onUpdate = () => {
        tex.image = null;
      };
    }
    renderer?.initTexture(tex);
  }
  return [type, { albedo, normal, roughness }];
}

// Light profiles draw no curtain: a pane whose tint asks for its net (NET_PANE, world/paneViews.js) is pale cloth in plain folds.
const plainNets = "\n#ifdef USE_COLOR\nif(vColor.b>vColor.r*3.2&&vColor.b>vColor.g*2.9)diffuseColor.rgb=vec3(.245,.24,.222)*(.86+.14*sin((vWorld.x-vWorld.z)*52.+sin(vWorld.y*3.)));\n#endif";
const glassFragment = [
  "float glassLuma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));",
  "diffuseColor.rgb *= mix(vec3(0.18, 0.22, 0.27), vec3(0.85), smoothstep(0.45, 0.90, glassLuma));",
].join("\n");

// What the panes mirror (desktops with `groundLayers`): the street in front of them (world/paneViews.js), then the sky,
// its clouds and the mountains, sharp.
export const mirrorUniform = { value: null };
const mirrorLightsEnd = [
  // No pane is quite flat, but the bend is a slow one: straight lines stay lines in it.
  "vec3 gWave=sin(vWorld.yzx*vec3(1.1,.9,1.)+vWorld.zxy*1.4)*.0016;",
  "vec3 gReflectW=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix)+gWave;",
  "float gFresnel=.12+.88*pow(1.-saturate(dot(geometryNormal,geometryViewDir)),5.);",
  "vec3 gSky=min(textureCube(uMirror,gReflectW).rgb,vec3(4.));",
  "if(vView.w<-.5){vec4 gSeen=viewSeen(gReflectW,inverseTransformDirection(geometryNormal,viewMatrix));gSky=mix(gSeen.rgb,gSky,smoothstep(.95,.985,gSeen.a));}",
  "reflectedLight.indirectSpecular=mix(gSky,vec3(dot(gSky,vec3(.33))),.30)*gFresnel*1.25;",
  "reflectedLight.indirectDiffuse*=.80;reflectedLight.directDiffuse*=gSunlit;",
].join("\n");
// Behind the pane: a dark room and, in most windows, net curtains. The boxes that make the windows carry
// texture coordinates from 0 to 1, so the centre of the window, hence its draw, is known everywhere on it.
// What one sees through the pane: walls, floor and ceiling of a room lit by this window alone, a door in the back wall.
const roomBox = `float gSill=gH>1.7?.06:.92,gDeep=2.6+1.4*gQ,gHigh=max(2.45,gSill+gH+.15);
    float gWide=max(gW+.9,2.6+1.8*gR),gLeft=(gWide-gW)*fract(gR*91.7);
    vec3 gO=vec3(gV.x*gW+gLeft,gV.y*gH+gSill,0.),gT=(vec3(gD.x>0.?gWide:0.,gD.y>0.?gHigh:0.,gDeep)-gO)/(abs(gD)*vec3(sign(gD.xy),1.)+1e-5);
    float gHit=min(gT.x,min(gT.y,gT.z));
    vec3 gAt=gO+gD*gHit,gRoom=mix(vec3(.62,.57,.48),vec3(.58,.60,.60),step(.5,fract(gR*13.1)));
    if(gHit==gT.y)gRoom=gD.y>0.?vec3(.68,.66,.62):vec3(.30,.19,.11)*(.8+.2*step(.5,fract(gAt.x*3.6)));
    else if(gHit==gT.z){
      vec2 gM=gAt.xy-vec2(gWide*mix(.25,.75,gQ),0.);
      if(abs(gM.x)<.42&&gM.y<2.04)gRoom=vec3(.27,.17,.10);
    }
    // Light of the window: falls with the depth, the wall round the window itself stays dark.
    gRoom*=.05+.34*exp(-gAt.z*.55)*smoothstep(-.35,.7,gAt.z);`;
const roomFlat = "vec3 gRoom=mix(vec3(.022,.020,.018),vec3(.060,.052,.044),smoothstep(.9,.1,gU.y)*gQ);";
const roomDepth = quality.groundLayers ? roomBox : roomFlat;
// Net curtains as they hang in the village (Villard bay, July 2025; its small window, 2015): a sheer cloth gathered on a rod, each
// pleat of its own depth, more opaque where it folds, with a scalloped lace hem over the sill. Closed, tied back on both sides, drawn
// aside, half height on a rod across the window, or slid to one side; about a third of the windows have none.
// `gM`: place on the cloth in metres. The pleats follow the cloth, not the window: they gather where a tie holds them.
const curtain = `
    vec2 gM=gU*vec2(gW,gH);
    vec4 gCloth=vec4(0.);
    if(gR>.30){
      bool gAll=gR<.47,gTied=gR>=.47&&gR<.68&&gW>.6,gHalf=gR>=.84&&gR<.93&&gH<1.7,gOne=gR>=.93&&gPart<.5;
      float gX=gPart>1.5?gW-gM.x:gPart>.5?gM.x:gOne?(gQ<.5?gM.x:gW-gM.x):min(gM.x,gW-gM.x),gSpan=gOne||gPart>.5?gW:gW*.5,gY=gM.y/gH;
      float gReach=gAll||gHalf?gSpan*1.004:gSpan*(gOne?.42+.25*gQ:.34+.30*gQ);
      if(gPart>2.5&&!gAll&&!gHalf)gReach=0.001;
      else if(gTied)gReach=gSpan*(gY>.36?.30+.72*pow(min((gY-.36)/.62,1.),1.5):.30+.10*(.36-gY));
      float gTop=gHalf?gH*.56:gH*1.1,gFoot=gHalf?.02:.03+.07*fract(gR*31.7),gAlong=gX/gReach*gSpan;
      float gPhase=gAlong*78.+gR*40.;
      gPhase+=1.2*sin(gPhase*.31)+.7*sin(gM.y*1.6+gPhase*.17)+.35*sin(gM.y*4.1-gPhase*.23);
      float gDeepness=.35+.65*fract(sin(floor(gPhase*.15915)*12.9898+gR*78.)*437.585);
      float gFine=1.-smoothstep(.006,.030,fwidth(gM.x)*gSpan/gReach),gLace=1.-smoothstep(.002,.007,fwidth(gM.x));
      float gPleat=mix(.34,gDeepness*(.5-.5*cos(gPhase)),gFine),gTurn=gFine*gDeepness*.5*sin(gPhase)*(gX==gM.x?1.:-1.);
      // The hem: a band of openwork between two seams, its edge in scallops 5 cm wide.
      float gSewn=gAlong*1.5,gArc=abs(fract(gSewn/.05)-.5)*2.,gLow=gM.y-gFoot-.014*gArc*gArc;
      vec2 gEye=fract(vec2(gSewn,gM.y-gFoot)/.021+vec2(.5*step(.5,fract((gM.y-gFoot)/.042)),0.))-.5;
      float gBand=step(gM.y-gFoot,.088)*gLace,gSeam=(smoothstep(.007,.002,abs(gLow-.003))+smoothstep(.006,.002,abs(gM.y-gFoot-.09)))*gLace;
      bool gDrape=!gAll&&!gTied&&!gHalf&&fract(gQ*7.3)>.55;
      float gSheer=mix(.42,.95,gPleat)*(1.-gBand*.55*smoothstep(.34,.22,length(gEye)));
      // Openwork nets of the kitchens and of the parish room (hBUe91): rows of ovals between threads, 10 by 13 cm.
      if(gAll&&gH<1.7&&fract(gQ*5.3)<.165){
        vec2 gCell=vec2(gAlong*1.3,gM.y)/vec2(.1,.13);
        vec2 gIn=(fract(gCell)-.5)*vec2(.1,.13);
        float gOval=length(gIn/vec2(.024,.043)),gThread=smoothstep(.0035,.001,abs(abs(gIn.x)-.037))+smoothstep(.004,.001,abs(abs(gIn.x)-.047))+smoothstep(.005,.001,abs(abs(gIn.y)-.062));
        gSheer=mix(gSheer,mix(gSheer*.62,.92,min(smoothstep(.38,.18,abs(gOval-1.))+gThread,1.)),gLace);
      }
      if(gDrape)gSheer=.99;
      gSheer=min(max(gSheer,gSeam*.9),1.);
      // Edge of the cloth, and the rod of a half curtain with its small gathered head.
      float gSoft=max(fwidth(gM.x),.002),gSoftY=max(fwidth(gM.y),.002);
      gSheer*=(1.-smoothstep(-gSoft,gSoft,gX-gReach))*(gDrape?1.:smoothstep(-gSoftY,gSoftY,gLow))*(1.-smoothstep(-gSoftY,gSoftY,gM.y-gTop));
      // Lit from outside: the ridge of each pleat catches the sky, its flank turns away; the lintel and the jambs shade the edges.
      float gLit=(.76+.34*gPleat+.30*gTurn)*(1.-.45*exp(-(gH-gM.y)/.16))*(1.-.28*exp(-min(gM.x,gW-gM.x)/.09));
      if(gTied)gLit*=1.-.30*smoothstep(.05,.0,abs(gY-.36)*gH);
      vec3 gDye=gDrape?(gQ<.5?vec3(.33,.28,.21):vec3(.25,.27,.27)):mix(vec3(.50,.495,.475),vec3(.49,.465,.41),step(.7,fract(gQ*3.7)));
      gCloth=vec4(gDye*gLit,gSheer);
      if(gHalf&&abs(gM.y-gTop)<.008)gCloth=vec4(.30,.22,.10,1.);
    }`;
const roomFragment = `
float gSunlit=1.;
vec2 gU=vUv,gX=dFdx(vUv),gY=dFdy(vUv);
float gDet=gX.x*gY.y-gX.y*gY.x;
vec3 gHue=vColor.rgb;
if(abs(gDet)>1e-12&&max(gHue.r,max(gHue.g,gHue.b))-min(gHue.r,min(gHue.g,gHue.b))<.14&&all(greaterThanEqual(gU,vec2(-.001)))&&all(lessThanEqual(gU,vec2(1.001)))){
  vec3 gA=(dFdx(vWorld)*gY.y-dFdy(vWorld)*gX.y)/gDet,gB=(dFdy(vWorld)*gX.x-dFdx(vWorld)*gY.x)/gDet;
  float gW=length(gA),gH=length(gB);
  vec3 gC=floor((vWorld+gA*(.5-gU.x)+gB*(.5-gU.y))*2.+.5);
  float gR=fract(sin(dot(gC,vec3(12.9898,78.233,37.719)))*43758.5453),gQ,gPart=0.;
  ${quality.groundLayers ? paneDrawGLSL : ""}
  gQ=fract(gR*57.31);
  if(gW>.35&&gH>.35){
    // The curtain hangs 8 cm behind the pane, the room is a box behind it: both slide as the eye moves.
    vec3 gE=normalize(vWorld-cameraPosition),gP=normalize(cross(gA,gB));
    vec3 gD=vec3(dot(gE,gA)/gW,dot(gE,gB)/gH,max(abs(dot(gE,gP)),.05));
    vec2 gV=gU;gU+=clamp(gD.xy/gD.z*.08,-.3,.3)/vec2(gW,gH);
    ${curtain}
    ${roomDepth}
    diffuseColor.rgb=mix(gRoom,gCloth.rgb,gCloth.a)/max(vColor.rgb,vec3(.02));
    // The sun lights the curtain, not the back of the room: no shadow of the eaves drawn across a dark pane.
    gSunlit=mix(.12,1.,gCloth.a);
  }
}`;
const mirror = (key) => ({
  key: key + " mirror",
  vertex: viewVertex,
  transform: viewTransform,
  uniforms: { uMirror: mirrorUniform, ...viewUniforms },
  declarations: "uniform samplerCube uMirror;" + viewGLSL,
  defines: { USE_UV: "" },
  fragment: roomFragment,
  colorFragment: glassFragment.replace("diffuseColor.rgb *=", "diffuseColor.rgb *= max(vColor.r,max(vColor.g,vColor.b))-min(vColor.r,min(vColor.g,vColor.b))<.14?vec3(1.):"),
  lightsEnd: mirrorLightsEnd,
});

// One water for every basin, fountain and wash-house (material "basin", poured by buildings/trough.js): dark, clear, its
// bottom showing through, faint ripples, rings around the spout, and what stands around mirrored from the stored views.
// Streams and rivers follow the ground: they keep the material "water".
export const waterTime = { value: 0 };
const basinWater = {
  key: "stationary water, basins",
  defines: { USE_UV: "" },
  vertex: viewVertex,
  transform: viewTransform,
  uniforms: { uMirror: mirrorUniform, uWaterTime: waterTime, ...viewUniforms },
  declarations: glslNoise + "\nuniform samplerCube uMirror;uniform float uWaterTime;" + viewGLSL,
  colorFragment: "bool bStill=inverseTransformDirection(normalize(vNormal),viewMatrix).y>.7;float bFrom=length(vUv);if(bStill)diffuseColor.rgb=mix(diffuseColor.rgb*(.8+.4*n2(vWorld.xz*3.)),vec3(.42,.46,.46),.55*smoothstep(.075,.015,bFrom)*smoothstep(.35,.7,n2(vWorld.xz*70.+uWaterTime*vec2(5.,-4.))));",
  // `vUv`: metres from the point where the water falls.
  lightsEnd: `
if(!bStill)diffuseColor.a=.38;
else{
  vec2 wP=vWorld.xz*9.+uWaterTime*vec2(.21,.13);
  float wPhase=bFrom*52.-uWaterTime*8.;
  vec2 wSlope=vec2(n2(wP+vec2(.4,0.))-n2(wP-vec2(.4,0.)),n2(wP+vec2(0.,.4))-n2(wP-vec2(0.,.4)))*.035;
  wSlope+=vUv/max(bFrom,.001)*cos(wPhase)*.085*exp(-bFrom*3.6)*smoothstep(.01,.06,bFrom)*(1.-smoothstep(.7,2.2,fwidth(wPhase)));
  vec3 wN=normalize(vec3(wSlope.x,1.,wSlope.y));
  vec3 wV=inverseTransformDirection(geometryViewDir,viewMatrix),wR=reflect(-wV,wN);
  float wF=.02+.98*pow(1.-saturate(dot(wN,wV)),5.);
  // Without a view of its own (far fountain): the sky and the mountains.
  vec4 wSeen=vView.w<-.5?viewSeen(wR,vec3(0.,1.,0.)):vec4(0.,0.,0.,1.);
  vec3 wLight=mix(wSeen.rgb,min(textureCube(uMirror,wR).rgb,vec3(4.)),smoothstep(.95,.985,wSeen.a));
  diffuseColor.a=mix(.66,1.,wF);
  reflectedLight.indirectSpecular=mix(wLight,vec3(dot(wLight,vec3(.33))),.45)*wF*1.3/diffuseColor.a;
  reflectedLight.directSpecular*=.4;
}`,
};

const glassLightsEnd = [
  "float gFresnel = pow(1.0 - saturate(dot(geometryNormal, geometryViewDir)), 5.0);",
  "vec3 gReflectW = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix);",
  "float gSunGlint = pow(saturate(dot(gReflectW, uSun)), 24.0);",
  "reflectedLight.indirectSpecular *= 2.2;",
  "reflectedLight.indirectSpecular += vec3(1.10, 0.50, 0.22) * (gSunGlint * mix(0.18, 0.85, gFresnel));",
].join("\n");

// Close-up detail and weathering of the walls and roofs (profiles with `groundLayers`), in world space
// so that no texture period shows: roughcast grain, broad tones, drips under the eaves.
const surfaceDeclarations = `#define SURFACE_DETAIL
precision highp sampler2DArray;
uniform sampler2DArray uGroundLayers;
vec3 sAcross,sUp;vec2 sSlope=vec2(0.);
// Share of the sunlight that the relief of the wall lets through (stones shading the joints).
float sMicro=1.;`;
const surfaceUV = `
// The tint of the wall itself: diffuse is the colour of the material, white, before the vertex colours.
#ifdef USE_COLOR
vec3 sTint=diffuse*vColor.rgb;
#else
vec3 sTint=diffuse;
#endif
vec3 sN=inverseTransformDirection(normalize(vNormal),viewMatrix);
bool sFlat=abs(sN.y)>.35;
vec2 sT=sFlat?vec2(1.,0.):normalize(vec2(-sN.z,sN.x)+1e-5);
// The mapping follows the wall's direction in steps of a sixteenth of a turn: two stretches of one façade,
// a degree apart, would otherwise break the pattern at their junction (the origin is far away).
float sA=floor(atan(sT.y,sT.x)*2.5465+.5)/2.5465;
vec2 sS=vec2(cos(sA),sin(sA));
vec2 sUV=sFlat?vWorld.xz:vec2(dot(vWorld.xz,sS),vWorld.y);
sAcross=vec3(sT.x,0.,sT.y);sUp=sFlat?vec3(0.,0.,1.):vec3(0.,1.,0.);
vec4 sTone=texture(uGroundLayers,vec3(sUV*.071+.13,1.)),sDrip=texture(uGroundLayers,vec3(sUV*vec2(.31,.22),5.));`;
// The coat itself, one render layer read twice, turned over and at another scale: which of the two shows wanders with the broad
// tones, the higher grain winning, so that no metre of a wall is seen again on the next.
const renderCoat = (layer, scale) => `
vec4 pA=texture(uGroundLayers,vec3(sUV*${scale}+.17,${layer}.)),pB=texture(uGroundLayers,vec3(sUV.yx*${scale}*vec2(.87,-.87)+vec2(.41,.73),${layer}.));
float pTurn=smoothstep(.36,.64,sTone.g+(pB.r-pA.r)*.30);
vec4 pCoat=mix(pA,vec4(pB.r,1.-pB.b,pB.g,pB.a),pTurn);`;
// The zinc roughness map is too glossy for old roofs: whole slopes turned white facing the sun.
const dullSheet = "roughnessFactor=max(roughnessFactor,.62);";
const surfaceNormal =
  "normal=normalize(normal-((viewMatrix*vec4(sAcross,0.)).xyz*sSlope.x+(viewMatrix*vec4(sUp,0.)).xyz*sSlope.y));";
const ownSeams = "if(rOwn>.5)normal=normalize(vNormal)*faceDirection;";
const roofSheet = (period, stops, mean) => `${surfaceUV}
// The stored tints come from the aerial photo, where the sheets shine; from the street they are dark.
float rAbove=smoothstep(.12,.60,abs(dot(sN,normalize(cameraPosition-vWorld))));
diffuseColor.rgb*=mix(.62,.97,rAbove)*(.82+.30*sTone.g)*mix(vec3(1.),vec3(.88,.84,.77),smoothstep(.50,.92,sTone.a)*.35);
#ifdef USE_COLOR
// Seen from the air the steel is a neutral grey as light as a worn road (PCRS and DJI_0114, 111 roofs), the old
// sheets are plain rust.
float rRust=smoothstep(.04,.14,vColor.r-vColor.b);
diffuseColor.rgb*=mix(vec3(1.),mix(vec3(1.045,1.,1.01),vec3(1.40,1.02,.86),rRust),rAbove);
#endif
float rFlat=length(sN.xz);
// The seams drawn below follow the slope; those of the photographed map follow its coordinates, which made a
// lattice wherever the two disagree. On a slope only the mean of the map is kept.
// Gutters and pipes are rolled from one sheet: no seam on a surface that curves.
bool rCurved=length(fwidth(sN))>.003,rLaid=rFlat>.045&&rFlat<.93&&!rCurved;
float rOwn=rLaid||rCurved?1.:0.;
// Nor the dark of a roof seen from the street: a galvanised pipe is a pale grey from every side.
if(rCurved)diffuseColor.rgb*=vec3(1.48,1.45,1.38)/mix(.62,.97,rAbove);
if(rOwn>.5)diffuseColor.rgb*=${mean}/max(dot(sampledDiffuseColor.rgb,vec3(.3333)),.05);
// Sheet and place along it, for the rust of the old roofs.
vec2 rPos=vMapUv*vec2(2.9,1.25),rRun=vMapUv*vec2(44.,3.2);
if(rLaid){
  vec3 rN=sN.y<0.?-sN:sN;
  vec2 rDown=rN.xz/rFlat,rSide=vec2(-rDown.y,rDown.x);
  vec2 rUV=vec2(dot(vWorld.xz,rSide),dot(vWorld.xz,rDown)/rN.y);
  // Blue lacquered steel comes in sheets 62 cm wide, without folded stops (church).
  float rBroad=step(1.31*sTint.r,sTint.b);
  float rX=rUV.x/mix(${period.toFixed(2)},.62,rBroad),rId=floor(rX),rF=fract(rX)-.5;
  rPos=vec2(rId*.25,rUV.y*.45);rRun=rUV*vec2(15.,.9);
  float rWidth=max(fwidth(rX),1e-4),rSeen=1.-smoothstep(.18,.60,rWidth);
  // The seam: 4 cm wide, its flank away from the sun is in shade and throws a thin shadow.
  float rEdge=mix(.085,.030,rBroad)+rWidth*.5,rSeam=1.-smoothstep(rEdge-rWidth*.7,rEdge+rWidth*.7,abs(rF));
  float rSun=dot(rSide,uSun.xz)>0.?1.:-1.;
  float rShade=smoothstep(.0,.02,-rF*rSun)*(1.-smoothstep(.10,.17+rWidth,-rF*rSun));
  diffuseColor.rgb*=1.+rSeen*(rSeam*.16-rShade*.42);
  // No two sheets weather alike, and the rain leaves long streaks.
  diffuseColor.rgb*=(.93+.14*fract(sin(rId*12.9898)*43758.5453))*(.90+.20*texture(uGroundLayers,vec3(rUV*vec2(1.3,.09),1.)).g);
  sAcross=vec3(rSide.x,0.,rSide.y);
  sSlope.x=-rSeam*sign(rF)*.55*rSeen;
  ${stops ? `// Snow stops, one folded bracket every other sheet.
  float rRow=rUV.y/.78+.5*mod(rId,2.),rV=(fract(rRow)-.5)*.78;
  float rSeenV=1.-smoothstep(.02,.06,fwidth(rUV.y));
  // Not on the rusted sheds.
  #ifdef USE_COLOR
  // Nor on the pale galvanised sheets, smooth on the orthophoto.
  float rSteel=(1.-smoothstep(.06,.14,vColor.r-vColor.b))*(1.-smoothstep(.42,.52,vColor.g))*(1.-rBroad);
  #else
  float rSteel=1.;
  #endif
  float rBar=(1.-smoothstep(.17,.21,abs(rF)))*rSeenV*rSeen*step(.02,sN.y)*rSteel;
  // From the air they are hardly more than a texture (DJI_0114).
  rBar*=mix(1.,.38,rAbove);
  float rDark=(1.-smoothstep(.045,.075,abs(rV-.085*(dot(rDown,uSun.xz)>0.?-1.:1.))))*rBar,rTop=(1.-smoothstep(.020,.032,abs(rV)))*rBar;
  diffuseColor.rgb=mix(diffuseColor.rgb*(1.-rDark*.58),diffuseColor.rgb*1.35,rTop);` : ""}
}`;
// Flat interlocking tiles, laid in staggered courses 34 cm apart: each course throws a thin shadow on the next.
// The tint chooses the covering, as measured on the Savoie PCRS: warm ones are clay tiles, greyed by lichen and
// peppered with black spots the darker they are; pale ones cooler than grey are stone slabs (lauzes), of unequal
// widths, each its own grey.
const roofTiles = (mean) => `${surfaceUV}
float tAbove=smoothstep(.12,.60,abs(dot(sN,normalize(cameraPosition-vWorld))));
diffuseColor.rgb*=${mean}/max(dot(sampledDiffuseColor.rgb,vec3(.3333)),.05)*mix(.70,1.16,tAbove)*(.80+.34*sTone.g);
float rOwn=1.,tFlat=length(sN.xz);
if(tFlat>.06&&tFlat<.95){
  vec3 rN=sN.y<0.?-sN:sN;
  vec2 rDown=rN.xz/tFlat,rSide=vec2(-rDown.y,rDown.x);
  vec2 rUV=vec2(dot(vWorld.xz,rSide),dot(vWorld.xz,rDown)/rN.y);
  float tStone=step(sTint.r*1.04,sTint.b)*step(.27,dot(sTint,vec3(.3333))),tClay=smoothstep(.05,.14,sTint.r-sTint.b);
  float tY=rUV.y/mix(.34,.26,tStone),tRow=floor(tY),tV=fract(tY),tAny=fract(sin(tRow*91.345)*47453.5453);
  float tX=rUV.x/mix(.30,.24+.22*tAny,tStone)+mix(.5*mod(tRow,2.),tAny*7.,tStone),tId=floor(tX),tU=abs(fract(tX)-.5);
  float tW=max(fwidth(tY),1e-4),tH=max(fwidth(tX),1e-4),tSeen=1.-smoothstep(.22,.70,max(tW,tH));
  float tOdd=fract(sin(dot(vec2(tId,tRow),vec2(12.9898,78.233)))*43758.5453);
  // Shadow of the course above at the head of each tile, light on the thick edge at its foot, joints between tiles.
  float tHead=1.-smoothstep(.05,.15+tW,tV),tFoot=smoothstep(.93-tW,.97,tV),tJoint=smoothstep(.465-tH,.49,tU);
  diffuseColor.rgb*=mix(1.,mix(.88+.24*tOdd,.66+.68*tOdd,tStone)*(1.-.52*tHead)*(1.+.14*tFoot)*(1.-.40*tJoint),tSeen);
  if(tClay>0.){
    vec4 tL=texture(uGroundLayers,vec3(rUV*vec2(.055,.085),1.)),tM=texture(uGroundLayers,vec3(rUV*vec2(.31,.23)+.37,5.));
    float tOld=tClay*(1.-smoothstep(.42,.62,sTint.r)),tPatch=smoothstep(.30,.66,tL.g*.7+tM.r*.3+.24*tOld-.12);
    float tLum=dot(sTint,vec3(.36,.44,.20));
    vec3 tMoss=mix(vec3(1.02,.98,.88),vec3(1.06,1.10,.62),smoothstep(.45,.75,tL.b))*tLum/max(sTint,vec3(.02));
    float tTile=mix(1.,.80+.4*fract(tOdd*13.),tSeen);
    diffuseColor.rgb*=mix(vec3(1.),tMoss*.86,clamp(tPatch*tTile,0.,1.)*mix(.22,.82,tOld)*tClay);
    // Black lichen: up to two rounded spots of 5 to 15 cm on a tile, some across the joints.
    vec2 tCell=vec2(tX,tV*1.13)*1.35+(tM.gb-.5)*.5,tAt=fract(tCell),tIn=floor(tCell);
    vec3 tRnd=fract(sin(vec3(dot(tIn,vec2(12.99,78.23)),dot(tIn,vec2(39.35,11.14)),dot(tIn,vec2(73.16,52.24))))*43758.55);
    float tSpot=(1.-smoothstep(-.09,.05,length(tAt-.3-.4*tRnd.xy)-.10-.17*tRnd.z*tRnd.z-.06*tPatch))*step(.42-.25*tPatch,fract(tRnd.x*17.));
    diffuseColor.rgb*=1.-tOld*mix(.12,.62*tSpot,tSeen);
  }
  diffuseColor.rgb*=.92+.16*texture(uGroundLayers,vec3(rUV*vec2(.9,.12),1.)).g;
  sAcross=vec3(rSide.x,0.,rSide.y);sUp=vec3(rDown.x*rN.y,-tFlat,rDown.y*rN.y);
  sSlope=vec2((tOdd-.5)*.05,-.10+(fract(tOdd*7.)-.5)*.05)*tSeen;
}`;
// The tint of each piece of wood (vertex colour, applied after this code) is far more orange than on the
// photographs: sunlit balconies and boards measure B/R 0.55-0.75 in sRGB, the render gave 0.25-0.45.
/** The darkest wood, tarred or smoked, still sends back a few per cent of the light: dark tints are raised by their mean, the drawing of the wood keeps its contrast. */
const darkWood = `#ifdef USE_COLOR
diffuseColor.rgb*=clamp(pow(.16/max(dot(vColor.rgb,vec3(.35,.5,.15)),.001),.45),1.,1.9);
#endif`;

const bleached = `#ifdef USE_COLOR
{
  vec3 wT=max(vColor.rgb,vec3(.012)),wC=diffuseColor.rgb*wT;
  diffuseColor.rgb=mix(wC,vec3(dot(wC,vec3(.45,.40,.15)))*vec3(1.10,.98,.86),.36)*1.14/wT;
}
#endif
`;
const surfaceKinds = {
  // The plaster tile shows its period: only its mean is kept. The renders of the village are clean
  // (Street View); a few keep a faint trace of rain.
  plaster: {
    fragment: `${surfaceUV}
${renderCoat(10, .92)}
// Painted walls, white or coloured, are clean; only the bare grey renders carry a little of their age.
#ifdef USE_COLOR
float sHue=max(vColor.r,max(vColor.g,vColor.b))-min(vColor.r,min(vColor.g,vColor.b));
float sOld=(1.-smoothstep(.42,.68,dot(vColor.rgb,vec3(.3,.5,.2))))*(1.-smoothstep(.08,.20,sHue));
#else
float sOld=0.;
#endif
diffuseColor.rgb=diffuse*.664*(.965+.05*pCoat.r)*(1.-.26*pCoat.a)*(1.-(1.-sTone.g)*mix(${WEAR.painted.blotch},${WEAR.bare.blotch},sOld));
float sWet=smoothstep(.40,.95,sDrip.a)*smoothstep(.35,.80,sTone.r)*(sFlat?0.:1.);
diffuseColor.rgb*=1.-sWet*mix(${WEAR.painted.rain},${WEAR.bare.rain},sOld);
sSlope=(pCoat.gb-.5)*mix(.95,1.25,sOld);`,
    normal: "normal=normalize(vNormal)*faceDirection;" + surfaceNormal,
  },
  // Old lime or cement render never painted again (cemetery wall, barns): grey blotches, black lichen,
  // hairline cracks, and the rubble showing where the coat fell off.
  aged: {
    fragment: `${surfaceUV}
vec4 gA=texture(uGroundLayers,vec3(sUV*.62,5.)),gB=texture(uGroundLayers,vec3(sUV*.23+.37,1.)),gC=texture(uGroundLayers,vec3(sUV*1.7+.2,5.));
float gM=gB.g*.42+sTone.g*.26+gA.r*.20+gC.r*.12;
// A light coat is a sounder one: its blotches are fainter.
float gPale=smoothstep(.55,.85,dot(sTint,vec3(.33)));
diffuseColor.rgb=diffuse*vec3(.60,.615,.61)*mix(1.,mix(1.-${WEAR.aged.blotch},1.06,smoothstep(.26,.72,gM)),1.-gPale*.55);
// Damp and lichen: bluish and darker low on the wall and along the runs of rain, ochre where it dried.
diffuseColor.rgb*=mix(vec3(1.),vec3(.80,.87,.90),smoothstep(.42,.72,gB.r)*(.6-gPale*.3));
diffuseColor.rgb*=mix(vec3(1.),vec3(1.08,1.01,.90),smoothstep(.50,.80,sTone.b)*.5);
float gWet=smoothstep(.42,.92,sDrip.a)*(sFlat?0.:1.);
diffuseColor.rgb*=1.-gWet*${WEAR.aged.rain}*smoothstep(.25,.65,sTone.r);
diffuseColor.rgb*=1.-${WEAR.aged.lichen}*smoothstep(.60,.78,gC.r*.55+gB.a*.45)*smoothstep(.35,.6,gB.r);
// A tint a shade greener than grey: coats of old lime left to the rain. White where they hold, grey where they are worn to the mortar,
// black streaks of algae below the coping.
float gLime=smoothstep(1.02,1.03,sTint.g/max(sTint.r,.01))*(sFlat?0.:1.);
if(gLime>0.){
  vec4 gW=texture(uGroundLayers,vec3(sUV*vec2(.62,.24)+.13,1.)),gX=texture(uGroundLayers,vec3(sUV*.47+.71,5.));
  float gHeld=smoothstep(.40,.62,gB.r*.45+gX.r*.30+gC.r*.25+(sTone.g-.5)*.25),gRun=smoothstep(.50,.74,gW.r*.62+gX.r*.20+sDrip.a*.26);
  vec3 gCoat=mix(diffuse*vec3(.58,.60,.585),diffuse*vec3(.86,.865,.845),gHeld);
  gCoat=mix(gCoat,diffuse*vec3(.24,.265,.24),gRun*.50);
  gCoat*=mix(1.,.72+.5*gC.r,.8);
  diffuseColor.rgb=mix(diffuseColor.rgb,gCoat,gLime);
}
float gSeen=1.-smoothstep(.006,.030,max(fwidth(sUV.x),fwidth(sUV.y)));
// A crack is a level line of a slow noise: divided by its slope it keeps one width, 1.5 mm, all along.
float gLevel=texture(uGroundLayers,vec3(sUV*vec2(.075,.052)+.61,1.),1.5).g-.5;
float gWide=abs(gLevel)/max(length(vec2(dFdx(gLevel),dFdy(gLevel))),1e-6)*max(fwidth(sUV.x),fwidth(sUV.y));
float gCrack=(1.-smoothstep(.0008,.0022+.5*fwidth(sUV.y),gWide))*smoothstep(.62,.74,sTone.a)*gSeen;
diffuseColor.rgb*=1.-gCrack*.4;
sSlope=(gA.gb-.5)*.75+(gC.gb-.5)*.45;
float gLoss=sFlat?0.:smoothstep(.885,.905,gB.r*.62+sTone.a*.30+gA.r*.14);
if(gLoss>0.){
  vec4 gS=texture(uGroundLayers,vec3(sUV/vec2(2.8,3.7),9.));
  vec3 gStone=mix(vec3(.30,.31,.31),vec3(.66,.60,.50),smoothstep(.20,.75,gS.r))*(.66+.68*gA.r);
  vec3 gBare=diffuse*mix(vec3(.30,.28,.25),gStone,smoothstep(.10,.60,gS.a))*clamp(1.-(gS.b-.5)*2.,.3,1.1);
  diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.45*step(.001,gLoss)*(1.-gLoss)),gBare,gLoss);
  sSlope=mix(sSlope,(gS.gb-.5)*2.6,gLoss);
}`,
    normal: "normal=normalize(vNormal)*faceDirection;" + surfaceNormal,
  },
  // The house of the drone photos: an even cream roughcast, no stain at all.
  cleanPlaster: {
    fragment: `${surfaceUV}
${renderCoat(10, .92)}
diffuseColor.rgb=diffuse*vec3(.688,.703,.750)*(.975+.05*pCoat.r)*(1.-.24*pCoat.a)*(.985+.03*sTone.g);
sSlope=(pCoat.gb-.5)*.95;`,
    normal: "normal=normalize(vNormal)*faceDirection;" + surfaceNormal,
  },
  // Beams, shutters, doors, rails: the boxes that make them carry texture coordinates from 0 to 1, which
  // stretched the twelve boards of the map over each piece whatever its size. The wood is drawn in metres
  // instead: fibres along the piece, a few knots, drying cracks, and planks of 17 cm on the wide ones.
  timber: {
    fragment: `${surfaceUV}
vec2 wX=dFdx(vMapUv),wY=dFdy(vMapUv);
float wDet=wX.x*wY.y-wX.y*wY.x,wBox=0.;
// Pixels on an edge are read a little outside the face.
vec2 wOut=vec2(.001)+fwidth(vMapUv);
if(abs(wDet)>1e-12&&all(greaterThanEqual(vMapUv,-wOut))&&all(lessThanEqual(vMapUv,1.+wOut))){
  vec3 wA=(dFdx(vWorld)*wY.y-dFdy(vWorld)*wX.y)/wDet,wB=(dFdy(vWorld)*wX.x-dFdx(vWorld)*wY.x)/wDet;
  float wW=length(wA),wH=length(wB);
  bool wLong=wW>wH;
  // Metres across and along the fibres, and a draw for each piece.
  vec2 wP=wLong?vec2(vMapUv.y*wH,vMapUv.x*wW):vec2(vMapUv.x*wW,vMapUv.y*wH);
  vec3 wC=floor((vWorld+wA*(.5-vMapUv.x)+wB*(.5-vMapUv.y))*8.+.5);
  float wR=fract(sin(dot(wC,vec3(12.9898,78.233,37.719)))*43758.5453),wSide=min(wW,wH);
  wBox=1.;
  sAcross=normalize(wLong?wB:wA);
  float wPix=max(fwidth(wP.x),1e-5),wJoint=0.,wTone=0.;
  if(wSide>.30){
    float wN=max(1.,floor(wSide/.17+.5)),wQ=wP.x/wSide*wN,wI=floor(wQ),wE=(.5-abs(fract(wQ)-.5))*wSide/wN;
    wR=fract(wR+wI*.618034);
    wJoint=(1.-smoothstep(.0015,.005+wPix,wE))*min(1.,.005/wPix)*step(.5,wI+step(.5,fract(wQ)))*step(wI+step(.5,fract(wQ)),wN-.5);
    wTone=fract(wR*7.31)-.5;
  }
  vec2 wF=wP+vec2(wR*9.7,wR*53.);
  // A knot now and then: the fibres go round it.
  float wK=wF.y/.85,wKi=floor(wK);
  vec3 wKr=fract(sin(vec3(wKi*12.9,wKi*78.2,wKi*37.7)+wR*40.)*43758.5453);
  vec2 wKd=vec2(wP.x-min(wSide,.17)*(.25+.5*wKr.x)-floor(wP.x/.17)*.17*step(.30,wSide),(fract(wK)-.2-.6*wKr.y)*.85);
  float wKs=.010+.009*wKr.z,wKnot=(1.-smoothstep(.55,1.15,length(wKd*vec2(1.,.7))/wKs))*step(wKr.z,.62);
  float wBend=wKs*2.4*sign(wKd.x)*exp(-pow(wKd.x/(wKs*3.),2.)-pow(wKd.y/(wKs*6.),2.))*step(wKr.z,.62);
  vec4 wL=texture(uGroundLayers,vec3((wF+vec2(wBend,0.))*vec2(1.1,.10),1.)),wM=texture(uGroundLayers,vec3((wF+vec2(wBend,0.))*vec2(6.5,.21)+.37,1.));
  float wRing=(wF.x-wBend)*430.+wL.r*24.,wFine=1.-smoothstep(.0012,.0045,wPix);
  float wGrain=sin(wRing)*.5*wFine;
  float wCrack=(1.-smoothstep(.0,.035+wPix*6.,abs(wM.b-.5)))*smoothstep(.56,.70,wL.a)*smoothstep(.45,.6,wL.b)*(1.-smoothstep(.003,.012,wPix));
  diffuseColor.rgb=diffuse*textureLod(map,vMapUv,9.).rgb*(1.+wTone*.26)*(.80+.40*wL.g)*(.80+.40*wM.r)*(1.+wGrain*.16);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.46,.36,.30),wKnot)*(1.-.62*wCrack)*(1.-.80*wJoint);
  sSlope=vec2(cos(wRing)*.10*wFine+(wM.g-.5)*.35+wBend*3.,0.);
}
diffuseColor.rgb*=(.80+.40*sTone.g)*(.88+.24*sDrip.a)*vec3(1.06,1.01,.98);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33)))*vec3(1.12,1.06,.98),smoothstep(.45,.95,sTone.r)*.38);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.4,.4,.2)))*vec3(1.05,1.,.93),.66)*1.02;
${bleached}
// Soffits and gallery floors never see the rain or the sun: smoke, dust and old varnish.
diffuseColor.rgb*=1.-.42*smoothstep(.35,.8,-sN.y);
${darkWood}`,
    normal: "if(wBox>.5)normal=normalize(vNormal)*faceDirection;" + surfaceNormal,
  },
  // Vertical (or horizontal) boards of the façades: the texture coordinates are metres along the wall.
  boards: {
    fragment: `${surfaceUV}
vec2 bP=vMapUv/vec2(.44,.39),bX=dFdx(bP),bY=dFdy(bP);
float bDet=bX.x*bY.y-bX.y*bY.x;
sAcross=normalize((dFdx(vWorld)*bY.y-dFdy(vWorld)*bX.y)*(bDet<0.?-1.:1.)+1e-6);
vec2 bT=bP*.5;
bT.y+=fract(sin(floor(bT.x)*12.9898+floor(vWorld.x*.05)*4.1)*43758.5453);
vec4 bW=textureGrad(uGroundLayers,vec3(bT,6.),bX*.5,bY*.5);
diffuseColor.rgb=diffuse*textureLod(map,vMapUv,9.).rgb*(.56+1.10*bW.r)*mix(.10,1.,bW.b)*mix(vec3(1.),vec3(.50,.40,.34),bW.a);
diffuseColor.rgb*=.80+.28*sTone.g;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33)))*vec3(1.12,1.06,.98),smoothstep(.45,.95,sTone.r)*.30);
// Dust and sun-bleached fibres: even a dark board is never pure red-brown.
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.4,.4,.2)))*vec3(1.06,1.,.92),.62)*1.02+vec3(.013,.011,.009);
${bleached}
// Never painted: the old boards went grey, then black where the rain runs.
#ifdef USE_COLOR
float bHigh=max(vColor.r,max(vColor.g,vColor.b)),bGrey=1.-smoothstep(.28,.55,(bHigh-min(vColor.r,min(vColor.g,vColor.b)))/max(bHigh,.01));
diffuseColor.rgb*=mix(1.,mix(.60,1.06,smoothstep(.22,.70,mix(sDrip.a*.55,.30,smoothstep(.4,.6,abs(sAcross.y)))+bW.r*.45)),bGrey*smoothstep(.10,.30,bHigh))*mix(vec3(1.),vec3(.97,.99,1.05),bGrey);
#endif
${darkWood}
sSlope=vec2((bW.g-.5)*3.2,0.);`,
    normal: "normal=normalize(vNormal)*faceDirection;" + surfaceNormal,
  },
  // Sills, lintels, steps and slab edges: cut stone or concrete, a little worn.
  dressed: {
    fragment: `${surfaceUV}
vec4 sGrain=texture(uGroundLayers,vec3(sUV*.9,5.));
diffuseColor.rgb=diffuse*vec3(.50,.49,.47)*(.74+.42*sGrain.r)*(.84+.30*sTone.g);
sSlope=(sGrain.gb-.5)*.55;`,
    normal: "normal=normalize(vNormal)*faceDirection;" + surfaceNormal,
  },
  // Interlocking concrete pavers, 10 x 20 cm, of the yard of the drone photos.
  pavers: {
    fragment: `${surfaceUV}
float pA=-.1735;
vec2 pQ=mat2(cos(pA),-sin(pA),sin(pA),cos(pA))*vWorld.xz/vec2(.20,.10);
pQ.x+=.5*mod(floor(pQ.y),2.);
pQ.y+=.17*(abs(fract(pQ.x*2.)*2.-1.)-.5);
vec2 pC=floor(pQ),pF=abs(fract(pQ)-.5);
float pSeen=1.-smoothstep(.15,.7,max(fwidth(pQ.x),fwidth(pQ.y)));
float pJoint=max(smoothstep(.465,.49,pF.x),smoothstep(.43,.48,pF.y))*pSeen;
float pTone=fract(sin(dot(pC,vec2(12.9898,78.233)))*43758.5453);
vec4 sGrain=texture(uGroundLayers,vec3(sUV*1.7,5.));
diffuseColor.rgb=diffuse*mix(vec3(.66,.60,.52),pTone<.36?vec3(.60,.585,.56):pTone<.72?vec3(.74,.66,.54):vec3(.70,.50,.42),pSeen)*mix(1.,.84+.32*fract(pTone*17.3),pSeen)*(.78+.36*sGrain.r)*(.80+.36*sTone.g);
diffuseColor.rgb*=mix(1.,.34,pJoint);
sSlope=(sGrain.gb-.5)*.35;`,
    normal: "normal=normalize(vNormal)*faceDirection;" + surfaceNormal,
  },
  // Boulders of the retaining walls: broken gneiss, veined, rust on some faces, lichen and moss on top.
  // Blocks and stones on their own: gneiss broken in chips (baked layer 12, 1.1 m), projected along the three axes so that no
  // face stretches it and no seam runs round a block.
  rock: {
    fragment: `${surfaceUV}
vec3 oW=pow(abs(sN),vec3(5.));oW/=oW.x+oW.y+oW.z;
vec4 oX=texture(uGroundLayers,vec3(vWorld.zy*.91+vec2(.31,.17),12.)),oY=texture(uGroundLayers,vec3(vWorld.xz*.91+vec2(.62,.45),12.)),oZ=texture(uGroundLayers,vec3(vWorld.xy*.91,12.));
vec4 oA=oX*oW.x+oY*oW.y+oZ*oW.z;
// The mean of three drawings is a dull one: its contrast comes back.
oA.rgb=clamp((oA.rgb-.5)*(1.+1.1*(1.-max(oW.x,max(oW.y,oW.z))))+.5,0.,1.);
vec4 oB=texture(uGroundLayers,vec3(vWorld.xz*.61+vWorld.y*vec2(.43,-.37)+.13,1.));
diffuseColor.rgb=diffuse*vec3(.485,.505,.50)*(.62+.60*oB.g)*(.10+1.80*oA.r*(.35+1.3*oA.r));
diffuseColor.rgb*=mix(vec3(1.),vec3(1.16,1.01,.84),smoothstep(.54,.76,oB.r)*.6);
// Moss on top, grey-green crusts of lichen on the faces.
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.105,.04)*(.5+oA.r),smoothstep(.35,.85,sN.y)*smoothstep(.56,.68,oB.b+(oA.r-.5)*.3)*.75);
diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.36,.375,.31),vec3(.40,.31,.13),step(.62,oB.a))*(.6+.8*oA.r),oA.a*smoothstep(.42,.60,oB.a)*.5);
sAcross=vec3(0.,oX.b-.5,oX.g-.5)*oW.x+vec3(oY.g-.5,0.,oY.b-.5)*oW.y+vec3(oZ.g-.5,oZ.b-.5,0.)*oW.z;sUp=vec3(0.);
sSlope=vec2(2.6,0.);`,
    normal: "normal=normalize(vNormal)*faceDirection;" + surfaceNormal,
  },
  // Rubble of the barns and terraces: flat schist, gneiss and cobbles (baked layer 9, 2.4 m).
  masonry: {
    fragment: `${surfaceUV}
// The drawing turns round the angles of the wall (stoneCorners.js); on a slope its courses lie across the fall.
if(!sFlat)sUV.x+=vMapUv.x;
else if(abs(sN.x)>max(.05,abs(sN.z))){sUV=sUV.yx;sAcross=vec3(0.,0.,1.);sUp=vec3(1.,0.,0.);}
// Pale walls are recent work: large squared stones, joints filled flush with a light mortar.
float mNew=max(step(.60,dot(sTint,vec3(.33))),step(sTint.r*1.06,sTint.b));
vec2 mUV=sUV/mix(vec2(4.3,3.9),vec2(4.6,4.6),mNew);
vec2 mSize=mix(vec2(4.3,3.9),vec2(4.6),mNew);
// Up close the stones stand 3 cm out of the joints: the view ray is followed down to them, then the sun ray up.
vec2 mDx=dFdx(mUV),mDy=dFdy(mUV);
float mNear=1.-smoothstep(.003,.009,max(length(mDx*mSize),length(mDy*mSize)));
vec3 mOut=sFlat?vec3(0.,sign(sN.y),0.):sN;
float mDeep=.032*mix(1.,.55,mNew);
if(mNear>0.){
  vec3 mV=normalize(cameraPosition-vWorld);
  vec2 mStep=-vec2(dot(mV,sAcross),dot(mV,sUp))/max(abs(dot(mV,mOut)),.30)*mDeep*mNear/mSize/7.;
  float mAt=1.,mH=textureGrad(uGroundLayers,vec3(mUV,9.),mDx,mDy).a,mPrev=mH;
  for(int i=0;i<7&&mH<mAt;i++){mAt-=.142857;mUV+=mStep;mPrev=mH;mH=textureGrad(uGroundLayers,vec3(mUV,9.),mDx,mDy).a;}
  if(mAt<1.){float mOver=mH-mAt,mUnder=mAt+.142857-mPrev;mUV-=mStep*mOver/max(mOver+mUnder,1e-3);}
}
vec4 mS=textureGrad(uGroundLayers,vec3(mUV,9.),mDx,mDy);
if(mNear>0.){
  vec3 mL=uSun;
  float mUpward=dot(mL,mOut);
  if(mUpward>.02){
    vec2 mStep=vec2(dot(mL,sAcross),dot(mL,sUp))/max(mUpward,.18)*mDeep/mSize*.25;
    float mShade=0.;
    for(int i=1;i<=4;i++)mShade=max(mShade,textureGrad(uGroundLayers,vec3(mUV+mStep*float(i),9.),mDx,mDy).a-mS.a-.25*float(i)-.04);
    sMicro=1.-min(1.,mShade*5.)*.85*mNear;
  }
}
// Each stone has its own tone: blue-grey and green schist, rust, brown weathered faces, pale quartzite.
// The vertex colours are those of a pale stone.
float mT=mS.r;
vec3 mStone=mix(vec3(.30,.315,.31),vec3(.42,.43,.40),smoothstep(.16,.30,mT));
mStone=mix(mStone,vec3(.52,.495,.44),smoothstep(.34,.42,mT));
mStone=mix(mStone,vec3(.47,.465,.43),smoothstep(.49,.53,mT));
mStone=mix(mStone,vec3(.625,.59,.525),smoothstep(.58,.63,mT));
mStone=mix(mStone,vec3(.74,.72,.67),smoothstep(.76,.88,mT));
vec4 mFine=texture(uGroundLayers,vec3(sUV*1.9,5.));
// Orange lichen in small spots, a little moss where the wall stays damp.
vec4 mLichen=texture(uGroundLayers,vec3(sUV*2.3,1.));
mStone=mix(mStone,vec3(.60,.40,.22)*(.5+mT),smoothstep(.66,.80,mLichen.r)*smoothstep(.42,.70,sTone.b)*.55);
mStone=max(mix(vec3(.47,.465,.44),mStone,mix(1.75,1.2,mNew)),.05)*mix(vec3(.92,.955,1.0),vec3(.92,.95,.985),mNew);
mStone*=(.56+.80*mFine.r);
// The mortar is poured up to a level that changes along the wall: flush here, washed out of the joints there.
float mPointed=mix(smoothstep(.32,.88,sTone.a),.9,mNew),mLevel=mix(.13,.53,mPointed)+(mFine.r-.5)*.20;
float mEdge=max(.05,fwidth(mS.a)),mBare=smoothstep(mLevel-mEdge,mLevel+mEdge,mS.a);
vec3 mJoint=mix(mix(vec3(.095,.093,.088),vec3(.16,.152,.137),mNew),mix(vec3(.45,.435,.40),vec3(.53,.50,.445),mNew),smoothstep(.08,.36,mLevel))*(.74+.50*mFine.r);
diffuseColor.rgb=diffuse*mix(mJoint,mStone,mBare)*(.92+.34*sTone.g);
// The light of the sky comes from above: each stone shades the joint below it.
diffuseColor.rgb*=clamp(1.-(mS.b-.5)*mix(3.3,1.1,mNew),.16,1.16);
// Remains of the lime render that once covered the wall.
vec4 mCoat=texture(uGroundLayers,vec3(sUV*.62,5.));
float mRender=smoothstep(.77,.83,sTone.r+(.65-mS.a)*.16+(mS.r-.5)*.05+(mCoat.r-.5)*.10)*(sFlat?0.:.9);
diffuseColor.rgb=mix(diffuseColor.rgb,diffuse*vec3(.60,.575,.53)*(.62+.42*mCoat.r+.24*mFine.r),mRender);
sSlope=((mS.gb-.5)*mix(3.6,1.7,mNew)*mix(mix(.8,.25,mPointed),1.,mBare)+(mFine.gb-.5)*.6)*(1.-mRender)+((mCoat.gb-.5)*.9+(mFine.gb-.5)*.5)*mRender;`,
    normal: "normal=normalize(vNormal)*faceDirection;" + surfaceNormal,
  },
  // Rubble under a lime render rubbed back to the faces of the stones ("pierres vues"). The whiter the
  // render, the fewer stones it leaves bare.
  limed: {
    fragment: `${surfaceUV}
// The drawing turns round the angles of the wall (stoneCorners.js).
if(!sFlat)sUV.x+=vMapUv.x;
// Limewash (white) hides the stones; the ochre pointing of the old houses leaves most of them flush.
float lWhite=smoothstep(.62,.86,dot(sTint,vec3(.33)))*(1.-smoothstep(.20,.36,1.-sTint.b/max(sTint.r,.01)));
// A tint a shade greener than white: thin cream coat with grey slabs scattered all over it (church tower); with less blue, the coat is ochre (130).
float lLoose=step(sTint.r*1.004,sTint.g),lWarm=smoothstep(.24,.38,1.-sTint.b/max(sTint.g,.01));
vec2 lUV=sUV/(vec2(3.3,2.7)*mix(mix(1.,1.7,step(.5,lWhite)),1.8,lLoose));
vec4 lS=texture(uGroundLayers,vec3(lUV,9.)),lG=texture(uGroundLayers,vec3(sUV*.62,5.)),lF=texture(uGroundLayers,vec3(sUV*1.9,5.)),lB=texture(uGroundLayers,vec3(sUV*.31+.2,1.));
float lPick=lB.r*.44+sTone.a*.22+abs(fract(lS.r*2.7)-.5)*.68;
float lBare=smoothstep(mix(.24,.40,lWhite),mix(.46,.64,lWhite),lS.a+(lF.r-.5)*.3-lWhite*.12+lLoose*.12)*smoothstep(0.,.05,lPick-mix(mix(.53,.69,lWhite),.59,lLoose))*(sFlat?0.:1.);
vec3 lStone=mix(mix(vec3(.27,.28,.275),vec3(.50,.47,.41),smoothstep(.2,.5,lS.r)),vec3(.70,.62,.50),smoothstep(.55,.85,lS.r))*(.50+.45*lF.r)*clamp(1.-(lS.b-.5)*1.6,.45,1.12);
lStone=mix(lStone,mix(vec3(.175,.195,.215),vec3(.40,.41,.40),smoothstep(.15,.8,lS.r))*(.6+.7*lF.r)*mix(vec3(1.),vec3(1.16,.98,.88),lWarm),lLoose*.85);
vec3 lCoat=diffuse*mix(vec3(1.),mix(vec3(1.03,.985,.95),vec3(1.2,.915,.84),lWarm),lLoose)*.632*(.86+.26*lG.r)*mix(1.,.80+.36*lB.g,1.-lWhite*.8);
lCoat*=1.-smoothstep(.45,.95,sDrip.a)*smoothstep(.35,.8,sTone.r)*mix(.20,.07,lWhite);
// The coat is thinner over each stone and hollow along the joints.
lCoat*=mix(1.,.90+.16*lS.a,.8);
diffuseColor.rgb=mix(lCoat,lStone*mix(vec3(1.),vec3(1.05,1.12,1.18),lWhite),lBare);
vec4 lFine=texture(uGroundLayers,vec3(sUV*2.13+.41,5.));
diffuseColor.rgb*=mix(.93+.14*lFine.r,1.,lBare);
// A white coat is thrown on with the trowel and left rough: its own lumps hide the joints.
sSlope=(lG.gb-.5)*mix(.35,1.1,lWhite)+(lFine.gb-.5)*mix(.5,1.25,lWhite)*(1.-lBare)+(lS.gb-.5)*mix(mix(.8,.3,lWhite),2.3,lBare);`,
    normal: "normal=normalize(vNormal)*faceDirection;" + surfaceNormal,
  },
  // Mortar thrown on with a trowel and left rough: lumps of half a centimetre to 2 cm with a sandy skin, ochre dust held in the
  // hollows between them (6ZpM35, 409ewN and g8488f, a metre or two from the wall).
  roughcast: {
    fragment: `${surfaceUV}
${renderCoat(11, 2.15)}
vec4 cSand=texture(uGroundLayers,vec3(sUV*4.7+.27,5.)),cWide=texture(uGroundLayers,vec3(sUV*.23+.7,1.));
// Dust and lichen held in the hollows, by patches.
float cHeld=smoothstep(.10,.70,pCoat.a+(cWide.r-.5)*.35)*smoothstep(.30,.70,cWide.g*.6+sTone.r*.4);
diffuseColor.rgb=diffuse*.70*(.90+.14*pCoat.r)*(.90+.20*cSand.r)*(1.-.24*pCoat.a)*(.88+.24*cWide.g)*mix(vec3(1.),vec3(.74,.66,.54),cHeld*.66);
diffuseColor.rgb*=1.-smoothstep(.45,.95,sDrip.a)*smoothstep(.40,.85,sTone.r)*(sFlat?0.:.10);
sSlope=(pCoat.gb-.5)*1.7+(cSand.gb-.5)*1.1;`,
    normal: "normal=normalize(vNormal)*faceDirection;" + surfaceNormal,
  },
  // Concrete blocks, 50 x 20 cm, left bare: each its own grey, smears of mortar along the joints.
  block: {
    fragment: `${surfaceUV}
vec4 sGrain=texture(uGroundLayers,vec3(sUV*.9,5.));
diffuseColor.rgb=diffuse*vec3(.47,.475,.47)*(.72+.50*sGrain.r)*(.78+.40*sTone.g);
sSlope=(sGrain.gb-.5)*.7;
if(!sFlat){
  vec2 kQ=sUV/vec2(.51,.205);kQ.x+=.5*mod(floor(kQ.y),2.);
  vec2 kF=abs(fract(kQ)-.5),kD=(.5-kF)*vec2(.51,.205);
  float kSeen=1.-smoothstep(.012,.05,max(fwidth(sUV.x),fwidth(sUV.y)));
  float kEdge=min(kD.x,kD.y)+(sGrain.r-.5)*.016,kTone=fract(sin(dot(floor(kQ),vec2(12.9898,78.233)))*43758.5453);
  diffuseColor.rgb*=mix(1.,.84+.32*kTone,kSeen);
  diffuseColor.rgb*=mix(1.,mix(1.24,1.,smoothstep(.010,.030,kEdge))*mix(.62,1.,smoothstep(.001,.007,kEdge)),kSeen);
}
diffuseColor.rgb*=1.-.12*smoothstep(.45,.95,sDrip.a)*smoothstep(.35,.8,sTone.r);`,
    normal: "normal=normalize(vNormal)*faceDirection;" + surfaceNormal,
  },
  mineral: {
    fragment: `${surfaceUV}
diffuseColor.rgb*=(.78+.42*sTone.g)*mix(vec3(1.),vec3(1.05,.99,.90),smoothstep(.4,.9,sTone.r));`,
  },
  // Folded steel sheets, lacquered or weathered to a dull finish: raised seams down the slope and, on the dark ones, staggered snow stops.
  zinc: { fragment: roofSheet(0.3, true, 0.524), normal: ownSeams + surfaceNormal + dullSheet, sheen: 1 },
  slate: { fragment: roofSheet(0.34, true, 0.445), normal: ownSeams + surfaceNormal + dullSheet, sheen: 1 },
  tiles: { fragment: roofTiles(0.445), normal: ownSeams + surfaceNormal + "roughnessFactor=max(roughnessFactor,.78);", sheen: 0.2 },
};
// Sunlight sent back by the meadows, roads and facing walls: without it the walls in shade only see
// the blue sky (on the photos of the house they stay a warm grey).
//
// Schlick's Fresnel sends rough walls and roofs to white against the light; a rough surface hides its
// own grazing facets, so the direct glint fades with the roughness.
const roughGlint = "reflectedLight.directSpecular*=mix(1.,.22,smoothstep(.35,.75,material.roughness));\n";

// The environment is captured over a sunlit meadow: under the balconies and the eaves its lower half is far too
// yellow. Faces turned down keep a share of it, nearly grey; `bDown` says how much a face is turned down.
const neutralUnderside = (share) => `vec3 bSky=reflectedLight.indirectDiffuse/max(material.diffuseColor,vec3(1e-3));
bSky=mix(bSky,vec3(dot(bSky,vec3(.2126,.7152,.0722)))*vec3(1.05,1.,.94)*${share},bDown);
reflectedLight.indirectDiffuse=bSky*material.diffuseColor;
reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,vec3(dot(reflectedLight.indirectSpecular,vec3(.2126,.7152,.0722)))*${share},bDown);
`;
// The profiles without ground layers have no baked bounce: their walls keep the light of the environment as it is.
const plainUnderside = roughGlint + `float bDown=smoothstep(-.3,-.8,inverseTransformDirection(normal,viewMatrix).y);
` + neutralUnderside(".6");
// A wall sees half of the sky and the ground in front of it once: in the shade it receives .12 of the full beam of the sun,
// whatever the material (.09 in Blender Cycles with the same walls, ground, sun and sky, where it looks dull on the
// screen). On the photos (church, Maison du Villard) a pale wall is 4 to 8 times brighter in the sun than in the shade.
// What the eaves and the balconies send back is already in the baked share of the sky (recordShade.js): never add it
// here again.
// Slabs, steps and terraces lie flat like the ground and get the same light: that of the slopes around, not of the blue sky alone.
const wallShade = `reflectedLight.indirectDiffuse*=mix(vec3(.60,.70,.86),vec3(1.),smoothstep(.15,.85,abs(bN.y)));
reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(1.20,1.02,.80),smoothstep(.90,.985,abs(bN.y)));
`;
const shadeLight = `
#if NUM_DIR_LIGHTS > 0
vec3 bN=inverseTransformDirection(normal,viewMatrix);
// The baked bounce below already holds the light of the meadow.
float bDown=smoothstep(.3,-.6,bN.y);
${wallShade}${neutralUnderside(".45")}// The meadows are green and gold, the light they send back much less so.
vec3 bBounce=groundBounce(vWorld,bN);bBounce=mix(bBounce,vec3(dot(bBounce,vec3(.33,.45,.22))),.68);
#ifdef USE_COLOR_ALPHA
bBounce*=.45+.55*vColor.a;
#endif
reflectedLight.indirectDiffuse+=BRDF_Lambert(material.diffuseColor)*directionalLights[0].color*bBounce*(.62-.42*bN.y);
#endif`;
const surfaceBounce = roughGlint + `
#ifdef SURFACE_DETAIL
reflectedLight.directDiffuse*=sMicro;reflectedLight.directSpecular*=sMicro;
#endif` + shadeLight;
// Roof sheets send back the sky they are turned to: pale blue from the air, whatever their tint (111 roofs of DJI_0118),
// nothing from the street, where they mirror the dark slopes across the valley. Dark lacquered sheets send back a third of it
// (roofs of chalet 72 and of the village centre on the photographs of December 2026). `mixed`: the light profiles draw tiles and
// sheets with one material, and the dark tints there are tiles, which send back even less.
const skySheen = (share, mixed = false) => `
{
  vec3 kN=inverseTransformDirection(normalize(vNormal),viewMatrix),kV=normalize(vWorld-cameraPosition);
  if(kN.y<0.)kN=-kN;
  float kSky=smoothstep(.05,.55,reflect(kV,kN).y)*step(dot(kV,kN),0.)*smoothstep(.25,.55,kN.y);
  #ifdef USE_COLOR_ALPHA
  kSky*=vColor.a;
  #endif
  #ifdef USE_COLOR
  kSky*=1.-smoothstep(.02,.12,vColor.r-vColor.b);${mixed ? "\n  kSky*=mix(.15,1.,smoothstep(.09,.30,vColor.g));" : share === 1 ? "\n  kSky*=mix(.35,1.,smoothstep(.07,.24,vColor.g));" : ""}
  #endif
  kSky*=${share.toFixed(2)};
  reflectedLight.directDiffuse*=1.-.55*kSky;
  reflectedLight.indirectDiffuse*=1.-.55*kSky;
  reflectedLight.indirectSpecular+=vec3(.072,.094,.156)*kSky;
}`;
// Paint and iron have no texture but stand on the same walls: the same light in the shade, the same grey undersides.
const paintedSurface = () => (quality.groundLayers
  ? { key: "painted surface", uniforms: { ...bounceUniforms }, declarations: bounceGLSL, lightsEnd: roughGlint + shadeLight }
  : { key: "plain surface", lightsEnd: plainUnderside });
// Render of the profiles without ground layers: the same texture read again, turned and larger, then very large, so that
// its tile never shows on a big wall; the relief melts away before its grain gets smaller than a pixel.
const plainRender = {
  key: "plain render",
  fragment: `vec2 pUV=mat2(.83,.56,-.56,.83)*vMapUv;
float pTile=smoothstep(.004,.016,max(fwidth(vMapUv.x),fwidth(vMapUv.y)));
vec3 pGrain=diffuseColor.rgb/max(sampledDiffuseColor.rgb,vec3(1e-3))*.607;
float pBroad=texture2D(map,pUV*.041+.37).g+texture2D(map,pUV.yx*.113+.11).g-1.214;
diffuseColor.rgb=mix(diffuseColor.rgb,pGrain,pTile*.85)*(1.+.4*pBroad);`,
  normalMaps: "normal=normalize(mix(normal,normalize(vNormal)*faceDirection,pTile));",
  lightsEnd: plainUnderside,
};
/** Without the wall layers: the picture and the tint of the wood are both too orange, larch turned to the colour of a fruit. */
const plainWood = `diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.4,.4,.2)))*vec3(1.05,1.,.93),.5);
${bleached}
${darkWood}`;
function surfaceDetail(kind) {
  if (!quality.groundLayers) {
    if (kind === "plaster") return plainRender;
    if (kind === "timber") return { key: "plain wood", fragment: plainWood, lightsEnd: plainUnderside };
    const sheet = kind === "zinc" || kind === "slate";
    return { key: sheet ? "plain sheet" : "plain surface", lightsEnd: plainUnderside + (sheet ? skySheen(1, true) : "") };
  }
  return {
    key: `surface detail ${kind}`,
    uniforms: { uGroundLayers: groundLayersUniform, ...bounceUniforms },
    declarations: surfaceDeclarations + bounceGLSL,
    fragment: surfaceKinds[kind].fragment,
    normalMaps: surfaceKinds[kind].normal ?? "",
    lightsEnd: surfaceBounce + (surfaceKinds[kind].sheen ? skySheen(surfaceKinds[kind].sheen) : ""),
  };
}

// Old corrugated iron: same folds, closer together, under the rust of each material.
const corrugatedSheet = quality.groundLayers
  ? roofSheet(0.21, false, 0.524) + "\n"
  : "vec2 rPos=vMapUv*vec2(2.9,1.25),rRun=vMapUv*vec2(44.,3.2);\n";
const corrugated = (key) =>
  quality.groundLayers
    ? {
        key: key + " sheet",
        uniforms: { uGroundLayers: groundLayersUniform, ...bounceUniforms },
        declarations: glslNoise + surfaceDeclarations + bounceGLSL,
        normalMaps: ownSeams + surfaceNormal + dullSheet,
        lightsEnd: surfaceBounce + skySheen(1),
      }
    : { key, declarations: glslNoise };

// Hue of a leaf of a hedge or bush from its vertex colour (the plant) and a texel of the sheet: light of the leaf (red),
// how far it has turned (green), twigs (blue).
const leafHue = `vec3 lHueOf(vec3 plant,vec3 leaf){
// An evergreen (dark, more green than red) keeps its colour; the leaves of the others turn one by one, in October.
float turn=mix(.12,1.,smoothstep(.62,.84,plant.r/plant.g))*(1.-smoothstep(1.1,1.5,plant.r/plant.g)),ripe=leaf.g*turn;
vec3 hue=mix(vec3(.84,.95,.88),vec3(1.44,.79,.40),smoothstep(.12,.9,ripe))*mix(vec3(1.),vec3(.92,.58,.62),smoothstep(.62,.90,ripe));
return mix(hue,vec3(1.3,.95,1.2),leaf.b*.8)*(.10+1.75*leaf.r);}
`;

// Tufts of leaves that stand out of a hedge or bush (foliage/leafCover.js).
const leafMaterial = ({ leaves, normal, side }) =>
  physical(
    { map: leaves, ...(normal && { normalMap: normal }), roughness: 0.78, alphaTest: 0.42, vertexColors: true, side: T.DoubleSide },
    {
      key: "leaf cover",
      uniforms: { uDither: foliageDither },
      declarations: `#define ALPINE_SHADOW_HARD
#define ALPINE_SHADOW_SCATTER ((lNoise(gl_FragCoord.xy)-.5)*.34+normalize(uSun)*.12)
uniform float uDither;
${leafHue}vec3 lNoise(vec2 p){return fract(52.9829189*fract(vec3(dot(p,vec2(.06711056,.00583715)),dot(p,vec2(.00583715,.06711056)),dot(p,vec2(.0431,.0717)))+uDither*vec3(.618,.755,.570)));}`,
      fragment: `vec2 lTexel=fwidth(vMapUv)*${side.toFixed(1)};
diffuseColor=vec4(diffuse*lHueOf(vColor.rgb,sampledDiffuseColor.rgb),sampledDiffuseColor.a*(1.+max(0.,log2(max(lTexel.x,lTexel.y)))*.12));
// Gaps smaller than a pixel are drawn at random, as in the crowns of the trees.
if(diffuseColor.a<mix(.42,.05+.80*lNoise(gl_FragCoord.xy).x,smoothstep(.6,2.2,log2(max(lTexel.x,lTexel.y)))))discard;
diffuseColor.a=1.;`,
      lightsEnd: `float lThrough=pow(saturate(dot(-geometryViewDir,directionalLights[0].direction)),2.);
reflectedLight.directDiffuse+=directionalLights[0].color*alpineSunShadow*diffuseColor.rgb*vec3(1.05,1.,.6)*lThrough*.05;`,
    }
  );

/** Painted front and rubble sides of the chapel of La Salette (scripts/bake_salette.py), read by the place on the wall. */
async function paintedChapel(anisotropy, renderer) {
  const light = quality.groundLayers ? {} : { resizeWidth: 1770, resizeHeight: 980 };
  const [map, normalMap] = await Promise.all([loadDecodedTexture("assets/textures/salette_albedo.webp", light), loadDecodedTexture("assets/textures/salette_normal.webp")]);
  map.colorSpace = T.SRGBColorSpace;
  for (const texture of [map, normalMap]) {
    // facadePanel() writes 0.44 u and 0.39 y.
    texture.repeat.set(1 / (0.44 * PAINTED.wide), 1 / (0.39 * PAINTED.high));
    texture.offset.set(0, -PAINTED.foot / PAINTED.high);
    texture.anisotropy = anisotropy(8);
    renderer?.initTexture(texture);
  }
  return physical({ map, normalMap, roughness: 0.94, vertexColors: true, side: T.DoubleSide, shadowSide: T.DoubleSide }, { ...paintedSurface(), key: "painted chapel" });
}

export async function materials({ anisotropy, groundDetail, roadDetailUniforms, renderer = null }) {
  const [painted, ...loaded] = await Promise.all([paintedChapel(anisotropy, renderer), ...ALBEDO_TYPES.map((n) => loadMaterialTextures(n, anisotropy, renderer))]);
  const maps = Object.fromEntries(loaded);
  const mapped = (key, base = 0xffffff, nScale = 0.85, roughness = 1.0, metalness = 0, kind = "mineral") =>
    physical({
      color: base,
      map: maps[key].albedo,
      normalMap: maps[key].normal,
      normalScale: new T.Vector2(nScale, nScale),
      roughnessMap: maps[key].roughness,
      roughness,
      metalness,
      vertexColors: true,
      side: T.DoubleSide,
      shadowSide: T.DoubleSide,
    }, surfaceDetail(kind));
  const solid = (base, roughness = 0.8, metalness = 0) =>
    physical({ color: base, roughness, metalness, vertexColors: true, side: T.DoubleSide, shadowSide: T.DoubleSide }, paintedSurface());
  const detailUniform = { uGroundDetail: { value: groundDetail } };
  const detailSampler = "uniform sampler2D uGroundDetail;";
  const isFastTerrain = quality.terrainShaderMode === "fast";
  const asphaltGround = physical(
    { roughness: 0.98, side: T.FrontSide },
    {
      key: (isFastTerrain ? "asphalt surface fast" : "asphalt surface") + (quality.groundLayers ? " layers" : ""),
      uniforms: quality.groundLayers ? { ...roadDetailUniforms, uGroundLayers: groundLayersUniform } : roadDetailUniforms,
      declarations:
        (isFastTerrain ? "#define USE_WIDE_PATCHES_TEX\nuniform sampler2D uWidePatches;\n" : "") +
        glslNoise +
        (quality.groundLayers ? "#define GROUND_LAYERS\n" + groundTonesGLSL : "") +
        asphaltGLSL,
      fragment: `vec2 xz=vWorld.xz;
      #ifdef USE_WIDE_PATCHES_TEX
      float wide=texture2D(uWidePatches,xz*0.0005625).r;
      float patches=texture2D(uWidePatches,xz*0.00666667).g;
      #else
      float patches=fbm2(xz*.16),wide=fbm2(xz*.018);
      #endif
      float wear=n2(xz*1.15);
      vec4 grains=groundGrains(xz,wide,patches);
      diffuseColor.rgb=asphaltColor(patches,wear,grains,roadWearAt(xz,dFdx(xz),dFdy(xz)),0.,roadVerge(wear,grains.b),xz,dFdx(xz),dFdy(xz),0.);`,
      // Lit as the roads of the terrain, which have no gloss and get the light of the slopes.
      lightsEnd: quality.groundLayers
        ? "reflectedLight.indirectDiffuse*=vec3(1.20,1.02,.80);reflectedLight.indirectSpecular=vec3(0.);reflectedLight.directSpecular=vec3(0.);"
        : "",
    }
  );
  const gravelGround = physical(
    { roughness: 0.98, vertexColors: true, side: T.FrontSide },
    {
      key: "gravel apron",
      uniforms: detailUniform,
      // Pebbles one to three centimetres across, each with its own tone and its round top; they melt into the grain
      // of the detail texture before they get smaller than a pixel.
      declarations: `${detailSampler}
      vec2 gStone=vec2(0.);float gNear=0.;
      vec3 gHash(vec2 c){vec3 q=fract(vec3(c.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
      vec3 gravelStones(vec2 p){
        vec2 cell=floor(p),f=p-cell;float first=9.,second=9.;vec3 kept=vec3(0.);
        for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
          vec3 h=gHash(cell+vec2(i,j));vec2 d=vec2(i,j)+h.xy-f;float r=dot(d,d)*(.55+1.1*h.z);
          if(r<first){second=first;first=r;gStone=-d;kept=h;}else second=min(second,r);
        }
        return vec3(sqrt(second)-sqrt(first),kept.zx);
      }`,
      fragment: `float aggregate=texture2D(uGroundDetail,vWorld.xz*.42).b-.5;
      vec3 gCover=vec3(1.+aggregate*1.28);
      vec2 gAt=vWorld.xz*52.;
      gNear=1.-smoothstep(.30,.85,max(length(dFdx(gAt)),length(dFdy(gAt))));
      if(gNear>0.){
        vec3 stones=gravelStones(gAt);
        gCover=mix(gCover,(.46+.66*smoothstep(-.04,.34,stones.x))*(.58+.72*stones.y)*mix(vec3(1.06,1.,.92),vec3(.95,1.,1.05),stones.z),gNear);
      }
      diffuseColor.rgb*=.37*gCover;`,
      normalMaps: "if(gNear>0.)normal=normalize(normal+(viewMatrix*vec4(gStone.x,0.,gStone.y,0.)).xyz*1.1*gNear);",
    }
  );
  // Slabs of washed gravel: rounded pebbles about a centimetre across, close together, standing out of a dark cement.
  const washedGravel = physical(
    { roughness: 0.92, vertexColors: true, side: T.DoubleSide },
    {
      key: "washed gravel",
      uniforms: detailUniform,
      declarations: `${detailSampler}
      vec2 wLean=vec2(0.);float wNear=0.;
      vec3 wHash(vec2 c){vec3 q=fract(vec3(c.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}`,
      fragment: `vec2 wAt=vWorld.xz*78.;
      wNear=1.-smoothstep(.35,1.05,max(length(dFdx(wAt)),length(dFdy(wAt))));
      float wGrain=texture2D(uGroundDetail,vWorld.xz*1.9).b-.5,wWide=texture2D(uGroundDetail,vWorld.xz*.31).b-.5;
      vec3 wCover=vec3(.80+wGrain*.55);
      if(wNear>0.){
        vec2 cell=floor(wAt),f=wAt-cell;float best=9.;vec3 kept=vec3(0.);
        for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
          vec3 h=wHash(cell+vec2(i,j));vec2 d=f-vec2(i,j)-.18-.64*h.xy;
          float a=h.z*6.28;d=mat2(cos(a),-sin(a),sin(a),cos(a))*d;d.y*=1.25;
          float r=length(d)/(.44+.24*h.x);
          if(r<best){best=r;kept=fract(h*vec3(17.3,31.7,57.1));wLean=mat2(cos(a),sin(a),-sin(a),cos(a))*d;}
        }
        float wStone=1.-smoothstep(.82,1.06,best);
        // Quartz, limestone, brown sandstone, grey schist.
        vec3 wTone=kept.x<.22?vec3(1.34,1.32,1.27):kept.x<.52?vec3(1.12,1.0,.82):kept.x<.76?vec3(.86,.68,.52):vec3(.74,.75,.77);
        wCover=mix(wCover,mix(vec3(.30,.285,.26),wTone*(.80+.34*kept.y)*(1.06-.30*best*best),wStone),wNear);
        wLean*=wStone*wNear*(.45+best*.8);
      }
      diffuseColor.rgb*=.44*wCover*(1.+wWide*.22);`,
      normalMaps: "normal=normalize(normal+(viewMatrix*vec4(wLean.x,0.,wLean.y,0.)).xyz);",
    }
  );
  // Trodden sand of the belvedere: fine grain, small stones scattered in it and pressed level.
  const sandGround = physical(
    { roughness: 0.98, vertexColors: true, side: T.FrontSide },
    {
      key: "trodden sand",
      uniforms: detailUniform,
      declarations: `${detailSampler}
      vec2 gLean=vec2(0.);
      vec3 gHash(vec2 c){vec3 q=fract(vec3(c.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
      // Stones of one size, one cell in 1/share: their cover and their tone.
      vec2 gScatter(vec2 p,float share){
        float near=1.-smoothstep(.35,1.,max(length(dFdx(p)),length(dFdy(p))));
        vec2 cell=floor(p),f=p-cell,found=vec2(0.);
        if(near>0.)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
          vec3 h=gHash(cell+vec2(i,j));if(h.z>share)continue;
          vec2 d=f-vec2(i,j)-h.xy;float a=h.x*6.28;d=mat2(cos(a),-sin(a),sin(a),cos(a))*d;d.y*=1.2+h.y;d+=.10*sin(d.yx*11.+h.xy*9.);
          float r=.26+.2*h.y,k=smoothstep(r,r*.72,length(d));
          if(k>found.x){found=vec2(k,fract(h.z*37.7/share));gLean=d/r*k*near*.55;}
        }
        return found*vec2(near,1.);
      }`,
      fragment: `vec2 gAt=vWorld.xz;
      float gFine=texture2D(uGroundDetail,gAt*2.3).b-.5,gWide=texture2D(uGroundDetail,gAt*.17).b-.5,gDust=texture2D(uGroundDetail,gAt*.61+.3).b-.5;
      vec3 gSand=vec3(1.+gFine*.62+gDust*.34+gWide*.5)*mix(vec3(1.03,1.,.95),vec3(.97,1.,1.04),smoothstep(-.2,.2,gDust));
      for(int k=0;k<3;k++){
        float gSize=k==0?165.:k==1?70.:26.;
        vec2 gStone=gScatter(gAt*gSize+float(k)*17.3,k==0?.75:k==1?.34:.10);
        gSand=mix(gSand*(1.-.35*smoothstep(0.,.5,gStone.x)*(1.-gStone.x)),mix(vec3(.72,.68,.62),vec3(1.34,1.33,1.30),gStone.y),gStone.x*(k==0?.6:.9));
      }
      diffuseColor.rgb*=.40*gSand;`,
      normalMaps: "normal=normalize(normal+(viewMatrix*vec4(gLean.x,0.,gLean.y,0.)).xyz);",
    }
  );
  const leaves = quality.leafTufts ? await loadHedgeLeaves(anisotropy, renderer, quality.leafTufts.plain) : null;
  // Inside of a hedge or bush: the same leaves again behind the tufts, four deep, each lower one in more shade, then the
  // dark between the twigs. Laid flat on each face, to the nearest eighth of a turn: the exact normal is too noisy far from
  // the origin of the village.
  const hedgeConfig = {
    key: "hedge inside",
    uniforms: { uLeaves: { value: leaves.leaves } },
    declarations: `uniform sampler2D uLeaves;
${leafHue}vec3 hHash(vec2 c){vec3 q=fract(vec3(c.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}`,
    fragment: `vec3 hN=normalize(cross(dFdx(vWorld),dFdy(vWorld)));
float hRise=floor(asin(clamp(hN.y,-1.,1.))/.7854+.53)*.7854,hTurn=abs(hRise)>1.5?0.:floor(atan(hN.x,hN.z)/.7854+.63)*.7854;
hN=vec3(cos(hRise)*sin(hTurn),sin(hRise),cos(hRise)*cos(hTurn));
vec3 hU=vec3(cos(hTurn),0.,-sin(hTurn)),hV=cross(hN,hU);
vec2 hAt=vec2(dot(vWorld,hU),dot(vWorld,hV))/.155,hDx=dFdx(hAt),hDy=dFdy(hAt);
vec3 hSum=vec3(0.);float hOpen=1.,hLight=.92;
for(int k=0;k<4;k++){
  vec2 p=hAt+vec2(.37,.61)*float(k),cell=floor(p);
  vec3 h=hHash(cell+float(k)*17.);
  float a=h.x*6.2832;mat2 turn=mat2(cos(a),-sin(a),sin(a),cos(a));
  vec2 f=turn*(p-cell-.5)*1.04;
  vec2 tile=vec2(floor(h.y*4.),floor(h.z*4.));
  vec4 leaf=textureGrad(uLeaves,(tile+clamp(f+.5,.01,.99))*.25,turn*hDx*.25,turn*hDy*.25);
  leaf.a*=step(max(abs(f.x),abs(f.y)),.5);
  float cover=smoothstep(.3,.6,leaf.a);
  hSum+=hOpen*cover*hLight*lHueOf(vColor.rgb,leaf.rgb);hOpen*=1.-cover;hLight*=.74;
}
diffuseColor.rgb*=hSum+hOpen*vec3(.17,.14,.12);`,
  };
  return {
    ...(leaves && { leafCards: leafMaterial(leaves) }),
    plaster: mapped("plaster", 0xffffff, 0.4, 1.0, 0, "plaster"),
    stone: mapped("stone", 0xffffff, 1.0, 1.0, 0, quality.groundLayers ? "dressed" : "mineral"),
    fresco: painted,
    ...(quality.groundLayers && {
      aged: mapped("plaster", 0xffffff, 0.4, 1.0, 0, "aged"),
      limed: mapped("plaster", 0xffffff, 0.4, 1.0, 0, "limed"),
      roughcast: mapped("plaster", 0xffffff, 0.4, 1.0, 0, "roughcast"),
      rock: mapped("stone", 0xffffff, 1.0, 1.0, 0, "rock"),
      masonry: mapped("stone", 0xffffff, 1.0, 1.0, 0, "masonry"),
      pavers: mapped("stone", 0xffffff, 1.0, 1.0, 0, "pavers"),
      tiles: mapped("slate", 0xffffff, 1.0, 1.0, 0, "tiles"),
    }),
    block: mapped("block", 0xffffff, 1.0, 1.0, 0, quality.groundLayers ? "block" : "mineral"),
    timber: mapped("timber", 0xffffff, 1.0, 1.0, 0, "timber"),
    // Boarded walls have their own batch on every profile: the windows are cut in it (wallCuts.js), never in the trims.
    boards: mapped("timber", 0xffffff, 1.0, 1.0, 0, quality.groundLayers ? "boards" : "timber"),
    freshTimber: mapped("freshTimber", 0xffffff, 1.0, 1.0, 0, "timber"),
    zinc: mapped("zinc", 0xffffff, 1.0, 1.0, 0.1, "zinc"),
    slate: mapped("slate", 0xffffff, 1.0, 1.0, 0.06, "slate"),
    asphalt: mapped("asphalt", 0xffffff, 0.9, 1.0),
    dirt: mapped("dirt", 0xffffff, 1.0, 1.0),
    sandstone: mapped("sandstone", 0xffffff, 0.35, 1.0),
    asphaltGround,
    gravelGround,
    washedGravel,
    sandGround,
    glass: alpineMaterial(
      T.MeshPhysicalMaterial,
      {
        color: 0xffffff,
        roughness: 0.06,
        metalness: 0.0,
        reflectivity: 0.9,
        ior: 1.52,
        vertexColors: true,
        side: T.DoubleSide,
        shadowSide: T.DoubleSide,
      },
      quality.groundLayers ? mirror("architectural glass") : { key: "architectural glass", colorFragment: glassFragment + plainNets, lightsEnd: glassLightsEnd }
    ),
    balustradeGlass: alpineMaterial(
      T.MeshPhysicalMaterial,
      {
        color: 0xc4d7d0,
        roughness: 0.06,
        metalness: 0.0,
        reflectivity: 0.9,
        ior: 1.52,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
        vertexColors: true,
        side: T.DoubleSide,
      },
      // Panes with a dark tint let less of the background through.
      { key: "balustrade glass", colorFragment: "diffuseColor.a = mix(diffuseColor.a, 0.72, smoothstep(0.13, 0.05, vColor.g));", lightsEnd: glassLightsEnd }
    ),
    // Rough enough for the sheet roofs seen against the sun: smoother, they turn white.
    paint: solid(0xffffff, 0.86),
    // Dry grass and leaves standing on the banks (buildings/dryGrass.js): single faces lit like the sward they grow from, whichever
    // way they turn; the flat ones that faced away from the sun stood out as black spikes.
    standingGrass: physical(
      { color: 0xffffff, roughness: 0.96, vertexColors: true, side: T.DoubleSide, shadowSide: T.DoubleSide },
      { key: "standing grass", normalMaps: "normal=normalize(normal*.45+(viewMatrix*vec4(0.,1.,0.,0.)).xyz);" }
    ),
    paintThin: physical({ color: 0xffffff, roughness: 0.68, metalness: 0, vertexColors: true, side: T.DoubleSide, shadowSide: T.DoubleSide }),
    iron: solid(0xffffff, 0.53, 0.68),
    chrome: solid(0xffffff, 0.34, 0.63),
    // Extensive green roof at the end of October: cushions of stonecrop turned rust and red, golden moss in drifts, bare substrate between.
    sedum: physical(
      { roughness: 0.98, vertexColors: true, side: T.DoubleSide, shadowSide: T.DoubleSide },
      quality.groundLayers ? {
        key: "sedum roof layers",
        uniforms: { uGroundLayers: groundLayersUniform },
        declarations: surfaceDeclarations,
        fragment: `${surfaceUV}
vec4 dLeaf=texture(uGroundLayers,vec3(sUV*.83,3.)),dTuft=texture(uGroundLayers,vec3(sUV.yx*.41+.3,0.)),dWide=texture(uGroundLayers,vec3(sUV*.037+.6,1.)),dSpot=texture(uGroundLayers,vec3(sUV*.19,1.));
float dGold=smoothstep(.42,.66,dWide.r*.55+dSpot.g*.35+dLeaf.r*.22),dRed=smoothstep(.45,.75,dSpot.b*.6+dLeaf.a*.4),dBare=smoothstep(.50,.24,dLeaf.a*.6+dSpot.r*.45);
vec3 dTone=mix(mix(vec3(.178,.118,.084),vec3(.165,.074,.060),dRed),vec3(.250,.205,.080),dGold);
dTone=mix(dTone,vec3(.200,.172,.148),dBare*.75);
diffuseColor.rgb=dTone*mix(.42,1.30,dLeaf.a)*mix(.72,1.12,dTuft.b);
sSlope=(dLeaf.gb-.5)*1.5+(dTuft.rg-.5).yx*.8;`,
        normalMaps: surfaceNormal,
      } : {
        key: "sedum roof",
        declarations: glslNoise,
        fragment: `vec2 p=vWorld.xz;
        float amount=smoothstep(.34,.80,fbm2(p*.72)*.75+n2(p*3.1)*.22+n2(p*14.)*.24);
        diffuseColor.rgb=mix(vec3(.098,.060,.043),vec3(.125,.112,.045),amount)*(1.+(n2(p*39.)-.5)*.38);`,
      }
    ),
    // Moss on old walls, sheets and posts, in its vertex colour: cushions of a few centimetres, dark between them, then their shoots.
    // Where the colour runs to black at the border of a mat, only its thickest cushions are left.
    moss: physical(
      { roughness: 1, vertexColors: true, side: T.DoubleSide, shadowSide: T.DoubleSide },
      {
        key: "moss",
        declarations: `${glslNoise}\nvec2 mSlope;`,
        fragment: `vec2 mAt=vec2(vWorld.x+vWorld.z*.7,vWorld.y+vWorld.z*.45),mBig=mat2(.87,.5,-.5,.87)*mAt*34.,mFine=mat2(.34,.94,-.94,.34)*mAt*210.;
        float mWide=length(fwidth(mAt)),mNear=1.-smoothstep(.004,.016,mWide),mClose=1.-smoothstep(.001,.004,mWide);
        float mCushion=n2(mBig)*.45+n2(mat2(.6,.8,-.8,.6)*mBig*1.9+7.)*.33+n2(mat2(.8,-.6,.6,.8)*mBig*3.7+3.)*.22,mShoot=n2(mFine)*.6+n2(mat2(.6,.8,-.8,.6)*mFine*2.1)*.4;
        if(vColor.r<.022*(.12+n2(mAt*13.)*.6+mCushion*.5+(mShoot-.5)*.25))discard;
        mSlope=vec2(n2(mBig+vec2(.2,0.))-n2(mBig-vec2(.2,0.)),n2(mBig+vec2(0.,.2))-n2(mBig-vec2(0.,.2)))*mNear*1.3+vec2(n2(mFine+vec2(.3,0.))-n2(mFine-vec2(.3,0.)),n2(mFine+vec2(0.,.3))-n2(mFine-vec2(0.,.3)))*mClose*.5;
        diffuseColor.rgb*=mix(1.,mix(.34,1.5,smoothstep(.28,.72,mCushion)),mNear)*mix(1.,mix(.25,1.75,mShoot),mClose)*mix(vec3(1.),mix(vec3(1.10,.96,.80),vec3(.86,1.08,.80),n2(mAt*4.7)),.8);`,
        normalMaps: "normal=normalize(normal-(viewMatrix*vec4(mSlope.x,mSlope.y,mSlope.x*.7,0.)).xyz);",
      }
    ),
    hedge: physical({ roughness: 0.96, vertexColors: true, side: T.DoubleSide, shadowSide: T.DoubleSide }, hedgeConfig),
    churchPatina: physical(
      { roughness: 0.62, metalness: 0.16, vertexColors: true, side: T.DoubleSide, shadowSide: T.DoubleSide },
      {
        key: "patinated copper shingles",
        declarations: glslNoise,
        // Tower frame (landmarks/church.js): scales 22 cm wide in courses of 16 cm, purple in the run of the lantern, verdigris at the corners.
        fragment: `
        vec2 pAt=vWorld.xz-vec2(273.842,80.389),pQ=vec2(.9146*pAt.x-.4044*pAt.y,.4044*pAt.x+.9146*pAt.y),pA=abs(pQ);
        bool pSide=pA.x>pA.y;
        float pAlong=pSide?pQ.y:pQ.x,pOut=max(pA.x,pA.y),pUp=(3.1-pOut)*.78+(vWorld.y-87.93)*.86;
        float pRun=n2(vec2(pAlong*5.3+(pSide?7.:31.)*sign(pSide?pQ.x:pQ.y),vWorld.y*.35)),pWide=fbm2(vec2(pAlong*1.7,vWorld.y*.5)+sign(pQ)*3.);
        vec3 pBrown=vec3(.060,.038,.042),pGreen=mix(vec3(.105,.118,.088),vec3(.128,.172,.146),smoothstep(1.5,2.5,pOut)*.7+smoothstep(.5,1.,pWide)*.3);
        float pScale=0.;
        vec3 pTilt=vec3(0.);
        if(vWorld.y<91.24&&pOut>.97){
          float pBare=smoothstep(.45,1.05,abs(pAlong-.25*(pOut-1.6))+(pRun-.5)*.75+(pWide-.5)*.6);
          vec2 pG=vec2(pAlong/.22,pUp/.16);
          float pRow=floor(pG.y),pY=pG.y-pRow,pX=fract(pG.x+.5*mod(pRow,2.))-.5,pCurve=2.2*pX*pX;
          bool pLower=pY<pCurve;
          if(pLower)pRow-=1.;
          float pCell=floor(pG.x+.5*mod(pRow,2.)),pTone=fract(sin(dot(vec2(pCell,pRow),vec2(12.9898,78.233)))*43758.5453);
          float pSeen=1.-smoothstep(.10,.42,max(fwidth(pG.x),fwidth(pG.y)));
          float pEdge=abs(pY-pCurve);
          diffuseColor.rgb=mix(mix(pBrown,vec3(.092,.086,.054),smoothstep(.55,.9,pRun)*.6)*(.8+.4*pRun),pGreen*(.80+.42*pWide),pBare)*mix(1.,.68+.64*pTone*pTone,pSeen);
          diffuseColor.rgb*=1.-(pLower?.55:.0)*(1.-smoothstep(.0,.22,pEdge))*pSeen;
          diffuseColor.rgb*=1.+(pLower?0.:.45)*(1.-smoothstep(.0,.10,pEdge))*pSeen;
          pTilt=(vec3(pTone,fract(pTone*7.3),fract(pTone*13.7))-.5)*.16*pSeen;
        }else{
          float pStreak=n2(vec2(atan(pQ.y,pQ.x)*9.,vWorld.y*.6)),pBlot=fbm2(vec2(atan(pQ.y,pQ.x)*2.6,vWorld.y*1.3));
          diffuseColor.rgb=pBrown*mix(vec3(1.),vec3(1.32,1.14,1.12),pStreak)*(.74+.62*pBlot);
          float pJoint=abs(fract((vWorld.y-91.86)/1.02)-.5)*1.02;
          diffuseColor.rgb*=1.-.28*(1.-smoothstep(.0,.02+fwidth(vWorld.y),abs(pJoint-.51)))*step(91.9,vWorld.y)*step(vWorld.y,94.8);
          pTilt=(vec3(pBlot,pStreak,pBlot*pStreak)-.4)*.07;
        }
        `,
        normalMaps: "normal=normalize(normal+(viewMatrix*vec4(pTilt,0.)).xyz);",
      }
    ),
    // Rust does not mirror the sky: without `lightsEnd` whole slopes turned blue.
    rustedZinc: physical(
      {
        map: maps.zinc.albedo,
        normalMap: maps.zinc.normal,
        normalScale: new T.Vector2(0.75, 0.75),
        roughnessMap: maps.zinc.roughness,
        roughness: 1.14,
        metalness: 0.2,
        vertexColors: true,
        side: T.DoubleSide,
        shadowSide: T.DoubleSide,
      },
      {
        ...corrugated("oxidized corrugated sheet"),
        ...(quality.groundLayers && { lightsEnd: surfaceBounce + "\nreflectedLight.indirectSpecular*=mix(.55,.10,rOld);\n" + skySheen(1) }),
        fragment: corrugatedSheet + `float wide=fbm2(vWorld.xz*.31);
      float run=n2(rRun)*.55+n2(rRun*vec2(2.05,2.8))*.2;
      float oxidation=smoothstep(.42,.70,wide*.55+run*.6);
      vec3 grey=vec3(dot(diffuseColor.rgb,vec3(.3333)));
      vec3 base=mix(diffuseColor.rgb,grey*vec3(.99,1.,1.01),.30);
      #ifdef USE_COLOR
      // Savoie PCRS over the Saint-Joseph barn: whole sheets rust, others stay galvanised with streaks.
      // A pale sheet keeps its zinc between brown patches; a dark one is brown all over.
      vec3 rT=max(vColor.rgb,vec3(.02));
      float rPale=smoothstep(.22,.55,dot(rT,vec3(.33)));
      float rSheet=fract(sin(dot(floor(rPos),vec2(12.99,78.23)))*43758.5453);
      float rOld=clamp(oxidation*mix(1.,.55+.75*rSheet,rPale)+smoothstep(.62,.80,rSheet+run*.35-.1)*rPale*.75,0.,1.);
      vec3 rust=mix(mix(vec3(.175,.098,.068),vec3(.30,.185,.125),run),mix(vec3(.140,.060,.040),vec3(.275,.132,.076),run),rPale)*(.80+.45*wide);
      diffuseColor.rgb=mix(base,rust/rT*mix(dot(rT,vec3(.33))/.21,1.,rPale),rOld*mix(.62,.94,rPale));
      #else
      diffuseColor.rgb=mix(base,diffuseColor.rgb*vec3(1.30,.86,.68),oxidation);
      #endif`,
      }
    ),
    streakedZinc: physical(
      {
        map: maps.zinc.albedo,
        normalMap: maps.zinc.normal,
        normalScale: new T.Vector2(0.65, 0.65),
        roughnessMap: maps.zinc.roughness,
        roughness: 1.26,
        metalness: 0.16,
        vertexColors: true,
        side: T.DoubleSide,
        shadowSide: T.DoubleSide,
      },
      {
        ...corrugated("streaked galvanized roof"),
        fragment: corrugatedSheet + `vec2 sheet=vMapUv;
        float run=n2(sheet*vec2(53.,4.));
        float small=n2(sheet*vec2(78.,13.));
        float oxidation=smoothstep(.53,.71,run*.75+small*.25);
        diffuseColor.rgb*=mix(vec3(1.10,1.11,1.11),vec3(1.07,.62,.42),oxidation*.81);`,
      }
    ),
    water: physical(
      { color: 0x476f72, roughness: 0.27, metalness: 0.27, transparent: true, opacity: 0.72, side: T.DoubleSide },
      {
        key: "stationary water",
        declarations: glslNoise,
        fragment: "float facets=fbm2(vec2(vWorld.x*.36+vWorld.z*.91,vWorld.z*1.2)); diffuseColor.rgb*=mix(.71,1.33,facets);",
      }
    ),
    basin: physical(
      { color: 0xffffff, roughness: 0.16, metalness: 0, transparent: true, opacity: 0.74, side: T.DoubleSide, vertexColors: true },
      quality.groundLayers ? basinWater : { key: "basins, plain" }
    ),
  };
}

export function addHouseMaterials({ mats, batches, architecture, Batch, renderer = null }) {
  // Same procedural maps as materials() builds (canvasMap is seeded by type): reuse them.
  mats.homeTimber = physical({
    map: mats.timber.map,
    normalMap: mats.timber.normalMap,
    normalScale: new T.Vector2(0.65, 0.65),
    roughnessMap: mats.timber.roughnessMap,
    roughness: 1.0,
    side: T.DoubleSide,
    shadowSide: T.DoubleSide,
    vertexColors: true,
    // Stained boards, redder and lighter than the weathered barns (drone photos).
    color: quality.groundLayers ? 0xd8a296 : 0xb9a08c,
  }, surfaceDetail("boards"));
  mats.homePlaster = physical({
    map: mats.plaster.map,
    normalMap: mats.plaster.normalMap,
    normalScale: new T.Vector2(0.22, 0.22),
    roughnessMap: mats.plaster.roughnessMap,
    roughness: 1.0,
    side: T.DoubleSide,
    shadowSide: T.DoubleSide,
    vertexColors: true,
  }, surfaceDetail("cleanPlaster"));
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const px = ctx.createImageData(256, 256);
  const random = seedRandom(1415);
  for (let y = 0, k = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++, k += 4) {
      const dx = x - 132;
      const dy = (y - 124) * 1.06;
      const r = Math.hypot(dx, dy);
      const warp = 1.7 * Math.sin(x * 0.021 + y * 0.033) + 1.1 * Math.cos(y * 0.07);
      const rings = Math.sin((r + warp) * 0.58) * 10 + Math.sin(r * 0.19) * 5;
      const bark = smooth(107, 130, r);
      const m = (random() - 0.5) * 22 + rings;
      px.data[k] = mix(205, 94, bark) + m;
      px.data[k + 1] = mix(180, 79, bark) + m;
      px.data[k + 2] = mix(143, 60, bark) + m;
      px.data[k + 3] = 255;
    }
  }
  ctx.putImageData(px, 0, 0);
  const grain = new T.CanvasTexture(canvas);
  grain.colorSpace = T.SRGBColorSpace;
  renderer?.initTexture(grain);
  mats.logEnd = physical({ map: grain, roughness: 0.95, vertexColors: true, side: T.DoubleSide, shadowSide: T.DoubleSide });
  mats.homeGlass = alpineMaterial(
    T.MeshPhysicalMaterial,
    {
      color: 0xaac5d9,
      roughness: 0.06,
      metalness: 0.0,
      reflectivity: 0.9,
      ior: 1.52,
      side: T.DoubleSide,
      shadowSide: T.DoubleSide,
      vertexColors: true,
    },
    quality.groundLayers ? mirror("procedural house glazing") : { key: "procedural house glazing", colorFragment: glassFragment + plainNets, lightsEnd: glassLightsEnd }
  );
  for (const m of ["homeTimber", "homePlaster", "homeGlass", "logEnd"]) {
    batches[m] = new Batch(mats[m], architecture);
  }
}
