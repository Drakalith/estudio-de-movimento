'use strict';
const {Movimento:M,Diretor:D}=require('../api/motor.cjs');
const fs=require('node:fs'),{spawn}=require('node:child_process');
async function run(){
  const port=Number(process.env.PORT||28788);
  const endpoint='http://127.0.0.1:'+port;
  const ready=async()=>{try{return (await fetch(endpoint+'/health')).ok}catch{return false}};
  const server=process.env.LLAMA_SERVER?spawn(process.env.LLAMA_SERVER,['-m',process.env.LLAMA_MODEL,'--host','127.0.0.1','--port',String(port),'-t','4','-c','4096','--no-webui','--alias','local','--jinja'],{stdio:'ignore'}):null;
  try{
    for(let i=0;i<90&&!(await ready());i++)await new Promise(r=>setTimeout(r,500));
    if(!await ready())throw Error('Servidor local indisponível.');
    const items=[
      ["Quero um robô azul acenando, câmera de frente. Sem jogo.",['guardiao','acenar','frente','azul',false]],
      ["Um vaga-lume turquesa flutuando em órbita, só animação.",['vaga-lume','flutuar','orbita','turquesa',false]],
      ["Quero um jogo 3D com um guardião vermelho andando e câmera de perfil.",['guardiao','andar','perfil','vermelho',true]],
      ["Um farol dourado girando, câmera se aproxima.",['farol','girar','aproximar','ouro',false]],
      ["Robô verde pulando, câmera de frente, uma fase jogável.",['guardiao','saltar','frente','verde',true]],
      ["Faça um autômato violeta olhando, visto de cima. Apenas um filme.",['guardiao','olhar','alto','violeta',false]],
      ["Lampião dourado se inclinando. Quero vê-lo de costas, só animação.",['farol','inclinar','costas','ouro',false]],
      ["Pirilampo verde pousando em um jogo. Câmera lateral.",['vaga-lume','pousar','perfil','verde',true]],
      ["Crie uma fase com Nimbo preto marchando e a câmera se afastando.",['guardiao','andar','afastar','preto',true]],
      ["Lanterna rosa flutuando, vista em 360 graus.",['farol','flutuar','giro','rosa',false]],
    ];
    const results=[];
    for(const [pedido,esperado] of items){
      const body=D.inferPayload(pedido,false,'local');
      const res=await fetch(endpoint+'/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      const data=await res.json();const msg=data.choices?.[0]?.message;const rec={pedido,esperado};
      try{
        if(!msg)throw Error(data.error?.message||'sem resposta');
        const opt=JSON.parse(msg.content.replace(/<think>[\s\S]*?<\/think>/g,''));
        const plan=D.shortPlan(M.newProject(),opt),r=D.compile(M.newProject(),plan);
        rec.receita=opt;rec.ok=r.ok;rec.pecas=r.projeto?.parts.length;rec.itens=r.projeto?.scene.items.length;rec.igual=['modelo','gesto','camera','cor','jogo'].every((k,i)=>opt[k]===esperado[i]);
        const fixed=D.resolve(M.newProject(),pedido,false,null,opt);
        const compiled=D.compile(M.newProject(),fixed.plano);
        rec.resolvida=fixed.receita;rec.correcoes=fixed.corrigido;rec.compilou=compiled.ok;rec.cumpriu=['modelo','gesto','camera','cor','jogo'].every((k,i)=>fixed.receita[k]===esperado[i]);
        rec.grupo=results.length<5?'desenvolvimento':'adicional';
        if(!compiled.ok)rec.erro=compiled.mensagem;
      }catch(e){rec.ok=false;rec.erro=e.message;rec.saida=msg?.content;}
      console.log(rec);results.push(rec);
    }
    if(process.env.RELATORIO)fs.writeFileSync(process.env.RELATORIO,JSON.stringify(results,null,2)+'\n');
    if(!results.every(r=>r.ok&&r.compilou&&r.cumpriu))process.exitCode=1;
  }finally{if(server)server.kill('SIGTERM');}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
