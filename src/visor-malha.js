  const craftCache=new Map(),nowCraft=()=>globalThis.performance?.now?.()??0;
  const craftGlow=buffer([-.5,0,0,0,0,1, .5,0,0,0,0,1, .5,1,0,0,0,1,
    -.5,0,0,0,0,1, .5,1,0,0,0,1, -.5,1,0,0,0,1],gl.TRIANGLES);
  function drawCraft(p,mats,alpha,flat){
    const s=p.malhaNativa,root=mats.get(p.id);if(!root)return;
    let result=craftCache.get(s);
    if(!result){
      const raw=OficinaMalha.baked(s,corpoOficina),id=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,id);gl.bufferData(gl.ARRAY_BUFFER,raw.vertices*6*4,gl.DYNAMIC_DRAW);
      const projection=gl.createBuffer();
      const gr=new Float32Array(raw.vertices*6);
      for(const [i,u] of raw.points.entries()){gr.set(u.p,i*6);gr.set(raw.normals[i],i*6+3);}
      gl.bindBuffer(gl.ARRAY_BUFFER,projection);gl.bufferData(gl.ARRAY_BUFFER,gr,gl.STATIC_DRAW);
      const micro=reg=>s.tipo==='pessoa'&&!s.retrato?0:['cabelo','mecha','sobrancelha','fios','reflet'].includes(reg)?2:['pele','labio','barba','labio-luz'].includes(reg)?1:
        ['tecido','costura','punho','bolso','capuz','cordao','calca','barra','sapato','sola','cadarco'].includes(reg)?3:0;
      const gpu=raw.groups.map(g=>{
        const index=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,g.ids,gl.STATIC_DRAW);
        return {color:tint(g.cor),micro:micro(g.reg),value:{id,projection,index,count:g.ids.length,mode:gl.TRIANGLES}};
      });
      result={raw,id,projection,gpu,last:'',wire:p.malhaNativa.tipo==='pessoa'?new Map():null,ms:0};craftCache.set(s,result);
      if(craftCache.size>12){
        const k=craftCache.keys().next().value,old=craftCache.get(k);
        gl.deleteBuffer(old.id);gl.deleteBuffer(old.projection);for(const g of old.gpu)gl.deleteBuffer(g.value.index);
        craftCache.delete(k);
      }
    }
    const fp=f=>f?[f.x,f.y,f.z,...f.basis.flat()]:[];
    const state=JSON.stringify(s.tipo==='pessoa'?OficinaMalha.bones.map(o=>fp(mats.get(OficinaMalha.idFor(p.id,o[0])))):fp(root));
    if(state!==result.last||result.wire){
      const data=OficinaMalha.transform(p,M,result.raw,mats,p.expressao);
      if(result.wire&&alpha===1&&!flat){
        const h=s.parametros.altura,T=s.parametros.tecido,world=(a)=>vector(M.point(root,...a));
        const center=world([0,4*h,.5*h]),now=nowCraft();
        const dt=result.ms?Math.min(.05,Math.max(0,(now-result.ms)*.001)):0;
        for(const e of [-1,1]){
          const extra=e===-1?3:0;
          const ref=[[4.2*e,-8.5,s.retrato===2?11.13*T:9.4],[4.2*e,-3,12.3*T],[4.9*e,4,13.6*T],[4.8*e,11+extra,13.8*T],[4.75*e,13+extra,13.81*T]];
          const rest=ref.map(a=>world(a.map(v=>v*h)));
          const wire=result.wire.get(e)||FioOficina.create(rest);result.wire.set(e,wire);
          const push=point=>{
            const local=M.localVector(root.basis,sub(point,center)),q=FioOficina.elipse(local,[0,0,0],[18*h,29*h,12.8*h*T]);
            return add(center,add(add(mul(root.basis[0],q[0]),mul(root.basis[1],q[1])),mul(root.basis[2],q[2])));
          };
          const raw=wire.step(dt,rest[0],[0,420,0],push);
          // A malha tem rigidez: em arrancadas bruscas a ponta não atravessa o queixo.
          const current=raw.map((a,i)=>FioOficina.interpolar(rest[i],a,Math.min(.69,3.3/(Math.hypot(...sub(a,rest[i]))||1))));
          for(const [i,v] of result.raw.points.entries())if(v.fio?.e===e){
            const N=ref.length-1,b=Math.min(N-.0001,v.fio.t*N),k=Math.floor(b),t=b-k;
            const move=sub(FioOficina.interpolar(current[k],current[k+1],t),FioOficina.interpolar(rest[k],rest[k+1],t));
            for(let j=0;j<3;j++)data[i*6+j]+=move[j];
          }
        }
        result.ms=now;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER,result.id);gl.bufferSubData(gl.ARRAY_BUFFER,0,data);
      result.last=state;
    }
    if(s.tipo==='perfil'&&s.fx?.brilho>0&&alpha===1&&!flat){
      gl.depthMask(false);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
      const biggest=s.perfil.aneis.reduce((a,b)=>b[3]>a[3]?b:a);
      const base=M.point(root,biggest[1],biggest[0],biggest[2]),light=tint(s.cores.aura??OficinaMalha.defs.aura);
      const radii=[biggest[3]*.95+7,s.perfil.aneis.at(-1)[0]*.39+8];
      const start=sub(sub(vector(base),mul(down,radii[1]*1.03)),mul(forward,8));
      render(craftGlow,start,[...right,...down,...forward],[radii[0]*4,radii[1]*2.7,1],light,.24*s.fx.brilho,true,false,null,1,1);
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(true);
    }
    for(const {value,color,micro} of result.gpu)render(value,[0,0,0],basis,[1,1,1],color,alpha,flat,false,null,s.fx?.brilho??0,0,micro);
    if(s.tipo==='perfil'&&alpha===1&&s.fx?.particulas>0){
      const len=s.perfil.aneis.at(-1)[0],time=nowCraft()*.001;
      const fx=s.fx;
      for(let i=0;i<fx.particulas;i++){
        const a=i*2.399963+time*(.46+(i%3)*.07),f=(i*.618033989+time*.28)%1,y=(.06+.87*f)*len;
        const ring=s.perfil.aneis.find(r=>r[0]>y)??s.perfil.aneis.at(-1),rad=fx.raio*(.18+.77*f);
        const v=.53+(i%4)*.29,pt=M.point(root,ring[1]+Math.cos(a)*(ring[3]+rad),y,ring[2]+Math.sin(a)*(ring[4]+rad));
        render(mesh('losango'),vector(pt),basis,[v,v*2.8,v],tint(s.cores.aura??OficinaMalha.defs.aura),.44+.46*Math.sin(Math.PI*f),true,false,null,1);
      }
    }
  }

