'use strict';
const {workspace,simulate,check,D}=require('./oficina.cjs');
const readline=require('node:readline');
const schema=(properties={},required=[])=>({type:'object',properties,required,additionalProperties:false});
const id={type:'string',maxLength:37},text={type:'string',minLength:1,maxLength:600};
const tools=[
 ['estudio_contexto','Consulte primeiro. IDs e vínculos do projeto; passe detalhado=true apenas se precisar das medidas e cores.',schema({detalhado:{type:'boolean'}})],
 ['estudio_catalogo','Formatos permitidos, modelos, gestos, câmeras, exemplos e limites. Não executa exemplos.',schema()],
 ['estudio_receita','Uma frase positiva curta em português. Gera prévia, não grava. Informe alvo para animar objeto existente sem recriá-lo.',schema({pedido:text,alvo:id},['pedido'])],
 ['estudio_prever','Valida sem gravar. Passe o plano JSON como texto, com a base atual. Confira alterações e peça aprovação antes de aplicar.',schema({plano:{type:'string',maxLength:65536}},['plano'])],
 ['estudio_simular','Treino físico determinístico de uma raiz em cópia; não grava no projeto. Não confunda erro menor com meta atingida.',schema({alvo:id,semente:{type:'integer',minimum:1,maximum:4294967295},geracoes:{type:'integer',minimum:1,maximum:20},segundos:{type:'number',minimum:2,maximum:4}})],
 ['estudio_aplicar','Grava somente o último plano aprovado. Requer ticket da prévia e permissão local --gravar.',schema({ticket:{type:'string',minLength:32,maxLength:32}},['ticket'])],
 ['estudio_desfazer','Restaura o arquivo da edição anterior se a base ainda é a mesma. Solicite aprovação.',schema({base:{type:'string',minLength:16,maxLength:16}},['base'])]
];
function server(file,write=false){
 const w=workspace(file,write);w.project();
 const available=tools.slice(0,write?tools.length:5).map(([name,description,inputSchema],i)=>({
   name,description,inputSchema,annotations:{readOnlyHint:i<5,destructiveHint:i>=5,openWorldHint:false}
 }));
 let last=null,init=false;
 function call(name,args={}){
   const active=available.find(t=>t.name===name);
   check(active,'Ferramenta não disponível.');
   check(args&&typeof args==='object'&&!Array.isArray(args),'Argumentos devem ser um objeto.');
   const {properties,required}=active.inputSchema;
   check(required.every(k=>Object.hasOwn(args,k)),'Faltam argumentos: '+required.filter(k=>!Object.hasOwn(args,k)).join(', '));
   for(const [k,v] of Object.entries(args)){
     check(Object.hasOwn(properties,k),'Campo não previsto: '+k+'.');
     const s=properties[k];
     check((s.type==='integer'?Number.isInteger(v):typeof v===s.type),'Tipo inválido: '+k+'.');
     if(s.type==='string')check(v.length<=(s.maxLength??Infinity)&&v.length>=(s.minLength??0),'Tamanho inválido: '+k+'.');
   }
   if(name==='estudio_contexto')return D.summary(w.project(),!args.detalhado);
   if(name==='estudio_catalogo')return D.catalog();
   if(name==='estudio_simular')return simulate(w.project(),args).result;
   if(name==='estudio_aplicar'){
     check(last&&last.ticket===args.ticket,'Solicite uma prévia válida antes de gravar.');
     const p=last;last=null;return w.apply(p.plan,args.ticket);
   }
   if(name==='estudio_desfazer'){last=null;return w.undo(args.base);}
   last=null;let plan,interpretation;
   if(name==='estudio_receita'){
     const resolved=D.resolve(w.project(),args.pedido,Boolean(args.alvo),args.alvo);
     plan=resolved.plano;interpretation=resolved.receita;
   }else{
     plan=D.planInput(args.plano);
     check(typeof plan.base==='string','A prévia MCP exige a base retornada pelo contexto.');
   }
   const r=w.preview(plan);
   if(r.ok)last={ticket:r.ticket,plan};
   return {...r,...(interpretation?{receita:interpretation}:{})};
 }
 const requests=readline.createInterface({input:process.stdin,crlfDelay:Infinity});
 const send=result=>process.stdout.write(JSON.stringify(result)+'\n');
 requests.on('line',line=>{
   let req;
   try{if(Buffer.byteLength(line)>256000)throw Error('size');req=JSON.parse(line);}
   catch{return send({jsonrpc:'2.0',id:null,error:{code:-32700,message:'JSON inválido ou linha muito longa.'}});}
   const id=req?.id;
   const fail=(code,message)=>send({jsonrpc:'2.0',id:id??null,error:{code,message}});
   if(req?.jsonrpc!=='2.0'||typeof req?.method!=='string'||Array.isArray(req))return fail(-32600,'Pedido inválido.');
   if(id===undefined)return;
   const result=r=>send({jsonrpc:'2.0',id,result:r});
   if(req.method==='initialize'){
     init=true;
     const versions=['2025-06-18','2025-03-26','2024-11-05'];
     return result({protocolVersion:versions.includes(req.params?.protocolVersion)?req.params.protocolVersion:versions[0],
       capabilities:{tools:{listChanged:false}},serverInfo:{name:'estudio-direcao',version:'1.0.0'}});
   }
   if(req.method==='ping')return result({});
   if(!init)return fail(-32002,'Inicialize antes de usar.');
   if(req.method==='tools/list')return result({tools:available});
   if(req.method!=='tools/call')return fail(-32601,'Método desconhecido.');
   let data;
   try{data=call(req.params?.name,req.params?.arguments);}
   catch(e){data={ok:false,erro:e.code??'FALHA',mensagem:e.syscall?'Falha de arquivo: '+e.code:e.message};}
   return result({content:[{type:'text',text:JSON.stringify(data)}],isError:data.ok===false});
 });
}
module.exports={server};
