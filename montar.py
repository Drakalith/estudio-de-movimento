"""Remonta o HTML offline e o módulo Node, sem dependências externas."""
from pathlib import Path
import re, json
ROOT=Path(__file__).resolve().parent
def text(p):return (ROOT/p).read_text(encoding="utf-8")
s=text("original.html")
def swap(a,b):
    global s
    if s.count(a)!=1:raise ValueError((a[:110],s.count(a)))
    s=s.replace(a,b)
swap("return {version:3,name:data.name,parts,clips,arena:ArenaFisica.read(data.arena),scene,game,", """const direcao=data.direcao&&typeof Diretor!=='undefined'?Diretor.read(data.direcao,parts,clips):null;
    return {version:3,name:data.name,parts,clips,arena:ArenaFisica.read(data.arena),scene,game,...(direcao?{direcao}:{}),""")
swap("const storageKey = 'brumaforte.estudio.movimento.v1';","const storageKey = 'brumaforte.estudio.direcao.v1';")
swap("const saved = localStorage.getItem(storageKey);","const saved = localStorage.getItem(storageKey) ?? localStorage.getItem('brumaforte.estudio.movimento.v1');")
swap('  <title>Estúdio de Movimento</title>','  <title>Estúdio de Movimento • Direção IA</title>')
swap('        <details class="popover" id="menu-avisos">','        <button id="dir-abrir" type="button" title="Planejar, pré-visualizar e aplicar mudanças com uma LLM"><span aria-hidden="true">✦</span> Direção IA</button>\n        <details class="popover" id="menu-avisos">')
swap('    if(event.altKey||event.target.closest',"""    if($('dir-dialog').open)return;
    if(event.altKey||event.target.closest""")
# Identifica módulos existentes para o player e o Node. Nada é carregado pela rede.
for token,label in [('const TexturaPixel=','textura-pixel'),('function visor3D(','visor-3d'),('function executarJogoCena(','jogo-cena')]:
    start=s.index(token)
    marker=s.rindex('<script>',0,start)
    s=s[:marker]+'<script id="'+label+'">'+s[marker+8:]
def block(id):
    hit=re.search(r'<script id="'+id+r'">([\s\S]*?)</script>',s)
    assert hit,id
    return hit[1]
# O controle do personagem usa a mesma orientação da câmera.
swap("const forward=[Math.sin(yaw),Math.cos(yaw)],right=[forward[1],-forward[0]];",
     "const forward=[-Math.sin(yaw),-Math.cos(yaw)],right=[Math.cos(yaw),-Math.sin(yaw)];")
swap("if(overlaps(o,oldX,state.z))state.x=oldX;","if(!overlaps(o,oldX,state.z))state.x=oldX;")
swap("if(overlaps(o,state.x,oldZ))state.z=oldZ;","if(!overlaps(o,state.x,oldZ))state.z=oldZ;")
swap("if(item.kind==='moeda')ring","if(item.kind==='moeda'&&!collected.has(item.id))ring")
swap("const ground=[[-extent,0,centerZ-extent],[extent,0,centerZ-extent],[extent,0,centerZ+extent],[-extent,0,centerZ+extent]];",
     "const ground=[[centerX-extent,0,centerZ-extent],[centerX+extent,0,centerZ-extent],[centerX+extent,0,centerZ+extent],[centerX-extent,0,centerZ+extent]];")
swap("  notifyGame('inicio');\n  canvas.focus({preventScroll:true});","  reset();\n  canvas.focus({preventScroll:true});")
swap("if(time<=track[0].f)return track[0];","""if(time<track[0].f)return Object.fromEntries(['x','y','z','rx','ry','r'].map(k=>[k,(track[0][k]||0)*time/track[0].f]));
    if(time===track[0].f)return track[0];""")
