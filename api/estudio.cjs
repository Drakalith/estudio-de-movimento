#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {M,D,read,workspace,create,game,simulate,check}=require('./oficina.cjs');
const out=x=>process.stdout.write(JSON.stringify(x,null,2)+'\n');
const [cmd,file,...args]=process.argv.slice(2);
function save(target,data,ext){
  check(target&&target.toLowerCase().endsWith(ext),'A saída exige extensão '+ext+'.');
  fs.writeFileSync(target,data,{flag:'wx',mode:0o600});
  return {ok:true,arquivo:path.basename(target),bytes:Buffer.byteLength(data)};
}
function run(){
  if(!cmd||['-h','--help','ajuda'].includes(cmd)){console.log([
    'node api/estudio.cjs <ação> <projeto.json> [argumentos]',
    'novo | demo                Cria um arquivo novo, sem substituir outro.',
    'contexto [--detalhado]     Consulta IDs e revisão.',
    'catalogo                   Lista operações e exemplos (dispensa projeto).',
    'receita "frase" [id]       Gera um plano para redirecionar a um arquivo JSON.',
    'prever <plano.json>        Valida e fornece ticket.',
    'aplicar <plano.json> <ticket>   Grava com revisão conferida.',
    'desfazer <base>             Volta à versão anterior.',
    'treino [gerações] [semente] [saida.json]   Simula; salva nova cópia opcional.',
    'oficina-nova <saida.json> [pessoa|perfil]  Cria uma forma nativa.',
    'oficina-ver <projeto.json> [id]    Lê regiões, índices e revisão.',
    'oficina-editar <projeto.json> <id> <plano.json> <saida.json>  Grava nova cópia.',
    'travessia <saida.html> [cena.json]   Gera o trecho editável e independente do metrô.',
    'jogo <saida.html>           Gera jogo 3D independente.',
    'glb <saida.glb>             Exporta modelo e clipes articulados.',
    'mcp [--gravar]             Atende um cliente por stdio (padrão: somente leitura).'
  ].join('\n'));return;}
  if(cmd==='travessia')return out(save(file,require('./motor.cjs').HTMLTravessia(args[0]?JSON.parse(read(args[0],16384)):undefined),'.html'));
  if(['oficina-nova','oficina-ver','oficina-editar'].includes(cmd)){
    const {OficinaMalha:F,corpoOficina}=require('./motor.cjs');
    if(cmd==='oficina-nova'){
      const type=args[0]??'pessoa';check(['pessoa','perfil'].includes(type),'Escolha pessoa ou perfil.');
      const id=type==='pessoa'?'viajante-adulto':'espirito';
      const p=F.create(D.normal(M.newProject()),id,F.modelo(type),M,{clean:true});
      if(type==='pessoa'){p.clips.push(...F.clips(M,id));p.game.player=id;p.game.idle='parado';p.game.motion='corrida';p.scene.dimension='3d';}
      return out(create(file,p));
    }
    const p=workspace(file,false).project(),part=p.parts.find(q=>q.malhaNativa&&(!args[0]||q.id===args[0]));
    check(part,'Use o ID de uma malha nativa presente no projeto.');
    if(cmd==='oficina-ver'){
      const m=F.baked(part.malhaNativa,corpoOficina);
      return out({id:part.id,base:D.rev(p),malha:part.malhaNativa,vertices:m.vertices,faces:m.triangulos,regioes:m.regiao});
    }
    check(args[0]&&args[1]&&args[2],'Informe o ID, o plano JSON e um novo nome de projeto.');
    const plan=JSON.parse(read(args[1],65536));
    check(Array.isArray(plan)||plan.base===D.rev(p),'O projeto mudou. Leia de novo antes de editar.');
    const family=M.descendants(p.parts,part.id);
    check(!p.direcao?.travas?.some(id=>family.has(id)),'Conjunto protegido.');
    const draft=F.edit(part.malhaNativa,Array.isArray(plan)?plan:plan.acoes,corpoOficina);
    check(part.malhaNativa.parametros?.altura===draft.parametros?.altura,'Altura exige refazer os pontos de ancoragem. Use nova cópia.');
    part.malhaNativa=draft;
    return out(create(args[2],p));
  }
  if(cmd==='catalogo')return out(D.catalog());
  if(cmd==='novo'||cmd==='demo'){
    const p=M.newProject();return out(create(file,cmd==='demo'?D.compile(p,D.demo(p)).projeto:p));
  }
  if(cmd==='mcp')return require('./mcp.cjs').server(file,args.includes('--gravar'));
  const w=workspace(file,['aplicar','desfazer'].includes(cmd));
  if(cmd==='contexto')return out(D.summary(w.project(),!args.includes('--detalhado')));
  if(cmd==='receita')return out(D.resolve(w.project(),args[0],Boolean(args[1]),args[1]).plano);
  if(cmd==='prever'){const reply=w.preview(read(args[0],262144));if(!reply.ok)process.exitCode=1;return out(reply);}
  if(cmd==='aplicar')return out(w.apply(read(args[0],262144),args[1]));
  if(cmd==='desfazer')return out(w.undo(args[0]));
  if(cmd==='treino'){
    const result=simulate(w.project(),{geracoes:Number(args[0]??1),semente:Number(args[1]??12345)});
    if(args[2])create(args[2],result.saveCopy());return out(result.result);
  }
  if(cmd==='jogo')return out(save(args[0],game(w.project()),'.html'));
  if(cmd==='glb')return out(save(args[0],require('./glb.cjs').binary(w.project()),'.glb'));
  throw Error('Ação desconhecida. Use --help.');
}
try{run();}catch(e){process.exitCode=1;console.error(JSON.stringify({ok:false,erro:e.code??'FALHA',mensagem:e.message}));}
