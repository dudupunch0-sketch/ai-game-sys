// Revolve a bottom-to-top profile. Duplicate the wrap column for interpolation
// and the cap boundary for the planar chart and its hard normal.
const drumMesh=(()=>{
  const vertices=[],faces=[],uvs=[],normals=[]
  function vertex(point,normal,uv){
    uvs.push(uv)
    normals.push(normal)
    return vertices.push(point)-1
  }
  function revolve(profile,count,cx=0,cz=0){
    const start=vertices.length
    for(const [j,[r,y]] of profile.entries()){
      const [r0,y0]=profile[Math.max(0,j-1)]
      const [r1,y1]=profile[Math.min(profile.length-1,j+1)]
      const length=Math.hypot(y1-y0,r1-r0)
      const radial=(y1-y0)/length,vertical=(r0-r1)/length
      for(let i=0;i<=count;i++){
        const angle=(i%count)*2*Math.PI/count
        const x=Math.sin(angle),z=Math.cos(angle)
        const a=vertex([cx+r*x,y,cz+r*z],[radial*x,vertical,radial*z],[i/count,.5+y/1.95])
        if(j&&i){
          const b=a-count-1
          faces.push([b-1,b,a],[b-1,a,a-1])
        }
      }
    }
    for(const sign of [-1,1]){
      const offset=start+(sign>0 ? (profile.length-1)*(count+1) : 0)
      function planar([x,y,z]){
        return vertex([x,y,z],[0,sign,0],[.5+x/1.36,.5-z/1.36])
      }
      const center=planar([cx,vertices[offset][1],cz])
      for(let i=0;i<count;i++)planar(vertices[offset+i])
      for(let i=0;i<count;i++){
        const a=center+1+i,b=center+1+(i+1)%count
        faces.push(sign>0 ? [center,a,b] : [center,b,a])
      }
    }
  }
  const half=[[.64,.255],[.644,.28],[.671,.308],[.676,.325],[.671,.342],
    [.644,.37],[.64,.395],[.64,.888],[.645,.904],[.674,.916],[.68,.932],
    [.68,.957],[.665,.975],[.622,.975],[.606,.96],[.606,.929],[.584,.91]]
  revolve([...half.slice().reverse().map(([r,y])=>[r,-y]),...half],80)
  // Recessed threaded bung with a hex head, and a smaller vent opposite it.
  for(const [x,z,r] of [[-.29,.215,.124],[.29,-.215,.075]]){
    revolve([[r,.905],[r,.931],[r*.89,.949],[r*.74,.949],[r*.69,.936]],32,x,z)
    revolve([[r*.56,.933],[r*.56,.959],[r*.49,.967]],6,x,z)
  }
  return {vertices,faces,uvs,normals}
})()