swap("const key=poseAt(clip?.tracks?.[p.id],time),k=p===actor?{...key,x:0,y:0,z:0}:key;","""const key=poseAt(clip?.tracks?.[p.id],time);
      const k=p===actor?{...key,x:0,y:0,z:0}:p.parent&&p.fixed?{}:key;
      if(p.parent&&p.joint&&!p.fixed){
        const ranges=({hip:[[-20,110],[-25,25],[-25,25]],knee:[[-130,0],[0,0],[0,0]],ankle:[[-40,20],[0,0],[-12,12]]})[p.joint];
        if(ranges){k.x=k.y=k.z=0;['rx','ry','r'].forEach((f,i)=>k[f]=Math.max(ranges[i][0],Math.min(ranges[i][1],k[f]||0)));}
      }""")
# A interpolação de treinamento continua no editor original, não em comandos remotos arbitrários.
swap("if(time===track[0].f)return track[0];","if(time===track[0].f)return {...track[0]};")
swap("    return track[track.length-1];","    return {...track[track.length-1]};")
# O jogo e a Cena compartilham o código do visor, geometria, hierarquia e amostragem.
body=text('src/fio-oficina.js')+'\n'+text('src/oficina-3d.js')+'\n'+text('src/retrato.js')+'\n'+text('src/corpo-oficina.js')+'\n'+text('src/avatar.js')+'\n'+text('src/som.js')+'\n'+text('src/corpo.js')+'\n'+text('src/equilibrio.js')
swap('const Movimento = (() => {',body+'\nconst Movimento = (() => {')
# Dados nativos da oficina entram no mesmo projeto e não geram HTML/JS.
swap("...(Object.keys(physical).length?{physical}:{}),...(texture?", """...(p.ossoNativo===true?{ossoNativo:true}:{}),...(p.malhaNativa?{malhaNativa:OficinaMalha.spec(p.malhaNativa)}:{}),
        ...(Object.keys(physical).length?{physical}:{}),...(texture?""")
swap("    check(Array.isArray(data.clips)", """    for(const p of parts)if(p.malhaNativa){
      if(p.malhaNativa.tipo==='pessoa'){
        check(!p.parent);
        for(const [tag,parent] of OficinaMalha.bones.slice(1)){
          const q=ids.get(OficinaMalha.idFor(p.id,tag));
          check(q?.ossoNativo&&q.parent===OficinaMalha.idFor(p.id,parent));
        }
      }
      if(p.malhaNativa.ajustes.length||p.malhaNativa.pincel.length)OficinaMalha.baked(p.malhaNativa,corpoOficina);
    }
    check(Array.isArray(data.clips)""")
swap('    return {version:3,name:data.name,parts,clips,arena:ArenaFisica.read(data.arena),scene,game,...(direcao?{direcao}:{}),',"""    CorpoDiretor.bind(parts,clips,direcao);
    return {version:3,name:data.name,parts,clips,arena:ArenaFisica.read(data.arena),scene,game,...(direcao?{direcao}:{}),""")
swap('  function train(parts,arena,objective){\n    const m=model(parts,objective.part,arena);',"""  function train(parts,arena,objective){
    const guarded=parts.some(p=>p.id===objective.part&&p.papelRig==='raiz');
    parts=CorpoDiretor.bodies(parts,objective.part);
    if(guarded)objective={...objective,rules:{...objective.rules,failFall:true,tilt:Math.min(objective.rules?.tilt??22,22)}};
    const m=model(parts,objective.part,arena);""")
swap("const bounds=M.joints[p.joint]?.[a?'r':'rx'];","""const axis=a?'r':'rx', guard=CorpoDiretor.axis(p,axis), joint=M.joints[p.joint]?.[axis];
          const bounds=guard&&joint?[Math.max(guard[0],joint[0]),Math.min(guard[1],joint[1])]:guard??joint;""")
swap("return {...best.trial,minError,generation,done,baseUsed:compatible,controller:", """const invalid=guarded?(CorpoDiretor.check(parts,best.trial.tracks,objective.part)||(best.trial.fallen||best.trial.peakTilt>22.01?'Corpo instável neste ensaio.':'')):'';
      return {...best.trial,...(guarded?{guarded:true,invalid,...(invalid?{reached:false}:{})}:{}),minError,generation,done,baseUsed:compatible,controller:""")
