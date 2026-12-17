'use strict';
const t=require('node:test'),a=require('node:assert/strict');
const {Movimento:M,Diretor:D,ArenaFisica:A}=require('../api/motor.cjs');
const demo=()=>D.compile(M.newProject(),D.demo(M.newProject())).projeto;
function verify(p,c,training=false){
 const last=p.parts.length; a.equal(last,31);
 for(let f=0;f<c.frames;f++){
   const map=M.world(p.parts,c.tracks,f);
   for(const q of p.parts){
     const m=map.get(q.id);a([m.x,m.y,m.z,...m.basis.flat()].every(Number.isFinite));
     if(!q.parent)continue;
     const v=M.localVector(map.get(q.parent).basis,['x','y','z'].map(k=>m[k]-map.get(q.parent)[k]));
     a(Math.hypot(...v.map((x,i)=>x-q[['x','y','z'][i]]))<1e-7,'pivô '+q.id+' no quadro '+f);
     const k=M.sample(c.tracks[q.id],f);
     if(training&&q.papelRig==='fixo'){
       a.equal(Math.hypot(k.rx,k.ry,k.r,k.x,k.y,k.z),0,q.id+' não é motor do treino');
     }
     if(training&&q.papelRig!=='fixo'){
       const [lx,lz]={braco:[27,9],perna:[28,4],pe:[15,3]}[q.papelRig];
       a(Math.abs(k.rx)<=lx+.0001&&Math.abs(k.r)<=lz+.0001&&k.ry===0);
     }
   }
 }
}
t('Todos os conectores locais permanecem idênticos em cada quadro dos quatro clipes',()=>{
 const p=demo();for(const c of p.clips.slice(1))verify(p,c);
});
for(const seed of [12345,72,4422])t('Treino não gira acessórios nem desloca os pivôs; semente '+seed,()=>{
 const p=demo(),o=A.readObjective({type:'fisica',kind:'alcancar',arena:p.arena,part:'nimbo',duration:2,stop:'limite',limit:3,seed});
 const next=A.train(p.parts,p.arena,o);
 for(let i=0;i<3;i++){const r=next();a.equal(r.guarded,true);verify(p,r,true);}
});
t('Um treino antigo com giro de viseira fica sinalizado, sem descartar dados do arquivo',()=>{
 const p=demo(),o=A.readObjective({type:'fisica',arena:p.arena,kind:'alcancar',part:'nimbo',duration:2,seed:1});
 const c={...M.clip('velho','Teste de migração'),origin:'treino',objective:o};
 M.putKey(c,'nimbo-viseira',1,{r:23});p.clips.push(c);
 const loaded=M.loadProject(p);a.match(loaded.clips.at(-1).diagnostico,/Viseira/);
 a.equal(loaded.clips.at(-1).tracks['nimbo-viseira'][0].r,23);
});
