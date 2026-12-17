'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {Movimento:M,Diretor:D,PalcoSom:S}=require('../api/motor.cjs'),{plan}=require('./espelho.cjs');
function demo(){
  const p=M.newProject(),r=D.compile(p,D.demo(p));assert(r.ok,r.mensagem);return r.projeto;
}
test('O JSON ida e volta conserva tempo, volume e fonte de cada tomada',()=>{
  const p=demo(),q=D.normal(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(p.direcao.planos,q.direcao.planos);assert.equal(q.direcao.planos[0].atmosfera,'outono');
  const data=q.direcao.planos[1];assert.equal(data.sons[2].tipo,'sino');assert.equal(data.sons[3].tipo,'porta');
  const update=D.compile(q,{op:'som',plano:data.id,sons:[{tipo:'pena',em:1,volume:.5,pan:-.4}]});
  assert(update.ok,update.mensagem);assert.equal(update.projeto.direcao.planos[1].sons[0].tipo,'pena');
  assert.deepEqual(update.projeto.direcao.planos[0],q.direcao.planos[0]);
  assert.deepEqual(update.projeto.direcao.planos[2],q.direcao.planos[2]);
});
test('Rejeita cue fora da tomada, tipo inventado, áudio externo ou volume indevido sem mutar o projeto',()=>{
 const p=demo(),before=JSON.stringify(p);
 for(const sounds of [[{tipo:'link',em:0}],[{tipo:'vento',url:'file:///nao-ler'}],[{tipo:'trilha',duracao:3}],[{tipo:'vento',volume:1.5}],[{tipo:'pena',pan:-2}],[{tipo:'passo',em:2}],Array(17).fill({tipo:'vento'})]){
   assert(!D.compile(p,{op:'som',plano:'plano',sons:sounds}).ok);
 }
 assert(!D.compile(p,{op:'plano',id:'plano',segundos:.8}).ok);
 assert(D.compile(p,{op:'plano',id:'plano',segundos:.8,sons:[]}).ok);assert.equal(JSON.stringify(p),before);
});
test('O trem acaba em 5,8 s. Há silêncio por 450 ms antes da primeira pena.',()=>{
 const r=D.compile(M.newProject(),plan());assert(r.ok,r.mensagem);let t=0;
 const list=S.score(r.projeto.direcao.planos.map(q=>{const x={...q,t};t+=q.segundos;return x;}));
 const a=list.find(k=>k.tipo==='trem'),b=list.find(k=>k.tipo==='pena');
 assert(Math.abs(b.t-a.t-a.duracao-.45)<1e-8);assert.equal(b.plano,'retorno');assert(!list.some(s=>s.t<6.25&&s.t+s.duracao>5.8));
});
test('As 15 fontes geram áudio não nulo e finito; madeira não duplica pedra',()=>{
 const ctx={sampleRate:22050,createBuffer:(channels,n,hz)=>{const v=new Float32Array(n);return {getChannelData:()=>v,duration:n/hz};}};
 const seq=t=>S.sample(ctx,t).getChannelData(0);
 assert.equal(S.tipos.length,15);
 for(const type of S.tipos){
   const x=seq(type);
   assert(x.every(v=>Number.isFinite(v)&&Math.abs(v)<=.77),type);
   assert(x.some(v=>Math.abs(v)>.01),type);
 }
 const walk=seq('passo');
 assert.deepEqual(walk,seq('passo'));assert.notDeepEqual(walk,S.sample(ctx,'passo','madeira').getChannelData(0));
});