swap('  const currentTracks=()=>showResult&&result?result.tracks:clip().tracks;',"""  const currentTracks=()=>showResult&&result?result.tracks:clip().diagnostico?{}:clip().tracks;""")
swap('      if(showResult&&result)return M.world(result.previewParts??project.parts,result.tracks,at);','      if(showResult&&result&&!result.invalid)return M.world(result.previewParts??project.parts,result.tracks,at);')
swap("    $('guardar').disabled = running || !result || Boolean(result.diagnostic);","    $('guardar').disabled = running || !result || Boolean(result.diagnostic||result.invalid||(result.guarded&&!result.reached));")
swap('    if (!result || training || result.diagnostic) return;','    if (!result || training || result.diagnostic || result.invalid || (result.guarded&&!result.reached)) return;')
swap("      if(output.done){\n        training?.terminate();", """      if(output.invalid){
        label('treino-info','Prévia bloqueada: '+output.invalid+' Mantida a postura de repouso.');
        label('situacao','Ensaio instável');
      }else if(output.guarded&&!output.reached)label('treino-info','Ensaio de movimento. Só pode salvar depois que alcançar o objetivo sem perder a estabilidade.');
      if(output.done){
        training?.terminate();""")
swap("      status('Projeto aberto: ' + loaded.name);","""      status('Projeto aberto: ' + loaded.name);
      if(loaded.clips.some(c=>c.diagnostico))editorAlert('Treino antigo fora dos limites: não será reproduzido. Treine de novo.','atencao');""")
swap("    clipId = id;\n    frame = 0;","""    clipId = id;
    if(clip().diagnostico)editorAlert('Treino não reproduzido: '+clip().diagnostico+' Treine novamente.','atencao');
    frame = 0;""")
swap('game:{...config,player:actor.id},scene:structuredClone(project.scene),pixelSize:Number', 'game:{...config,player:actor.id},camera:view.snapshot(),grid,scene:structuredClone(project.scene),pixelSize:Number')
# Guarda os trechos físicos e de entrada do jogo original; elimina o desenhista paralelo.
gameblock=block('jogo-cena')
start_game=gameblock.index('function executarJogoCena(config){')
alerts=gameblock[gameblock.index('  const gameAlerts='):gameblock.index('  const bounds=')]
tail=gameblock[gameblock.index('  function overlaps(o,x,z){'):]
tail=tail.replace("    notifyGame('inicio');", """    act='idle';actTime=0;heading=spawnFacing;lastPose=null;blend=null;previousAct=act;worldTime=0;
    notifyGame('inicio');""")
tail=tail.replace("  function keydown(e){","  function keydown(e){if(e.code==='KeyV'&&!e.repeat){toggleReview();return;}")
tail=tail.replace("last=time;step(dt);if(webgl)drawWorldWebGL();else drawWorld();", "last=time;if(!review){worldTime+=dt;step(dt);}draw(dt);")
tail=tail.replace("const run='('+executarJogoCena.toString()", "const run=fontesJogo()+'\\n;('+executarJogoCena.toString()")
tail=tail.replace("image-rendering:pixelated}.game-webgl{z-index:2;pointer-events:none}", "image-rendering:auto}.game-view .pixelated{image-rendering:pixelated}#visor{z-index:2}.game-webgl{z-index:1;pointer-events:none}")
tail=tail.replace('<button id="reiniciar">','<button id="vista-jogo" hidden>Ver como na Cena</button><button id="reiniciar">')
# Resposta física por contato. Substitui apenas o controle vertical do bípede rápido.
tail=tail.replace('    state.vx=dx;state.vz=dz;',"""    if(phys?.bloqueio){dx=dz=0;}
    state.vx=dx;state.vz=dz;""")
