'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{plan}=require('./espelho.cjs');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.env.RESULTADOS||'saidas-de-teste');
const editor=path.join(root,process.env.EDITOR||'Estudio-Direcao-IA-v1.4.html');
fs.mkdirSync(out,{recursive:true});
function wav(){
 const n=3200,b=Buffer.alloc(44+2*n);b.write('RIFF',0);b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);
 b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(16000,24);b.writeUInt32LE(32000,28);
 b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(2*n,40);
 for(let i=0;i<n;i++)b.writeInt16LE(Math.round(1500*Math.sin(i*2*Math.PI*880/16000)),44+i*2);return b;
}
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const p=await browser.newPage({viewport:{width:1410,height:895},acceptDownloads:true}),err=[],requests=[];
 const report={browser:browser.version(),metodo:'Medição numérica com Web Audio; não substitui ouvir em fones ou caixas.',erros:err,rede:requests};
 p.on('pageerror',e=>{console.log(e.message,e.stack?.slice(0,260));err.push(e.message);});p.setDefaultTimeout(14000);
 p.on('request',q=>{if(/^https?:/.test(q.url()))requests.push(q.url());});
 await p.addInitScript(()=>{window.__snd=[];document.addEventListener('estudio-som',e=>window.__snd.push(e.detail));});
 const snapshot=name=>p.screenshot({path:path.join(out,name+'.png')});
 const copy=(name,sel)=>Promise.all([p.waitForEvent('download'),p.click(sel)]).then(([d])=>d.saveAs(path.join(out,name)));
 const events=()=>p.evaluate(()=>window.__snd);
 const until=type=>p.waitForFunction(t=>window.__snd.some(e=>e.tipo===t),type);
 try{
    await p.goto(pathToFileURL(editor).href);
    const r=await p.evaluate(input=>Direcao.prever(input),plan());assert(r.ok,r.mensagem);
    await p.click('#dir-apply');const before=await p.evaluate(()=>Direcao.contexto());
    assert.equal(before.pecas.length,34);
    await p.click('#dir-abrir');await snapshot('10-espelho');
    await copy('Espelho-Vivo-filme.html','#dir-savefilm');
    await p.click('[data-som=ativar]');await until('vento');await p.click('[data-som=mesa]');
    await p.locator('[data-canal=geral]').evaluate(el=>{el.value=48;el.dispatchEvent(new Event('input'));});
    await snapshot('11-mesa');
    await p.locator('[data-som=arquivo]').setInputFiles({name:'toque.wav',mimeType:'audio/wav',buffer:wav()});
    await p.locator('[data-som=mensagem]').filter({hasText:'Substituído'}).waitFor();
    await p.click('[data-som=ouvir]');await p.waitForFunction(()=>window.__snd.some(e=>e.tipo==='passo'&&e.origem==='arquivo'));
    await p.click('[data-som=restaurar]');await p.click('[data-som=ouvir]');await p.waitForFunction(()=>window.__snd.some(e=>e.tipo==='passo'&&e.origem==='sintese'));
    await p.click('[data-som=fechar]');await p.click('[data-som=ativar]');report.editor=await events();
    await p.click('#dir-close');assert.deepEqual(await p.evaluate(()=>Direcao.contexto()),before);
    await p.click('#menu-projeto summary');await copy('Espelho-Vivo.movimento.json','#salvar');
    await p.goto(pathToFileURL(path.join(out,'Espelho-Vivo-filme.html')).href);
    assert.deepEqual(await events(),[]);
    await p.evaluate(()=>{const bar=document.querySelector('[data-film=bar]');bar.value=0;bar.dispatchEvent(new Event('input'));});
    await p.click('[data-som=ativar]');await until('trem');await until('pena');await until('fogo');
    report.filme=await events();
    const train=report.filme.find(e=>e.tipo==='trem'),pen=report.filme.find(e=>e.tipo==='pena');
    assert(Math.abs(pen.em-train.em-train.duracao-.45)<.09);
    report.medicao=await p.evaluate(async()=>{
      const rate=44100,ctx=new OfflineAudioContext(2,rate*4,rate),m=PalcoSom.mixer(ctx);
      const rows=[{id:'t',t:0,segundos:1.5,sons:[{tipo:'trem',em:0,duracao:1.3}]},{id:'p',t:1.5,segundos:2.5,sons:[{tipo:'pena',em:.25,pan:.32,duracao:1.58}]}];
      PalcoSom.schedule(m,PalcoSom.score(rows),0,0,4);
      const buf=await ctx.startRendering(),x=buf.getChannelData(0),y=buf.getChannelData(1);
      function energy(a,b,data=x){
        let n=0,s=0;for(let i=Math.floor(a*rate);i<Math.ceil(b*rate);i++){s+=data[i]*data[i];n++;}
        return +Math.sqrt(s/n).toFixed(8);
      }
      let peak=0;for(let i=0;i<x.length;i++)peak=Math.max(peak,Math.abs(x[i]),Math.abs(y[i]));
      return {amostragem:rate,tremRMS:energy(.25,1),silencioRMS:energy(1.38,1.72),penaRMS:energy(1.83,3),penaDireitaRMS:energy(1.83,3,y),pico:+peak.toFixed(7)};
    });
    const a=report.medicao;assert(a.tremRMS>.001&&a.silencioRMS<.00001&&a.penaRMS>.001&&a.penaDireitaRMS>a.penaRMS&&a.pico<1,JSON.stringify(a));
    console.log('Transição sonora',a);
    const g=await browser.newPage({viewport:{width:1240,height:760},acceptDownloads:true});g.setDefaultTimeout(8000);
    g.on('pageerror',e=>err.push(e.message));
    await g.goto(pathToFileURL(editor).href);await g.click('#dir-abrir');await g.click('#dir-apply');
    const [d]=await Promise.all([g.waitForEvent('download'),g.click('#baixar-fase')]);await d.saveAs(path.join(out,'jogo-sonoro.html'));
    await g.close();await p.goto(pathToFileURL(path.join(out,'jogo-sonoro.html')).href);
    assert.deepEqual(await events(),[]);await p.click('[data-som=ativar]');await until('folhas');
    await p.click('#abrir-lab');await p.click('[data-chao=esq]');await until('batida');
    await p.locator('#lab-data[data-voltas="1"]').waitFor({state:'attached'});await p.click('#fechar-lab');await p.click('#reiniciar');
    await p.keyboard.down('KeyD');await until('porta');await p.keyboard.up('KeyD');
    report.jogo=await events();const types=new Set(report.jogo.map(q=>q.tipo));for(const k of ['vento','folhas','trilha','salto','pouso','batida','moeda','passo','porta'])assert(types.has(k),k);
    assert(report.jogo.some(q=>q.tipo==='pouso'&&q.material==='madeira'));assert(report.jogo.some(q=>q.tipo==='passo'&&q.material==='pedra'));
    assert.deepEqual(err,[]);assert.deepEqual(requests,[]);
    fs.writeFileSync(path.join(out,'som.json'),JSON.stringify(report,null,2));
    console.log('OK',report.editor.length,report.filme.length,report.jogo.length,Array.from(types));
 }catch(e){await snapshot('erro-som');console.error('deixas',JSON.stringify(await events()).slice(-900));throw e;}finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
