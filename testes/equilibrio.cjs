'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {Diretor:D,Movimento:M,Equilibrio:E}=require('../api/motor.cjs');
const p=D.compile(M.newProject(),D.demo(M.newProject())).projeto,hash=JSON.stringify(p);
function sample(tipo,{dt=1/120,delay=.4,heading=0,freeze=false,remove=false}={}){
  const rig=E.create(p.parts,p.parts[0]);
  const w={x:70,z:0,heading,terrain:[],recover:!freeze},history=[];
  assert(rig.jump());
  for(let t=0;t<7;t+=dt){
    if(t>=delay&&tipo&&!w.terrain.length&&(!remove||t<.76))w.terrain.push(rig.stone(tipo,w.x,w.z,heading));
    if(remove&&t>=.76)w.terrain.length=0;
    const v=rig.advance(dt,w);history.push(v);
    assert([v.y,v.roll,v.w,v.t].every(Number.isFinite));
  }
  return {events:rig.events,history,last:history.at(-1),world:w};
}
test('Mesmo salto: só o cenário muda durante o voo, sem mexer no arquivo de animação',()=>{
 const plain=sample(null),left=sample('esq'),right=sample('dir'),both=sample('ambos');
 for(const t of [left,right,both])assert.deepEqual(plain.history.slice(0,47),t.history.slice(0,47));
 assert.equal(plain.last.falls,0);assert.equal(both.last.falls,0);
 for(const [kind,r] of [['esquerdo',left],['direito',right]]){
   const ground=r.events.find(e=>e.tipo==='pouso');assert.equal(ground.apoio,kind);assert(Math.abs(ground.torque)>1.28);
   assert.equal(r.last.falls,1);assert.equal(r.last.recovered,1);assert.equal(r.last.phase,'apoio');
   assert.deepEqual(r.events.map(e=>e.tipo),['ar','salto','pouso','queda','chao','impacto','erguendo','apoio','recuperou']);
 }
 assert(left.history.some(h=>h.roll>78));assert(right.history.some(h=>h.roll< -78));
 assert.equal(JSON.stringify(p),hash);
});
test('Retirar suporte antes do contato impede a queda. Um degrau pequeno gera só compensação',()=>{
 const low=sample('baixo'),remove=sample('esq',{remove:true});
 assert.equal(remove.last.falls,0);assert.equal(low.last.falls,0);assert.equal(low.last.phase,'apoio');
 assert(low.last.roll>2&&low.last.roll<10);
});
test('Sem controlador de recuperação o corpo não se levanta pela passagem do tempo',()=>{
 const out=sample('esq',{freeze:true});assert.equal(out.last.phase,'chao');assert.equal(out.last.recovered,0);
});
test('O salto mantém o resultado a 30/60/120 fps e orientações de 90º e 180º',()=>{
 for(const heading of [0,90,180])for(const dt of [1/30,1/60,1/120]){
    const r=sample('dir',{dt,heading});assert.equal(r.last.phase,'apoio');assert.equal(r.last.falls,1);assert.equal(r.last.recovered,1);
 }
});
test('Sem rig compatível não inventa pés para um objeto genérico',()=>{
 const [a]=M.newProject().parts;assert.equal(E.create([a],a),null);
});
