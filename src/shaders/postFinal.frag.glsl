varying vec2 vUv;uniform sampler2D inputTex,glowTex;uniform vec2 resolution,uvScale,uvMax;
uniform float exposure,dof;
vec4 scene(vec2 uv){return texture2D(inputTex,min(uv,uvMax));}
vec3 aces(vec3 v){return clamp((v*(2.51*v+.03))/(v*(2.43*v+.59)+.14),0.,1.);}
vec3 linearToDisplay(vec3 c){return mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(vec3(.0031308),c));}
void main(){
 vec2 pixel=1./resolution;vec2 centered=vUv-.5;
 vec2 aberration=centered*dot(centered,centered)*.0017*uvScale;
 vec2 base=vUv*uvScale;
 vec3 c=scene(base).rgb;
 c.r=scene(base+aberration).r;c.b=scene(base-aberration).b;
 float blur=smoothstep(.29,.53,abs(vUv.y-.49))*dof;
 if(blur>0.){
  vec3 soft=scene(base+pixel*vec2(1.7,.8)).rgb;
  soft+=scene(base-pixel*vec2(1.7,.8)).rgb;
  soft+=scene(base+pixel*vec2(-.8,1.7)).rgb;
  soft+=scene(base-pixel*vec2(-.8,1.7)).rgb;
  c=mix(c,soft*.25,blur);
 }
 c+=texture2D(glowTex,vUv).rgb*.105;
 c*=vec3(1.035,1.0,.969);
 c=aces(c*exposure);
 c=linearToDisplay(c);
 float vignette=1.-.23*pow(clamp(dot(centered,centered)*1.83,0.,1.),1.1);
 float grain=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.009;
 c=c*vignette+grain;
 gl_FragColor=vec4(c,1.);
}
