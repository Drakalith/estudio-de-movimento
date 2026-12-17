  // Visor único do Estúdio: a cena e o jogo leem os mesmos objetos, pivôs, malhas e materiais.
  const M=Movimento,A=ArenaFisica;
  const canvas=document.getElementById('visor'),ctx=canvas.getContext('2d'),status=document.getElementById('estado');
  const surface=document.createElement('canvas');surface.className='game-webgl';surface.setAttribute('aria-hidden','true');
  canvas.parentElement.prepend(surface);
  const view=visor3D(surface,canvas);
  if(!view){status.textContent='Ative a aceleração gráfica/WebGL para usar o mesmo visor do Estúdio.';return;}
  const observer=new ResizeObserver(()=>view.resize());observer.observe(canvas);
  view.setPixelLimit(Number(config.pixelSize)||0);
  const parts=config.parts,scene=config.scene,dimension=config.dimension;
  const keys=new Set(),opened=new Set(),collected=new Set(),pressedButtons=new Set();
  const actor=parts.find(p=>p.id===config.game?.player&&!p.parent)||parts.find(p=>!p.parent);
  const targetHeight=Number(actor.floatPct)>=100?(scene.start?.lift??0):0;
  const ids=M.descendants(parts,actor.id),actorParts=parts.filter(p=>ids.has(p.id));
  const visibleParts=new Set(config.visibleParts||parts.map(p=>p.id));
  const visible=actorParts.filter(p=>visibleParts.has(p.id));
  const clips=new Map((config.clips||[]).filter(c=>!c.diagnostico).map(c=>[c.id,c]));
  const objects=scene.items||[],boxes=objects.filter(o=>['bloco','plataforma','porta','objeto'].includes(o.kind));
  const rootMaterial=actor.material==='ferro'?7.8:actor.material==='madeira'?.75:1;
  const moveSpeed=135/Math.sqrt(rootMaterial);
  const state={x:0,y:0,z:0,vx:0,vy:0,vz:0,grounded:true};
  let yaw=dimension==='2.5d'?.78:0,pitch=.22,distance=440,drag=null,win=false;
  let last=0,fpsStart=0,fpsFrames=0,act='idle',actTime=0,worldTime=0;
  const byId=new Map(parts.map(p=>[p.id,p]));
  const models=objects.map(o=>{
    const p=byId.get(o.asset),asset=p?{name:p.name,shape:p.shape,color:p.color,objectMesh:p.objectMesh,sculpt:p.sculpt,texture:p.texture}
      :{name:A.kinds[o.kind].name,shape:'caixa',color:A.kinds[o.kind].color};
    return {...o,...A.position(o,0),...asset};
  });
  const initial=A.initial(parts,actor.id,scene)[actor.id][0],spawnFacing=initial.ry;
  const rest=M.world(actorParts,{[actor.id]:[{...initial,f:0}]},0);
  // A malha não é aproximada por elipses; apenas a colisão usa o volume de repouso.
  let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
  for(const q of actorParts){
    const f=rest.get(q.id);
    for(const x of [-q.w/2,q.w/2])for(const y of [0,q.h])for(const z of [-q.d/2,q.d/2]){
      const pt=M.point(f,x,y,z);
      minX=Math.min(minX,pt.x);maxX=Math.max(maxX,pt.x);minY=Math.min(minY,pt.y);maxY=Math.max(maxY,pt.y);
      minZ=Math.min(minZ,pt.z);maxZ=Math.max(maxZ,pt.z);
    }
  }
  const bodyHeight=Math.max(1,maxY-minY),halfX=Math.max(5,(maxX-minX)/2),halfZ=Math.max(5,(maxZ-minZ)/2);
  const props=()=>models.filter(o=>!(o.kind==='porta'&&opened.has(o.id))&&!(o.kind==='moeda'&&collected.has(o.id)));
  const fixedScene=config.camera&&Array.isArray(config.camera.center)?config.camera:null;
  let review=false,heading=spawnFacing,lastPose=null,blend=null,previousAct='idle';
  const cameraButton=document.getElementById('vista-jogo');
  cameraButton.hidden=!fixedScene;
  function toggleReview(){
    if(!fixedScene)return;
    review=!review;keys.clear();
    cameraButton.textContent=review?'Voltar ao jogo':'Ver como na Cena';
    if(!review){cameraButton.blur();canvas.focus({preventScroll:true});}
  }
  cameraButton.onclick=toggleReview;
  function pose(dt){
    if(previousAct!==act){blend=lastPose;previousAct=act;}
    const c=clips.get(act==='walk'?config.game?.motion:act==='jump'?config.game?.jump:act==='fall'?config.game?.fall:config.game?.idle);
    const t=c?Math.max(0,(actTime-(act==='idle'?1.2:0))*c.fps):0;
    const f=c?(c.loop?t%c.frames:Math.min(t,c.frames-1)):0;
    const tracks={},newPose={},weight=Math.min(1,actTime/.14);
    if(weight===1)blend=null;
    if(Math.hypot(state.vx,state.vz)>1){
      const angle=Math.atan2(state.vx,state.vz)*180/Math.PI;
      const delta=((angle-heading)%360+540)%360-180;
      heading+=M.clamp(delta,-dt*510,dt*510);
    }
    for(const p of actorParts){
      const value={...M.jointPose(p,M.sample(c?.tracks[p.id],f))};
      if(blend?.[p.id])for(const key of ['x','y','z','rx','ry','r'])value[key]=blend[p.id][key]*(1-weight)+weight*value[key];
      newPose[p.id]=value;
      const v=p===actor?{...value,x:state.x-p.x,z:state.z-p.z,
        y:initial.y+(scene.start.lift||0)-state.y,ry:heading+value.ry}:value;
      tracks[p.id]=[{...v,f:0}];
    }
    lastPose=newPose;
    const matrices=M.world(actorParts,tracks,0);
    // Um passo pode encurtar a perna ao inclinar. Corrige somente a translação global,
    // mantendo todos os encaixes locais e sem aplicar duas vezes a altura do salto.
    if(act==='walk'&&state.grounded){
      let low=-Infinity;
      for(const q of actorParts){
        if(q.collider===false)continue;
        for(const x of [-q.w/2,q.w/2])for(const z of [-q.d/2,q.d/2])
          low=Math.max(low,M.point(matrices.get(q.id),x,q.h,z).y);
      }
      const shift=Number.isFinite(low)?M.clamp(A.floor-state.y-low,-12,12):0;
      for(const m of matrices.values())m.y+=shift;
    }
    return matrices;
  }
  function draw(dt){
    const elements=review?models:props(),mats=review?new Map(rest):pose(dt);
    for(const q of elements)mats.set(q.id,{...A.center(q),basis:M.identity});
    const scale=440*.59/Math.max(100,bodyHeight);
    const camera=review?fixedScene:{center:[state.x,A.floor-state.y-bodyHeight*.51,state.z],yaw,pitch,zoom:M.clamp(scale*440/distance,.22,3.2)};
    view.restore(camera);
    view.renderScene([...elements,...visible],mats,[],config.grid!==false,true,false);
    const h=review?0:targetHeight;
    ctx.lineWidth=2;ctx.strokeStyle='#edbc74';ctx.beginPath();
    for(let i=0;i<=40;i++){
      const a=i*Math.PI/20,pt=view.project({x:scene.target.x+Math.cos(a)*18,y:A.floor-1-h,z:scene.target.z+Math.sin(a)*18});
      if(!i)ctx.moveTo(pt.x,pt.y);else ctx.lineTo(pt.x,pt.y);
    }
    ctx.stroke();
    const pt=view.project({x:scene.target.x,y:A.floor-h,z:scene.target.z});
    ctx.font='600 11px system-ui';ctx.fillStyle='#ffd495';ctx.fillText('SAÍDA',pt.x+10,pt.y-13);
  }
