// Tussocks of the pastures, shared by the ground and the 3D blades so that both agree: x the tussock
// (0 the trodden soil between them, 1 its crown), y a slower tone, green to straw.
float scHash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float scNoise(vec2 p){
  vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);
  return mix(mix(scHash(i),scHash(i+vec2(1.,0.)),f.x),mix(scHash(i+vec2(0.,1.)),scHash(i+vec2(1.,1.)),f.x),f.y);
}
// Banks too steep for the mower: x the tussock hanging over the next one (0 the dark hollow under it, 1 its crown), y dead (1) or
// green (0).
vec2 bankTussock(vec2 xz){
  vec2 q=mat2(.64,.77,-.77,.64)*xz;
  float a=scNoise(q*vec2(2.1,2.7)),b=scNoise(q*vec2(5.1,6.3)+7.3);
  return vec2(smoothstep(.28,.66,a*.60+b*.40),smoothstep(.34,.62,scNoise(q*2.3+3.9)*.55+scNoise(xz*.31+1.7)*.45));
}
vec2 swardClump(vec2 xz){
  vec2 q=mat2(.83,.56,-.56,.83)*xz;
  float a=scNoise(q*vec2(2.3,3.1)),b=scNoise(q*vec2(5.3,6.7)+3.7),c=scNoise(q*.55+11.);
  return vec2(smoothstep(.22,.80,a*.62+b*.26+c*.14),scNoise(q*.31+5.)*.6+c*.4);
}
