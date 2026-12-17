'use strict';
// Resolução real dos links de entrada e das miniaturas a partir do ZIP extraído.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL,fileURLToPath}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
  const dir=path.resolve(process.argv[2]||'.'),start=pathToFileURL(path.join(dir,'COMECE-AQUI.html')).href;
  const page=await browser.newPage({viewport:{width:1330,height:960}}),errors=[],network=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  await page.goto(start);
  const files=await page.evaluate(()=>[...document.links].map(a=>a.href));
  assert.equal(files.length,8);
  for(const href of files){
    const file=fileURLToPath(href);
    assert(file.startsWith(dir+path.sep));assert(fs.statSync(file).size>500);
  }
  assert(await page.evaluate(()=>[...document.images].every(x=>x.complete&&x.naturalWidth>450)&&document.images.length===3));
  if(process.env.RESULTADOS){fs.mkdirSync(process.env.RESULTADOS,{recursive:true});await page.screenshot({path:path.join(process.env.RESULTADOS,'inicio.png'),fullPage:true});}
  for(let i=0;i<3;i++){
    await page.goto(start);await page.locator('a.action').nth(i).click();
    if(i===0){await page.waitForFunction(()=>!!window.TravessiaAtiva);await page.click('#inicio');await page.click('#camera-viajante');await page.click('#retrato-viajante');await page.locator('body[data-retrato=true]').waitFor();}
    if(i===1){await page.waitForFunction(()=>!!window.SubterraneoAtivo);await page.click('#inicio');await page.locator('body[data-fase=descida]').waitFor();}
    if(i===2){await page.click('#oficina-abrir');await page.click('[data-of-view=retrato]');assert.equal((await page.evaluate(()=>Oficina3D.estado())).amostra.retrato,2);}
  }
  await page.setViewportSize({width:390,height:820});await page.goto(start);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
  console.log('Entrada offline verificada no Chromium',browser.version(),'· 8 links, 3 miniaturas, 3 aberturas reais e página inicial a 390 px.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
