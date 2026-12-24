// Carpet of golden leaves under the trees that shed them late (October 2024): from x, z to x, z, and its reach. Shared by the ground and the grass.
const vec4 LEAF_FALL[6]=vec4[6](vec4(-30.4,-4.4,-30.4,-4.4),vec4(-34.4,.3,-23.5,-3.1),vec4(195.3,112.8,191.8,113.),vec4(183.4,126.2,183.4,126.2),vec4(243.,95.,243.,95.),vec4(-37.4,1.7,-34.4,.3));
const float LEAF_REACH[6]=float[6](5.4,1.9,6.,6.5,7.,1.2);
float leafFall(vec2 xz){
  float fall=0.;
  for(int k=0;k<6;k++){
    vec2 a=LEAF_FALL[k].xy,b=LEAF_FALL[k].zw-a,p=xz-a;
    fall=max(fall,1.-smoothstep(.35,1.,length(p-b*clamp(dot(p,b)/max(dot(b,b),1e-4),0.,1.))/LEAF_REACH[k]));
  }
  return fall;
}
