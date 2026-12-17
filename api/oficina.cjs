'use strict';
// API de arquivo. Não abre porta, não faz download e não aceita código da LLM.
// O usuário fixa o caminho ao iniciar o processo; nenhuma ferramenta MCP recebe outro.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {Movimento:M,Diretor:D,ArenaFisica:A,JogoCena:J}=require('./motor.cjs');
function check(v,msg){if(!v)throw new Error(msg);}
function compact(r){const {projeto,...recibo}=r;return recibo;}
function sha(value){return crypto.createHash('sha256').update(value).digest('hex');}
function encode(p){
  const s=JSON.stringify(p,null,2)+'\n';
  check(Buffer.byteLength(s)<=16_000_000,'Projeto passa de 16 MB. Reduza a cena e tente novamente.');
  return s;
}
function read(file,max=16_000_000){
  const st=fs.lstatSync(file);
  check(st.isFile()&&!st.isSymbolicLink()&&st.nlink===1,'Use um arquivo normal e exclusivo, sem links.');
  check(st.size<=max,'Arquivo muito grande para o editor.');
  return fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'');
}
function create(file,p){
  check(/\.json$/i.test(file),'Use extensão .json para o projeto.');
  const safe=D.normal(p);fs.writeFileSync(file,encode(safe),{flag:'wx',mode:0o600});
  return {ok:true,base:D.rev(safe),pecas:safe.parts.length,clipes:safe.clips.length};
}
function simulate(p,{alvo,semente=12345,geracoes=1,segundos=2}={}){
  check(Number.isInteger(geracoes)&&geracoes>=1&&geracoes<=20,'Simule de 1 a 20 gerações por chamada.');
  check(Number.isFinite(segundos)&&segundos>=2&&segundos<=4,'Use de 2 a 4 segundos.');
  check(Number.isInteger(semente)&&semente>0&&semente<4294967296,'Informe uma semente inteira entre 1 e 4294967295.');
  const id=alvo??(p.arena.settings?.part||p.game.player||p.parts.find(q=>!q.parent).id);
  check(p.parts.some(q=>q.id===id&&!q.parent),'Informe o ID da raiz a treinar.');
  const settings=p.arena.settings;
  const goal=A.readObjective({type:'fisica',part:id,kind:'alcancar',arena:structuredClone(p.arena),
      seed:semente,limit:geracoes,duration:segundos,stop:'limite',rules:settings.rules,tolerance:settings.tolerance});
  const next=A.train(p.parts,goal.arena,goal);let z;
  for(let g=0;g<geracoes;g++)z=next();
  const v=[z.startError,z.error,z.score,...z.controller.weights];
  check(v.every(Number.isFinite),'A simulação produziu valores não finitos.');
  const last=M.world(p.parts,z.tracks,z.frames-1).get(id);
  const result={ok:true,base:D.rev(p),alvo:id,semente,geracoes,segundos,quadros:z.frames,fps:z.fps,
    atingiu:z.reached,caiu:z.fallen,distanciaInicial:z.startError,menorDistancia:z.error,distanciaUltimoQuadro:Math.hypot(last.x-goal.target.x,last.z-goal.target.z),pesos:z.controller.weights.length,
    controlador:sha(JSON.stringify(z.controller)).slice(0,16)};
  const objective={...goal,controller:z.controller};
  const clip={id:'treino-'+semente,name:'Treino '+semente,origin:'treino',loop:false,frames:z.frames,fps:z.fps,tracks:z.tracks,objective};
  function saveCopy(){
    check(p.clips.length<64,'Já há 64 clipes.');check(!p.clips.some(c=>c.id===clip.id),'Um clipe já usa a mesma semente.');
    const draft=structuredClone(p);draft.clips.push(clip);
    return D.normal(draft);
  }
  return {result,saveCopy};
}
function game(p){
  check(p.scene.dimension!=='2d','Para exportar jogo 2D, use Cena → Baixar fase no editor.');
  const player=p.game.player??p.parts.find(q=>!q.parent).id;
  const clips=p.clips.filter(c=>[p.game.idle,p.game.motion,p.game.jump,p.game.fall].includes(c.id));
  return J.html({name:p.name,dimension:p.scene.dimension,parts:p.parts,visibleParts:p.parts.map(q=>q.id),clips,
    game:{...p.game,player},scene:p.scene,pixelSize:0});
}
function workspace(filename,write=false){
  check(filename&&/\.json$/i.test(filename),'Indique um projeto .json válido.');
  const file=path.resolve(filename),bkp=file+'.anterior',busy=file+'.em-uso';
  const project=()=>D.normal(JSON.parse(read(file)));
  const preview=(input)=>{
    const data=project(),plan=D.planInput(input),out=D.compile(data,plan);
    if(!out.ok)return out;
    return {...compact(out),ticket:sha(JSON.stringify([out.base,plan,encode(out.projeto)])).slice(0,32)};
  };
  function atomic(data,file){
    const tmp=file+'.'+crypto.randomUUID()+'.tmp';
    let fd;
    try{
      fd=fs.openSync(tmp,'wx',0o600);
      fs.writeFileSync(fd,data);fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;
      fs.renameSync(tmp,file);
    }finally{
      if(fd!==undefined)fs.closeSync(fd);
      if(fs.existsSync(tmp))fs.unlinkSync(tmp);
    }
  }
  function commit(transform){
    check(write,'Somente leitura. O responsável pode reiniciar o servidor com --gravar.');
    const fd=fs.openSync(busy,'wx',0o600);
    try{
      const original=read(file),before=D.normal(JSON.parse(original)),after=transform(before);
      const newData=encode(D.normal(after));
      if(fs.existsSync(bkp)){
        const prev=JSON.parse(read(bkp,21_000_000));
        check(prev.formato==='direcao.historico/1','A cópia .anterior contém outro arquivo. Não substituí.');
      }
      check(original===read(file),'O projeto mudou enquanto a alteração era preparada.');
      const history=JSON.stringify({formato:'direcao.historico/1',atual:sha(newData),anterior:JSON.parse(original)});
      atomic(history,bkp);atomic(newData,file);
      return {ok:true,antes:D.rev(before),base:D.rev(after),pecas:after.parts.length,clipes:after.clips.length};
    }finally{fs.closeSync(fd);fs.unlinkSync(busy);}
  }
  function apply(input,ticket){
    return commit(p=>{
      const plan=D.planInput(input),out=D.compile(p,plan);
      check(out.ok,out.mensagem);
      check(sha(JSON.stringify([out.base,plan,encode(out.projeto)])).slice(0,32)===ticket,'Prévia vencida ou alterada. Execute prever novamente.');
      return out.projeto;
    });
  }
  function undo(base){
    return commit(p=>{
      check(base===D.rev(p),'Revisão desatualizada. Releia o projeto.');
      const last=JSON.parse(read(bkp,21_000_000));
      check(last.formato==='direcao.historico/1'&&last.atual===sha(read(file)),'O arquivo foi modificado fora da API. Nada foi gravado.');
      return D.normal(last.anterior);
    });
  }
  return {project,preview,apply,undo};
}
module.exports={workspace,create,read,game,simulate,check,D,M};
