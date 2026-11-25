varying vec2 vUv;uniform sampler2D inputTex;uniform vec2 stepUV;
void main(){vec3 c=texture2D(inputTex,vUv).rgb*.227027;
 c+=texture2D(inputTex,vUv+stepUV*1.384615).rgb*.316216;
 c+=texture2D(inputTex,vUv-stepUV*1.384615).rgb*.316216;
 c+=texture2D(inputTex,vUv+stepUV*3.230769).rgb*.070270;
 c+=texture2D(inputTex,vUv-stepUV*3.230769).rgb*.070270;
 gl_FragColor=vec4(c,1.);}
