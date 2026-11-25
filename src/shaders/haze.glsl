uniform vec3 uSun; varying vec3 vWorld;
vec3 hazeColor(vec3 ray){
 float sundot=max(0.,dot(ray,uSun));
 vec3 air=mix(vec3(.285,.408,.558),vec3(.77,.435,.29),pow(sundot,5.)*.64);
 return air; }
vec3 atmosphere(vec3 rgb){
 vec3 delta=vWorld-cameraPosition;float r=length(delta);vec3 ray=delta/max(1.,r);
 float density=.000032+ .000060*exp(-max(0.,(vWorld.y+cameraPosition.y)*.5+460.)*.0022);
 float scattering=1.-exp(-r*density);
 float mist=(1.-exp(-r*.00021))*.15*exp(-max(0.,vWorld.y+670.)*.0044);
 vec3 air=hazeColor(ray);
 return mix(rgb,mix(air,vec3(.65,.59,.60),mist),min(.94,scattering+mist));
}
