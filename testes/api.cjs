'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const os=require('node:os'),fs=require('node:fs'),path=require('node:path');
const {spawn,execFileSync}=require('node:child_process');
const {createInterface}=require('node:readline');
const {M,D,workspace,simulate,game,create}=require('../api/oficina.cjs');
const {binary}=require('../api/glb.cjs');
const cli=path.join(__dirname,'../api/estudio.cjs');
function blank(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'estudio-local-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const file=path.join(dir,'copia.json');create(file,M.newProject());return {dir,file,w:workspace(file,true)};
}
const nimbo=()=>D.compile(M.newProject(),D.demo(M.newProject())).projeto;
test('Os recibos existem antes da gravação e invalidam mutações e concorrência',t=>{
  const {w,file}=blank(t),plan=D.demo(w.project()),initial=fs.readFileSync(file,'utf8');
  const ticket=w.preview(plan).ticket;assert.equal(fs.readFileSync(file,'utf8'),initial);
  const edited=structuredClone(plan);edited.acoes[0].id='outro';
  assert.throws(()=>w.apply(edited,ticket));assert.throws(()=>w.apply(plan,'abc'));
  assert.throws(()=>workspace(file).apply(plan,ticket),/Somente leitura/);
  const result=w.apply(plan,ticket);assert.equal(w.project().parts.length,31);assert.throws(()=>w.apply(plan,ticket));
  assert.throws(()=>w.undo('velho'));assert.equal(w.undo(result.base).base,plan.base);
  assert.equal(w.project().parts.length,1);assert.equal(w.undo(plan.base).base,result.base);
  fs.appendFileSync(file,' ');assert.throws(()=>w.undo(result.base),/modificado fora/);
});
test('Não sobrescreve saída, histórico alheio ou projeto ocupado',t=>{
  const {w,file}=blank(t),plan=D.demo(w.project()),ticket=w.preview(plan).ticket;
  assert.throws(()=>create(file,nimbo()),/EEXIST/);
  fs.writeFileSync(file+'.em-uso','ocupar');assert.throws(()=>w.apply(plan,ticket),/EEXIST/);
  fs.unlinkSync(file+'.em-uso');
  fs.writeFileSync(file+'.anterior','{}');assert.throws(()=>w.apply(plan,ticket),/outro arquivo/);
  assert.equal(w.project().parts.length,1);
});
test('CLI: cria, prevê, aplica, exporta jogo e GLB, volta à revisão anterior',t=>{
  const {dir,file}=blank(t);
  const call=(...args)=>JSON.parse(execFileSync(process.execPath,[cli,...args],{encoding:'utf8'}));
  const before=call('contexto',file);
  const plan=call('receita',file,'Guardião vermelho andando, câmera lateral. Quero uma fase jogável.');
  const planFile=path.join(dir,'plano.json');fs.writeFileSync(planFile,JSON.stringify(plan));
  const {ticket}=call('prever',file,planFile),edited=call('aplicar',file,planFile,ticket);
  assert.equal(edited.pecas,31);
  assert(call('jogo',file,path.join(dir,'jogo.html')).bytes>10000);
  assert(call('glb',file,path.join(dir,'modelo.glb')).bytes>10000);
  assert.equal(call('desfazer',file,edited.base).base,before.base);
});
async function connect(t,file,write){
 const child=spawn(process.execPath,[cli,'mcp',file,...(write?['--gravar']:[])],{stdio:['pipe','pipe','inherit']});
 t.after(()=>{child.stdin.end();child.kill();});
 const lines=createInterface({input:child.stdout,crlfDelay:Infinity})[Symbol.asyncIterator]();
 let id=0;
 async function call(method,params){
   child.stdin.write(JSON.stringify({jsonrpc:'2.0',method,params,id:++id})+'\n');
   const line=await lines.next();assert(!line.done);const result=JSON.parse(line.value);assert.equal(result.id,id);
   return result.result;
 }
 const protocol=await call('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'test',version:'1'}});
 assert.equal(protocol.protocolVersion,'2025-06-18');
 child.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
 const tools=(await call('tools/list',{})).tools;
 const run=async(name,args={})=>JSON.parse((await call('tools/call',{name,arguments:args})).content[0].text);
 return {run,tools};
}
test('MCP real em stdio: cliente de leitura não grava nem aceita outro arquivo',{timeout:12000},async t=>{
 const {file,w}=blank(t),{tools,run}=await connect(t,file,false);
 assert.equal(tools.length,5);
 const res=await run('estudio_receita',{pedido:'Farol dourado girando de frente.'});
 assert(res.ok&&res.ticket);
 assert.equal((await run('estudio_aplicar',{ticket:res.ticket})).ok,false);
 assert.equal((await run('estudio_contexto',{file:'../../arquivo'})).ok,false);
 assert.equal(w.project().parts.length,1);
});
test('MCP com permissão: prévia, recibo único, desfazer e revisão',{timeout:12000},async t=>{
 const {file,w}=blank(t),{tools,run}=await connect(t,file,true);
 assert.equal(tools.length,7);
 const ctx=await run('estudio_contexto'),before=ctx.base;
 const preview=await run('estudio_receita',{pedido:'Guardião azul acenando, câmera de frente, uma fase.'});
 assert(preview.ok);assert.equal(w.project().parts.length,1);
 assert.equal((await run('estudio_aplicar',{ticket:'0'.repeat(32)})).ok,false);
 const r=await run('estudio_aplicar',{ticket:preview.ticket});assert.equal(r.pecas,31);
 assert.equal((await run('estudio_aplicar',{ticket:preview.ticket})).ok,false);
 const sub=await run('estudio_prever',{plano:JSON.stringify({base:r.base,acoes:[{op:'editar',alvo:'nimbo',cor:'#99ab03'}]})});
 assert(sub.ok);assert.deepEqual(sub.diferenca.aparencia,['nimbo']);
 const undo=await run('estudio_desfazer',{base:r.base});assert.equal(undo.base,before);
 assert.equal((await run('estudio_aplicar',{ticket:sub.ticket})).ok,false);
});
test('Arena nativa determinística: o mesmo treino gera o mesmo controlador e clipe',()=>{
 const p=nimbo(),before=JSON.stringify(p);
 const a=simulate(p,{geracoes:1,semente:12345}),b=simulate(p,{geracoes:1,semente:12345});
 assert.equal(JSON.stringify(p),before);assert.deepEqual(a.result,b.result);assert.deepEqual(a.saveCopy(),b.saveCopy());
 assert.equal(a.result.pesos,361);assert.equal(a.result.quadros,48);assert.equal(a.saveCopy().clips.at(-1).origin,'treino');
 assert.throws(()=>simulate(p,{geracoes:2000}));
});
test('GLB rígido: IDs, paleta, malhas e clipes reais do projeto',()=>{
 const p=nimbo(),glb=binary(p);assert.equal(glb.toString('ascii',0,4),'glTF');assert.equal(glb.readUInt32LE(8),glb.length);
 const gltf=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
 assert.equal(gltf.meshes.length,31);assert.equal(gltf.animations.length,4);
 assert.deepEqual(gltf.nodes.slice(1).map(q=>q.extras.id),p.parts.map(q=>q.id));
 assert.equal(gltf.animations[0].extras.id,'nimbo-acenar');
 const data=glb.subarray(28+glb.readUInt32LE(12));
 function accessor(i){const a=gltf.accessors[i],b=gltf.bufferViews[a.bufferView];return Array.from({length:b.byteLength/4},(_,j)=>data.readFloatLE(b.byteOffset+j*4));}
 for(const c of gltf.animations){
   const clip=p.clips.find(k=>k.id===c.extras.id);
   for(const ch of c.channels){
      const sampler=c.samplers[ch.sampler],out=accessor(sampler.output),times=accessor(sampler.input);
      assert.equal(times.length,clip.frames+1);
      const q=p.parts[ch.target.node-1];
      if(ch.target.path==='translation'){
        for(let f=0;f<clip.frames;f++){
          const k=M.jointPose(q,M.sample(clip.tracks[q.id],f));
          const expected=[(q.x+k.x)/100,-(q.y+k.y)/100,(q.z+k.z)/100];
          for(let axis=0;axis<3;axis++)assert(Math.abs(out[3*f+axis]-expected[axis])<1e-5);
        }
      }else{
        for(let f=0;f<clip.frames;f++){
          const [x,y,z,w]=out.slice(4*f,4*f+4);
          assert(Math.abs(Math.hypot(x,y,z,w)-1)<1e-5);
          const converted=[[1-2*(y*y+z*z),-2*(x*y+w*z),2*(x*z-w*y)],[-2*(x*y-w*z),1-2*(x*x+z*z),-2*(y*z+w*x)],[2*(x*z+w*y),-2*(y*z-w*x),1-2*(x*x+y*y)]];
          const qLocal={...q,parent:null},actual=M.world([qLocal],clip.tracks,f).get(q.id).basis;
          assert(actual.flat().every((a,i)=>Math.abs(a-converted.flat()[i])<1e-5));
        }
      }
   }
 }
 assert.deepEqual(glb,binary(p));assert(game(p).includes('nimbo'));
});
