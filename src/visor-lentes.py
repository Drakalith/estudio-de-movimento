# A perspectiva e a luz são opcionais: os projetos anteriores continuam ortográficos.
swap("let yaw=.46,pitch=.30,zoom=1;","let yaw=.46,pitch=.30,zoom=1,lens=0,lighting=null;")
swap("uniform float depthRange,restPaint;","uniform float depthRange,restPaint,lens;")
assert s.count("varying vec3 normal, local, localNormal;")==2
s=s.replace("varying vec3 normal, local, localNormal;","varying vec3 normal, local, localNormal; varying vec3 world; varying float lensDepth;",1)
swap("      gl_Position=vec4(dot(q,right)*screen.x,-dot(q,down)*screen.y,-dot(q,forward)/depthRange,1.0);","""      world=q+center;
      float d=dot(q,forward);
      lensDepth=lens-d;
      if(lens>0.0){
        float near=6.0,far=depthRange;
        gl_Position=vec4(dot(q,right)*screen.x*lens,-dot(q,down)*screen.y*lens,
          (far+near)/(far-near)*lensDepth-2.0*far*near/(far-near),lensDepth);
      }else gl_Position=vec4(dot(q,right)*screen.x,-dot(q,down)*screen.y,-d/depthRange,1.0);""")
swap("    uniform float flatShade, cracked, paintSize;","""    uniform float flatShade, cracked, paintSize, look, emission, halo;
    uniform vec3 glow, haze, lampOne, lampTwo; uniform vec3 contato;
    varying vec3 world; varying float lensDepth;""")
swap("      gl_FragColor=vec4(surface*mix(light,1.0,flatShade)*(1.0-.67*line*cracked),tint.a);","""      vec3 rgb=surface*mix(light,1.0,flatShade)*(1.0-.67*line*cracked);
      if(look>0.0){
        vec3 n=normalize(normal);
        float l1=1.0/(1.0+pow(length(lampOne-world)/126.0,2.0));
        float l2=1.0/(1.0+pow(length(lampTwo-world)/112.0,2.0));
        vec3 soft=vec3(.44,.54,.69)*light+
          vec3(.35,.61,.83)*l1*(.38+.62*max(dot(n,normalize(lampOne-world)),0.0))+
          glow*l2*(.35+.65*max(dot(n,normalize(lampTwo-world)),0.0));
        rgb=mix(surface*soft,surface,emission);
        rgb=mix(rgb,haze,smoothstep(376.0,1120.0,lensDepth)*.85);
      }
      float opacity=tint.a;
      if(halo>.5){float d=length(vec2(local.x,local.y-.5)*2.0);opacity*=pow(max(0.0,1.0-d),2.6);}
      gl_FragColor=vec4(mix(rgb,surface,emission),opacity);""")
swap("'painted','restPaint'].map","'painted','restPaint','lens','look','glow','haze','contato','lampOne','lampTwo','emission','halo'].map")
swap("function render(value,origin,matrix,size,color,alpha=1,flat=false,cracked=false,texture=null){","function render(value,origin,matrix,size,color,alpha=1,flat=false,cracked=false,texture=null,emission=0,halo=0){\n    gl.uniform1f(uniform.emission,emission);gl.uniform1f(uniform.halo,halo);")
swap("    const delta=sub(vector(p),center);\n    return {x:width/2+M.dot(delta,right)*scale,y:height/2+M.dot(delta,down)*scale,z:M.dot(delta,forward)};","""    const delta=sub(vector(p),center),z=M.dot(delta,forward),d=lens?lens/(lens-z):1;
    return {x:width/2+M.dot(delta,right)*scale*d,y:height/2+M.dot(delta,down)*scale*d,z,behind:lens>0&&lens-z<6};""")
swap("    const base=add(center,add(mul(right,(x-width/2)/scale),mul(down,(y-height/2)/scale)));\n    return {base,dir:forward};","""    const offset=add(mul(right,(x-width/2)/scale),mul(down,(y-height/2)/scale));
    if(lens)return {base:add(center,mul(forward,lens)),dir:unit(sub(mul(forward,lens),offset))};
    return {base:add(center,offset),dir:forward};""")
swap("gl.clearColor(transparent?0:.071,transparent?0:.102,transparent?0:.109,transparent?0:1);\n    gl.clear", """gl.clearColor(transparent?0:lighting?.haze?.[0]??.071,transparent?0:lighting?.haze?.[1]??.102,transparent?0:lighting?.haze?.[2]??.109,transparent?0:1);
    gl.uniform1f(uniform.look,lighting?1:0);gl.uniform1f(uniform.lens,lens);
    gl.uniform3fv(uniform.contato,lighting?.contato??[0,0,0]);
    if(lighting)for(const k of ['glow','haze','lampOne','lampTwo'])gl.uniform3fv(uniform[k],lighting[k]);
    gl.clear""")
