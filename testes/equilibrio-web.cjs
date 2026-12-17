'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.env.RESULTADOS||'saidas-de-teste');
const file=path.join(root,process.env.EDITOR||'Estudio-Direcao-IA-v1.4.html');
async function main(){
 fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const page=await b.newPage({viewport:{width:1344,height:810},acceptDownloads:true});
 const problems=[],results={navegador:b.version(),erros:problems};
 page.on('pageerror',x=>{problems.push(x.message);console.log('erro JS',x.message,x.stack?.slice(0,300));});page.setDefaultTimeout(12500);
 const snap=name=>page.screenshot({path:path.join(out,'equilibrio-'+name+'.png')});
 const wait=(f,sel)=>f.locator('#lab-data'+sel).waitFor({state:'attached'});
 const test=async(f,kind,embedded=false)=>{
    const shot=embedded?'editor':'exportado';
    await f.locator('#abrir-lab').click();
    await f.locator('#pausar-retorno').check();
    await f.locator('[data-chao="'+kind+'"]').click();await wait(f,'[data-fase="ar"]');
    await snap(shot+'-ar');
    await wait(f,'[data-fase="queda"]');
    await snap(shot+'-queda');
    await wait(f,'[data-fase="chao"]');
    const data=()=>f.locator('#lab-data').innerText();
    console.log(shot,'no chão:',await data());await snap(shot+'-chao');
    results[shot]={caido:await data()};
    await f.locator('#pausar-retorno').uncheck();
    await wait(f,'[data-voltas="1"]');await snap(shot+'-retorno');
    assert.equal(await f.locator('#lab-data').getAttribute('data-quedas'),'1');
    results[shot].emPe=await data();
    await f.locator('[data-chao="limpo"]').click();await wait(f,'[data-fase="ar"]');
    await wait(f,'[data-fase="apoio"]');assert.equal(await f.locator('#lab-data').getAttribute('data-quedas'),'0');results[shot].plano=await data();
    console.log(shot,'OK',results[shot].emPe);
 };
 try{
   await page.goto(pathToFileURL(file).href);
   await page.click('#dir-abrir');await page.click('#dir-apply');
   const base=await page.evaluate(()=>Direcao.contexto().base);
   const [download]=await Promise.all([page.waitForEvent('download'),page.click('#baixar-fase')]);
   const game=path.join(out,'Nimbo-equilibrio.html');await download.saveAs(game);
   await page.click('#jogar-fase');
   await test(page.frameLocator('#jogo-interno'),'esq',true);
   await page.click('#sair-do-jogo');assert.equal(await page.evaluate(()=>Direcao.contexto().base),base);
   await page.goto(pathToFileURL(game).href);
   await test(page,'dir');
   assert.deepEqual(problems,[]);
   fs.writeFileSync(path.join(out,'equilibrio.json'),JSON.stringify(results,null,2));
 }catch(e){await snap('erro');console.log((await page.locator('body').innerText()).slice(-250));throw e;}finally{await b.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
