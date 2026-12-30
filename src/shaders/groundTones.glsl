// Colours of the open ground, shared by the near and far terrain (linear albedo). Taken from the drone
// photos of the village in autumn: tan and olive meadows, green only where they were mown or are wet.
#ifdef GROUND_LAYERS
precision highp sampler2DArray;
uniform sampler2DArray uGroundLayers;
vec4 groundLayer(float layer,vec2 uv,vec2 dx,vec2 dy){return textureGrad(uGroundLayers,vec3(uv,layer),dx,dy);}
// Meadow parcels: a tone and a mowing direction per warped cell. x tone, y stripes, z hedge line.
vec3 meadowParcels(vec2 p,vec2 warp){
  vec2 q=p*vec2(.0125,.019)+warp;
  vec2 c=floor(q),f=q-c;
  float best=9.,second=9.;vec2 id=vec2(0.);
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    vec2 g=vec2(float(i),float(j)),o=vec2(hash21(c+g),hash21(c+g+37.3));
    float d=length(g+o*.8+.1-f);
    if(d<best){second=best;best=d;id=c+g;}else second=min(second,d);
  }
  float h=hash21(id+5.1),a=(h-.5)*1.1;
  float s=sin(dot(p,vec2(sin(a),cos(a)))*1.55);
  return vec3(hash21(id+11.7),s*step(.42,h),1.-smoothstep(.0,.05,second-best));
}
#endif
vec3 meadowColor(float dryness,float lush){
  vec3 c=mix(vec3(.098,.134,.036),vec3(.158,.165,.056),smoothstep(.18,.52,dryness));
#ifdef GROUND_LAYERS
  // Measured on DJI_0118: dry banks (179,151,121), mown meadows (150,149,104) in sRGB.
  const vec3 dry=vec3(.245,.184,.092);
  // The green of DJI_0118 and DJI_0144 holds almost no blue: (124,119,50).
  vec3 balance=mix(vec3(.80,.74,.70),vec3(.90,.82,1.30),smoothstep(.40,.85,dryness));
#else
  const vec3 dry=vec3(.262,.205,.098),balance=vec3(.68,.76,.74);
#endif
  c=mix(c,dry,smoothstep(.48,.95,dryness));
  return mix(c,vec3(.082,.146,.030),lush)*balance;
}
// Above the woods: dry alpine turf, then scree and bare rock.
vec3 alpineTurf(float t){return mix(vec3(.150,.140,.056),vec3(.250,.185,.088),t);}
vec3 rockColor(float tone){return mix(vec3(.128,.122,.112),vec3(.345,.325,.290),tone);}
float snowCover(float altitude,float slope,float north,float noise){
  // October: the panoramas show bare crests up to 2600 m.
  float line=2790.-260.*north+(noise-.5)*620.;
  return smoothstep(line-90.,line+170.,altitude)*(1.-smoothstep(.30,.56,slope+(noise-.5)*.22));
}
