'use strict';
function encenarTravessia(recipe){
  const M=Movimento,sim=Travessia.sim(recipe,cue),world=CenarioTravessia.art();
  const by=id=>document.getElementById(id),surface=by('tela'),over=by('forma'),ctx=over.getContext('2d');
  const view=visor3D(surface,over),status=by('estado'),keys=new Set();
  if(!view){status.textContent='Habilite WebGL/aceleração gráfica no navegador para jogar.';return;}
  const acoustic=PalcoSom.controls(document.querySelector('[data-palco]'),()=>{ambient=0;});
  const mats=new Map();
  const actor=OficinaMalha.create(M.newProject(),'viajante-trav',OficinaMalha.modelo('pessoa'),M).parts.filter(p=>p.id!=='p1');
  const adult=actor[0];let third=false,portrait=false,tourHeading=0,actorFrame=0,previousXZ=null;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function retrato(on){
    portrait=on;
    by('retrato-viajante').setAttribute('aria-pressed',String(on));
    by('retrato-viajante').textContent=on?'Ver de costas':'Ver rosto';
    document.body.dataset.retrato=String(on);
    saved=null;
  }
  let ambient=0,jogando=false,last=0,drag=null,intent=0,bob=0,paused=false,settled=false;
  let saved=null,notice='',noticeUntil=0;
  const snapshot=()=>sim.state();
  function cue(e){
    const m=acoustic?.state?.();
    window.dispatchEvent(new CustomEvent('travessia-evento',{detail:e}));
    if(e.tipo==='letreiro'){
      notice=e.texto;noticeUntil=e.tempo+4.6;
      acoustic.play('trem',{duracao:sim.config.metrô.puxada,volume:.64,entrada:.61,saida:.12,pan:.38});
    }
    if(e.tipo==='porta')acoustic.play(e.som,{volume:.85});
    if(e.tipo==='embarque'){noticeUntil=e.tempo;acoustic.play('passo',{material:'metal',volume:.8});}
    if(e.tipo==='passo')acoustic.play('passo',{material:e.material,pan:Math.sin(e.tempo*4)*.17,volume:.43});
    if(e.tipo==='viagem'){
      keys.clear();m?.stop(.10);
      acoustic.play(e.som,{duracao:e.duracao,entrada:.21,saida:.12,volume:.89});
    }
    if(e.tipo==='silencio')m?.stop(.012);
    if(e.tipo==='escrita')acoustic.play(e.som,{duracao:Math.min(1.64,sim.config.travessia.escrita),volume:.82});
    if(e.tipo==='fogueira'){ambient=0;}
    if(e.tipo==='diario'){notice='“E assim, o viajante cruzou o Espelho Vivo…”';noticeUntil=e.tempo+20;acoustic.play(sim.config.cues.papel,{volume:.41});}
    if(e.tipo==='entrada'||e.tipo==='controle')keys.clear();
  }
  function choose(look,loc,t){
    const [x,z]=loc,tau=t.tempo;
    const eye=Math.sin(bob*2)*Math.min(1.4,t.deslocamento*.58);
    const warm=[.77,.49,.26],cool=[.44,.38,.39];
    const make=(center,yaw,pitch,zoom,perspectiva,haze,lampOne,lampTwo,glow=warm)=>
      ({center,yaw,pitch,zoom,perspectiva,luz:{haze,lampOne,lampTwo,glow}});
    if(t.stage==='escrita'){
      const u=Math.max(0,(t.idade-sim.config.travessia.trilhos-sim.config.travessia.escuro-sim.config.pausa)/sim.config.travessia.escrita);
      return make([-97,-56,60],-.53+u*.16,.72,4.15+u*.40,64,[.05,.035,.038],[-74,-75,27],[-122,-72,63]);
    }
    if(t.stage==='subida'||t.stage==='escuro'){
      const u=Math.min(1,t.idade/sim.config.travessia.trilhos),rise=u*u;
      return make([122,-38-rise*49,832+u*1.5*305],Math.PI+.045,-.02-rise*.57,.88+rise*.76,162,[.045,.087,.119],[155,-65,789+u*466],[98,-63,984+u*466],[.40,.48,.55]);
    }
    if(third&&t.zona==='plataforma'&&t.fase!=='corte'){
      const a=Math.max(-.38,Math.min(.37,look));
      if(portrait){
        // Contracampo no mesmo espaço. Apenas a câmera e a orientação visual mudam.
        const d=x>-8?-1:1;
        return make([x+9*d,-148,z+1],.45*d,.050,5.98,99,[.055,.096,.128],
           [x-36*d,-212,z+18],[x+48*d,-176,z+64],[.94,.64,.43]);
      }
      const chase=make([x+18+Math.sin(a)*24,-91+eye,z+Math.cos(a)*19],Math.PI+a-.155,.14,1.53,202,
        [.051,.084,.11],[x+48,-184,z+52],[x-54,-125,z-38],[.77,.50,.29]);
      chase.luz.contato=[x,z,1];return chase;
    }
    if(t.zona==='vagao'){
      return make([x+Math.sin(look)*38,-127+eye,z+Math.cos(look)*38],Math.PI+look,.123+Math.cos(tau)*.014,2.94,52,[.045,.069,.095],[120,-110,z+22],[142,-111,z-52],warm);
    }
    if(t.zona==='forja'){
      return make([x+Math.sin(look)*41,-65+eye,z+Math.cos(look)*41],Math.PI+look,.19,2.30,49,[.047,.041,.077],[-104,-110,142],[3,-25,14],warm);
    }
    return make([x+8+Math.sin(look)*91,-145+eye,z+Math.cos(look)*91],Math.PI+look+.215,.057+Math.sin(tau*.67)*.006,1.89,113,[.052,.086,.11],[3,-139,z+113],[133,-61,435],cool);
  }
  function draw(t){
    bob+=t.deslocamento*.065;
    if(portrait&&(t.zona!=='plataforma'||t.deslocamento>.005))retrato(false);
    const camera=choose(t.dir,t.xy,t),show= t.stage==='escrita'||t.zona==='forja'?world.forge:
      t.fase==='corte'?world.bore:
      t.zona==='vagao'?world.interior:
      [...world.platform,...world.tracks,...world.train,...world.doors];
    const train=940*(1-t.chegada)**2.35,moveDoors=t.fase==='embarcar'?Math.min(1,t.idade/.55):0;
    mats.clear();
    for(const part of show){
      let {x,y,z}=part,basis=part.basis||M.identity;
      const isTrain=part.id.startsWith('train-')||part.id.startsWith('doors-');
      if(isTrain){
        if(train>533)continue;
        z+=train;
        const along=Math.max(0,461+train-620),angle=Math.atan(along?1/17+4.30*along/(88*88):0);
        const offset=x-126,depth=part.z-461;
        x=126+along/17+2.15*(along/88)**2+offset*Math.cos(angle)+depth*Math.sin(angle);
        z+=depth*(Math.cos(angle)-1)-offset*Math.sin(angle);
        if(angle){const c=Math.cos(angle),s=Math.sin(angle);basis=[[c,0,-s],[0,1,0],[s,0,c]];}
      }
      if(part.id.startsWith('doors-'))z+=moveDoors*(part.z>450?29:-29);
      if(part.fire){x+=Math.sin(t.tempo*6.9+part.fire)*1.7;y+=Math.sin(t.tempo*(8+part.fire)+part.fire)*2.2;}
      if(part.ember){const at=(t.tempo*(.44+part.ember%3*.16)+part.ember*.161)%1;x+=Math.sin(part.ember*.9+at*2)*at*11;y-=at*53;z+=3*Math.sin(at*4+part.ember);if(at>.83)continue;}
      if(part.key==='pena'&&t.stage==='escrita'){x+=Math.min(17,t.idade*1.9);z+=Math.cos(t.idade*36)*1.7;y+=Math.sin(t.idade*24)*.7;}
      mats.set(part.id,{x,y,z,basis:part.r||part.rx||part.ry?M.world([part]).get(part.id).basis:basis});
    }
    const showActor=third&&t.zona==='plataforma'&&t.stage==='jogavel';
    if(showActor){
      const p=t.xy,action=t.deslocamento>.005;
      if(action&&previousXZ){
        const dx=p[0]-previousXZ[0],dz=p[1]-previousXZ[1];
        if(Math.hypot(dx,dz)>.005){
          const a=Math.atan2(dx,dz)*180/Math.PI,delta=(a-tourHeading+540)%360-180;
          tourHeading=(tourHeading+Math.max(-22,Math.min(22,delta))+540)%360-180;
        }
      }
      if(action)actorFrame=(actorFrame+t.deslocamento*.165)%28;
      const pose=OficinaMalha.poses(M,adult.id,actorFrame,action?'corrida':'parado'),key=pose[adult.id][0];
      key.x=p[0]-adult.x;key.z=p[1]-adult.z;key.y+=(action?-131.58:-130)-adult.y;key.ry+=portrait?0:tourHeading;
      if(!action&&!reduce){
        const head=pose[adult.id+'-cabeca'][0];
        head.ry+=Math.sin(t.tempo*.95)*5.8;head.rx+=Math.cos(t.tempo*2.1)*1.65;
        key.rx+=.49*Math.sin(t.tempo*2.1);
      }
      const u=t.tempo%4.17;
      adult.expressao={piscar:reduce?0:Math.max(0,1-Math.abs(u-3.29)/.112)};
      for(const [id,frame] of M.world(actor,pose))mats.set(id,frame);
    }
    previousXZ=[...t.xy];
    view.restore(camera);view.renderScene([...show,...(showActor?actor:[])].filter(q=>mats.has(q.id)),mats,[],false);
    const {width:w,height:h}=over.getBoundingClientRect();
    if(w<3||h<3)return;
    if(t.stage==='jogavel'&&t.fase!=='fim'&&!portrait){
      const [x,z]=t.aim,pt=view.project({x,y:-23,z});
      if(!pt.behind&&Math.abs(pt.x-w/2)<w*.49&&pt.y>80&&pt.y<h-115){
        ctx.shadowColor='#211e1c';ctx.shadowBlur=12;
        ctx.beginPath();ctx.ellipse(pt.x,pt.y,8,8,0,0,Math.PI*2);ctx.fillStyle='#e4bf7e';ctx.fill();
        ctx.beginPath();ctx.arc(pt.x,pt.y,12,0,Math.PI*2);ctx.strokeStyle='#eee4bba2';ctx.stroke();ctx.shadowBlur=0;
      }
    }
    // As letras diegéticas acompanham o ponto na parede, em vez de ficarem fixas na tela.
    if(!third&&t.zona==='plataforma'&&t.stage==='jogavel'&&t.fase==='plataforma'){
      const pt=view.project({x:-42,y:-115,z:617}),edge=view.project({x:23,y:-115,z:617}),
        s=Math.min(25,Math.max(7,Math.abs(edge.x-pt.x)*.146));
      if(!pt.behind){ctx.font='700 '+s+'px system-ui';ctx.textAlign='center';ctx.fillStyle='#dbedda';ctx.fillText(sim.config.metrô.letreiro,pt.x,pt.y);}
    }
    const v=ctx.createRadialGradient(w*.51,h*.49,h*.15,w*.51,h*.47,Math.max(w,h)*.63);
    v.addColorStop(0,'#09101900');v.addColorStop(.7,'#080f1835');v.addColorStop(1,'#080e17ab');
    ctx.fillStyle=v;ctx.fillRect(0,0,w,h);
    if(t.stage==='escuro'||t.stage==='risco'){ctx.fillStyle='#08090d';ctx.fillRect(0,0,w,h);}
  }
  function ambientSound(t){
    const m=acoustic.state();if(!m||t.fase==='corte'||paused||ambient>m.now)return;
    ambient=m.now+9.83;
    m.play(t.zona==='forja'?sim.config.cues.fundo:t.zona==='vagao'?'trem':'vento',
      {duracao:10,volume:t.zona==='forja'?.57:t.zona==='vagao'?.35:.23,entrada:.27,saida:.22});
  }
  function important(t){
    const note=t.tempo<noticeUntil?notice:'';
    const key=JSON.stringify([t.fase,t.stage,t.controle,t.acao||'',note]);
    if(key===saved)return;saved=key;
    const room={plataforma:'01 / Plataforma',vagao:'02 / Vagão',forja:'03 / Forja'}[t.zona];
    document.body.dataset.fase=t.fase;document.body.dataset.tela=t.stage;document.body.dataset.controle=String(t.controle);
    by('etapa').textContent=room;
    by('camera-viajante').hidden=t.zona!=='plataforma'||!jogando;
    by('retrato-viajante').hidden=by('camera-viajante').hidden||!third;
    by('objetivo').textContent=t.cap;
    by('guia-jogo').hidden=!jogando||t.stage!=='jogavel';
    by('acao').hidden=!t.acao||!jogando;
    by('acao').textContent='E · '+(t.acao||'Interagir');
    by('legenda').textContent=note|| (['escrita','risco'].includes(t.stage)?t.cap:'');
    by('legenda').hidden=!(note||['escrita','risco'].includes(t.stage));
    by('controle').textContent=t.fase==='forja'?'Controle devolvido':t.fase==='fim'?'Trecho concluído':t.controle?'Modo jogável':'Cena em andamento';
  }
  function use(){if(jogando){sim.action();important(snapshot());}}
  const is=(...ks)=>ks.some(k=>keys.has(k));
  const cm=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','KeyQ','KeyF','KeyE','Space'];
  addEventListener('keydown',e=>{
    if(e.target.closest?.('button,input,[data-palco]')&&(['Space','KeyE'].includes(e.code)||e.target.closest?.('[data-palco]')))return;
    if(cm.includes(e.code)&&jogando){
      e.preventDefault();keys.add(e.code);if(!e.repeat&&(e.code==='KeyE'||e.code==='Space'))use();
    }
  });
  addEventListener('keyup',e=>keys.delete(e.code));
  addEventListener('blur',()=>keys.clear());
  for(const b of document.querySelectorAll('[data-move]')){
    const k=b.dataset.move;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(k);};
    b.onpointerup=b.onpointercancel=()=>keys.delete(k);b.onlostpointercapture=()=>keys.delete(k);
  }
  over.onpointerdown=e=>{if(!jogando)return;over.setPointerCapture(e.pointerId);drag=e.clientX;};
  over.onpointermove=e=>{if(drag!==null){intent+=(drag-e.clientX)*.007;drag=e.clientX;}};
  over.onpointerup=over.onpointercancel=()=>{drag=null;};
  by('inicio').onclick=()=>{
    jogando=true;last=0;settled=false;saved=null;
    by('cartela').hidden=true;over.focus({preventScroll:true});
    if(by('com-som').checked&&!acoustic.state())by('ativar-trav').click();
    important(snapshot());
  };
  by('acao').onclick=()=>{use();over.focus({preventScroll:true});};
  by('reset').onclick=()=>location.reload();
  by('retrato-viajante').onclick=()=>{retrato(!portrait);over.focus({preventScroll:true});};
  by('camera-viajante').onclick=()=>{
    retrato(false);
    third=!third;document.body.dataset.previaViajante=String(third);
    by('camera-viajante').setAttribute('aria-pressed',String(third));
    by('camera-viajante').textContent=third?'Voltar à primeira pessoa':'Ver personagem';
    over.focus({preventScroll:true});saved=null;
  };
  new ResizeObserver(()=>{view.resize();settled=false;}).observe(over);
  document.addEventListener('visibilitychange',()=>{
    paused=document.hidden;sim.pause(paused);if(paused){acoustic.stop();ambient=0;keys.clear();last=0;}
  });
  function loop(now){
    requestAnimationFrame(loop);
    const dt=last?Math.min(.05,(now-last)*.001):0;last=now;
    if(!jogando){if(!settled){draw(snapshot());settled=true;}return;}
    const face=snapshot().dir;
    const u=Number(is('KeyA','ArrowLeft'))-Number(is('KeyD','ArrowRight')),v=Number(is('KeyW','ArrowUp'))-Number(is('KeyS','ArrowDown'));
    const rot=intent+dt*(Number(is('KeyQ'))-Number(is('KeyF')))*1.56;intent=0;
    const t=sim.tick(dt,u*Math.cos(face)+v*Math.sin(face),v*Math.cos(face)-u*Math.sin(face),rot);
    draw(t);ambientSound(t);important(t);
  }
  const ac=by('ativar-trav');
  document.querySelector('[data-som=ativar]').id='ativar-trav';
  document.title=sim.config.nome+' • recorte jogável';
  by('nome').textContent=sim.config.nome;
  important(snapshot());requestAnimationFrame(loop);
  // Apenas leitura para a verificação de interação real; sem teleporte de teste.
  window.TravessiaAtiva=Object.freeze({estado:snapshot,sons:()=>structuredClone(acoustic.log)});
}
