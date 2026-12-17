'use strict';
// Um observador apenas na cópia temporária de teste: sem alterar o app entregue.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),dir=path.resolve(process.env.RESULTADOS||'saidas-de-teste');
const file=path.join(root,process.env.EDITOR||'Estudio-Direcao-IA-v1.4.html');

async function run(){
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ensaio-nimbo-'));
 const app=path.join(tmp,'teste.html');fs.mkdirSync(dir,{recursive:true});
 const source=fs.readFileSync(file,'utf8').replace('    gl.clearColor(transparent?0:',[
   '    if(arena&&!transparent&&parts.some(q=>q.id==="nimbo")){',
   '      const family=parts.filter(q=>q.id.startsWith("nimbo"));',
   '      window.__sample=()=>({camera:snapshot(),coords:family.map(q=>[q.id,matrices.get(q.id)]),',
   '        pixels:captureFrame(family,matrices,420,false,{...snapshot(),center:[matrices.get("nimbo").x,241,matrices.get("nimbo").z],zoom:1.6,framing:.004}).toDataURL()});',
   '    }',
   '    gl.clearColor(transparent?0:'].join('\n'));
 fs.writeFileSync(app,source);
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const p=await b.newPage({viewport:{width:1370,height:900},acceptDownloads:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(8000);
 const click=s=>p.click(s),snap=(name)=>p.screenshot({path:path.join(dir,name+'.png')});
 const get=async(frame,name)=>{
  const data=await frame.evaluate(()=>window.__sample());
  const img=Buffer.from(data.pixels.split(',')[1],'base64');
  fs.writeFileSync(path.join(dir,name+'.png'),img);
  return {camera:data.camera,coords:data.coords,hash:crypto.createHash('sha256').update(img).digest('hex')};
 };
 try{
    await p.goto(pathToFileURL(app).href);await click('#dir-abrir');await click('#dir-apply');
    await p.waitForFunction(()=>typeof window.__sample==='function');
    const original=await get(p,'cena-ator');
    const [dl]=await Promise.all([p.waitForEvent('download'),click('#baixar-fase')]);
    const exported=path.join(tmp,'exportado.html');await dl.saveAs(exported);
    await click('#jogar-fase');const f=p.frames().find(x=>x.parentFrame());
    await f.waitForFunction(()=>!!window.__sample);await f.click('#vista-jogo');
    await p.waitForTimeout(250);
    const iframe=await get(f,'jogo-ator');
    assert.deepEqual(iframe.coords,original.coords);assert.deepEqual(iframe.camera,original.camera);assert.equal(iframe.hash,original.hash);
    const g=await b.newPage({viewport:{width:1030,height:660}});
    await g.goto(pathToFileURL(exported).href);await g.click('#vista-jogo');await g.waitForTimeout(300);
    const standalone=await get(g,'html-ator');assert.deepEqual(standalone.coords,original.coords);assert.equal(standalone.hash,original.hash);
    await g.close();
    console.log('Mesmas matrizes nas 31 peças e mesmo PNG de 420 px em Cena / jogar / exportado:',original.hash);
    await click('#sair-do-jogo');await click('[data-mode="treinar"]');
    await p.fill('#nome-treino','Teste de encaixes');await p.selectOption('#parada','limite');await p.fill('#geracoes','3');
    await click('#treinar');
    await p.waitForFunction(()=>!document.getElementById('treinar').disabled&&document.getElementById('geracao').textContent.includes('3'),null,{timeout:35000});
    await p.locator('#treino-quadro').evaluate(el=>{el.value=Math.round(el.max*.6);el.dispatchEvent(new Event('input'));});
    await p.waitForTimeout(300);await snap('treino-corrigido');
    const result=await get(p,'treino-ator');
    const project=await p.evaluate(()=>Direcao.projeto());
    const map=new Map(result.coords),M=require('../api/motor.cjs').Movimento;
    let biggest=0;
    for(const q of project.parts){
      if(!q.parent)continue;
      const basis=map.get(q.parent),m=map.get(q.id);
      const local=M.localVector(basis.basis,[m.x-basis.x,m.y-basis.y,m.z-basis.z]);
      const d=Math.hypot(local[0]-q.x,local[1]-q.y,local[2]-q.z);biggest=Math.max(biggest,d);assert(d<1e-6);
      if(q.papelRig==='fixo'){
        const base=M.world([{...q,parent:null}]).get(q.id);
        for(let k=0;k<3;k++){
          const v=M.localVector(basis.basis,m.basis[k]);assert(v.every((n,i)=>Math.abs(n-base.basis[k][i])<1e-6));
        }
      }
    }
    console.log('Maior desvio nos pivôs do treino:',biggest);
    const info=await p.locator('#treino-info').innerText();
    console.log('Treino:',info);
    assert.deepEqual(errors,[]);
    fs.writeFileSync(path.join(dir,'comparacao.json'),JSON.stringify({modelo:'Nimbo',pecas:31,pixels:[420,420],hashes:[original.hash,iframe.hash,standalone.hash],maiorErroPivos:biggest,treino:info},null,2));
 }catch(e){await snap('erro-treino');throw e;}
 finally{await b.close();fs.rmSync(tmp,{recursive:true,force:true});}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
