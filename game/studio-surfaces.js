// Four YZ rings bevel both the long edges and the end grain.
const plankMesh=(()=>{
  const vertices=[],faces=[]
  for(const x of [-1.1,-1.065,1.065,1.1]){
    const inset=Math.abs(x)>1.07 ? .035 : 0
    const y=.54-inset,z=.22-inset,b=.045-inset*.5
    for(const [u,v] of [[y-b,z],[-y+b,z],[-y,z-b],[-y,-z+b],
      [-y+b,-z],[y-b,-z],[y,-z+b],[y,z-b]])vertices.push([x,u,v])
  }
  for(let ring=0;ring<24;ring+=8){
    for(let i=0;i<8;i++){
      const a=ring+i,b=ring+(i+1)%8
      faces.push([a,b,b+8],[a,b+8,a+8])
    }
  }
  for(let i=1;i<7;i++)faces.push([0,i+1,i],[24,24+i,25+i])
  return {vertices,faces}
})()

// The host declares reliefMap. Its channels are linear data, not sRGB.
const studioSurfaceShader=`
  float studioKnot(vec2 p){
    return exp(-dot(p,p));
  }

  vec3 studioShade(vec3 local,vec3 bary,vec3 n,vec3 l,mat3 rotation,int kind,float rough,float wear,bool seamless){
    vec3 face=transpose(rotation)*n;
    vec3 pigment,slope;
    float aging;
    vec4 tile;
    if(kind==1){
      vec2 p=local.xy;
      float knots=studioKnot((p-vec2(-.44,.12))*vec2(4.,8.))
                 +studioKnot((p-vec2(.65,-.24))*vec2(6.,11.));
      float radius=length(local.yz+vec2(.31,.42));
      float grain=radius+.016*sin(5.*p.x+radius*9.)+.009*sin(11.*p.x-radius*14.)+.185*knots;
      tile=texture(reliefMap,vec2(.19*p.x,grain*1.65));
      float phase=grain*112.+tile.a*1.7;
      float rings=pow(.5+.5*sin(phase),4.);
      float fiber=clamp(.86-.45*rings+.68*(tile.a-.7)-.78*smoothstep(.62,1.,knots),0.,1.);
      pigment=mix(vec3(.29,.115,.048),vec3(.91,.62,.32),fiber);
      aging=wear*clamp(.54+tile.a*.55-.32*rings,0.,1.);
      if(drumPass==5)return vec3(aging);
      if(hasChip)aging=texture(chipMap,vec2(atlasUV.x,1.-atlasUV.y)).r;
      pigment=mix(pigment,vec3(.53,.51,.46)*(.72+.69*fiber),aging);
      slope=vec3(tile.r-.5,tile.g-.5+.075*cos(phase),tile.g-.5)*.68;
    }else{
      // The baseline maps each triangle separately to the unit UV triangle.
      // In continuous mode all three projections depend only on the sample position.
      vec3 q=local*.72;
      if(!seamless)q=vec3(bary.yz,bary.x);
      vec4 xy=texture(reliefMap,q.xy);
      vec4 yz=texture(reliefMap,q.yz);
      vec4 zx=texture(reliefMap,q.zx);
      tile=(xy+yz+zx)/3.;
      slope=(vec3(xy.rg,0.)+vec3(0.,yz.rg)+vec3(zx.g,0.,zx.r)-vec3(1.))*.87;
      float speck=clamp((tile.a-.45)*2.,0.,1.);
      float vein=smoothstep(.90,.98,texture(reliefMap,q.xy*.29+q.z*.17).a);
      pigment=mix(vec3(.15,.17,.20),vec3(.53,.56,.60),speck)+.17*vein;
      // Keep the coverage boundary independent of the UV comparison.
      float patchiness=texture(reliefMap,local.xy*.47+local.z*vec2(.19,.23)).a;
      aging=wear*(1.-smoothstep(-.52,.27,local.y+.93*(patchiness-.72)));
      if(drumPass==5)return vec3(aging);
      if(hasChip)aging=texture(chipMap,vec2(atlasUV.x,1.-atlasUV.y)).r;
      pigment=mix(pigment,mix(vec3(.16,.22,.075),vec3(.62,.67,.26),speck),aging);
    }
    vec3 normal=normalize(n+rotation*(slope-face*dot(face,slope)));
    float r=clamp(rough+.32*(tile.b-.59)+.28*aging,0.,1.);
    float key=max(0.,dot(normal,l));
    vec3 h=normalize(l+vec3(0.,0.,1.));
    float gloss=pow(max(0.,dot(normal,h)),mix(5.,110.,(1.-r)*(1.-r)));
    vec3 light=vec3(.22,.26,.34)+vec3(1.,.95,.88)*key;
    vec3 linearColor=pow(pigment,vec3(2.2))*light*(.68+.32*tile.a);
    linearColor+=key*mix(1.45,.025,r)*gloss;
    return pow(clamp(linearColor,0.,1.),vec3(1./2.2));
  }
`
