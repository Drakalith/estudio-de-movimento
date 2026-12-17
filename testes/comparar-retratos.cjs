'use strict';
// Comparação reproduzível: os dois HTMLs renderizam o próprio Viajante.
// Usa a mesma posição de câmera e as mesmas fontes de luz nos dois visores.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  const out=path.resolve(process.env.RESULTADOS||'teste-retrato');fs.mkdirSync(out,{recursive:true});
  const failures=[],requests=[],captures=[];
  try{
    for(const ver of ['1.6','1.7']){
      const page=await browser.newPage({viewport:{width:1410,height:960},deviceScaleFactor:1});
      page.on('pageerror',e=>failures.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
      await page.goto(pathToFileURL(path.join(__dirname,'..','Estudio-Direcao-IA-v'+ver+'.html')).href);
      const version=await page.evaluate(()=>{
        const M=Movimento,F=OficinaMalha,study=F.create(M.newProject(),'viajante',F.modelo('pessoa'),M,{clean:true});
        const div=document.createElement('div');div.style.cssText='position:fixed;inset:0 auto auto 0;z-index:999999;width:746px;height:536px;overflow:hidden';
        document.body.append(div);
        const make=()=>{const c=document.createElement('canvas');c.style.cssText='position:absolute;inset:0;width:100%;height:100%';div.append(c);return c;};
        const surface=make(),overlay=make(),view=visor3D(surface,overlay),shots=[];
        for(const kind of ['parado','corrida']){
          const face=kind==='parado';div.style.height=face?'536px':'724px';view.resize();
          const frames=M.world(study.parts,F.poses(M,'viajante',face?0:11,kind),0),p=study.parts[0];
          const x=p.x,y=p.y+(face?-26:45),z=p.z;
          const luz={haze:[.084,.132,.156],glow:[1.34,.84,.55],lampOne:[x-48,y-39,z+68],lampTwo:[x+52,y-21,z-53]};
          view.restore({center:[x,y,z],yaw:face?.50:.74,pitch:face?.045:.13,zoom:face?9.47:3.03,luz});
          view.renderScene(study.parts,frames,[],false);shots.push(surface.toDataURL('image/png'));
        }
        return shots;
      });
      captures.push(version);
      await page.close();
    }
    assert.deepEqual(failures,[]);assert.deepEqual(requests,[]);
    for(let j=0;j<2;j++)assert.notEqual(captures[0][j],captures[1][j]);
    const page=await browser.newPage({viewport:{width:1530,height:1398}});
    await page.setContent('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;padding:13px;background:#0b171c;color:#fcf0da;font-family:system-ui}header{height:59px;display:flex;align-items:center;justify-content:space-between;padding:0 16px}h1{margin:0;font-size:27px;font-weight:650;letter-spacing:-.9px}p{font-size:17px;color:#a1b9b6}main{display:flex;gap:12px}section{width:746px;display:grid;gap:5px}span{background:#293b42;padding:10px 17px;font-size:19px;font-weight:600}section+section span{background:#1c4940;color:#e8f3d2}img{display:block;width:746px;height:auto}</style><header><h1>Estúdio de Movimento · Viajante adulto</h1><p>Mesma câmera e luz · retrato e quadro 11 da corrida</p></header><main></main></html>');
    await page.evaluate(async input=>{
      for(const [i,list] of input.entries()){
        const col=document.createElement('section'),label=document.createElement('span');
        label.textContent=i===0?'Antes · 1.6':'Agora · 1.7';col.append(label);document.querySelector('main').append(col);
        for(const src of list){const img=document.createElement('img');img.src=src;col.append(img);await img.decode();}
      }
    },captures);
    await page.screenshot({path:path.join(out,'look-antes-depois.png'),fullPage:true});
    console.log('Versões 1.6 e 1.7: corpo original de cada HTML, sem rede ou exceções.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
