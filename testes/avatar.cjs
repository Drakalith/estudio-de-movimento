'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {Movimento:M,Diretor:D,Equilibrio:E,PonteAvatar:V}=require('../api/motor.cjs');
const {binary}=require('../api/glb.cjs');
function from(data){
 const p=M.newProject(),input=D.avatarPlan(p,data),r=D.compile(p,input);
 assert(r.ok,JSON.stringify({msg:r.mensagem,code:r.erro,acao:r.acao}));return r.projeto;
}
test('AV: cinco índices recuperam 1.890 escolhas de visual. Cores e cabelo criam geometrias independentes',()=>{
 const seen=new Set();
 for(let a=0;a<2;a++)for(let b=0;b<3;b++)for(let c=0;c<9;c++)for(let d=0;d<7;d++)for(let e=0;e<5;e++){
   const t=V.translate({av:[a,b,c,d,e]});
   seen.add([t.hair,t.skin,t.hairColor,t.shirt,t.pants].join('/'));
 }
 assert.equal(seen.size,1890);
 const p=from('0,1,1,2,0'),q=from('{"av":[1,1,1,2,0]}');
 assert.equal(p.parts.filter(v=>v.id==='viajante-rabo').length,0);assert(q.parts.some(v=>v.id==='viajante-rabo'));
 assert.deepEqual(q.direcao.rigs[0].origem,{av:[1,1,1,2,0]});
 assert.deepEqual(D.normal(p).parts.map(v=>v.id),p.parts.map(v=>v.id));
 assert.equal(p.game.player,'viajante');
});
test('Personagem da Bancada: proporções, cabelo, cor da pele, capa e ausência do braço sem executar material externo',()=>{
 const human={schema:'brumaforte.personagem',version:1,name:'Lia',kind:'human',model:{height:105,head:112,trunk:102,legs:120,skin:'#af7455',hair:'preso',outfit:'conjunto-capa',withoutArm:true,hairColor:'#343042',privado:'não copiar'}};
 const p=from(human),a=p.parts[0];
 assert.equal(a.name,'Lia');assert.equal(p.parts.find(q=>q.id==='viajante-cabeca').color,'#af7455');
 assert(!p.parts.some(q=>q.id==='viajante-braco-d'));assert(p.parts.some(q=>q.id==='viajante-capa'));
 assert(p.clips.find(c=>c.id==='viajante-acenar').tracks['viajante-braco-e']);
 assert(!JSON.stringify(p).includes('não copiar'));
 assert(E.create(p.parts,a));assert.equal(binary(p).subarray(0,4).toString(),'glTF');
 for(const factor of [0,1]){
  const q=from({...human,model:{height:factor?120:72,head:factor?129:73,trunk:factor?128:87,legs:factor?125:73,hair:'raspado'}});
  assert(q.parts.every(u=>Math.min(u.w,u.h,u.d)>=6));assert(E.create(q.parts,q.parts[0]));
 }
});
test('Identidade preservada em todos os clipes e 80 amostras por clipe; recusa dados incompatíveis',()=>{
 const p=from('1,1,4,4,2'),source=JSON.stringify(p);
 for(const clip of p.clips)for(let i=0;i<80;i++){
  const matrices=M.world(p.parts,clip.tracks,(clip.frames-1)*i/79);
  for(const q of p.parts)if(q.parent){
    const parent=matrices.get(q.parent),m=matrices.get(q.id);
    const [x,y,z]=M.localVector(parent.basis,[m.x-parent.x,m.y-parent.y,m.z-parent.z]);
    assert(Math.hypot(x-q.x,y-q.y,z-q.z)<1e-6);
  }
 }
 assert.equal(JSON.stringify(p),source);
 for(const invalid of [[1,2,3,4,5],[-1,1,2,2,2],[0,2,.2,0,1],{schema:'brumaforte.personagem',version:1,kind:'free',model:{}},{av:[0,1,1,2,0],script:'não'},'<script>sem execução</script>'])assert.throws(()=>V.parse(invalid));
 assert.throws(()=>D.avatarPlan(p,'0 1 1 2 0'));assert.equal(JSON.stringify(p),source);
});