swap("Math.max(1600,furthest*1.2)","Math.max(1600,furthest*1.2+lens)")
assert s.count("vector(f),matrix,size,tint(p.color),alpha,flat,p.cracked,texture)") == 2
s=s.replace("vector(f),matrix,size,tint(p.color),alpha,flat,p.cracked,texture)","vector(f),matrix,size,tint(p.color),alpha,flat,p.cracked,texture,p.emission??0)")
swap("function snapshot(){return {center:[...center],yaw,pitch,zoom};}","function snapshot(){return {center:[...center],yaw,pitch,zoom,...(lens?{perspectiva:lens}:{}),...(lighting?{luz:lighting}:{})};}")
swap("center=[...saved.center];yaw=saved.yaw;pitch=saved.pitch;zoom=saved.zoom;camera();",
     "center=[...saved.center];yaw=saved.yaw;pitch=saved.pitch;zoom=saved.zoom;lens=saved.perspectiva??0;lighting=saved.luz??null;camera();")

# Acabamento procedural opcional: coordenadas de repouso para que o detalhe acompanhe roupa e cabelo.
for old,new in [
 ("varying vec3 normal, local, localNormal; varying vec3 world;","varying vec3 normal, local, localNormal, grainPoint; varying vec3 world;"),
 ("world=q+center;","world=q+center;grainPoint=mix(p*size,restPoint,restPaint);"),
 ("uniform float flatShade, cracked, paintSize, look, emission, halo;","uniform float flatShade, cracked, paintSize, look, emission, halo, detalhe;"),
]:
 assert old in s,old
 s=s.replace(old,new)