const drumShader=`
  float drumInk(float d){
    float aa=max(fwidth(d)*.55,.0005);
    return 1.-smoothstep(-aa,aa,d);
  }

  // Rectangular softboxes reflected in the clear coat and exposed steel.
  vec3 drumRoom(vec3 ray,float r){
    float blur=.018+.65*r*r;
    vec3 room=mix(vec3(.064,.051,.045),vec3(.38,.49,.65),
                  smoothstep(-.12-blur,.08+blur,ray.y));
    float window=1.-smoothstep(.48,.48+blur,abs(ray.y-.19));
    float strip=1.-smoothstep(.115,.115+blur,abs(ray.x+.61));
    float rim=1.-smoothstep(.05,.05+blur,abs(ray.z+.52));
    return room+(window*strip*vec3(3.,2.9,2.6)+rim*vec3(1.5,2.,2.6))*
                (1.-.96*r)/(1.+3.*blur);
  }

  vec2 drumFinish;
  vec3 shadeDrum(vec3 local,vec3 n,vec3 l,mat3 rotation,vec2 uv,float rough,float wear,float metallic,bool seamless){
    vec3 face=transpose(rotation)*n;
    float radius=length(local.xz);
    bool lid=abs(face.y)>.9999 && radius<.585 && abs(local.y)>.9;
    // Integral repeats close exactly across both copies of the meridian.
    // The comparison crops the same map at a fractional repeat.
    vec2 q=lid ? uv : uv*vec2(3.,1.42);
    if(!lid&&!seamless)q.x-=.27*smoothstep(.86,1.,uv.x);
    vec4 grain=texture(reliefMap,q);
    float mottle=texture(reliefMap,q*vec2(1.,.42)+.31).a;
    float fleck=texture(reliefMap,q*4.).a;
    float y=abs(local.y);
    float lip=smoothstep(.89,.94,y)*smoothstep(.57,.63,radius);
    float bead=1.-smoothstep(.01,.052,abs(y-.325));
    float foot=1.-smoothstep(-.95,-.51,local.y);
    float fitting=step(.9105,local.y)*(1.-step(.55,radius));
    float contact=max(lip,max(.73*bead,fitting));
    float damage=.68*grain.a+.33*mottle+.33*fleck+.36*contact+.28*foot;
    float chip=smoothstep(1.62,1.72,damage+.59*wear)*smoothstep(0.,.22,wear);
    #ifdef DRUM_MASKS
    vec2 maskUV=vec2(atlasUV.x,1.-atlasUV.y);
    if(hasChip)chip=texture(chipMap,maskUV).r;
    #endif
    float rust=chip*smoothstep(.93,1.14,mottle+.29*foot+.27*wear-.13*contact);

    #ifdef DRUM_MASKS
    if(hasRust){
      rust=texture(rustMap,maskUV).r;
      chip=max(chip,rust);
    }
    #endif

    // Split diamond stencil and a droplet on the front panel.
    vec2 p=vec2((uv.x-.08753522)*4.02,local.y);
    float diamond=drumInk(abs(abs(p.x)+abs(p.y)-.187)-.015)*drumInk(.012-abs(p.x));
    float drop=drumInk(p.y<-.029 ? length(p+vec2(0.,.029))-.056 :
                        abs(p.x)-.056+.46*(p.y+.029));
    float stripe=drumInk(abs(y-.444)-.021);
    float ink=max(stripe,max(diamond,drop)*(1.-step(.25,y)));
    vec3 paint=mix(vec3(.033,.425,.438),vec3(.97,.92,.73),ink);
    paint*=.84+.22*grain.a+.09*(mottle-.72);
    vec3 pigment=mix(paint,vec3(.62,.66,.68),max(chip,fitting));
    pigment=mix(pigment,mix(vec3(.28,.088,.032),vec3(.79,.37,.12),fleck),rust);

    // Use each fitting's own cylindrical axis. Planar caps use +X.
    vec2 radial=local.xz;
    if(fitting>.5)radial-=local.x<0. ? vec2(-.29,.215) : vec2(.29,-.215);
    vec3 tangent=lid ? vec3(1.,0.,0.) : normalize(vec3(radial.y,0.,-radial.x));
    vec3 slope=tangent*(grain.r-.5)+cross(face,tangent)*(grain.g-.5);
    vec3 N=normalize(n+rotation*slope*(.105+.48*chip+.5*rust));
    float r=clamp(rough+.23*(grain.b-.58)+.36*rust,.035,1.);
    float metal=metallic*max(chip,fitting)*(1.-rust);
    if(drumPass==5)return vec3(chip);
    if(drumPass==6)return vec3(rust);
    if(drumPass==4){drumFinish=vec2(r,metal);return pigment;}
    if(drumPass==1)return vec3(metal);
    if(drumPass==2)return vec3(r);
    if(drumPass==3){
      vec2 grid=vec2(lid ? uv.x*12. : q.x*8.,uv.y*12.);
      float check=mod(floor(grid.x)+floor(grid.y),2.);
      return mix(vec3(.06,.15,.19),vec3(.8,.91,.83),check);
    }
    vec3 base=pow(pigment,vec3(2.2));
    vec3 view=vec3(0.,0.,1.);
    float key=max(0.,dot(N,l));
    vec3 diffuse=base*(1.-metal)*(vec3(.21,.27,.32)+vec3(1.1,1.04,.94)*key);
    vec3 F0=mix(vec3(.043),base,metal);
    vec3 F=mix(F0,vec3(1.),pow(1.-clamp(N.z,0.,1.),5.));
    float shine=pow(max(0.,dot(N,normalize(l+view))),mix(245.,5.,sqrt(r)));
    vec3 spec=drumRoom(reflect(-view,N),r)+key*shine*5.*(1.-r);
    float ao=1.-.39*(1.-smoothstep(.91,.954,y))*smoothstep(.54,.595,radius)*step(.9,y);
    return pow(clamp((diffuse+F*spec)*ao,0.,1.),vec3(1./2.2));
  }
`
