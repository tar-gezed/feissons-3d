float hash21(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+1.),f.x),f.y);}
float fbm2(vec2 p){return .56*n2(p)+.27*n2(p*2.03)+.12*n2(p*4.11)+.05*n2(p*8.23);}
