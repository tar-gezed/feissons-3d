varying vec3 dir;uniform vec3 sun;
void main(){
 vec3 d=normalize(dir);float elevation=max(0.,d.y);float toward=dot(d,sun);
 float horizon=exp(-elevation*5.5);
 vec3 zenith=vec3(.065,.215,.485);vec3 lavender=vec3(.285,.365,.62);
 vec3 peach=mix(vec3(.50,.49,.65),vec3(1.25,.515,.285),.22+.78*pow(max(toward,0.),3.));
 vec3 sky=mix(mix(lavender,zenith,smoothstep(0.,.78,elevation)),peach,horizon*.90);
 float m=pow(max(toward,0.),12.)*.29+pow(max(toward,0.),63.)*.57;
 sky+=vec3(.93,.44,.15)*m;
 float angular=acos(clamp(toward,-1.,1.));float sunDisk=1.-smoothstep(.005,.007,angular);
 sky+=vec3(13.,7.3,3.2)*sunDisk+vec3(.45,.25,.10)*exp(-angular*17.);
 if(d.y>.025){
  vec2 p=d.xz/(d.y+.26);vec2 v=vec2(p.x*.64+p.y*.21,p.y*.40-p.x*.51);
  vec2 warp=vec2(n2(v*1.6),n2(v*1.9+7.7));
  float cloud=fbm2(v*vec2(3.9,16.0)+warp*.88+vec2(2.4,11.));
  float wisps=smoothstep(.58,.77,cloud)*smoothstep(.03,.19,d.y)*(1.-smoothstep(.45,.92,d.y));
  vec3 cirrus=mix(vec3(.81,.61,.66),vec3(1.60,.90,.49),pow(max(0.,toward),2.));
  sky=mix(sky,cirrus,wisps*.17);
 }
 gl_FragColor=vec4(sky,1.);
}
