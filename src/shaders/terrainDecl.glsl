uniform sampler2D uLand0,uLand1,uLand2,uRoadCore,uRoadVillage,uMeadowTone,uLandFar,uWidePatches,uAlpineCore,uAlpineMid,uAlpineFar,uMicroRelief;
uniform vec4 uBoxFar;
uniform vec4 uBox0,uBox1,uBox2,uRoadCoreBox,uRoadVillageBox,uMeadowBox;
uniform vec2 uRockXz;
uniform vec3 uSunShadowBox;
float edge(vec2 x,vec4 b){vec2 d=min(x-b.xy,b.zw-x);return min(d.x,d.y);}
vec4 groundMask(sampler2D tex,vec2 x,vec4 b,vec2 dx,vec2 dy){
  vec2 scale=vec2(1.,-1.)/(b.zw-b.xy);
  return textureGrad(tex,(x-b.xy)*scale+vec2(0.,1.),dx*scale,dy*scale);
}
vec2 sampleAlpine(sampler2D tex,vec2 xz,vec4 box){
  return texture2D(tex,clamp((xz-box.xy)/(box.zw-box.xy),0.,1.)).rg;
}
