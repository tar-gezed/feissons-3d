import * as T from "three";
import { sunBakeGLSL, sunBakeUniforms } from "./sunBake.js";
import { enableCameraReversedDepth, isReversedDepth } from "../core/threeCompat.js";

// Baked light sent back by the ground (profiles with `groundLayers`).
//
// The sun does not move, so neither does the light the sunlit meadows, roads and yards throw onto the
// façades. Right after the ground sun atlas (world/sunBake.js) is baked, the terrain colour is drawn
// from above over the village, multiplied by that atlas and blurred into a small mipmapped map. A wall
// reads it twice, in front of its foot and further out: warm above a sunlit yard, green above grass,
// dim over a lane in the shade.

const SIZE = 1024;

export const bounceUniforms = {
  uBounce: { value: null },
  uBounceBox: { value: new T.Vector4(0, 0, 1, 1) },
};

// Light leaving the ground around `p`, as a share of the sun's irradiance.
export const bounceGLSL = /* glsl */ `
uniform sampler2D uBounce;
uniform vec4 uBounceBox;
vec3 groundBounce(vec3 p,vec3 n){
  vec2 size=uBounceBox.zw-uBounceBox.xy;
  vec2 a=(p.xz+n.xz*3.-uBounceBox.xy)/size,b=(p.xz+n.xz*11.-uBounceBox.xy)/size;
  vec2 d=min(a,1.-a);
  vec3 c=textureLod(uBounce,vec2(a.x,1.-a.y),1.5).rgb*.5+textureLod(uBounce,vec2(b.x,1.-b.y),3.5).rgb*.5;
  // Part of it comes back from the pale façades across the lane: less tinted than the grass.
  c=mix(c,vec3(dot(c,vec3(.2126,.7152,.0722)))*vec3(1.05,1.,.96),.45);
  return mix(vec3(.075,.072,.058),c,smoothstep(0.,.03,min(d.x,d.y)));
}
`;

export function createBounceBaker({ renderer, region, makeAlbedoMaterial }) {
  const options = {
    type: T.UnsignedByteType,
    format: T.RGBAFormat,
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
    generateMipmaps: false,
    depthBuffer: true,
  };
  const albedo = new T.WebGLRenderTarget(SIZE, SIZE, options);
  const target = new T.WebGLRenderTarget(SIZE, SIZE, {
    ...options,
    minFilter: T.LinearMipmapLinearFilter,
    generateMipmaps: true,
    depthBuffer: false,
  });
  target.texture.name = "ground bounce";
  const box = new T.Vector4(region.minX, region.minZ, region.maxX, region.maxZ);
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 8000);
  camera.up.set(0, 0, -1);
  enableCameraReversedDepth(camera, isReversedDepth(renderer));
  const scene = new T.Scene();
  scene.matrixWorldAutoUpdate = false;
  const composite = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { ...sunBakeUniforms, uAlbedo: { value: albedo.texture }, uBox: { value: box } },
    vertexShader: "varying vec2 vUv;\nvoid main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform sampler2D uAlbedo;
      uniform vec4 uBox;
      ${sunBakeGLSL}
      void main(){
        vec3 sum=vec3(0.);
        float weight=0.;
        // .62: mean cosine of the sun on the village slopes; .09: the sky, on the shaded ground too.
        for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){
          vec2 q=clamp(vUv+vec2(i,j)*1.6/${SIZE.toFixed(1)},0.,1.);
          float w=exp(-float(i*i+j*j)*.30);
          vec2 xz=vec2(mix(uBox.x,uBox.z,q.x),mix(uBox.w,uBox.y,q.y));
          sum+=texture2D(uAlbedo,q).rgb*(alpineBakedSun(xz).x*.62+.09)*w;
          weight+=w;
        }
        gl_FragColor=vec4(sum/weight,1.);
      }`,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), composite);
  quad.frustumCulled = false;
  const quadScene = new T.Scene();
  quadScene.add(quad);

  return function bake(receivers) {
    scene.clear();
    const material = makeAlbedoMaterial();
    for (const mesh of receivers) {
      const proxy = new T.Mesh(mesh.geometry, material);
      proxy.matrixAutoUpdate = proxy.matrixWorldAutoUpdate = false;
      proxy.matrixWorld.copy(mesh.matrixWorld);
      proxy.frustumCulled = false;
      scene.add(proxy);
    }
    const cx = (box.x + box.z) / 2;
    const cz = (box.y + box.w) / 2;
    camera.position.set(cx, 4000, cz);
    camera.lookAt(cx, 0, cz);
    const half = [(box.z - box.x) / 2, (box.w - box.y) / 2];
    Object.assign(camera, { left: -half[0], right: half[0], top: half[1], bottom: -half[1] });
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    const previous = renderer.getRenderTarget();
    const shadowAuto = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    try {
      renderer.setRenderTarget(albedo);
      renderer.clear(true, true, false);
      renderer.render(scene, camera);
      renderer.setRenderTarget(target);
      renderer.render(quadScene, camera);
    } finally {
      renderer.setRenderTarget(previous);
      renderer.shadowMap.autoUpdate = shadowAuto;
      scene.clear();
    }
    bounceUniforms.uBounce.value = target.texture;
    bounceUniforms.uBounceBox.value.copy(box);
  };
}