run_begin=tail.index("    if(keys.has('Space')&&state.grounded")
run_end=tail.index("    for(const b of objects.filter",run_begin)
tail=tail[:run_begin]+"    if(eq)physics(dt);else{\n"+tail[run_begin:run_end]+"    }\n"+tail[run_end:]
tail=tail.replace("win=Math.hypot(goalX,state.y-targetHeight,goalZ)<24;", "win=!phys?.bloqueio&&Math.hypot(goalX,state.y-targetHeight,goalZ)<24;")
tail=tail.replace("const next=state.grounded?", "const next=phys?.bloqueio?'idle':state.grounded?")
tail=tail.replace("    act='idle';actTime=0;heading=spawnFacing;", "    resetPhysics();act='idle';actTime=0;heading=spawnFacing;")
tail=tail.replace("if(!review){worldTime+=dt;step(dt);}draw(dt);", "if(!review){worldTime+=dt*slow;step(dt*slow);}draw(dt*slow);")
tail=tail.replace("function keydown(e){if(e.code==='KeyV'", """function keydown(e){
    if(e.code==='KeyB'&&!e.repeat){openLab(lab.hidden);return;}
    if(eq&&e.code==='Digit1'){openLab();trial('esq');return;}
    if(eq&&e.code==='Digit2'){openLab();trial('dir');return;}
    if(eq&&e.code==='Digit3'){openLab();trial('limpo');return;}
    if(e.code==='KeyV'""")
tail=tail.replace('<button id="vista-jogo"','<button id="abrir-lab" aria-expanded="false">Equilíbrio</button><button id="vista-jogo"')
tail=tail.replace('<div id="alerta-jogo"',text('src/lab.html').strip().replace('\n','').replace("'","&#39;")+'<div id="alerta-jogo"')
tail=tail.replace('</style><main><header><strong>',text('src/lab.css').strip().replace('\n','').replace("'","&#39;")+'</style><main><header><strong>')

# Mesa de áudio em game e integração com os eventos do motor real.
tail=tail.replace('<button id="abrir-lab"',text('src/som.html').strip().replace('\n','').replace("'","&#39;")+'<button id="abrir-lab"')
tail=tail.replace('</style><main><header><strong>',text('src/som.css').strip().replace('\n','').replace("'","&#39;")+'</style><main><header><strong>')
tail=tail.replace("    const moving=Math.hypot(dx,dz)>1;","    walkSound(dt,oldX,oldZ);\n    const moving=Math.hypot(dx,dz)>1;")
tail=tail.replace("  function keydown(e){\n    if(e.code==='KeyB'", """  function keydown(e){
    if(e.target.closest?.('[data-palco]')&&/^(Arrow|Space|Digit|KeyB)/.test(e.code))return;
    if(e.code==='KeyB'""")
tail=tail.replace("addEventListener('wheel',e=>{if(dimension==='3d')", "addEventListener('wheel',e=>{if(e.target.closest?.('[data-palco],#lab'))return;if(dimension==='3d')")
alerts=alerts.replace("  function notifyGame(event,itemId){","  function notifyGame(event,itemId){\n    soundEvent(event);")

exec(text('src/visor-lentes.py'))
swap("  function setWire(value){wire=value;}",text('src/visor-malha.js')+"\n  function setWire(value){wire=value;}")
swap("        if(covered.has(p.id)||!f)continue;","        if(covered.has(p.id)||!f||p.ossoNativo)continue;\n        if(p.malhaNativa){drawCraft(p,mats,alpha,flat);continue;}")
shared=['modelagem','textura-pixel','motor','superficie-nos','fisica-arena','visor-3d']
snippet="function fontesJogo(){return "+json.dumps(shared)+".map(id=>document.getElementById(id).textContent).join('\\n');}"
native=gameblock[:start_game]+snippet+"\nfunction executarJogoCena(config){\n"+text('src/jogo.js')+'\n'+alerts+tail
swap(gameblock,native)
libs='\n'.join(block(k) for k in shared)
assert '</script' not in libs.lower()

# Motor nativo, cena offline, nenhum link externo.
trav_core=text('src/travessia.js')+'\n'+text('src/cenario-travessia.js')
trav_html=text('src/travessia.html').replace('<!--SONS-->',text('src/som.html'))
trav_run=trav_core+'\n'+text('src/travessia-web.js')
trav_style=text('src/travessia.css')+'\n'+text('src/som.css')
trav_markup=("<!doctype html><html lang='pt-BR'><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'>"
  +"<title>Estúdio de Movimento</title><style>"+trav_style+"</style>"+trav_html+"<script>\n"+libs+"\n"+trav_run+"\nencenarTravessia(")
