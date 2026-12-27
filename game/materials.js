// Tileable material atlas. RG = normal slopes, B = roughness, A = cavity.
function surfaceTile(seed,n=128){
  const pixels=new Uint8Array(n*n*4), heights=new Float32Array(n*n)
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>24)/255
  const idx=(x,y)=>((y+n)%n)*n+(x+n)%n
  for(let i=0;i<n*n;i++)heights[i]=rand()*.28
  for(const m of [8,16,32]){
    const field=Float32Array.from({length:m*m},rand)
    const at=(x,y)=>field[(y%m)*m+x%m]
    const mix=(a,b,f)=>a+(b-a)*f*f*(3-2*f)
    for(let i=0;i<n*n;i++){
      const u=i%n*m/n,v=Math.floor(i/n)*m/n,x=Math.floor(u),y=Math.floor(v)
      const row=j=>mix(at(x,j),at(x+1,j),u-x)
      heights[i]+=mix(row(y),row(y+1),v-y)*.24
    }
  }
  const h=(x,y)=>heights[idx(x,y)]
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const depth=h(x,y)
    pixels.set([128+125*(h(x-1,y)-h(x+1,y)),128+125*(h(x,y-1)-h(x,y+1)),
      228-depth*161,Math.min(255,depth*360)],idx(x,y)*4)
  }
  return pixels
}

function outcrop(tri,x,y,z,width,height,angle,color){
  const a=Math.cos(angle),b=Math.sin(angle)
  const verts=basalt[0].map(([u,v,w])=>[x+width*(u*a-w*b),y+height*v,z+width*(u*b+w*a)])
  for(const [i,j,k] of basalt[1])tri(verts[i],verts[j],verts[k],color,14)
}

const surfaceShader=`
  uniform sampler2D reliefMap;
  uniform float transmission;
  // Thin-sheet approximation. Dark shafts absorb more than the vanes.
  vec3 transmitted(vec3 n,vec3 v,bool feather){
    if(transmission<.5 || thickness<=0.)return vec3(0.);
    float back=smoothstep(.05,.92,-dot(v,light));
    float incidence=clamp(.25-dot(n,light),0.,1.);
    vec3 pigment=feather?vec3(.33,.16,.085):vec3(.48,.43,.105);
    vec3 extinction=feather?vec3(4.,5.,6.):vec3(3.6,3.,5.);
    return pigment*back*sqrt(incidence)*exp(-extinction*thickness);
  }
  uniform float detail;
  // Project tangent slopes onto the actual face, including sloping roads.
  vec3 finishSurface(vec3 base, vec3 n, vec3 v){
    bool rock=matId==8. || matId==14.;
    bool road=matId==7.;
    bool feather=matId>=10. && matId<=12.;
    bool paint=matId==5. || matId==0.;
    vec3 p=matId<6. || feather ? localPos : pos;
    vec3 axis=abs(n.y)>.65?vec3(1,0,0):vec3(0,1,0);
    vec3 u=normalize(cross(axis,n)),w=cross(n,u);
    vec2 uv=road?p.xz*.46:rock?vec2(p.z+p.x*.71,p.y+.31*p.x)*.095:p.xz*2.6+p.y*.76;
    vec4 surface=texture(reliefMap,uv);
    float rough=mix(.55,surface.b,effects.z);
    float cavity=mix(.8,surface.a,effects.x);
    float fade=1.-smoothstep(35.,235.,length(eye-pos));
    float strength=rock?.85*fade:road?.48:feather?.14:.045;
    vec2 slope=(surface.rg*2.-1.)*strength*effects.y;
    vec3 N=normalize(n+u*slope.x+w*slope.y);
    vec3 H=normalize(light+v);
    float nv=clamp(dot(N,v),0.,1.);
    float fres=effects.w*pow(1.-nv,4.);
    float sun=max(0.,dot(N,light));
    vec3 warm=vec3(1.,.70,.37);
    if(rock || road){
      float grain=noise3(p*vec3(.42,1.9,.36));
      float band=p.y*.39+noise3(p*.09)*2.3+grain*.22;
      float seam=smoothstep(.01,.105,abs(fract(band)-.5));
      float contrast=(matId==8.?.38:.82)*fade*effects.x;
      float ao=rock?mix(1.,(.63+.37*seam)*(.77+.39*grain),contrast):1.;
      vec3 color=base*ao*mix(1.,.67+.41*cavity,rock?fade:1.)*(.93+.53*(sun-max(0.,dot(n,light))));
      if(road){
        float gloss=pow(max(0.,dot(N,H)),mix(145.,14.,rough));
        color+=warm*gloss*(1.-rough)*.42;
      }
      return color;
    }
    if(feather){
      vec3 shaft=normalize(vec3(sign(p.x)*smoothstep(.13,.85,abs(p.x)),.06,-.83));
      float sheen=pow(max(0.,1.-abs(dot(shaft,H))),6.);
      vec3 through=transmitted(N,v,true);
      float fiber=.5+.5*sin(138.*(abs(p.x)+.38*p.z));
      vec3 blue=mix(vec3(.065,.21,.28),vec3(.25,.15,.41),nv);
      return base*(.7+.22*cavity)+blue*(.28+sheen)*(.25+fiber*.33)
        +warm*fres*.34*(1.-rough*.55)+through*(.65+.35*fiber);
    }
    if(matId==6. && thickness>0.)return base+transmitted(N,v,false);
    if(paint || matId==1. || matId==3.){
      float r=matId==1.?.13:matId==3.?.21:.22+rough*.24;
      float a2=r*r*r*r;
      float nh=max(dot(N,H),0.);
      float d=1.+nh*nh*(a2-1.);
      float ggx=a2/(3.14159*d*d+.00001);
      vec3 ray=reflect(-v,N);
      float skyline=smoothstep(-.08,.08,ray.y);
      vec3 sky=mix(vec3(.08,.065,.11),mix(warm,vec3(.26,.52,.83),smoothstep(0.,.55,ray.y)),skyline);
      float coat=matId==1.?.46:matId==3.?.68:.09;
      vec3 color=mix(base,sky,coat+fres*.28);
      return color+warm*min(.85,ggx*sun*.24);
    }
    return base;
  }
`
