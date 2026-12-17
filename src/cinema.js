'use strict';
// Reproduz sempre a geometria canônica do projeto e cada clipe pelo seu ID.
// A mesma função roda na prévia e no HTML de filme exportado, sem dependências.
function montarCinema(root){
  const q=s=>root.querySelector(s);
  const viewport=q('[data-film=area]'),surface=q('[data-film=gl]'),sky=q('[data-film=sky]'),overlay=q('[data-film=overlay]');
  const view=visor3D(surface,overlay);
  if(!view)throw Error('Esta prévia precisa de WebGL.');
  const transport=q('[data-film=play]'),bar=q('[data-film=bar]'),time=q('[data-film=time]'),caption=q('[data-film=caption]'),badge=q('[data-film=badge]');
  const ctx=sky.getContext('2d');let p=null,shots=[],total=0,at=0,playing=false,start=0,raf=0,active=0,frameMeta;
  const M=Movimento,C=v=>Math.min(1,Math.max(0,v)),smooth=v=>v*v*(3-2*v);
  const layer=q('[data-film=atmo]'),brush=layer.getContext('2d');
  // Frações só dependem do relógio da cena. Voltar na linha do tempo repõe as mesmas folhas.
  function atmosphere(mode,t,u,yaw){
    const g=brush,w=layer.width,h=layer.height;g.clearRect(0,0,w,h);
    if(!mode||mode==='limpo')return;
    if(mode==='noite'||mode==='sombra'){
      g.fillStyle='rgba(6,14,33,'+(mode==='noite'?.43:.28+smooth(C((u-.58)/.34))*.72)+')';g.fillRect(0,0,w,h);
      if(mode==='sombra'){
        g.fillStyle='rgba(183,219,255,'+(.15*(1-C((u-.5)/.35)))+')';
        for(let k=0;k<4;k++){const x=((t*1.7+k*.25)%1)*1.4-.2;g.fillRect(x*w,0,w*.034,h);}
      }
      return;
    }
    if(mode==='brasa'){
      const light=g.createRadialGradient(w*.08,h,0,w*.08,h,w*.9);light.addColorStop(0,'rgba(251,129,47,.44)');light.addColorStop(1,'rgba(66,20,0,0)');g.fillStyle=light;g.fillRect(0,0,w,h);
      const black=1-smooth(C((u-.065)/.22));if(black>0){g.fillStyle='rgba(4,8,13,'+black+')';g.fillRect(0,0,w,h);}
    }
    const count=mode==='outono'?22:mode==='brasa'?34:7;
    for(let i=1;i<=count;i++){
      const phase=((i*.618034)%1),depth=.32+.76*((i*.9467)%1);
      const flow=t*(.09+.096*depth)+phase;
      const drift=Math.sin(flow*5+i)*.042+Math.sin(t*1.9+i)*.019;
      const flame=mode==='brasa',x=(((i*.8187+t*(flame?.011:.041)*depth+drift-yaw*.05+1.3)%1.24)-.105)*w,y=(flame?1.06-(flow%1)*.78:(flow%1)*1.16-.09)*h;
      const r=Math.max(1,(flame?.0045:.009)*h*depth);
      g.save();g.translate(x,y);g.rotate(i*.73+t*(depth+.29)+.72*Math.sin(i*t*.092));
      g.globalAlpha=C(.32+.5*depth)*(flame?(.82-.76*(flow%1))*smooth(C((u-.065)/.15)):1);
      g.fillStyle=flame?(i%2?'#ffc283':'#ef7244'):['#e3a656','#c87949','#edbd86','#9aab78'][i%4];
      g.beginPath();g.ellipse(0,0,r*1.65,Math.max(.43,r*.64*Math.abs(Math.sin(t*3.1+i))),0,0,Math.PI*2);g.fill();
      if(!flame&&r>2){g.strokeStyle='#753821';g.lineWidth=.55;g.beginPath();g.moveTo(-r*1.8,0);g.lineTo(r*.5,0);g.stroke();}
      g.restore();
    }
  }
  let score=[],scheduled=new Set(),origin=0;
  const audio=PalcoSom.controls(root.querySelector('[data-palco]'),m=>{
    if(!m)return;
    if(!playing&&p&&shots.length)play();else synchronize(at);
  });
  function synchronize(t){
    audio.stop();scheduled.clear();
    const m=audio.state();if(!m||!playing)return;
    origin=m.now-t+.03;
    advanceAudio(t);
  }
  function advanceAudio(t){
    const m=audio.state();if(!m||!playing)return;
    for(const e of score){
      if(e.t>t+.7)break;
      if(scheduled.has(e))continue;
      scheduled.add(e);
      if(e.t+e.duracao<=t)continue;
      PalcoSom.schedule(m,[e],origin,t,.75);
    }
  }
  function resize(){
    view.resize();const w=surface.width,h=surface.height;sky.width=w;sky.height=h;layer.width=w;layer.height=h;
    if(p)show(at);
  }
  function bg(phase,yaw){
    const w=sky.width,h=sky.height,g=ctx.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#101d30');g.addColorStop(.47,'#285162');g.addColorStop(.70,'#bd8265');g.addColorStop(1,'#13202a');
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    const sx=w*.73+Math.sin(yaw)*w*.032,sy=h*.38;
    const glow=ctx.createRadialGradient(sx,sy,h*.06,sx,sy,h*.52);
    glow.addColorStop(0,'#ffdfaa9a');glow.addColorStop(1,'#ffab6900');ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#fff0c1';ctx.beginPath();ctx.arc(sx,sy,h*.106,0,Math.PI*2);ctx.fill();
    for(let i=1;i<55;i++){
      const x=(Math.sin(i*345.19)*.45+.5)*w,y=(Math.cos(i*473.435)*.245+.26)*h;
      ctx.fillStyle='rgba(236,246,240,'+(.35+Math.sin(i+phase*3)*.2)+')';
      ctx.beginPath();ctx.arc(x,y,Math.max(.7,h*(i%4===0?.002:.0012)),0,Math.PI*2);ctx.fill();
    }
    for(let band=0;band<3;band++){
      const scale=.8+band*.35;
      ctx.fillStyle=['#32495b','#233a49','#1b2e3b'][band];ctx.beginPath();ctx.moveTo(0,h);
      for(let i=-3;i<=52;i++){
        const x=i/48,y=.59+band*.082+Math.sin(i*.54+band*9)*.045+Math.sin(i*.167+band*2)*.075+Math.sin(i*4.7+band*6)*.026;
        ctx.lineTo(x*w-Math.sin(yaw*.7)*w*.03*scale,h*y);
      }
      ctx.lineTo(w,h);ctx.closePath();ctx.fill();
    }
    const plane=ctx.createLinearGradient(0,h*.79,0,h);plane.addColorStop(0,'#233947');plane.addColorStop(1,'#0c1722');ctx.fillStyle=plane;ctx.fillRect(0,.79*h,w,h);
    ctx.strokeStyle='#72b5ad32';ctx.lineWidth=Math.max(1,h*.002);
    for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(w/2,h*.826,w*(.14+i*.055),h*(.028+i*.014),0,0,Math.PI*2);ctx.stroke();}
    const shade=ctx.createRadialGradient(0,0,0,0,0,1);shade.addColorStop(0,'#05080e90');shade.addColorStop(1,'#05080e00');
    ctx.save();ctx.translate(w/2,h*.818);ctx.scale(w*.24,h*.047);ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  function show(seconds){
    if(!p||!shots.length||surface.width<2)return;
    at=Math.max(0,Math.min(total,seconds));
    const shot=shots.find(s=>at<s.t+s.segundos)??shots.at(-1),u=C((at-shot.t)/shot.segundos),f=smooth(u);
    const c=shot.motion,fr=c.loop?((at-shot.t)*c.fps)%c.frames:Math.min(c.frames-1,(at-shot.t)*c.fps);
    const mats=M.world(p.parts,c.diagnostico?{}:c.tracks,fr);
    let yaw=.14,pitch=.13,mag=1;
    switch(shot.camera){
      case 'orbita':yaw=-.64+1.30*f;pitch=.12+.12*Math.sin(u*Math.PI);break;
      case 'frente':yaw=0;pitch=0;break;
      case 'perfil':yaw=1.3-.32*f;pitch=.08;break;
      case 'alto':yaw=.5;pitch=.95-.42*f;break;
      case 'costas':yaw=Math.PI-.12;pitch=.05;break;
      case 'aproximar':yaw=.42-.2*f;pitch=.10;mag=.96+f*.52;break;
      case 'afastar':yaw=-.3+.22*f;mag=1.56-f*.69;break;
      case 'giro':yaw=2*Math.PI*u;pitch=.12;break;
    }
    const origin=shot.center.slice();
    origin[1]-=(mag-1)*shot.height*.3;
    view.restore({center:origin,yaw,pitch,zoom:shot.zoom*mag*shot.scale});
    bg(at,yaw);
    view.renderScene(p.parts,mats,[],false,false,false,true,false);
    atmosphere(shot.atmosfera,at,u,yaw);advanceAudio(at);
    active=shots.indexOf(shot);caption.textContent=shot.legenda;caption.hidden=!shot.legenda;badge.textContent='PLANO '+String(active+1).padStart(2,'0')+' / '+String(shots.length).padStart(2,'0');
    time.textContent=at.toFixed(1)+' / '+total.toFixed(1)+' s';bar.value=String(Math.round(at*1000));
    if(frameMeta!==active){frameMeta=active;root.dispatchEvent(new CustomEvent('plano',{detail:{index:active,id:shot.id}}));}
  }
  function frame(t){if(!playing)return;const sec=(t-start)/1000;if(sec>=total){show(total);pause();return;}show(sec);raf=requestAnimationFrame(frame);}
  function pause(){playing=false;audio.stop();scheduled.clear();cancelAnimationFrame(raf);transport.textContent='▶︎';transport.setAttribute('aria-label','Reproduzir');}
  function play(){if(!p||!shots.length)return;pause();if(at>=total-.01)at=0;playing=true;transport.textContent='Ⅱ';transport.setAttribute('aria-label','Pausar');start=performance.now()-at*1000;synchronize(at);raf=requestAnimationFrame(frame);}
  function jump(i){if(!shots[i])return;pause();show(shots[i].t);}
  function load(data,options={}){
    pause();p=data;frameMeta=-1;active=0;at=0;total=0;
    const fallback={id:'modelo',clipe:options.clip??p.clips[0].id,foco:options.focus??p.parts[0].id,segundos:3,zoom:1,camera:'orbita',legenda:''};
    const rows=options.solo||!p.direcao?.planos?.length?[fallback]:p.direcao.planos;
    const rest=M.world(p.parts);
    shots=rows.map(s=>{
      const motion=p.clips.find(c=>c.id===s.clipe)??p.clips[0];
      const subject=p.parts.find(q=>q.id===s.foco)??p.parts[0],family=M.descendants(p.parts,subject.id);
      const parts=p.parts.filter(q=>family.has(q.id));
      const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
      for(const q of parts)for(const x of [-q.w/2,q.w/2])for(const y of [0,q.h])for(const z of [-q.d/2,q.d/2]){
        const point=M.point(rest.get(q.id),x,y,z);
        [point.x,point.y,point.z].forEach((v,k)=>{lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],v);});
      }
      const center=lo.map((v,k)=>(v+hi[k])*.5),size=hi.map((v,k)=>v-lo[k]);
      const height=Math.max(size[1],Math.hypot(size[0],size[2])*.77,12);
      const scale=Math.min(18,440*.68/height);
      const t=total;total+=s.segundos;return {...s,t,motion,center,height,scale};
    });
    score=PalcoSom.score(shots);
    bar.max=String(Math.round(total*1000));resize();jump(options.index??0);if(options.autoplay)play();
    return {total,shots:shots.map(s=>({id:s.id,segundos:s.segundos,camera:s.camera,clipe:s.clipe,t:s.t}))};
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  transport.addEventListener('click',()=>playing?pause():play());
  bar.addEventListener('input',()=>{pause();show(Number(bar.value)/1000);});
  new ResizeObserver(resize).observe(viewport);
  return {play,pause,load,jump,show,resize,get index(){return active;},get total(){return total;},get playing(){return playing;}};
}
function exportarCinema(data){
  const file=(id)=>document.getElementById(id).textContent;
  const script=['modelagem','textura-pixel','motor','superficie-nos','fisica-arena','visor-3d','cinema'].map(file).join('\n');
  const payload=JSON.stringify({parts:data.parts,clips:data.clips,direcao:data.direcao}).replace(/</g,'\\u003c');
  const run=script+'\nconst filme=montarCinema(document.querySelector("main"));filme.load('+payload+',{autoplay:true});';
  const html='<!doctype html><html lang="pt-BR"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Estúdio • Filme</title>'+
    '<style>html,body{margin:0;background:#09131b;color:#e6e9e6;font:14px system-ui}main{height:100dvh;display:flex;align-items:center;justify-content:center}.dir-filme{width:min(100vw,calc((100dvh - 46px)*1.7777))}button{color:inherit;background:none;border:0;cursor:pointer}'+file('dir-filme-css')+'</style>'+
    '<main>'+document.getElementById('dir-filme-fonte').innerHTML+'</main><scr'+'ipt>'+run+'</scr'+'ipt></html>';
  return html;
}
