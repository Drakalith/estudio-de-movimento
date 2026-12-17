'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test'),path=require('node:path');
const vmCtx=vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/subterraneo.js'),'utf8')+'\nglobalThis.Recorte=Subterraneo;',vmCtx);
const S=vmCtx.Recorte,{Movimento:M,OficinaMalha:F,Equilibrio:E}=require('../api/motor.cjs');
const setup=floor=>S.sim(M,F,E,(parts,clips)=>{const built=M.loadProject({...M.newProject(),parts,clips});parts.splice(0,parts.length,...built.parts);},{floor});
const walk=(s,dt,dx,dz)=>{for(let i=0;i<Math.ceil(dt*120);i++)s.tick(1/120,dx,dz);};
function toStart(s){
 s.begin();
 const x=s.state().x,z=s.state().z;
 walk(s,.32,1,1);assert.equal(s.state().x,x);assert.equal(s.state().z,z);
 for(let i=0;i<1200&&!s.state().controle;i++)s.tick(1/120);
 const a=s.state();assert.equal(a.fase,'explorar');
 assert(a.controle);return a;
}
test('mesma queda: o piso plano não derruba, o degrau causa queda e a mesma rotina recupera',()=>{
 const a=toStart(setup('plano')),b=toStart(setup('degrau'));
 assert.equal(a.quedas,0);assert.equal(b.quedas,1);assert.equal(b.recuperacoes,1);
 assert(b.events.some(e=>e.tipo==='impacto'));assert(a.events.some(e=>e.tipo==='pouso'));
});
test('a única tocha vai da parede à mão e muda a perseguição e a saída',()=>{
 const s=setup('degrau');toStart(s);
 assert.equal(s.action(),false);
 function go(x,z){for(let i=0;i<1800;i++){const a=s.state(),dx=x-a.x,dz=z-a.z,d=Math.hypot(dx,dz);if(d<2||a.finish)return;walk(s,1/120,dx/d,dz/d);}throw Error(JSON.stringify(s.state()));}
 go(-56,3);assert(s.state().acender);assert(s.action());
 assert(s.state().tocha);
 go(4,12);go(4,237);
 assert(s.state().alerted);
 go(4,469);
 const q=s.state();
 assert(q.events.some(e=>e.tipo==='esqueletos_detectaram'));
 assert(q.finish);assert.equal(q.fase,'saida');
});