swap("    varying vec3 normal, local, localNormal;\n    void main(){\n      float light=", "    varying vec3 normal, local, localNormal, grainPoint;\n    void main(){\n      float light=")
swap("      float opacity=tint.a;", """      if(detalhe>0.5){
        vec3 g=grainPoint,originalRgb=rgb;
        float n1=sin(g.x*.744+g.z*.519+g.y*.339),n2=cos(g.y*.467-g.z*.983+g.x*1.067);
        float subtle=n1*n2;
        if(detalhe<1.5){
          float pico=sin(g.x*3.218+g.y*.61)*sin(g.z*2.31+g.y*3.64);
          float bochecha=max(0.0,1.0-length(vec3((abs(g.x)-5.0)/3.4,(g.y-16.2)/3.7,(g.z-6.6)/5.0)));
          float olho=max(0.0,1.0-length(vec3((abs(g.x)-3.4)/3.0,(g.y-13.2)/2.1,(g.z-7.7)/6.0)));
          float sobQueixo=max(0.0,1.0-length(vec3(g.x/8.3,(g.y-25.3)/8.9,(g.z-1.5)/6.8)));
          float testa=max(0.0,1.0-length(vec3(g.x/9.3,(g.y-6.5)/5.1,(g.z-8.1)/6.0)));
          float sombraBarba=max(0.0,1.0-length(vec3(g.x/8.4,(g.y-23.8)/4.2,(g.z-6.8)/8.5)));
          vec3 seed=fract(floor(g*6.25)*vec3(.1031,.1030,.0973));
          seed+=dot(seed,seed.yxz+33.33);
          float poro=fract((seed.x+seed.y)*seed.z);
          float queixo=max(0.0,1.0-length(vec3(g.x/7.5,(g.y-24.9)/4.5,(g.z-7.0)/6.8)));
          float nostril=max(0.0,1.0-length(vec3((abs(g.x)-1.49)/.88,(g.y-17.9)/.92,(g.z-10.5)/6.0)));
          rgb=rgb*(1.0+.009*subtle+.008*pico-.057*queixo-.13*nostril-.24*olho-.41*sobQueixo-.26*testa)
             +bochecha*vec3(.041,.004,-.012);
          rgb*=1.0-sombraBarba*vec3(.162,.110,.073)*(.61+.67*poro)+.024*(poro-.5);
        }else if(detalhe<2.5){
          float fio=sin(g.x*4.22+.66*g.z+1.6*sin(g.y*.347)+.24*g.y)*sin(g.z*2.39-g.y*.119);
          rgb*=1.0+.103*fio+.044*subtle;
        }else if(detalhe<3.5){
          float malha=sin(g.x*7.12+g.y*.37)*cos(g.y*6.47+g.z*7.32);
          float gola=max(0.0,1.0-length(vec3(g.x/11.3,(g.y-31.5)/8.4,(g.z-3.5)/8.6)));
          float cava=max(0.0,1.0-length(vec3((abs(g.x)-19.7)/6.6,(g.y-58.2)/19.5,g.z/9.5)));
          rgb*=.99+.035*malha+.018*subtle-.46*gola-.4*cava;
        }else if(detalhe<4.5){
          float pedra=sin(g.x*.23+g.y*.41+g.z*.66)*sin(g.y*.163+g.z*.293);
          float marca=sin(g.z*.079+1.2*sin(g.x*.159+g.y*.122))*cos(g.x*.067-g.y*.113+g.z*.038);
          rgb*=.956+.048*pedra+.036*subtle+.067*marca;
        }else if(detalhe<5.5){
          float fibra=cos(g.x*.15+g.y*1.83+.44*sin(g.z*.05+g.x*.12))+.55*sin(g.y*4.08+g.z*.49);
          rgb*=.969+.073*fibra+.044*subtle;
        }else if(detalhe<6.5){
          float filete=cos(g.y*1.72+sin(g.z*.078))*.55+sin(g.x*.079+g.z*.22);
          rgb*=.98+.059*filete;
        }else{
          // Faixas de luz entre as nervuras da estação. O piso tem sombra de contato
          // analítica, não uma sombra desenhada na tela ou uma imagem de fundo.
          float pool=.5+.5*cos((world.z-137.0)*.07570);
          float corridor=exp(-pow(abs((world.x+21.0)/97.0),2.0));
          rgb+=surface*(vec3(.125,.152,.163)+vec3(.245,.195,.156)*pool)*corridor;
          if(detalhe<7.5){
            float ang=atan((world.y+145.0)/157.0,(world.x-52.0)/177.0);
            vec2 tess=vec2(world.z/16.0,ang*21.0);
            tess.x+=.5*mod(floor(tess.y),2.0);
            vec2 f=abs(fract(tess)-.5);
            float edge=smoothstep(.423,.5,max(f.x,f.y));
            rgb*=1.0-.16*edge+.032*subtle;
          }else if(detalhe>8.5){
            vec2 delta=world.xz-contato.xy;
            float shadow=1.0-smoothstep(.10,1.0,length((delta+vec2(4.0,6.0))/vec2(43.0,31.0)));
            float contact=1.0-smoothstep(.08,1.0,length(vec2(abs(delta.x)-10.0,delta.y-2.0)/vec2(11.0,18.0)));
            rgb*=1.0-(.41*shadow+.30*contact)*contato.z+.030*subtle;
            rgb+=vec3(.052,.065,.069)*corridor*pool;
          }
        }
        float atten=1.0/(1.0+pow(max(0.0,lensDepth)/425.0,2.0));
        rgb=mix(originalRgb,rgb,detalhe>6.5?1.0:.83*atten);
      }
      float opacity=tint.a;""")
swap("'emission','halo'].map","'emission','halo','detalhe'].map")
swap("emission=0,halo=0){\n    gl.uniform1f(uniform.emission,emission);gl.uniform1f(uniform.halo,halo);",
     "emission=0,halo=0,micro=0){\n    gl.uniform1f(uniform.emission,emission);gl.uniform1f(uniform.halo,halo);gl.uniform1f(uniform.detalhe,micro);")
swap("const rest=texture&&value.projection;","const rest=(texture||micro>0)&&value.projection;")
assert s.count("p.cracked,texture,p.emission??0)")==2
s=s.replace("p.cracked,texture,p.emission??0)","p.cracked,texture,p.emission??0,0,p.detalhe??0)")


# Antes de enviar geometria à GPU, remove só sólidos inteiramente fora da pirâmide.
# A esfera envolve inclusive a diagonal; maquetes ortográficas mantêm a rota antiga.
swap("  function drawShape(p,f,alpha,flat=false){",'''  function drawShape(p,f,alpha,flat=false){
    if(lens>0){
      const delta=sub(add(vector(f),mul(f.basis[1],p.h*.5)),center);
      const d=lens-M.dot(delta,forward),r=.501*Math.hypot(p.w,p.h,p.d);
      if(d+r<6)return;
      const u=width/(2*scale*lens),v=height/(2*scale*lens);
      if(Math.abs(M.dot(delta,right))>d*u+r*Math.hypot(1,u)||
          Math.abs(M.dot(delta,down))>d*v+r*Math.hypot(1,v))return;
    }''')
