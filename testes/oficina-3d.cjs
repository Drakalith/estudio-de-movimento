'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {Movimento:M,Diretor:D,OficinaMalha:F,corpoOficina:B,FioOficina:Wire}=require('../api/motor.cjs'),{binary}=require('../api/glb.cjs');
function project(tipo='pessoa'){
 const m=F.create(D.normal(M.newProject()),'estudo',F.modelo(tipo),M,{clean:true});
 if(tipo==='pessoa')m.clips.push(...F.clips(M,'estudo'));
 return D.normal(m);
}
test('molde de roupa usa cavas costuradas: as faces das mangas estão na superfície do tronco',()=>{
 const p=project(),b=p.parts[0],r=F.baked(b.malhaNativa,B),shell=r.faces.filter(q=>['tecido','capuz','costura','punho'].includes(q.reg));
 const used=new Map(),dsu=new Map();
 const set=(a,b)=>{while(dsu.get(a)!==a)a=dsu.get(a);while(dsu.get(b)!==b)b=dsu.get(b);dsu.set(a,b);};
 const get=a=>{while(dsu.get(a)!==a)a=dsu.get(a);return a;};
 for(const f of shell){
   for(const a of f.inds)if(!dsu.has(a))dsu.set(a,a);
   set(f.inds[0],f.inds[1]);set(f.inds[0],f.inds[2]);
 }
 for(const v of dsu.keys()){const g=get(v);(used.get(g)||used.set(g,[]).get(g)).push(v);}
 const most=[...used.values()].sort((a,b)=>b.length-a.length)[0];
 const min=Math.min(...most.map(i=>r.points[i].p[0])),max=Math.max(...most.map(i=>r.points[i].p[0]));
 assert(min<-34&&max>34,JSON.stringify([min,max]));
 assert(most.length>=440,most.length);
});
test('poses passam pela mesma malha e pelo esqueleto: malha não se desfaz perto do cotovelo',()=>{
 const p=project(),b=p.parts[0],r=F.baked(b.malhaNativa,B),all=[];
 let distMax=0;
 for(const f of [0,6,13,21,27]){
   const data=F.transform(b,M,r,M.world(p.parts,F.poses(M,'estudo',f)));
   assert(data.every(Number.isFinite));assert(data.length===r.vertices*6);
   const pt=i=>data.slice(i*6,i*6+3);
   for(const a of r.faces.filter(f=>['tecido','punho','bolso'].includes(f.reg))){
     for(const [i,j] of [[0,1],[1,2],[2,0]]){
       const x=pt(a.inds[i]),y=pt(a.inds[j]);
       distMax=Math.max(distMax,Math.hypot(...x.map((n,k)=>n-y[k])));
     }
   }
   all.push(data);
 }
 assert(distMax<37,distMax);assert.notDeepEqual(all[0],all[1]);
});
test('edição é transacional: muda a malha e a cor sem mudar as poses/identidade',()=>{
 const p=project(),b=p.parts[0],r=F.baked(b.malhaNativa,B),before=D.rev(p),s=F.edit(b.malhaNativa,[
   {op:'cor',regiao:'tecido',cor:'#496856'},{op:'pessoa',campo:'tecido',valor:1.2},
   {op:'pintar',face:r.regiao.find(x=>x[0]==='tecido')[1],cor:'#b47245'},
   {op:'puxar',vertice:24,delta:[0,.5,.5]}],B);
 assert.equal(D.rev(p),before);
 const q=structuredClone(p);q.parts[0].malhaNativa=s;
 const final=D.normal(JSON.parse(JSON.stringify(q)));assert.deepEqual(final.parts[0].malhaNativa,s);
 assert.equal(final.parts[0].id,b.id);assert.deepEqual(final.clips,p.clips);assert.notEqual(D.rev(final),before);
 assert(F.baked(s,B).groups.some(q=>q.cor==='#b47245'));
 assert.throws(()=>F.edit(b.malhaNativa,[{op:'pessoa',campo:'tecido',valor:100}],B));
 assert.throws(()=>F.edit(b.malhaNativa,[{op:'puxar',vertice:14000,delta:[1,0,0]}],B));
 assert.equal(D.rev(p),before);
});
test('perfil variável fecha com profundidade e a pintura sobrevive à ida e volta',()=>{
 const p=project('perfil'),q=p.parts[0],r=F.baked(q.malhaNativa,B);
 const ys=new Map();
 for(const p of r.points){const z=ys.get(p.p[1])??[];z.push(p.p[2]);ys.set(p.p[1],z);}
 assert([...ys].some(([y,z])=>z.length>9&&Math.max(...z)-Math.min(...z)>20));
 assert(r.faces.length>1200);
 const e=F.edit(q.malhaNativa,[{op:'efeito',brilho:.9,raio:22,particulas:48}],B);
 q.malhaNativa=e;
 assert.deepEqual(D.normal(JSON.parse(JSON.stringify(p))).parts[0].malhaNativa,e);
 assert.throws(()=>F.edit(e,[{op:'perfil',perfil:{lados:9999,aneis:[]}}],B));
});
test('fio responde ao movimento, mantém âncora e se desvia do colisor sem ganhar comprimento',()=>{
 const a=Wire.create([[0,0,3],[0,4,3],[0,8,3],[0,12,3]]),b=Wire.create(a.rest);
 let p,q;
 for(let i=0;i<100;i++){
   const anchor=[Math.sin(i*.075)*1.1,0,3.6],g=[0,345,-168];
   p=a.step(1/100,anchor,g);q=b.step(1/100,anchor,g,v=>Wire.elipse(v,[0,7,2],[3.3,3.8,3.5]));
   assert.deepEqual(q[0],anchor);
 }
 assert(Math.hypot(...p.at(-1).map((x,i)=>x-q.at(-1)[i]))>1.1);
 for(let i=1;i<q.length;i++)assert(Math.abs(Math.hypot(...q[i].map((x,j)=>x-q[i-1][j]))-4)<.42);
});
test('GLB contém hierarquia de verdade, pesos e clipes, sem exportar caixas invisíveis',()=>{
 const q=project(),en=binary(q),doc=JSON.parse(en.subarray(20,20+en.readUInt32LE(12)));
 assert.equal(doc.skins.length,1);assert.equal(doc.skins[0].joints.length,16);
 assert.equal(doc.meshes.length,1);assert(doc.meshes[0].primitives.length>12);
 assert(doc.meshes[0].primitives[0].attributes.JOINTS_0>=0);assert.equal(doc.animations.length,2);
 assert.equal(doc.scenes[0].nodes.length,2);
});
test('o mesmo viajante responde ao piso, à perna que esbarra e se levanta sem mudar o modelo',()=>{
 const {Equilibrio:E}=require('../api/motor.cjs'),p=project(),root=p.parts[0],h=D.signature(root),results={};
 for(const type of ['limpo','esq','dir']){
   const eq=E.create(p.parts,root),world={x:0,z:0,heading:0,terrain:[]};
   assert(eq.jump(178));
   for(let i=0;i<768;i++){
     if(i===25&&type!=='limpo')world.terrain=[eq.stone(type,0,0,0)];
     eq.advance(1/120,world);
   }
   results[type]=eq.state();
 }
 assert.equal(results.limpo.falls,0);
 for(const t of ['esq','dir']){assert.equal(results[t].falls,1);assert.equal(results[t].recovered,1);assert(results[t].left&&results[t].right);}
 assert.equal(D.signature(root),h);
});
