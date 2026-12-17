'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const out=process.env.RESULTADOS||'teste-masmorra';fs.mkdirSync(out,{recursive:true});
 const p=await b.newPage({viewport:{width:1180,height:700}}),errors=[],network=[];
 p.on('pageerror',e=>{errors.push(e.message);console.warn(e.stack);});p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
 p.setDefaultTimeout(24000);
 const wait=(fn,args,timeout=26000)=>p.waitForFunction(fn,args,{timeout,polling:60});
 const state=()=>p.evaluate(()=>SubterraneoAtivo.estado()),cap=s=>p.screenshot({path:path.join(out,s+'.png')});
 async function walk(k,axis,a,b){
   await p.keyboard.down(k);
   try{await wait(v=>{const s=SubterraneoAtivo.estado();return s.fase==='cercado'||s.fase==='saida'||s[v[0]]>=v[1]&&s[v[0]]<=v[2];},[axis,a,b]);}
   finally{await p.keyboard.up(k);}
 }
 try{
  await p.goto(pathToFileURL(path.resolve('A-Unica-Tocha.html')).href);
  await wait(()=>!!window.SubterraneoAtivo);
  await p.click('#inicio');await p.locator('[data-som=ativar][aria-pressed=true]').waitFor();
  await p.locator('body[data-fase=impacto]').waitFor();
  assert(!(await state()).controle);await cap('01-impacto');
  await p.locator('body[data-fase=explorar][data-quedas="1"][data-recuperacoes="1"]').waitFor();
  await cap('02-controle-devolvido');
  await walk('KeyD','x',-61,-49);await walk('KeyW','z',0,14);await p.locator('#acao').waitFor();
  await p.keyboard.press('KeyE');await p.locator('body[data-tocha=true]').waitFor();await cap('03-tocha');
  await walk('KeyA','x',1,12);await walk('KeyW','z',233,244);
  const t=await state();assert(t.alerted);await cap('04-vigias');
  await walk('KeyW','z',459,480);await p.locator('body[data-fase=saida]').waitFor();await cap('05-saida'); 
  const irregular=await state();assert(irregular.events.some(e=>e.tipo==='saida'));
  await p.click('#reset');await p.locator('#piso').selectOption('plano');await p.click('#inicio');
  await p.locator('body[data-fase=explorar][data-quedas="0"][data-recuperacoes="0"]').waitFor();
  const plane=await state();assert(!plane.tocha);assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
  fs.writeFileSync(path.join(out,'masmorra.json'),JSON.stringify({browser:b.version(),irregular,plano:plane,errors,network},null,2));
  console.log('Verificado: degrau =',irregular.quedas,irregular.recuperacoes,'plano =',plane.quedas,plane.recuperacoes,'tocha e saída no mesmo percurso.');
 }catch(e){console.error('Cena',await state().catch(()=>null));await cap('erro').catch(()=>{});throw e;}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
