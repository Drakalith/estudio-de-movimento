'use strict';
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const output=process.env.RESULTADOS||'teste-oficina';
 const editor=pathToFileURL(path.resolve(process.env.EDITOR||'Estudio-Direcao-IA-v1.7.html')).href;
 fs.mkdirSync(output,{recursive:true});
 const errors=[],network=[];
 const watch=p=>{p.on('pageerror',e=>{errors.push(e.message);console.warn(e.stack);});p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});};
 const opts={viewport:{width:1400,height:900},acceptDownloads:true},p=await b.newPage(opts);
 p.setDefaultTimeout(15000);watch(p);
 const snap=s=>p.screenshot({path:path.join(output,s+'.png')});
 const click=s=>p.locator(s).click();
 try{
  await p.goto(editor);
  const revision=()=>p.evaluate(()=>Direcao.contexto().base);
  const stock=await revision();
  await click('#oficina-abrir');await p.locator('#oficina-detalhes').filter({hasText:'triângulos'}).waitFor();
  const state=()=>p.evaluate(()=>Oficina3D.estado());
  const initial=await state();assert(initial.malha.triangulos>8500);
  for(const a of ['frente','costas','retrato','corrida']){
    await click('[data-of-view='+a+']');await p.waitForTimeout(a==='corrida'?450:120);await snap('modelo-'+a);
  }
  // Abre o exemplo da edição anterior sem reatribuir faces, vértices ou cores.
  const old=await b.newPage(opts);watch(old);await old.goto(editor);
  await old.locator('#arquivo').setInputFiles(path.resolve('exemplos/viajante-adulto.movimento.json'));
  await old.waitForFunction(()=>Direcao.contexto().jogador==='viajante-adulto');
  await old.click('#oficina-abrir');
  const legacy=await old.evaluate(()=>Oficina3D.estado());
  assert.equal(legacy.amostra.retrato,undefined);assert.equal(legacy.malha.triangulos,9392);await old.close();
  await p.locator('#oficina-regiao').selectOption('tecido');
  await p.locator('#oficina-cor').fill('#4e795a');await click('#oficina-pintar');
  assert.equal((await state()).amostra.cores.tecido,'#4e795a');
  await p.evaluate(()=>Oficina3D.prever([{op:'pessoa',campo:'tecido',valor:1.22},{op:'pintar',face:200,cor:'#80664a'},{op:'puxar',vertice:120,delta:[.1,.1,.1]}]));
  const changed=await state();assert.equal(changed.amostra.pincel[0].face,200);assert.equal(changed.amostra.ajustes[0].v,120);
  assert.equal(await revision(),stock);
  await click('[data-of-view=frente]');await p.waitForTimeout(140);await snap('modelo-pintura');
  const [f]=await Promise.all([p.waitForEvent('download'),click('#oficina-save')]);
  const name=path.join(output,'oficina-reabrir.movimento.json');await f.saveAs(name);
  const file=JSON.parse(fs.readFileSync(name));assert.deepEqual(file.parts[0].malhaNativa,changed.amostra);
  await click('#oficina-apply');await p.locator('#oficina').waitFor({state:'hidden'});assert.notEqual(await revision(),stock);
  await click('#oficina-abrir');assert.deepEqual((await state()).amostra,changed.amostra);
  await p.locator('#oficina-cor').fill('#3a715a');await p.locator('#oficina-regiao').selectOption('tecido');await p.locator('#oficina-cor').fill('#3a715a');
  await click('#oficina-pintar');await click('#oficina-apply');
  const current=await p.evaluate(()=>Direcao.contexto());assert.equal(current.pecas.filter(x=>!x.pai).length,1);assert.equal(current.jogador,'viajante-adulto');
  const p2=await b.newPage(opts);watch(p2);await p2.goto(editor);
  await p2.locator('#arquivo').setInputFiles(name);await p2.waitForFunction(()=>Direcao.contexto().jogador==='viajante-adulto');
  await p2.click('#oficina-abrir');assert.deepEqual((await p2.evaluate(()=>Oficina3D.estado())).amostra,changed.amostra);
  await p2.click('#oficina-fechar');
  await p2.locator('[data-mode=cena]').click();await p2.click('#jogar-fase');const fase=p2.frameLocator('#jogo-interno');
  await fase.locator('#vista-jogo').waitFor();await p2.screenshot({path:path.join(output,'modelo-jogando.png')});
  await p2.click('#sair-do-jogo');await p2.close();
  await click('#oficina-abrir');await p.locator('#oficina-tipo').selectOption('perfil');
  await p.waitForTimeout(170);await snap('efeito-frente');await click('[data-of-view=lado]');await p.waitForTimeout(250);await snap('efeito-lado');
  await p.evaluate(()=>Oficina3D.prever([{op:'efeito',brilho:.85,raio:24,particulas:48}]));
  const profile=await state();assert.equal(profile.amostra.fx.particulas,48);
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
  const report={browser:b.version(),legado:legacy.malha,personagem:initial.malha,espirito:profile.malha,corAplicada:'3a715a',reabriu:true,idEstavel:true,aplicouEmJogo:true,erros:errors,rede:network};
  fs.writeFileSync(path.join(output,'oficina.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
 }catch(e){await snap('oficina-falhou').catch(()=>{});throw e;}
 finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
