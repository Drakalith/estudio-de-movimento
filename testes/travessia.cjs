'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{Travessia:T,CenarioTravessia:S,HTMLTravessia:H}=require('../api/motor.cjs');
const n=(s,d,args)=>{for(let i=0;i<Math.round(d/.02);i++)s.tick(.02,...(args||[]));};
function station(s){
 assert.equal(s.action(),false);
 n(s,.28,[1,1]);n(s,2.2,[0,1]);
 assert(s.state().near);s.action();assert.equal(s.state().fase,'chegando');
 n(s,s.config.metrô.puxada+.03);assert.equal(s.state().fase,'embarcar');
 assert.equal(s.action(),false);n(s,.22,[1,0]);assert(s.action());assert.equal(s.state().zona,'vagao');
}
function window(s){n(s,.38,[1,1]);n(s,.27,[0,1]);assert(s.action());}
test('só libera embarque após a chegada e perto da porta',()=>{station(T.sim(T.demo()));});
test('travessia bloqueia o corpo e o relógio guarda silêncio antes da pena',()=>{
 const s=T.sim(T.demo());
 station(s);window(s);assert(!s.state().controle);
 const p=s.state().xy;
 n(s,.80,[1,1]);assert.deepEqual(s.state().xy,p);
 n(s,7);const {events}=s.state(),q=key=>events.find(e=>e.tipo===key).tempo;
 assert(q('escrita')-q('silencio')>=.46);
 assert(q('fogueira')>q('escrita'));assert(s.state().controle);assert.equal(s.state().zona,'forja');
 const pre=s.state().xy;s.pause(true);n(s,2,[1,1]);assert.deepEqual(s.state().xy,pre);
 s.pause(false);n(s,.72,[-1,0]);n(s,.77,[0,1]);assert(s.action());assert(s.state().fim);
});
test('roteiro altera texto e tempos sem interpretar comandos como código',()=>{
 const q=T.demo();q.pausa=.8;q.metrô.letreiro='</script><script>alert(1)</script>';
 const html=H(q);assert(!html.includes('</script><script>alert(1)</script>'));
 assert.match(html,/\\u003c\/script/);
 assert.throws(()=>T.read({...q,pausa:Infinity}),/tempo/);
 assert.throws(()=>T.read({...q,cues:{...q.cues,viagem:'<script>'}}),/som/);
 q.zonas.vagao.limites.reverse();assert.throws(()=>T.read(q),/zona/);
});
test('ids estáveis e geometrias 3D reais em cada espaço',()=>{
 const a=S.art(),b=S.art(),parts=Object.values(a).flat(),ids=parts.map(x=>x.id);
 assert.deepEqual(a,b);assert.equal(new Set(ids).size,ids.length);
 assert(parts.length>380);assert(a.train.some(p=>p.objectMesh?.triangles.length>60));
 assert(a.interior.length>45);assert(a.forge.length>100);
});
