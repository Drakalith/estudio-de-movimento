'use strict';
// Uma peça original a partir apenas de primitivas, sem usar modelos predefinidos.
const path=require('node:path'),fs=require('node:fs');
const {M,D,create}=require('../api/oficina.cjs'),{binary}=require('../api/glb.cjs');
function plan(){
 const p=M.newProject(),gold='#e9ad5e',stone='#193746',patina='#24656b',light='#a0fce1',amber='#f9dc98',blue='#184b62';
 const actions=[{op:'titulo',nome:'Espelho Vivo • Entre páginas'},
   {op:'editar',alvo:'p1',nome:'Espelho Vivo',pos:[320,124,0],tamanho:[133,174,20],forma:'elipse',cor:gold,material:'metal'}];
 function part(id,nome,pos,tamanho,forma,cor,rot,pai='p1',material='metal'){
   actions.push({op:'peca',id,nome,pai,pos,tamanho,forma,cor,material,...(rot?{rot}:{})});
 }
 part('borda','Moldura',[0,3,3],[126,167,23],'elipse',stone);
 part('cobre','Friso',[0,11,8],[115,152,18],'elipse',gold);
 part('agua','Limiar',[0,14,11],[109,146,18],'elipse',blue,null,'p1','vidro');
 part('turquesa','Reflexo',[0,28,16],[88,118,15],'elipse',patina);
 part('fundo','Profundidade',[0,32,20],[81,110,11],'elipse',stone);
 part('cristal','Pêndulo',[0,45,35],[39,72,32],'losango',light,null,'p1','vidro');
 part('tempo','Semente de tempo',[0,20,12],[15,32,9],'losango',gold,null,'cristal');
 part('selo','Fecho',[0,-6,9],[43,41,16],'losango',gold);
 part('selo-luz','Pedra do fecho',[0,3,18],[16,23,9],'losango',light);
 part('pe','Colar',[0,149,3],[76,24,40],'capsula',gold);
 part('degrau-1','Patamar superior',[0,164,3],[125,13,63],'caixa',patina);
 part('degrau-2','Fio dourado',[0,177,3],[148,7,78],'caixa',gold);
 part('degrau-3','Patamar inferior',[0,184,3],[172,15,103],'caixa',stone);
 for(const [tag,s] of [['e',-1],['d',1]]){
   const t=tag==='e'?'esquerda':'direita';
   part('torre-'+tag,'Torre '+t,[s*66,62,1],[17,109,33],'caixa',stone);
   part('filete-'+tag,'Filete '+t,[s*66,68,18],[6,85,6],'caixa',gold);
   part('anel-'+tag,'Anel '+t,[s*66,58,1],[26,13,40],'capsula',gold);
   part('topo-'+tag,'Luz '+t,[s*66,31,1],[17,29,18],'losango',amber);
   part('base-'+tag,'Sapata '+t,[s*66,151,2],[26,21,43],'caixa',gold);
   part('lado-'+tag,'Aro '+t,[s*41,35,25],[7,50,7],'caixa',gold,[0,0,-s*11]);
   part('baixa-'+tag,'Aro inferior '+t,[s*51,85,25],[7,50,7],'caixa',gold,[0,0,s*11]);
   for(let j=0;j<3;j++)part('runa-'+tag+j,'Sinal '+t+' '+(j+1),[s*29,60+j*19,27],[7,12,7],'losango',j===1?light:gold);
 }
 actions.push({op:'clipe',id:'suspenso',nome:'O reflexo acorda',fps:24,quadros:72,loop:true});
 for(const [f,y,ry] of [[0,0,0],[18,-8,90],[36,0,180],[54,8,90],[71,0,0]]){
    actions.push({op:'chave',clipe:'suspenso',alvo:'cristal',f,y,ry});
    for(const s of ['e','d'])actions.push({op:'chave',clipe:'suspenso',alvo:'topo-'+s,f,y:y*.7,ry:-ry});
 }
 actions.push({op:'plano',id:'chegada',foco:'p1',clipe:'suspenso',camera:'orbita',segundos:3,legenda:'A escada não sobe.',atmosfera:'noite',sons:[{tipo:'vento',duracao:3},{tipo:'trilha',duracao:3},{tipo:'sino',em:.67,volume:.3}]},
   {op:'plano',id:'passagem',foco:'p1',clipe:'suspenso',camera:'aproximar',segundos:3,legenda:'Ela se repete.',atmosfera:'sombra',sons:[{tipo:'trem',em:0,duracao:2.8,entrada:.4,saida:.13}]},
   {op:'plano',id:'retorno',foco:'p1',clipe:'suspenso',camera:'afastar',segundos:3,legenda:'Você já disse isso antes.',atmosfera:'brasa',sons:[{tipo:'pena',em:.25,pan:.32},{tipo:'fogo',em:.81,duracao:2.19,pan:-.63}]});
 return {base:D.summary(p).base,acoes:actions};
}
if(require.main===module){
 const dir=path.resolve(process.argv[2]||'espelho');fs.mkdirSync(dir,{recursive:true});
 const input=plan(),r=D.compile(M.newProject(),input);if(!r.ok)throw Error(JSON.stringify(r));
 create(path.join(dir,'Espelho-Vivo.movimento.json'),r.projeto);
 fs.writeFileSync(path.join(dir,'Espelho-Vivo-plano.json'),JSON.stringify(input,null,2)+'\n',{flag:'wx'});
 fs.writeFileSync(path.join(dir,'Espelho-Vivo.glb'),binary(r.projeto),{flag:'wx'});
 console.log({pecas:r.projeto.parts.length,tomadas:r.projeto.direcao.planos.length,id:r.revisao});
}
module.exports={plan};
