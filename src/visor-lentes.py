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
    uniform vec3 glow, haze, lampOne, lampTwo;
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
swap("'painted','restPaint'].map","'painted','restPaint','lens','look','glow','haze','lampOne','lampTwo','emission','halo'].map")
swap("function render(value,origin,matrix,size,color,alpha=1,flat=false,cracked=false,texture=null){","function render(value,origin,matrix,size,color,alpha=1,flat=false,cracked=false,texture=null,emission=0,halo=0){\n    gl.uniform1f(uniform.emission,emission);gl.uniform1f(uniform.halo,halo);")
swap("    const delta=sub(vector(p),center);\n    return {x:width/2+M.dot(delta,right)*scale,y:height/2+M.dot(delta,down)*scale,z:M.dot(delta,forward)};","""    const delta=sub(vector(p),center),z=M.dot(delta,forward),d=lens?lens/(lens-z):1;
    return {x:width/2+M.dot(delta,right)*scale*d,y:height/2+M.dot(delta,down)*scale*d,z,behind:lens>0&&lens-z<6};""")
swap("    const base=add(center,add(mul(right,(x-width/2)/scale),mul(down,(y-height/2)/scale)));\n    return {base,dir:forward};","""    const offset=add(mul(right,(x-width/2)/scale),mul(down,(y-height/2)/scale));
    if(lens)return {base:add(center,mul(forward,lens)),dir:unit(sub(mul(forward,lens),offset))};
    return {base:add(center,offset),dir:forward};""")
swap("gl.clearColor(transparent?0:.071,transparent?0:.102,transparent?0:.109,transparent?0:1);\n    gl.clear", """gl.clearColor(transparent?0:lighting?.haze?.[0]??.071,transparent?0:lighting?.haze?.[1]??.102,transparent?0:lighting?.haze?.[2]??.109,transparent?0:1);
    gl.uniform1f(uniform.look,lighting?1:0);gl.uniform1f(uniform.lens,lens);
    if(lighting)for(const k of ['glow','haze','lampOne','lampTwo'])gl.uniform3fv(uniform[k],lighting[k]);
    gl.clear""")
swap("Math.max(1600,furthest*1.2)","Math.max(1600,furthest*1.2+lens)")
assert s.count("vector(f),matrix,size,tint(p.color),alpha,flat,p.cracked,texture)") == 2
s=s.replace("vector(f),matrix,size,tint(p.color),alpha,flat,p.cracked,texture)","vector(f),matrix,size,tint(p.color),alpha,flat,p.cracked,texture,p.emission??0)")
swap("function snapshot(){return {center:[...center],yaw,pitch,zoom};}","function snapshot(){return {center:[...center],yaw,pitch,zoom,...(lens?{perspectiva:lens}:{}),...(lighting?{luz:lighting}:{})};}")
swap("center=[...saved.center];yaw=saved.yaw;pitch=saved.pitch;zoom=saved.zoom;camera();",
     "center=[...saved.center];yaw=saved.yaw;pitch=saved.pitch;zoom=saved.zoom;lens=saved.perspectiva??0;lighting=saved.luz??null;camera();")

