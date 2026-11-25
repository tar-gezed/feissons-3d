varying vec2 vUv;uniform sampler2D inputTex;uniform float threshold;uniform vec2 uvScale,uvMax;
void main(){vec3 c=texture2D(inputTex,min(vUv*uvScale,uvMax)).rgb;float m=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*max(0.,m-threshold)/max(m,.0001),1.);}
