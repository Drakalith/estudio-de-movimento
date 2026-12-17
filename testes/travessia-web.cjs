'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.env.RESULTADOS||'saidas-de-teste');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 const p=await b.newPage({viewport:{width:1300,height:760},acceptDownloads:true}),errors=[],network=[];
 p.on('pageerror',e=>{console.error(e.stack);errors.push(e.message);});
 p.on('request',e=>{if(/^https?:/.test(e.url()))network.push(e.url());});
 p.setDefaultTimeout(22000);
 const state=()=>p.evaluate(()=>TravessiaAtiva.estado()),snap=name=>p.screenshot({path:path.join(out,name+'.png')});
 const until=async(fn,args,timeout=16000)=>p.waitForFunction(fn,args,{timeout,polling:30});
 async function walk(keys,range){
   for(const k of keys)await p.keyboard.down(k);
   try{await until(box=>{const {xy:[x,z]}=TravessiaAtiva.estado();return [x,z].every((v,i)=>v>=box[i*2]&&v<=box[i*2+1]);},range);}
   finally{for(const k of keys)await p.keyboard.up(k);}
 }
 try{
   await p.goto(pathToFileURL(path.join(root,process.env.REFLEXO||'Reflexo-Entre-Paginas-v1.7.html')).href);
   await until(()=>!!window.TravessiaAtiva);
   await snap('reflexo-00-tela');
   await p.click('#inicio');await p.locator('[data-som=ativar][aria-pressed=true]').waitFor();
   await until(()=>document.body.dataset.fase==='plataforma');
   await snap('reflexo-01-plataforma');console.log('CAPTURA',await state());
   {
     const copy=(await state()).xy;
     await p.click('#camera-viajante');await p.locator('body[data-previa-viajante=true]').waitFor();
     await p.waitForTimeout(280);await snap('reflexo-01b-viajante');assert.deepEqual((await state()).xy,copy);
     await p.click('#retrato-viajante');await p.locator('body[data-retrato=true]').waitFor();
     await p.waitForTimeout(235);await snap('reflexo-01c-rosto');assert.deepEqual((await state()).xy,copy);
     await walk(['KeyD'],[-59,-51,155,170]);
     assert((await state()).xy[0]<copy[0],'D deve levar à direita da tela');
     await p.locator('body[data-previa-viajante=true][data-retrato=false]').waitFor();
     await p.click('#camera-viajante');await p.locator('body[data-previa-viajante=false][data-retrato=false]').waitFor();
   }
   await p.keyboard.press('KeyE');assert.equal((await state()).fase,'plataforma');
   await walk(['KeyW','KeyA'],[-15,18,190,227]);await walk(['KeyW'],[-15,18,429,493]);
   await p.keyboard.press('KeyE');
   await until(()=>TravessiaAtiva.estado().chegada>.7);
   await snap('reflexo-02-trem');
   await until(()=>TravessiaAtiva.estado().fase==='embarcar');
   await walk(['KeyA'],[17,39,415,490]);
   await p.keyboard.press('KeyE');
   await until(()=>TravessiaAtiva.estado().fase==='vagao');
   await walk(['KeyW','KeyA'],[124,141,473,504]);
   await walk(['KeyW'],[121,143,491,522]);
   await snap('reflexo-03-vagao');
   await p.keyboard.press('KeyE');
   await until(()=>TravessiaAtiva.estado().stage==='subida');
   const controls=await state();await p.keyboard.down('KeyW');await p.waitForTimeout(190);await p.keyboard.up('KeyW');
   assert.deepEqual((await state()).xy,controls.xy);assert(!controls.controle);
   await until(()=>TravessiaAtiva.estado().idade>1.4);
   await snap('reflexo-04-tunel');
   await until(()=>TravessiaAtiva.estado().stage==='escuro');await snap('reflexo-05-silencio');
   await until(()=>TravessiaAtiva.estado().stage==='risco');assert.match(await p.locator('#legenda').innerText(),/Pena risca/);
   await until(()=>TravessiaAtiva.estado().stage==='escrita');await snap('reflexo-06-pena');
   await until(()=>TravessiaAtiva.estado().fase==='forja');
   await snap('reflexo-07-forja');
   assert((await state()).controle);
   await walk(['KeyD'],[-59,-44,-90,-63]);
   await walk(['KeyW'],[-59,-44,11,50]);
   await p.keyboard.press('KeyE');
   const s=await state(),sounds=await p.evaluate(()=>TravessiaAtiva.sons());
   assert(s.fim);assert(s.controle);
   const event=key=>s.events.find(e=>e.tipo===key);
   assert(event('escrita').tempo-event('silencio').tempo>1.16);
   const writing=sounds.find(x=>x.tipo==='pena'),train=sounds.filter(x=>x.tipo==='trem').at(-1);
   assert(writing&&train);assert(writing.em-(train.em+train.duracao)>=.35);
   await snap('reflexo-08-diario');
   const a=await b.newPage({viewport:{width:1300,height:760}});a.on('pageerror',e=>errors.push(e.message));a.on('request',e=>{if(/^https?:/.test(e.url()))network.push(e.url());});
   await a.goto(pathToFileURL(path.join(root,process.env.EDITOR||'Estudio-Direcao-IA-v1.7.html')).href);
   const editorBase=await a.evaluate(()=>Direcao.contexto().base);
   await a.click('#abrir-travessia');
   const f=a.frameLocator('#trav-frame');
   await f.locator('#inicio').click();
   await f.locator('body[data-fase=plataforma]').waitFor();
   await a.click('#trav-close');assert.equal(await a.evaluate(()=>Direcao.contexto().base),editorBase);await a.close();
   assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
   const report={navegador:b.version(),cameras:['primeira pessoa','terceira pessoa','retrato'],retornoAoAndar:true,events:s.events.filter(e=>e.tipo!=='passo'),som:sounds.filter(e=>e.tipo!=='passo'),gap:+(writing.em-train.em-train.duracao).toFixed(4),andouNaForja:s.xy,erro:errors,rede:network};
   fs.writeFileSync(path.join(out,'travessia.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
 }catch(e){console.error('TÚNEL',await state().catch(()=>null));await snap('reflexo-erro');throw e;}
 finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
