'use strict';
// Mesa comum a filme e jogo. Sem fetch, plugin ou faixas de terceiros.
// A síntese também pode ser exercitada em um OfflineAudioContext.
const PalcoSom=(()=>{
  const tipos=['vento','folhas','trilha','passo','salto','pouso','batida','moeda','porta','trem','pena','sino','despertador','fogo','rugido'];
  const buses=['ambiente','efeitos','musica'],clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const mix={geral:.58,ambiente:.47,efeitos:.72,musica:.28};
  const longos=new Set(['vento','folhas','trilha','trem','fogo']);
  const grupo=t=>t==='trilha'?'musica':longos.has(t)?'ambiente':'efeitos';
  const durations={vento:7,folhas:6,trilha:10,trem:4,fogo:6,passo:.17,salto:.24,pouso:.34,batida:.56,moeda:.46,porta:.76,pena:1.58,sino:2.8,despertador:.83,rugido:2.1};
  const span=t=>durations[t]??.45;
  // A mesma semente mantém o timbre consistente em tomadas repetidas.
  function sample(ctx,type,material='pedra'){
    if(!tipos.includes(type))throw new RangeError('Fonte sonora desconhecida.');
    const hz=ctx.sampleRate,n=Math.ceil(span(type)*hz),b=ctx.createBuffer(1,n,hz),x=b.getChannelData(0);
    let seed=(13089+tipos.indexOf(type)*437)>>>0,lo=0,slow=0,sine=0;
    const sin=Math.sin,TAU=Math.PI*2,s=(f,t)=>sin(TAU*f*t);
    const wood=material==='madeira',metal=['ferro','metal'].includes(material);
    for(let i=0;i<n;i++){
      const t=i/hz,u=i/n;
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      const noise=seed/2147483648-1;
      lo+=(noise-lo)*clamp(.16*44100/hz,0,1);slow+=(noise-slow)*clamp(.024*44100/hz,0,1);
      let v=0;
      switch(type){
        case 'vento':v=(slow*1.08+(lo-slow)*.13)*(.64+.23*s(2/7,t)+.12*s(5/7,t));break;
        case 'folhas':v=(noise-lo)*.12*(.24+Math.pow(Math.abs(s(.5,t)+.34*s(7/6,t)),3)*.5)*(.57+.43*s(17,t));break;
        case 'trilha':{
          const a=.5-.5*s(.1,t);v=.14*s(110,t)+.08*s(164.8,t)+.1*s(220,t)+.045*s(330,t)+.055*(a*s(261.6,t)+(1-a)*s(293.7,t));v*=.7+.25*s(.2,t);break;
        }
        case 'trem':{
          const wheel=(t*3.5)%1;v=.18*s(49.5,t)+.08*s(99,t)+slow*1.35+.22*(lo-slow)+(.3*s(153,t)+lo*.4)*Math.exp(-19*wheel);break;
        }
        case 'fogo':v=slow*1.5+lo*.17+(seed%2530<28?noise*.25:0);break;
        case 'passo':case 'pouso':case 'batida':{
          const freq=(type==='batida'?76:type==='passo'?154:105)*(wood?.76:metal?1.23:1);
          sine+=TAU*freq*(.47+.66*Math.exp(-30*t))/hz;
          v=.50*sin(sine)*Math.exp(-6*u)+.35*lo*Math.exp(-4*u)+.15*noise*Math.exp(-24*u);
          v+=wood?.15*s(272,t)*Math.exp(-24*t):metal?.18*(s(620,t)+s(1414,t))*Math.exp(-13*t):.12*(noise-lo)*Math.exp(-8*u);break;
        }
        case 'salto':v=.36*lo*sin(Math.PI*u)+.055*s(160+250*t,t)*Math.exp(-4*u);break;
        case 'moeda':v=(.19*s(784,t)+.11*s(1568,t))*Math.exp(-11*t)+(t>.075?.23*s(1175,t)*Math.exp(-12*(t-.075)):0);break;
        case 'porta':v=.32*lo+.14*s(57,t)+.12*s(320+8*s(6,t),t)+(u>.76?.32*s(82,t)*Math.exp(-(u-.76)*22):0);break;
        case 'pena':{
          const h=Math.max(0,s(3.6,t)+.22*s(10.4,t)-.1),stroke=(.035+.43*h)*(.69+.31*s(22,t));
          v=((noise-lo)*.50+(lo-slow)*.7)*stroke+.025*s(1129+5*s(7,t),t)*h;break;
        }
        case 'sino':v=(.31*s(329.6,t)+.15*s(833,t)+.07*s(1193,t))*Math.exp(-1.55*t);break;
        case 'despertador':v=((t*5)%1<.53?.21:0)*(s(940,t)+.27*s(1880,t));break;
        case 'rugido':sine+=TAU*(65+19*sin(Math.PI*u)+6*s(7,t))/hz;v=(.2*sin(sine)+.15*sin(2.01*sine)+.45*lo)*sin(Math.PI*u);break;
      }
      x[i]=clamp(v,-.76,.76)*Math.min(1,i/(.003*hz),(n-i)/(.012*hz));
    }
    return b;
  }
  function mixer(ctx,opts={}){
    const output=ctx.createGain(),bus={},cache=new Map(),samples=new Map(),active=new Set(),log=[];
    const levels={...mix},target=opts.destination||ctx.destination;
    const limit=ctx.createDynamicsCompressor();limit.threshold.value=-8;limit.ratio.value=7;limit.attack.value=.003;limit.release.value=.12;
    output.connect(limit);limit.connect(target);bus.geral=output;
    for(const name of buses){bus[name]=ctx.createGain();bus[name].connect(output);}
    for(const key of Object.keys(levels))bus[key].gain.value=levels[key];
    function level(key,v){
      if(!Object.hasOwn(levels,key)||!Number.isFinite(v))throw Error('Canal ou volume inválido.');
      levels[key]=clamp(v,0,1);bus[key].gain.setTargetAtTime(levels[key],ctx.currentTime,.012);
    }
    function stop(fade=.06){
      const now=ctx.currentTime;
      for(const node of active){
        const a=node.g.gain;
        if(a.cancelAndHoldAtTime)a.cancelAndHoldAtTime(now);
        else {const current=a.value;a.cancelScheduledValues(now);a.setValueAtTime(current,now);}
        a.linearRampToValueAtTime(0,now+fade);
        try{node.src.stop(now+fade+.01);}catch{}
      }
      active.clear();
    }
    function play(type,options={}){
      if(!tipos.includes(type))throw Error('Efeito desconhecido: '+type+'.');
      if(active.size>=80)return false;
      const material=options.material??'pedra',key=type+':'+material;
      const recorded=samples.get(type);
      if(!recorded&&!cache.has(key))cache.set(key,sample(ctx,type,material));
      const buffer=recorded??cache.get(key),from=Math.max(0,options.de??0);
      const duration=clamp(options.duracao??buffer.duration,.015,45);
      const when=Math.max(ctx.currentTime,options.em??ctx.currentTime),end=when+duration;
      const looping=options.loop??longos.has(type),volume=clamp(options.volume??1,0,1);
      const src=ctx.createBufferSource(),g=ctx.createGain(),pan=ctx.createStereoPanner();
      src.buffer=buffer;src.loop=looping;pan.pan.value=clamp(options.pan??0,-1,1);
      src.connect(g);g.connect(pan);pan.connect(bus[grupo(type)]);
      const fadeIn=Math.min(duration*.4,options.entrada??(looping?.18:.006)),fadeOut=Math.min(duration*.4,options.saida??(looping?.22:.023));
      g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(volume,when+fadeIn);g.gain.setValueAtTime(volume,end-fadeOut);g.gain.linearRampToValueAtTime(0,end);
      const node={src,g,pan};active.add(node);
      src.onended=()=>{active.delete(node);src.disconnect();g.disconnect();pan.disconnect();};
      src.start(when,from%buffer.duration);src.stop(end+.005);
      const mark={tipo:type,em:+when.toFixed(4),duracao:+duration.toFixed(4),canal:grupo(type),material,volume,pan:pan.pan.value,origem:recorded?'arquivo':'sintese'};
      if(log.length>=200)log.shift();log.push(mark);opts.onCue?.(mark);return true;
    }
    async function recording(type,file){
      if(!tipos.includes(type)||!file||file.size>2097152)throw Error('Escolha um áudio de até 2 MiB.');
      const buf=await ctx.decodeAudioData(await file.arrayBuffer());
      if(!buf||buf.duration>15||buf.numberOfChannels>2)throw Error('Use até 15 s, mono ou estéreo.');
      samples.set(type,buf);return buf.duration;
    }
    return {ctx,level,play,stop,recording,clear:type=>samples.delete(type),levels,log,active,get now(){return ctx.currentTime;}};
  }
  // Eventos por plano usam segundos locais; trocar a ordem não desloca uma deixa para outra tomada.
  function score(shots){
    const result=[];
    for(const shot of shots)for(const a of shot.sons||[]){
      const spanSec=Math.min(shot.segundos-a.em,a.duracao??span(a.tipo));
      if(spanSec>.014)result.push({...a,plano:shot.id,t:shot.t+a.em,duracao:spanSec});
    }
    return result.sort((a,b)=>a.t-b.t);
  }
  function schedule(m,events,start,at,window=.75){
    for(const e of events){
      if(e.t>=at+window||e.t+e.duracao<=at)continue;
      const skip=Math.max(0,at-e.t);
      if(skip>0&&!longos.has(e.tipo)&&skip>.05)continue;
      m.play(e.tipo,{...e,em:start+e.t+skip,de:skip,duracao:e.duracao-skip});
    }
  }
  // Entrada comum para os dois ambientes; nenhuma permissão de microfone.
  function controls(host,onSwitch){
    const q=key=>host.querySelector('[data-som="'+key+'"]');
    const toggle=q('ativar'),panel=q('painel'),label=q('mensagem'),option=q('tipo');
    let m=null,enabled=false;
    const state=()=>enabled&&m;
    function caption(msg){label.textContent=msg;}
    async function switchOn(){
      if(enabled){enabled=false;m.stop();toggle.textContent='Ligar som';toggle.setAttribute('aria-pressed','false');onSwitch?.(null);return;}
      try{
        if(!m){
          const C=globalThis.AudioContext||globalThis.webkitAudioContext;
          if(!C)throw Error('Web Audio indisponível.');
          m=mixer(new C(),{onCue:e=>{
            host.dispatchEvent(new CustomEvent('estudio-som',{bubbles:true,detail:e}));
          }});
          for(const input of host.querySelectorAll('[data-canal]'))m.level(input.dataset.canal,input.valueAsNumber/100);
        }
        await m.ctx.resume();enabled=true;toggle.textContent='Silenciar';toggle.setAttribute('aria-pressed','true');
        caption('Ligado · áudio local');onSwitch?.(m);
      }catch(e){caption(e.message);panel.hidden=false;}
    }
    toggle.addEventListener('click',switchOn);
    q('mesa').onclick=()=>{panel.hidden=!panel.hidden;};
    q('fechar').onclick=()=>{panel.hidden=true;};
    for(const input of host.querySelectorAll('[data-canal]'))input.oninput=()=>{if(m)m.level(input.dataset.canal,input.valueAsNumber/100);};
    for(const v of tipos){const o=document.createElement('option');o.value=v;o.textContent=v.charAt(0).toUpperCase()+v.slice(1);option.append(o);}
    option.value='passo';
    q('ouvir').onclick=()=>{if(!state())return caption('Ligue o som antes.');m.play(option.value,{duracao:Math.min(2,span(option.value))});caption('Teste · '+option.value);};
    q('arquivo').onchange=async e=>{
      const f=e.target.files[0],t=option.value;e.target.value='';
      if(!f)return;if(!state())return caption('Ligue o som antes.');
      try{const secs=await m.recording(t,f);caption('Substituído: '+t+' · '+secs.toFixed(2)+' s · só nesta sessão.');}
      catch(e){caption('Áudio não lido: '+e.message);}
    };
    q('restaurar').onclick=()=>{m?.clear(option.value);caption('Usando síntese para '+option.value+'.');};
    addEventListener('pagehide',()=>{if(m){m.stop(.01);m.ctx.suspend();}});
    return {state,stop:()=>m?.stop(),play:(type,v)=>state()&&m.play(type,v),get log(){return m?.log??[];}};
  }
  return Object.freeze({tipos,grupo,span,sample,mixer,score,schedule,controls});
})();