trav_fn="\nfunction HTMLTravessia(raw=Travessia.demo()){return "+json.dumps(trav_markup,ensure_ascii=False)+"+JSON.stringify(Travessia.read(raw)).replace(/[<]/g,'\\\\u003c')+');</scr'+'ipt></html>';}\n"



names=['modelagem','textura-pixel','motor','superficie-nos','fisica-arena','jogo-cena']
core=text("src/diretor.js")
base="\n".join(block(k) for k in names).replace(snippet,"function fontesJogo(){return "+json.dumps(libs,ensure_ascii=False)+";}")
(ROOT/'api').mkdir(exist_ok=True)
(ROOT/'api/motor.cjs').write_text("// Gerado por montar.py. Fonte: original.html e src/diretor.js\n"+base+'\n'+core+'\n'+trav_core+trav_fn+'\nmodule.exports={Movimento,ArenaFisica,Diretor,JogoCena,EstudioForma,Equilibrio,PalcoSom,PonteAvatar,Travessia,CenarioTravessia,HTMLTravessia,OficinaMalha,corpoOficina,FioOficina};\n',encoding='utf-8')
# Reaproveita os triângulos do próprio visor. Nada é renderizado nem baixado no Node.
visor=block('visor-3d')
vec=visor[visor.index("  const add="):visor.index("  const vector=")]
mesh=visor[visor.index('  function mesh(kind){'):visor.index('  const lineData=[];')]
assert 'const value=buffer(vertices,gl.TRIANGLES);' in mesh
mesh=mesh.replace('const value=buffer(vertices,gl.TRIANGLES);','const value=vertices;')
(ROOT/'api'/'geometria.cjs').write_text("// Gerado diretamente de visor3D.mesh no HTML original.\nconst cache=new Map();\n"+vec+mesh+"\nmodule.exports=mesh;\n",encoding='utf-8')
swap('        <button id="dir-abrir"', '        <button id="abrir-travessia" type="button">Último vagão</button>\n        <button id="dir-abrir"')
swap('  <script id="modelagem">',text('src/travessia-editor.html')+'\n  <script id="modelagem">')
swap('        <button id="abrir-travessia"', '        <button id="oficina-abrir" type="button">Oficina 3D</button>\n        <button id="abrir-travessia"')
swap('  <script id="modelagem">',text('src/oficina-3d.html')+'\n  <script id="modelagem">')
def optional(name):
    return text('src/'+name) if (ROOT/'src'/name).exists() else ''
swap('</style>\n</head>',optional('painel.css')+'\n'+text('src/oficina-3d.css')+'\n</style>\n</head>')
swap('  <script id="modelagem">',optional('painel.html').replace('<!--SOM_CSS-->',text('src/som.css')).replace('<!--SOM_HTML-->',text('src/som.html'))+'\n  <script id="modelagem">')
swap("  <script>'use strict';\n\n(() => {\n  const M=Movimento, A=ArenaFisica;",'<script id="diretor-core">\n'+core+'\n</script>\n<script id="cinema">\n'+optional("cinema.js")+'\n</script>\n'+"  <script>'use strict';\n\n(() => {\n  const M=Movimento, A=ArenaFisica;")
swap('  checkpoint=snapshot();historyButtons();\n\n  function tick(time) {','  checkpoint=snapshot();historyButtons();\n'+optional("painel.js")+'\n'+optional('travessia-editor.js')+'\n'+text('src/oficina-3d-web.js')+'\n  function tick(time) {')
swap('<script id="cinema">','<script id="travessia-core">\n'+trav_core+trav_fn+'</script>\n<script id="cinema">')
(ROOT/'Estudio-Direcao-IA-v1.7.html').write_text(s,encoding="utf-8")
print('Estúdio montado:',len(s.encode('utf8')),'bytes')

