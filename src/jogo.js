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
    review=!review;keys.clear();if(review){acoustic.stop();ambientTimer=0;}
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
      newPose[p.id]={...value};
      const v=p===actor?{...value,x:state.x-p.x,z:state.z-p.z,
        y:initial.y+(scene.start.lift||0)-state.y,ry:heading+value.ry}:value;
      tracks[p.id]=[{...feedback(p,v),f:0}];
    }
    lastPose=newPose;
    const matrices=M.world(actorParts,tracks,0);
    // Um passo pode encurtar a perna ao inclinar. Corrige somente a translação global,
    // mantendo todos os encaixes locais e sem aplicar duas vezes a altura do salto.
    if(act==='walk'&&state.grounded&&!phys?.bloqueio){
      let low=-Infinity;
      for(const q of actorParts){
        if(q.collider===false)continue;
        for(const x of [-q.w/2,q.w/2])for(const z of [-q.d/2,q.d/2])
          low=Math.max(low,M.point(matrices.get(q.id),x,q.h,z).y);
      }
      const shift=Number.isFinite(low)?M.clamp(A.floor-state.y-low,-12,12):0;
      for(const m of matrices.values())m.y+=shift;
    }
    if(phys?.bloqueio){
      // Após o impulso a mão pode ir além da caixa de repouso. Corrige o ator todo,
      // nunca só o punho, para não abrir juntas nem atravessar o piso.
      let over=0;
      for(const q of actorParts){
        const m=matrices.get(q.id);if(!m)continue;
        for(const x of [-q.w/2,q.w/2])for(const y of [0,q.h])for(const z of [-q.d/2,q.d/2]){
          const pt=M.point(m,x,y,z);over=Math.max(over,pt.y-A.floor);
        }
      }
      if(over>.001)for(const m of matrices.values())m.y-=over;
    }
    return matrices;
  }
  function draw(dt){
    const elements=review?models:props(),mats=review?new Map(rest):pose(dt);
    if(!review&&block)elements.push(block);
    for(const q of elements)mats.set(q.id,{...A.center(q),basis:M.identity});
    const scale=440*.59/Math.max(100,bodyHeight);
    const camera=review?fixedScene:{center:[state.x+(phys?.lean??0)*.4*Math.cos(M.deg(heading)),A.floor-(phys?Math.max(0,phys.elevar*.4):state.y)-bodyHeight*.49,state.z-(phys?.lean??0)*.4*Math.sin(M.deg(heading))],yaw,pitch,zoom:M.clamp(scale*440/distance,.22,3.2)};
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
  // O mesmo controlador é usado pela fase incorporada e pelo HTML baixado.
  const ui=id=>document.getElementById(id);
  let chosen=null,block=null,activeTest=false,heldJump=false,requestJump=false,handHeight=33;
  let ambientTimer=0,walkDistance=0,whichFoot=0;
  for(const b of document.querySelectorAll('[data-som="ativar"],[data-som="fechar"]'))b.addEventListener('click',()=>canvas.focus({preventScroll:true}));
  const acoustic=PalcoSom.controls(document.querySelector('[data-palco]'),m=>{
    if(m){ambientTimer=0;ambient(0);}
  });
  function ambient(dt){
    const m=acoustic.state();if(!m||review)return;
    if(ambientTimer>m.now)return;
    ambientTimer=m.now+11.78;
    m.play('vento',{duracao:12,volume:.78,entrada:.22,saida:.22});
    m.play('folhas',{duracao:12,volume:.58,pan:-.34});
    m.play('trilha',{duracao:12,volume:.54});
  }
  function walkSound(dt,oldX,oldZ){
    ambient(dt);
    if(!state.grounded||phys?.bloqueio){walkDistance=0;return;}
    walkDistance+=Math.hypot(state.x-oldX,state.z-oldZ);
    if(walkDistance>=43){
      walkDistance%=43;whichFoot++;
      acoustic.play('passo',{material:phys?.lastMaterial||'pedra',pan:whichFoot%2?-.17:.17,volume:.68});
    }
  }
  function soundEvent(event){
    if(event==='pulo')acoustic.play('salto');
    if(event==='moeda')acoustic.play('moeda',{pan:.29});
    if(event==='porta_aberta')acoustic.play('porta',{pan:.22});
    if(event==='chegada')acoustic.play('sino',{volume:.42});
  }
  function soundImpact(e){
    if(e.tipo==='pouso')acoustic.play('pouso',{material:e.material,volume:Math.min(.95,.1+e.impacto/210),pan:e.apoio==='esquerdo'?-.53:e.apoio==='direito'?.53:0});
    if(e.tipo==='impacto')acoustic.play('batida',{material:e.material,volume:.96});
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden){acoustic.stop();ambientTimer=0;}});

  const markEvent=e=>{
    soundImpact(e);
    const hint=ui('last-contact');
    if(e.tipo==='pouso')hint.textContent='Pouso: '+e.apoio+' • '+e.impacto.toFixed(0)+' un/s';
    if(e.tipo==='impacto')hint.textContent='Corpo no chão • esperando apoio';
    if(e.tipo==='recuperou')hint.textContent='Apoio recuperado • pronto para jogar';
    if(e.tipo==='salto')notifyGame('pulo');
  };
  const eq=dimension==='3d'&&!(actor.floatPct>0)?Equilibrio.create(parts,actor,{lift:scene.start.lift,onEvent:markEvent}):null;
  let phys=eq?.state(),slow=1;
  const lab=ui('lab');
  ui('abrir-lab').hidden=!eq;
  function openLab(on=true){
    if(!eq)return;
    lab.hidden=!on;ui('abrir-lab').setAttribute('aria-expanded',String(on));
    if(!on){slow=1;ui('lento').checked=false;}
  }
  ui('abrir-lab').onclick=()=>openLab(lab.hidden);
  ui('fechar-lab').onclick=()=>openLab(false);
  function stoneAt(kind){
    if(!eq)return;
    const o=eq.stone(kind,state.x,state.z,heading);
    if(o&&kind!=='baixo')o.h=handHeight;
    block=o?{...o,color:'#c18c5a',shape:'caixa',name:'Apoio de teste'}:null;
    chosen=null;
  }
  function trial(kind){
    if(!eq)return;
    if(review)toggleReview();
    if(phys.phase==='ar'){stoneAt(kind);return;}
    reset();clearTimeout(alertTimer);alertQueue.length=0;alertActive=false;ui('alerta-jogo').hidden=true;
    keys.clear();activeTest=true;chosen=kind;requestJump=true;heading=0;
    ui('last-contact').textContent='Mesmo salto • apoio aparece durante o voo';
    canvas.focus({preventScroll:true});
  }
  for(const b of lab.querySelectorAll('[data-chao]'))b.onclick=()=>trial(b.dataset.chao);
  ui('remover-bloco').onclick=()=>{stoneAt('limpo');ui('last-contact').textContent='Bloco retirado';};
  ui('altura-bloco').oninput=e=>{handHeight=Number(e.target.value);ui('altura-teste').textContent=handHeight;};
  ui('lento').onchange=e=>{slow=e.target.checked?.4:1;};
  ui('empurrar').onclick=()=>{if(eq)eq.nudge(2.35);};
  function resetPhysics(){
    if(!eq)return;
    walkDistance=0;eq.reset(scene.start.lift);phys=eq.state();block=chosen=null;heldJump=requestJump=activeTest=false;
    ui('last-contact').textContent='Pule ou selecione um ensaio.';
  }
  function physics(dt){
    const want=keys.has('Space');
    if(requestJump||want&&!heldJump){eq.jump();requestJump=false;}
    heldJump=want;
    if(chosen&&phys.phase==='ar'&&phys.elevar>30)stoneAt(chosen);
    const terrain=boxes.filter(q=>!(q.kind==='porta'&&opened.has(q.id)));
    if(block)terrain.push(block);
    const world={x:state.x,z:state.z,heading,terrain,recover:!ui('pausar-retorno').checked};
    phys=eq.advance(dt,world);state.x=world.x;state.z=world.z;
    state.y=Math.max(0,phys.elevar);state.vy=phys.vy;state.grounded=phys.supported;
    const line=ui('lab-data');
    line.dataset.fase=phys.phase;line.dataset.apoio=phys.contact;line.dataset.quedas=phys.falls;line.dataset.voltas=phys.recovered;
    line.textContent=phys.rotulo+' · '+Math.abs(phys.roll).toFixed(0)+'°\nApoio: '+phys.contact+' · margem '+phys.margin.toFixed(1)+'\nQuedas '+phys.falls+' · retornos '+phys.recovered;
  }
  function feedback(p,k){
    if(!phys||review)return k;
    const lean=phys.roll,dir=Math.sign(lean||phys.stumble),fraction=Math.min(1,Math.abs(lean)/73);
    if(p===actor){
      // Soma o deslocamento de contato em coordenadas do mundo.
      k.y=initial.y+(scene.start.lift||0)-phys.elevar;
      k.x+=phys.lean*Math.cos(heading*Math.PI/180);k.z-=phys.lean*Math.sin(heading*Math.PI/180);
      // O Estúdio compõe Rz·Ry·Rx; a inclinação local usa Ry·Rz para acompanhar a orientação.
      const a=M.deg(k.ry+p.ry),b=M.deg(lean);
      const yawM=[[Math.cos(a),0,-Math.sin(a)],[0,1,0],[Math.sin(a),0,Math.cos(a)]];
      const rollM=[[Math.cos(b),Math.sin(b),0],[-Math.sin(b),Math.cos(b),0],[0,0,1]];
      if(Math.abs(lean)>.0001){
        const v=M.angles(M.compose(yawM,rollM));k.rx+=v.rx-p.rx;k.ry=v.ry-p.ry;k.r+=v.r-p.r;
      }
    }else if(p.papelRig==='braco'){
      const side=p.x<0?-1:1;
      const brace=phys.phase==='erguendo'?Math.min(1,Math.abs(phys.roll)/35):fraction;
      k.r=k.r*(1-brace)-side*brace*(side===dir?30:58);
      k.rx=k.rx*(1-brace)-18*brace+phys.hit*7;
    }else if(p.papelRig==='perna'&&phys.bloqueio){
      k.rx=k.rx*(1-fraction)+fraction*(p.x<0?20:-12);
    }else if(p.papelRig==='pe'){
      k.r-=M.clamp(lean*.9,-7,7);k.rx-=phys.hit*5;
    }
    return k;
  }

