'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),crypto=require('node:crypto');
const {OficinaMalha:F,Movimento:M,corpoOficina:shape,CenarioTravessia:station}=require('../api/motor.cjs');
function adult(){
  const model=F.modelo('pessoa'),project=F.create(M.newProject(),'viajante',model,M,{clean:true});
  return {project,p:project.parts[0],data:F.baked(model,shape)};
}

test('o exemplo da 1.6 conserva a posição de cada ponto e o endereço/cor de cada face',()=>{
  const old=require('../exemplos/viajante-adulto.movimento.json').parts[0].malhaNativa;
  const s=F.spec(old),r=F.baked(s,shape);
  assert.equal(s.retrato,undefined);assert.equal(r.vertices,4829);assert.equal(r.triangulos,9392);
  // Referência medida no motor 1df3986b da branch evolucao-fisica, precisão de 0,00001 cm.
  const digest=crypto.createHash('sha256').update(JSON.stringify([
    r.points.map(t=>t.p.map(n=>+n.toFixed(5))),r.faces.map(t=>[t.i,t.inds,t.reg,t.color])
  ])).digest('hex');
  assert.equal(digest,'c8df5911bd4885a2ab4357a37de5fbfd329ba5b4a1407563d5ed4d0809cc9017');
  const e=F.edit(s,[{op:'pintar',face:8199,cor:'#887766'},{op:'puxar',vertice:4600,delta:[0,.05,0]}],shape);
  assert.equal(F.baked(e,shape).faces.find(q=>q.i===8199).color,'#887766');
  assert.throws(()=>F.spec({...s,retrato:42}));
  assert.throws(()=>F.spec({...F.modelo('perfil'),retrato:2}));
});

test('a piscada move as pálpebras, não o corpo, e não altera o projeto de repouso',()=>{
  const {p,data,project}=adult(),before=JSON.stringify(project),mats=M.world(project.parts);
  const idle=F.transform(p,M,data,mats),closed=F.transform(p,M,data,mats,{piscar:1});
  let changed=0;
  for(const [i,v] of data.points.entries())if(idle[i*6+1]!==closed[i*6+1]){
    assert.equal(v.tag,'cabeca');assert(v.piscar);assert(v.p[1]>11.4&&v.p[1]<15);
    changed++;
  }
  assert(changed>650);assert.deepEqual(idle,F.transform(p,M,data,mats,{piscar:0}));
  assert.equal(JSON.stringify(project),before);
  const eyes=data.faces.filter(f=>f.reg==='olho').flatMap(f=>f.inds);
  const opening=t=>Math.max(...eyes.map(i=>t[i*6+1]))-Math.min(...eyes.map(i=>t[i*6+1]));
  assert(opening(closed)<opening(idle)*.31);
});

test('o ciclo exportado alterna o contato das solas, voo e o balanço dos braços',()=>{
  const {p,project,data}=adult(),clip=F.clips(M,p.id).find(c=>c.id==='corrida');
  const feet=['d','e'].map(side=>data.points.flatMap((v,i)=>v.tag==='pe-'+side&&v.p[1]>168?[i]:[]));
  let flight=0,contacts=0;
  for(let f=0;f<clip.frames;f++){
    const mats=M.world(project.parts,clip.tracks,f),pts=F.transform(p,M,data,mats);
    const ground=feet.map(foot=>326-Math.max(...foot.map(i=>pts[i*6+1])));
    assert(ground.every(v=>v>-.1),'interpenetração: '+[f,ground]);
    if(f%14<=9){assert(Math.abs(ground[Math.floor(f/14)])<1);contacts++;}
    else{assert(Math.min(...ground)>2.5);flight++;}
    if(f%14===0){
      const fore=f===0?'d':'e',back=f===0?'e':'d';
      assert(mats.get('viajante-pe-'+fore).z>mats.get('viajante-pe-'+back).z);
      assert(mats.get('viajante-mao-'+fore).z<mats.get('viajante-mao-'+back).z);
    }
  }
  assert.equal(contacts,20);assert.equal(flight,8);
});

test('novo retrato: normais unitárias e material editável inclusive nos extremos dos controles',()=>{
  const model=F.modelo('pessoa');assert.equal(model.retrato,2);
  for(const values of [[.83,.83,.73,.83,.93],[1,1,1,1,1],[1.20,1.20,1.34,1.20,1.08]]){
    const s=F.spec({...model,parametros:Object.fromEntries(['ombros','cabeca','tecido','calca','altura'].map((k,i)=>[k,values[i]]))});
    const r=F.baked(s,shape);
    assert(r.vertices<=15000&&r.triangulos<=30000);
    assert(r.points.every(v=>v.p.every(Number.isFinite)));
    assert(r.normals.every(v=>Math.abs(Math.hypot(...v)-1)<1e-6));
    for(const name of ['barba','mecha','fios','iris','narina','metal-ilhos','bolso','sola'])assert(r.groups.some(g=>g.reg===name));
    assert(r.indices.every(i=>i>=0&&i<r.vertices));
  }
});

test('a cabine e a zona de embarque estão acima da altura do Viajante na plataforma',()=>{
  const {data}=adult(),ys=data.points.map(v=>v.p[1]),height=Math.max(...ys)-Math.min(...ys),set=station.art();
  const opening=set.doors.filter(p=>p.h>120);
  assert.equal(opening.length,2);assert(opening.every(a=>a.h>height));
  assert(set.platform.some(q=>q.detalhe===7&&q.objectMesh&&q.h>140&&q.w>320));
  for(const p of Object.values(set).flat())if(p.objectMesh){
    const q=p.objectMesh;assert(q.vertices.every(Number.isFinite));
    assert(q.triangles.every(i=>i>=0&&i<q.vertices.length/3));
  }
});
