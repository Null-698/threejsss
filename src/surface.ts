export default `
precision highp float;
varying vec3 P,N;
varying vec4 tint;
varying vec2 st;
uniform vec3 eye,sun,carPos,carDir,rival1,rival2,rival3,rival4;
uniform vec4 weather,timing,climate,controls;
uniform sampler2D base,env,bump,panorama,shade;
#define day climate.x
#define cloud climate.y
#define wet weather.x
#define snow weather.y
#define clockTime timing.x
// GGX microfacet distribution with Schlick Fresnel and Smith masking.
float lacquer(vec3 n,vec3 v,vec3 l,float rough){
 vec3 h=normalize(l+v);
 float nv=max(.001,dot(n,v)),nl=max(.001,dot(n,l)),nh=max(0.,dot(n,h));
 float a=rough*rough,k=(rough+1.)*(rough+1.)*.125;
 float D=a*a/(3.14159*pow(nh*nh*(a*a-1.)+1.,2.));
 float F=.045+.955*pow(1.-max(0.,dot(h,v)),5.);
 return nl*D*F/(4.*(nv*(1.-k)+k)*(nl*(1.-k)+k));
}
float saturate(float x){return clamp(x,0.,1.);}
vec3 sky(vec3 r){
 float a=atan(r.x,-r.z)*.159155;
 float u=1.-abs(fract(a*2.+.29)*2.-1.);
 float y=.495+r.y*.88;
 vec3 c=texture2D(panorama,vec2(u+clockTime*.00036*smoothstep(.72,.96,y),clamp(y,.005,.996))).rgb;
 c=mix(c,vec3(.12,.25,.44),smoothstep(.89,1.17,y));
 c=mix(c,vec3(.31,.36,.42)+dot(c,vec3(.16)),cloud*.77);
 float sunDot=max(0.,dot(r,sun));
 c+=vec3(1.,.73,.45)*(.35*pow(sunDot,18.)+pow(sunDot,450.)+step(.9998,sunDot))*(1.-cloud);
 vec3 night=c*vec3(.08,.13,.24)+vec3(.008,.013,.034);
 night+=step(.99964,fract(sin(dot(floor(r.xz*800.),vec2(42.33,21.11)))*7328.))*smoothstep(.28,.35,r.y)*(1.-cloud);
 night+=vec3(.8,.87,1.)*smoothstep(.9995,.9998,dot(-sun,r));
 return mix(night,c,day)+max(0.,climate.w)*.52;
}
vec3 reflectSky(vec3 r){
 vec2 q=vec2(atan(r.x,r.z)*.159155+.5,.5+asin(clamp(r.y,-1.,1.))*.31831);
 #ifdef CITY
 return texture2D(env,q*vec2(3.,1.9)+carPos.xz*.006).rgb*1.38+sky(r)*.28;
 #else
 vec3 chrome=texture2D(env,q+vec2(.025*sin(carPos.z*.045),0.)).rgb;
 return mix(chrome*vec3(.84,.95,1.03)*(.3+.91*day),sky(r),.31+.49*smoothstep(.18,.9,r.y));
 #endif
}
float shadow(vec3 p,vec3 center,vec2 dir){
 vec2 q=p.xz-center.xz;
 vec2 d=abs(vec2(dot(q,dir.yx*vec2(1.,-1.)),dot(q,dir)));
 return smoothstep(-.22,.43,length(max(d-vec2(.85,1.83),0.))-.18);
}
void main(){
 vec3 V=normalize(eye-P),n=normalize(N);
 if(dot(n,V)<0.)n=-n;
 float dist=length(eye-P),alpha=1.,key=tint.a;
 float outdoor=climate.w<0.?.32:1.;
 vec3 color=tint.rgb;
 float diffuse=max(0.,dot(n,sun)),flash=max(0.,climate.w);
 vec3 ambient=mix(vec3(.15,.2,.33),vec3(.6,.7,.83),day);
 vec3 direct=vec3(1.,.84,.62)*(1.-cloud*.85)*day;
 vec3 lighting=(ambient+direct*diffuse*.91)*outdoor+flash;
 #ifdef SKY
 gl_FragColor=vec4(sky(-V),1.);return;
 #endif
 #ifdef GARAGE
 lighting=vec3(.65,.73,.82)+vec3(.81,.71,.56)*max(0.,dot(n,normalize(vec3(.5,.86,-.6))));
 #endif
 #if defined(AUTO) || defined(GHOST)
 float facing=saturate(dot(n,V));
 vec3 r=reflect(-V,n),reflected=reflectSky(r);
 float fresnel=pow(1.-facing,4.);
 vec3 spec=vec3(1.,.84,.64)*lacquer(n,V,sun,.255)*day*(1.-cloud);
 #ifdef GARAGE
 float strip=smoothstep(.915,.95,cos(r.x*6.+r.y*4.))*smoothstep(.02,.14,r.y);
 reflected=mix(reflected*.5,vec3(.89,.93,1.12),strip);
 #endif
 if(key<.5)color=color*lighting;
 else if(key<1.5){
 vec3 paintLight=lighting;
 #ifdef CITY
 paintLight+=vec3(.23,.29,.34)*(.73+.27*sin(P.z*.29));
 #endif
 vec3 paint=color*paintLight*(.62+.13*max(0.,n.y)+.14*dot(reflected,vec3(.36)));
 color=paint+reflected*reflected*(.18+.49*fresnel)+spec*.93;
 }else if(key<2.5)color=color+reflected*(.26+.58*fresnel)+spec;
 else if(key<3.5)color=color*lighting*.31+reflected*(.39+.48*fresnel)*color+spec*.85;
 else if(key<4.5)color=vec3(.92,.045,.013)+vec3(.27,.34,.14)*(controls.x*.71+.25+.42*pow(1.-abs(st.y-.5)*2.,2.));
 else if(key<5.5)color=color*(controls.z>.5?1.55:.52)+reflected*.21;
 else if(key<6.5)color=vec3(.16+controls.y);
 else color=color;
 #ifdef GHOST
 alpha=.27;color=mix(color,vec3(.3,.8,1.),.32);
 #endif
 #elif defined(ROAD)
 vec2 uv=st*vec2(1.38,1.);
 vec3 gravel=texture2D(base,uv).rgb;
 if(timing.y>32.)gravel=mix(gravel,texture2D(base,uv+vec2(0.,timing.y*.00027)).rgb,.36);
 float x=st.x,lane=abs(x-.5)*2.;
 float laneMark=max(1.-smoothstep(.007,.012,abs(lane-.94)),(1.-smoothstep(.007,.012,lane))*step(.41,fract(st.y*1.5)));
 #ifdef CITY
 laneMark=max(laneMark,(1.-smoothstep(.005,.013,abs(lane-.5)))*step(.52,fract(st.y*1.23)));
 #endif
 float tire=max(0.,cos(lane*13.4))*smoothstep(.19,.34,lane);
 vec3 road=gravel*(.62-.108*tire+.07*sin(st.y*1.2))+.028;
 road=mix(road,vec3(.78,.77,.7)*(.8+gravel.r*.5),laneMark);
 vec3 noise=texture2D(bump,uv).rgb-.5;
 float pools=wet*smoothstep(.01,.48,gravel.r+.18*sin(st.y*3.+x*16.));
 vec3 normal=normalize(n+vec3(noise.x,.0,noise.y)*(.17-.12*pools));
 vec3 light=reflectSky(reflect(-V,normal));
 float f=pow(1.-saturate(dot(normal,V)),3.);
 float canopyShade=smoothstep(-.4,.5,sin(st.y*4.1-x*7.)*.46+sin(st.y*13.+x*3.)*.31+.28+noise.x);
 float ao=(1.-.42*pow(lane,8.))*(.77+.23*canopyShade);
 #ifndef CITY
 vec2 projected=vec2(st.x*1.14,st.y*.61+st.x*.43+sun.x*.51);
 float canopy=texture2D(shade,fract(projected.yx)).a;
 ao*=1.-.37*canopy*day*(1.-cloud);
 #endif
 color=road*lighting*ao*(1.-wet*.35)+light*(.02+.67*pools)*f;
 vec3 offset=P-carPos;
 float along=dot(offset,carDir);
 float side=dot(offset.xz,carDir.zx*vec2(1.,-1.));
 float beams=smoothstep(2.,4.,along)*(1.-smoothstep(9.,28.+timing.w*19.,along))*(1.-smoothstep(1.,2.4+max(0.,along)*.24,abs(side)));
 color+=vec3(.26,.28,.31)*beams*min(1.,timing.w);
 #ifdef CITY
 float lamps=pow(max(0.,cos(st.y*2.793)),3.);
 color+=vec3(.31,.25,.16)*(.18+lamps)*pow(lane,3.)*(1.-day);
 color+=vec3(.18,.32,.43)*wet*pow(lane,3.)*(.42+noise.x)*lamps;
 #endif
 color=mix(color,vec3(.86,.9,.95)*(.81+gravel.r*.39-.06*tire)*lighting*ao,snow);
 float s=shadow(P,carPos,carDir.xz);
 vec2 dir=normalize(carDir.xz);
 s*=shadow(P,rival1,dir)*shadow(P,rival2,dir)*shadow(P,rival3,dir)*shadow(P,rival4,dir);
 color*=.23+.77*s;
 #elif defined(PINE)
 vec4 tree=texture2D(base,st);if(tree.a<.42)discard;
 color=tree.rgb*tint.rgb*(ambient+direct*.58+flash)*(.49+.61*st.y);
 color=mix(color,vec3(.75,.82,.88)*lighting,snow*tree.g);
 #elif defined(ROCK) || defined(GRASS)
 vec3 tex=texture2D(base,st).rgb;
 #ifdef ROCK
 tex=mix(tex,vec3(dot(tex,vec3(.3,.48,.22))),.49);
 #endif
 color=tex*lighting*color;
 color=mix(color,vec3(.79,.85,.91)*lighting,smoothstep(.02,.86,n.y)*snow);
 #elif defined(TOWER)
 vec3 facade=texture2D(base,st).rgb;
 color=facade*(1.24-day*.4)*tint.rgb+lighting*vec3(.055,.082,.125);
 #elif defined(RIDGE)
 vec3 hills=texture2D(base,st).rgb;
 float foliage=texture2D(shade,st*vec2(.48,1.)).a;
 color=tint.rgb*(.33+hills.r*.87+.36*diffuse+.22*foliage)*(.32+day*.66);
 float air=smoothstep(680.,2230.,dist);
 color=mix(color,vec3(.44,.54,.65)*(.26+.74*day),air*.9);
 gl_FragColor=vec4(color,1.);return;
 #elif defined(LAKE)
 color=reflectSky(reflect(-V,normalize(n+vec3(.02*sin(P.x*6.+clockTime),0.,.014*cos(P.z*4.)))))*.51+vec3(.01,.21,.27)*day;
 #elif defined(RAIN)
 color=vec3(.86,.92,1.);alpha=(weather.z*.5+weather.w*.91)*(1.-smoothstep(7.,17.,dist));
 #elif defined(DECAL)
 vec4 tex=texture2D(base,st);if(tex.a<.3)discard;color=tex.rgb*(.72+.28*day);
 #elif defined(FLOOR)
 vec2 q=abs(P.xz);
 float shade=smoothstep(.02,.73,length(max(q-vec2(.94,1.97),0.)));
 color=vec3(.22,.25,.28)*(.09+shade*.91)*exp(-length(q)*.13);
 #elif defined(SPRAY)
 vec2 d=(st-vec2(.5,.21))*vec2(2.,1.2);
 float eddy=.81+.19*sin(17.*key+st.x*5.-clockTime*14.);
 alpha=(1.-smoothstep(.06,.97,length(d)))*eddy*saturate(timing.y/31.)*(wet+snow)*.112;
 color*=.68+.31*day;
 #else
 color*=key>.5?vec3(1.):lighting;
 #endif
 #ifndef GARAGE
 vec3 mist=mix(vec3(.045,.077,.144),vec3(.71,.77,.81),day);
 float haze=dist*climate.z;
 #ifdef LAKE
 haze=dist*.00092;
 #endif
 color=mix(color,mist,1.-exp(-haze*haze));
 #endif
 gl_FragColor=vec4(color,alpha);
}
`;
