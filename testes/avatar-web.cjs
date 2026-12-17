'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.env.RESULTADOS||'saidas-de-teste');
const editor=path.join(root,process.env.EDITOR||'Estudio-Direcao-IA-v1.4.html');
fs.mkdirSync(out,{recursive:true});
async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const errors=[],network=[],report={browser:browser.version(),exemplos:[],errors,network};let page;
 try{
   for(const kind of ['av','bancada']){
     const p=page=await browser.newPage({viewport:{width:1410,height:895},acceptDownloads:true});p.setDefaultTimeout(11500);
     p.on('pageerror',e=>{console.log(e.message,e.stack?.slice(0,240));errors.push(e.message);});p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
     const snap=(key)=>p.screenshot({path:path.join(out,'avatar-'+kind+'-'+key+'.png')});
     const click=s=>p.click(s);
     const save=async(name,button)=>{const [d]=await Promise.all([p.waitForEvent('download'),click(button)]);await d.saveAs(path.join(out,name));};
     await p.goto(pathToFileURL(editor).href);
     const initial=await p.evaluate(()=>Direcao.contexto().base);
     await click('#dir-abrir');await click('#dir-bruma summary');
     if(kind==='av'){
       await p.fill('#dir-av','1,1,1,2,0');await click('#dir-preview-av');
     }else{
       const src={schema:'brumaforte.personagem',version:1,kind:'human',name:'Noa',model:{height:104,legs:111,head:90,trunk:96,outfit:'conjunto-capa',hair:'curto',hairColor:'#ac5130',eyeColor:'#20172d',skin:'#e2a978',obsoleto:'não exportar'}};
       await p.setInputFiles('#dir-bruma-json',{name:'personagem.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(src))});
     }
     await p.locator('#dir-projeto').filter({hasText:'travessia'}).waitFor();
     assert.equal(await p.evaluate(()=>Direcao.contexto().base),initial);
     await p.locator('#dir-shots button:nth-child(2)').click();
     assert.equal(await p.locator('#dir-modelo').inputValue(),'viajante');
     await snap('previa');
     await save('Viajante-'+kind+'-filme.html','#dir-savefilm');
     await click('#dir-apply');
     const built=await p.evaluate(()=>Direcao.contexto());
     assert.equal(built.rigs[0].modelo,'viajante');assert.equal(built.jogador,'viajante');assert.equal(built.planos.length,3);
     await save('Viajante-'+kind+'-jogo.html','#baixar-fase');
     await click('#menu-projeto summary');await save('Viajante-'+kind+'.movimento.json','#salvar');
     const f=path.join(out,'Viajante-'+kind+'.movimento.json');
     assert(!fs.readFileSync(f,'utf8').includes('não exportar'));
     await click('#jogar-fase');
     const w=p.frameLocator('#jogo-interno');
     await w.locator('#abrir-lab').click();await w.locator('[data-chao=limpo]').click();
     await w.locator('#lab-data[data-fase="ar"]').waitFor({state:'attached'});
     await w.locator('#lab-data[data-fase="apoio"]').waitFor({state:'attached'});
     await snap('jogo');assert.equal(await w.locator('#lab-data').getAttribute('data-quedas'),'0');
     await w.locator('[data-chao=esq]').click();
     await w.locator('#lab-data[data-quedas="1"]').waitFor({state:'attached'});
     await w.locator('#lab-data[data-voltas="1"]').waitFor({state:'attached'});
     await click('#sair-do-jogo');assert.equal(await p.evaluate(()=>Direcao.contexto().base),built.base);
     const another=await browser.newPage({viewport:{width:1410,height:895}});
     await another.goto(pathToFileURL(editor).href);
     await another.setInputFiles('#arquivo',f);
     await another.waitForFunction(()=>Direcao.contexto().jogador==='viajante',null,{timeout:7000});
     assert.deepEqual(await another.evaluate(()=>Direcao.contexto()),built);
     await another.close();
     report.exemplos.push({tipo:kind,pecas:built.pecas.length,clipes:built.clipes.length,tomadas:built.planos.length,reabriuSemAlteracoes:true,pousoPlano:true,retornoAposQueda:true});
     await p.close();console.log(kind,JSON.stringify(report.exemplos.at(-1)));
   }
   assert.deepEqual(errors,[]);assert.deepEqual(network,[]);fs.writeFileSync(path.join(out,'avatar.json'),JSON.stringify(report,null,2));
 }catch(e){if(page&&!page.isClosed()){console.log((await page.locator('body').innerText()).slice(-370));await page.screenshot({path:path.join(out,'erro-avatar.png')});}throw e;}finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
