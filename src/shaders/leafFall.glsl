// Carpet of leaves under the trees that shed them late (October 2024): from x, z to x, z, then its reach, how thick it lies and how
// russet it is. Shared by the ground and the grass.
const vec4 LEAF_FALL[9]=vec4[9](vec4(-30.4,-4.4,-30.4,-4.4),vec4(-34.4,.3,-23.5,-3.1),vec4(195.3,112.8,191.8,113.),vec4(183.4,126.2,183.4,126.2),vec4(243.,95.,243.,95.),vec4(-37.4,1.7,-34.4,.3),
  vec4(-195.,102.,-187.,108.6),vec4(-109.5,-160.,-111.5,-148.),vec4(-112.,-138.,-121.,-155.));
const vec3 LEAF_BED[9]=vec3[9](vec3(5.4,1.,0.),vec3(1.9,1.,0.),vec3(6.,1.,0.),vec3(6.5,1.,0.),vec3(7.,1.,0.),vec3(1.2,1.,0.),vec3(3.6,.62,1.),vec3(6.,.95,.05),vec3(5.2,.42,.1));
/** How thick the leaves lie, how russet they are. */
vec2 leafFall(vec2 xz){
  vec2 fall=vec2(0.);
  for(int k=0;k<9;k++){
    vec2 a=LEAF_FALL[k].xy,b=LEAF_FALL[k].zw-a,p=xz-a;
    float lie=(1.-smoothstep(.35,1.,length(p-b*clamp(dot(p,b)/max(dot(b,b),1e-4),0.,1.))/LEAF_BED[k].x))*LEAF_BED[k].y;
    if(lie>fall.x)fall=vec2(lie,LEAF_BED[k].z);
  }
  return fall;
}
