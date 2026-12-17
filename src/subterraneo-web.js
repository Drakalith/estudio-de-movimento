'use strict';
function jogarSubterraneo(){
 const get=k=>document.getElementById(k),can=get('tela'),ov=get('forma'),ctx=ov.getContext('2d'),view=visor3D(can,ov);
 if(!view){get('estado').textContent='Ative WebGL para entrar no recorte.';return;}
 const art=arteSubterraneo(),M=Movimento,models=[art.bones('vigia-1'),art.bones('vigia-2')],mats=new Map(),keys=new Set(),
   shortMotion=matchMedia('(prefers-reduced-motion: reduce)').matches, sound=PalcoSom.controls(document.querySelector('[data-palco]'),()=>{amb=0;});
 let sim=null,t=0,dt=0,last=0,look=0,drag=null,amb=0,progress='',ready=false,end=false;
 function cue(e){
   if(e.tipo==='pouso')sound.play('pouso',{volume:.85,material:'pedra'});
   if(e.tipo==='impacto')sound.play('batida',{volume:.85});
   if(e.tipo==='passo')sound.play('passo',{volume:.43});
   if(e.tipo==='tocha_pegada')sound.play('porta',{volume:.26});
   if(e.tipo==='esqueleto_proximo')sound.play('batida',{volume:.32,material:'madeira'});
 }
 function setup(start=false){
   const floor=get('piso').value;sim=Subterraneo.sim(M,OficinaMalha,Equilibrio,CorpoDiretor.bind,{floor,onEvent:cue});
   if(start){sim.begin();get('cartela').hidden=true;ov.focus();if(!sound.state())get('play-som').click();ready=true;}
   else{ready=false;get('cartela').hidden=false;}
   last=0;progress='';look=0;amb=0;end=false;keys.clear();view.resize();draw(sim.state());
 }
 function draw(s){
   const go=s.controle,motion=shortMotion?0:Math.min(Math.abs(s.angulo)/82,1);
   const y=(go||s.fase==='pronto'?-95:-112-s.queda)+(motion*62);
   const yaw=Math.PI+look,a=look;
   const torch=s.tocha?[s.x-43*Math.cos(a)+30*Math.sin(a),y+36+Math.sin(s.t*4)*.57,s.z+30*Math.cos(a)+43*Math.sin(a)]:[-72,-92,22];
   const lamp=[torch[0],torch[1]-12,torch[2]];
   const tw=.88+Math.sin(s.t*17.4)*.049+Math.sin(s.t*7.1)*.06;
   view.restore({center:[s.x+41*Math.sin(look),y,s.z+41*Math.cos(look)],yaw,pitch:.12-motion*.36,zoom:2.14,perspectiva:50,
     luz:{haze:[.018,.023,.039],lampOne:[24,-79,564],lampTwo:lamp,glow:[1.49*tw,.87*tw,.41*tw],
          ambiente:[.15,.172,.222],rolagem:motion*s.angulo*Math.PI/270},rolagem:motion*s.angulo*Math.PI/270});
   const parts=art.props.filter(o=>Math.abs(o.z-s.z)<355),solid=CenarioTravessia.solid;
   if(s.bloco){const o=s.bloco;parts.push(solid('obstaculo-de-contato','caixa',o.x,-o.h,o.z,o.w,o.h,o.d,'#818479',{rounded:true,detalhe:4}));}
   const flame=[
    solid('base-da-tocha','capsula',torch[0],torch[1]-7,torch[2],4.5,32,4.5,'#715439',{detalhe:5}),
    solid('copa-da-tocha','capsula',torch[0],torch[1]-12.6,torch[2],8.2,10,8.2,'#423c34',{detalhe:6}),
    solid('brasa-da-tocha','esfera',torch[0],torch[1]-14,torch[2],6,9,5.8,'#ee7942',{emission:1}),
    solid('fogo-da-tocha','esfera',torch[0]+1.4*Math.sin(s.t*12),torch[1]-27,torch[2],7.5,18,6.4,'#ff9536',{emission:1,r:7*Math.sin(s.t*8),objectMesh:art.fire}),
    solid('nucleo-da-tocha','esfera',torch[0],torch[1]-21,torch[2],8.21,12,8.11,'#fff3a4',{emission:1,objectMesh:art.fire})
   ];
   for(let i=0;i<3;i++)flame.push(solid('abraçadeira-'+i,'capsula',torch[0],torch[1]-12+i*3,torch[2],8.6-i*.4,1.93,8.64-i*.4,'#8c7961',{detalhe:6}));
   const near=parts.length;parts.push(...flame);
   if(s.tocha){
     // A empunhadura acompanha a rotação e o balanço da mão; não fica fixa na tela.
     const item=(id,x,y,z,w,h,d,cor,r,rx=0)=>{
        parts.push(solid(id,'capsula',torch[0]-x*Math.cos(a)+z*Math.sin(a),torch[1]+y,torch[2]+z*Math.cos(a)+x*Math.sin(a),w,h,d,cor,{r,rx,ry:a*180/Math.PI,detalhe:id.startsWith('manga')?3:0}));
     };
     item('manga',4.2,15,-1.4,11.22,37,11.3,'#58422e',29,-33);
     item('manga-borda',3.81,14,-.57,11.61,7.18,11.45,'#362d28',29,-33);
     item('palma',2.81,6.12,.24,6.55,12.42,7.84,'#ae7451',3);
     for(let j=0;j<4;j++)item('dedo-'+j,-2.11,8.34+j*2.2,-2.76,2.18,6.02-j*.21,2.58,'#c38965',84);
     item('polegar',3.88,7.77,-3.42,2.59,7.43,3.34,'#cc8e68',-48);
   }
   for(let i=0;i<10;i++){
     const a=Math.sin(i*2.5+s.t),f=(i*.544+s.t*(.46+i%3*.06))%1;
     parts.push(solid('fuligem-'+i,'losango',torch[0]+a*f*9,torch[1]-17-f*26,torch[2]+Math.cos(i)*f*7,.55,.72,.55,'#eebb6f',{emission:.8+.2*f}));
   }
   const hand=s.tocha?parts.splice(near):[];
   mats.clear();
   for(const o of [...parts,...hand])mats.set(o.id,{x:o.x,y:o.y,z:o.z,basis:o.ry||o.r||o.rx?M.world([o]).get(o.id).basis:M.identity});
   if(s.z>169)for(const [i,enemy] of s.enemies.entries()){
     const group=models[i],root=group[0],tracks={},w=s.alerted?Math.sin(s.t*(6.8+i)):0;
     tracks[root.id]=[{...M.blank,f:0,x:enemy.x,z:enemy.z,ry:enemy.yaw,y:Math.abs(w)*-2.3}];
     tracks['vigia-'+(i+1)+'-cabeca']=[{...M.blank,f:0,ry:Math.sin(s.t*3.4+i)*6,r:Math.sin(s.t*2+i)*5}];
     for(const b of group.filter(p=>p.id.includes('coxa')||p.id.includes('ombro'))){
       tracks[b.id]=[{...M.blank,f:0,rx:w*(b.id.endsWith('d')?1:-1)*(b.id.includes('coxa')?21:-19)}];
     }
     for(const b of group.filter(p=>p.id.includes('tibia')))tracks[b.id]=[{...M.blank,f:0,rx:Math.min(0,w*(b.id.endsWith('d')?1:-1)*22)}];
     parts.push(...group);
     for(const [id,mat] of M.world(group,tracks))mats.set(id,mat);
   }
   if(hand.length){
     // Segunda camada só para a mão e a tocha segurada: paredes próximas não cortam o punho.
     hand[0].primeiroPlano=true;parts.push(...hand);
   }
   view.renderScene(parts,mats,[],false);
   const {width:w,height:h}=ov.getBoundingClientRect();
   if(w<1)return;
   const projected=view.project({x:lamp[0],y:lamp[1]-3,z:lamp[2]});
   if(!projected.behind&&(s.tocha||s.fase==='explorar'&&s.z<62)){
     const radius=Math.min(h*.22,Math.max(20,h*.21*50/Math.max(10,50-projected.z)));
     const g=ctx.createRadialGradient(projected.x,projected.y,0,projected.x,projected.y,radius);
     g.addColorStop(0,'#ffe29a76');g.addColorStop(.36,'#f89b371c');g.addColorStop(1,'#ff650000');
     ctx.globalCompositeOperation='lighter';ctx.fillStyle=g;ctx.fillRect(0,0,w,h);ctx.globalCompositeOperation='source-over';
   }
   const v=ctx.createRadialGradient(w*.51,h*.55,h*.10,w*.52,h*.50,w*.57);
   v.addColorStop(0,'#04060c00');v.addColorStop(.72,'#05060d57');v.addColorStop(1,'#080912dd');ctx.fillStyle=v;ctx.fillRect(0,0,w,h);
   if(s.fase==='impacto'&&motion>.55){
     ctx.fillStyle='rgba(39,30,21,'+(motion*.11)+')';ctx.fillRect(0,0,w,h);
   }
 }
 function ui(s){
   const sub=s.fase==='impacto'?(s.quedas?'O pé encontrou o degrau. O corpo precisa se apoiar.':'O impacto encurtou o apoio.'):s.fase==='descida'?'O chão sumiu.':
     s.fase==='explorar'?'Pegue a única tocha.':s.fase==='fuga'?'Atravesse os arcos e corra para a luz azul.':
     s.fase==='saida'?'Passagem aberta.':s.fase==='cercado'?'Os vigias fecharam o caminho. Tente de novo.':'';
   const key=[s.fase,s.acender,s.alerted,s.quedas,s.recuperacoes].join(':');
   if(key===progress)return;progress=key;
   document.body.dataset.fase=s.fase;document.body.dataset.controle=String(s.controle);document.body.dataset.quedas=String(s.quedas);
   document.body.dataset.recuperacoes=String(s.recuperacoes);document.body.dataset.tocha=String(s.tocha);
   get('objetivo').textContent=sub;get('acao').hidden=!s.acender;get('guia-jogo').hidden=s.neutro;
   get('controle').textContent=s.controle?(s.fase==='explorar'?'Controle devolvido':'Tocha na mão'):s.finish?'Fim do recorte':'O corpo reage à queda';
   get('etapa').textContent=s.finish?(s.fase==='saida'?'Você escapou':'Caminho fechado'):s.alerted?'Vigias acordados':'Masmorra';
 }
 new ResizeObserver(()=>{view.resize();if(sim)draw(sim.state());}).observe(ov);
 get('inicio').onclick=()=>setup(true);get('reset').onclick=()=>{sound.stop();setup(false);};
 get('acao').onclick=()=>{if(sim?.action())ov.focus();};
 const keyCodes=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyQ','KeyF','KeyE','Space'];
 addEventListener('keydown',e=>{
   if(!ready||!keyCodes.includes(e.code)||e.target.closest?.('input,select,[data-palco]'))return;e.preventDefault();keys.add(e.code);
   if(!e.repeat&&['KeyE','Space'].includes(e.code))sim.action();
 });
 addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
 for(const b of document.querySelectorAll('[data-move]')){
   const k=b.dataset.move;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(k);};
   b.onpointerup=b.onpointercancel=()=>keys.delete(k);b.onlostpointercapture=()=>keys.delete(k);
 }
 ov.onpointerdown=e=>{if(ready){ov.setPointerCapture(e.pointerId);drag=e.clientX;}};
 ov.onpointermove=e=>{if(drag!==null){look=Math.max(-3.14,Math.min(3.14,look+(drag-e.clientX)*.007));drag=e.clientX;}};
 ov.onpointerup=ov.onpointercancel=()=>{drag=null;};
 document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();sound.stop();amb=0;last=0;}});
 const is=(...ks)=>ks.some(k=>keys.has(k));
 function frame(tm){
   requestAnimationFrame(frame);
   if(!sim||!ready||document.hidden||end)return;
   dt=last?Math.min(.05,(tm-last)*.001):0;last=tm;
   look=Math.max(-3.14,Math.min(3.14,look+dt*(Number(is('KeyQ'))-Number(is('KeyF')))*1.61));
   const lr=Number(is('KeyA','ArrowLeft'))-Number(is('KeyD','ArrowRight')),ud=Number(is('KeyW','ArrowUp'))-Number(is('KeyS','ArrowDown'));
   const s=sim.tick(dt,lr*Math.cos(look)+ud*Math.sin(look),ud*Math.cos(look)-lr*Math.sin(look));
   draw(s);ui(s);if(s.finish){end=true;keys.clear();sound.stop();return;}
   const m=sound.state();
   if(m&&m.now>=amb){amb=m.now+7.7;m.play(s.tocha?'fogo':'vento',{duracao:8,volume:s.tocha?.40:.28,entrada:.3,saida:.3});}
 }
 document.querySelector('[data-som=ativar]').id='play-som';
 setup();requestAnimationFrame(frame);
 window.SubterraneoAtivo=Object.freeze({estado:()=>sim.state()});
}
