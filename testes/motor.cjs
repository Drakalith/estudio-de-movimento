'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {Movimento:M,Diretor:D,ArenaFisica:A,JogoCena:J}=require('../api/motor.cjs');
const fresh=()=>M.newProject();
const send=(p,o)=>{const r=D.compile(p,o);assert.equal(r.ok,true,JSON.stringify(r.ok?'':r));return r.projeto;};
const sample=()=>send(fresh(),D.demo(fresh()));
test('Abra, salve e confira IDs, paleta, juntas e planos',()=>{
  const p=sample(),s=D.summary(p),n=M.loadProject(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(n,p);assert.deepEqual(D.summary(n),s);
  assert.equal(n.parts.length,31);assert.equal(n.direcao.planos.length,3);assert.equal(n.scene.items.length,5);
  for(const shot of p.direcao.planos)assert.equal(shot.foco,'nimbo');
});
test('Mudar uma luva não reconstrói o resto',()=>{
  const p=sample(),r=D.compile(p,{op:'editar',alvo:'Luva direita',cor:'#113355'});
  assert.deepEqual(r.diferenca.aparencia,['nimbo-mao-d']);assert.deepEqual(r.projeto.clips,p.clips);
  for (const q of p.parts)if(q.id!=='nimbo-mao-d')assert.deepEqual(q,r.projeto.parts.find(a=>a.id===q.id));
});
test('Erro no fim cancela a transação inteira',()=>{
  const p=sample(),orig=JSON.stringify(p);
  const r=D.compile(p,[{op:'editar',alvo:'nimbo',cor:'#ff00cc'},{op:'editar',alvo:'inexistente',rot:[0,0,0]}]);
  assert.equal(r.ok,false);assert.equal(r.acao,2);assert.equal(JSON.stringify(p),orig);
});
test('Não modifica revisão desatualizada nem campos de código',()=>{
  const p=sample();assert.equal(D.compile(p,{base:'antiga',acoes:[{op:'titulo',nome:'A'}]}).erro,'DESATUALIZADO');
  for (const x of ['{"op":"editar","alvo":"nimbo","__proto__":{}}','{"op":"script","script":"alert(1)"}','{"op":"peca","id":"constructor"}','{"op":"peca","id":"x","nome":"<img>"}','not json'])assert.equal(D.compile(p,x).ok,false);
});
test('Trava a aparência sem bloquear novas animações',()=>{
  const p=sample();p.direcao.travas=['nimbo'];const r=send(p,{op:'gesto',tipo:'olhar',alvo:'nimbo'});
  assert.deepEqual(r.parts,p.parts);assert.equal(D.compile(p,{op:'editar',alvo:'nimbo',cor:'#aaaaaa'}).erro,'TRAVADA');
  assert.equal(D.compile(p,{op:'peca',pai:'nimbo',id:'orelha'}).erro,'TRAVADA');
});
test('Recusa nome ambíguo e preserva edição exata',()=>{
  const p=send(fresh(),{op:'modelo',modelo:'farol',id:'f'});assert.equal(D.compile(p,{op:'editar',alvo:'Haste',cor:'#fababa'}).erro,'AMBIGUO');assert.equal(send(p,{op:'editar',alvo:'f-hasteaa',cor:'#fababa'}).parts.find(q=>q.id==='f-hasteaa').color,'#fababa');
});
test('Limites de juntas e chave não apagam canais anteriores',()=>{
  const p=send(fresh(),[{op:'peca',id:'joelho',pai:'p1',junta:'knee'},{op:'chave',alvo:'joelho',clipe:'m1',f:5,rx:-30},{op:'chave',alvo:'p1',clipe:'m1',f:0,x:15},{op:'chave',alvo:'p1',clipe:'m1',f:0,ry:90}]);
  assert.equal(D.compile(p,{op:'chave',alvo:'joelho',clipe:'m1',f:5,rx:40}).erro,'JUNTA');
  assert.equal(p.clips[0].tracks.p1[0].x,15);assert.equal(p.clips[0].tracks.p1[0].ry,90);
  assert.equal(D.compile(p,{op:'chave',alvo:'p1',clipe:'m1',f:48,x:2}).ok,false);
});
test('Clonar o ramo conserva as transformações e mantém IDs distintos',()=>{
  const p=send(fresh(),[{op:'modelo',id:'luz',modelo:'vaga-lume'},{op:'duplicar',alvo:'luz',id:'par',pos:[430,126,10]},{op:'gesto',alvo:'par',tipo:'flutuar'}]);
  assert.equal(new Set(p.parts.map(q=>q.id)).size,p.parts.length);assert.equal(p.direcao.rigs[1].bones['asa-e'],'par-asa-e');
  assert.equal(p.parts.find(q=>q.id==='par-asa-e').parent,'par');
});
test('Gera todos os gestos e ângulos, sem NaN nas matrizes',()=>{
  for(const k of D.catalog().modelos)for(const tipo of D.catalog().gestos){
    const p=send(fresh(),D.shortPlan(fresh(),{modelo:k,gesto:tipo}));
    for(const f of [0,12,24,47])for(const [id,m] of M.world(p.parts,p.clips.at(-1).tracks,f))assert.ok([m.x,m.y,m.z,...m.basis.flat()].every(Number.isFinite),id);
  }
});
test('A porta precisa existir; não aceita estado fora do limite',()=>{
  assert.equal(D.compile(fresh(),{op:'item',id:'a1',tipo:'botao',pos:[0,1],abre:'a2'}).ok,false);
  assert.equal(D.compile(fresh(),{op:'peca',id:'foo',pos:[0,Infinity,0]}).ok,false);
  assert.equal(D.compile(fresh(),Array.from({length:48},(_,i)=>({op:'peca',id:'p-'+i}))).ok,false);
});
test('O pedido explícito tem prioridade sobre a LLM e a fase é opt-in',()=>{
  const p=fresh();const out=D.resolve(p,'Um vaga-lume azul, flutuando, câmera de frente',false,'p1',{modelo:'guardiao',gesto:'saltar',cor:'ouro',camera:'orbita',jogo:true});
  assert.deepEqual(out.receita,{modelo:'vaga-lume',cor:'azul',gesto:'flutuar',camera:'frente',jogo:false});
  assert.equal(send(p,out.plano).scene.items.length,0);
  assert.throws(()=>D.resolve(p,'robô azul ou vermelho',false,'p1'));
});
test('Roteiro: reordenar, mudar uma tomada sem tocar nas outras',()=>{
  const p=sample(),planos=p.direcao.planos,copy=send(p,[{op:'plano',id:'plano-2',segundos:5},{op:'ordem',planos:['plano-3','plano','plano-2']}]);
  assert.deepEqual(copy.parts,p.parts);assert.deepEqual(copy.direcao.planos[0],planos[2]);assert.deepEqual(copy.direcao.planos[1],planos[0]);assert.equal(copy.direcao.planos[2].segundos,5);
});
test('Arena de treino configurada sem alterar a fase',()=>{
  const p=sample(),n=send(p,{op:'treino',alvo:'nimbo',inicio:[100,0],destino:[310,0],geracoes:10,segundos:2});
  assert.deepEqual(p.scene,n.scene);assert.equal(n.arena.settings.part,'nimbo');assert.equal(n.arena.settings.limit,10);
});
test('Jogo offline serializa mensagens como dados',()=>{
  const p=sample();p.game.alerts[0].message='</script><script>alert(1)</script>';const html=J.html({...p,dimension:'3d'});assert.ok(!html.includes(p.game.alerts[0].message));assert.ok(html.includes('Nimbo'));
});

