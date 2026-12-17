'use strict';
// Prova isolada: a queda resulta do controlador de contato, não de pose programada.
const Subterraneo=(()=>{
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), pt=[-72,22], leaving=[23,459];
 const areas=[[-114,114,-153,101],[-33,35,92,231],[-108,110,226,480],[-5,54,466,536]];
 const walk=(x,z)=>areas.some(([a,b,c,d])=>x>=a&&x<=b&&z>=c&&z<=d),dist=(a,b,c,d)=>Math.hypot(a-c,b-d);
 const layout=Object.freeze({areas:Object.freeze(areas.map(a=>Object.freeze(a))),tocha:Object.freeze(pt),saida:Object.freeze(leaving)});
 function sim(M,F,E,binder,{floor='degrau',onEvent=()=>{}}={}){
   if(!['plano','degrau'].includes(floor))throw Error('Piso não reconhecido.');
   const p=F.create(M.newProject(),'corpo-queda',F.modelo('pessoa'),M);
   binder(p.parts,p.clips,null);
   const root=p.parts.find(a=>a.id==='corpo-queda'),rig=p.parts.filter(a=>a===root||a.ossoNativo);
   const world={x:14,z:-112,heading:0,terrain:[]}, enemies=[{x:66,z:314,yaw:0,id:'vigia-1'},{x:-61,z:394,yaw:32,id:'vigia-2'}],events=[];
   let phase='pronto',before=[world.x,world.z],age=0,time=0,run=false,held=false,alerted=false,step=0,seen=false,finished=false;
   const eq=E.create(rig,root,{lift:172,onEvent:e=>record(e.tipo,e)});
   if(!eq)throw Error('Rig de contato ausente.');
   const block=floor==='degrau'?eq.stone('esq',world.x,world.z,0):null;
   if(block){block.material='pedra';block.h=33;world.terrain=[block];}
   function record(tipo,extra={}){
     const e={...extra,tipo,t:+time.toFixed(4),phase};
     if(events.length===160)events.shift();events.push(e);onEvent(e);
   }
   function begin(){
     if(run)return false;
     run=true;phase='descida';age=0;record('descida',{quedaCm:172,piso:floor});
     return true;
   }
   function move(obj,dx,dz){
     const x=obj.x+dx,z=obj.z+dz;
     if(walk(x,z)){obj.x=x;obj.z=z;}
     else if(walk(x,obj.z))obj.x=x;
     else if(walk(obj.x,z))obj.z=z;
   }
   function direction(obj,tx,tz,dt,speed){
     const dx=tx-obj.x,dz=tz-obj.z,len=Math.hypot(dx,dz);
     if(len<.001)return;
     obj.yaw=Math.atan2(dx,dz)*180/Math.PI;const u=Math.min(len,dt*speed)/len;
     move(obj,dx*u,dz*u);
   }
   function action(){
     if(!run||phase!=='explorar'||held||dist(world.x,world.z,...pt)>61)return false;
     held=true;phase='fuga';record('tocha_pegada');return true;
   }
   function tick(dt,dx=0,dz=0){
     if(!run||finished)return state();
     dt=Number.isFinite(dt)?clamp(dt,0,.065):0;time+=dt;age+=dt;
     before=[world.x,world.z];
     let v=eq.state();
     if(phase==='descida'||phase==='impacto'){
       v=eq.advance(dt,world);
       if(v.phase!=='ar'&&phase==='descida'){phase='impacto';age=0;}
       if(v.phase==='apoio'&&age>.12){phase='explorar';age=0;record('controle_devolvido',{quedas:v.falls,recuperacoes:v.recovered});}
       return state();
     }
     if(!Number.isFinite(dx))dx=0;if(!Number.isFinite(dz))dz=0;
     const speed=held?113:97,k=Math.max(1,Math.hypot(dx,dz));move(world,dt*dx*speed/k,dt*dz*speed/k);
     step+=dist(world.x,world.z,...before);if(step>=45){step%=45;record('passo');}
     if(held&&world.z>192&&!alerted){alerted=true;record('esqueletos_detectaram');}
     if(alerted)for(const [i,s] of enemies.entries()){
       const z1=world.z>230?world.z:229,x1=s.z>=229&&world.z>=230?world.x:0;
       direction(s,x1,z1,dt,29+i*8);
       const dd=dist(s.x,s.z,world.x,world.z);
       if(dd<124&&!seen){seen=true;record('esqueleto_proximo');}
       if(dd<22&&held&&!(world.z>=leaving[1]&&Math.abs(world.x-leaving[0])<=43)){phase='cercado';finished=true;record('cercado');return state();}
     }
     if(held&&world.z>=leaving[1]&&Math.abs(world.x-leaving[0])<=43){phase='saida';finished=true;record('saida');}
     return state();
   }
   function state(){
     const v=eq.state();
     return {fase:phase,t:time,x:world.x,z:world.z,antes:[...before],queda:v.elevar,angulo:v.roll,
       contato:v.contact,quedas:v.falls,recuperacoes:v.recovered,apoios:[v.left,v.right],
       tocha:held,acender:phase==='explorar'&&dist(world.x,world.z,...pt)<=61,neutro:!run,
       controle:['explorar','fuga'].includes(phase)&&!finished,enemies:enemies.map(s=>({...s})),
       alerted,finish:finished,events:[...events],bloco:block};
   }
   return {state,begin,tick,action};
 }
 return Object.freeze({sim,layout});
})();
