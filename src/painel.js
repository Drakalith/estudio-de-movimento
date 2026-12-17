
  // A prévia é uma cópia. Apenas o botão Aplicar troca o projeto no editor.
  (() => {
    const D=Diretor,U=id=>$('dir-'+id),dialog=U('dialog'),catalog=D.catalog(),base=()=>D.rev(D.normal(project));
    const text=(id,v)=>U(id).textContent=String(v);
    const family=id=>M.descendants(project.parts,id);
    const selectedId=()=>U('peca').value||activeId;
    const optionNames={guardiao:'Guardião','vaga-lume':'Vaga-lume',farol:'Farol',atual:'Seleção',orbita:'Órbita',alto:'Do alto',giro:'Giro 360°',manter:'Original',ouro:'Dourado'};
    const pretty=k=>optionNames[k]??String(k).slice(0,1).toUpperCase()+String(k).slice(1);
    const save=(data,type,name)=>SaidaPixel.download(new Blob([data],{type}),name);
    const json=(value,name)=>save(JSON.stringify(value,null,2)+'\n','application/json',name+'.json');
    let draft=null,player=null,task=null,visible=null,shots=[],wanted=0;
    const write=(msg,type='ok')=>{text('result',msg);U('result').dataset.state=type;};
    const explain=e=>[e.acao?'Ação '+e.acao+':':'',e.mensagem??e.message??'Não foi possível gerar o plano.',e.sugestao].filter(Boolean).join(' ');
    const blocked=()=>training||exporting||drag||!$('jogo-no-editor').hidden;
    function bind(id,fn){U(id).addEventListener('click',()=>{try{fn();}catch(e){write(explain(e),'error');}});}
    function options(id,values,selected){
      U(id).replaceChildren(...values.map(v=>new Option(pretty(v),v)));U(id).value=selected;
    }
    options('gesto',catalog.gestos,'acenar');options('camera',catalog.cameras,'orbita');options('cor',D.shortSchema().properties.cor.enum,'manter');
    function tab(name){
      for(const el of dialog.querySelectorAll('[data-form]'))el.setAttribute('aria-pressed',String(el.dataset.form===name));
      for(const el of dialog.querySelectorAll('[data-panel-dir]'))el.hidden=el.dataset.panelDir!==name;
    }
    for(const el of dialog.querySelectorAll('[data-form]'))el.addEventListener('click',()=>tab(el.dataset.form));
    function buttons(){
      const waiting=Boolean(task);
      U('apply').disabled=!draft||waiting;U('original').disabled=!draft&&!waiting;U('plan-save').disabled=!draft;
      U('gerar').disabled=waiting;U('cancel').hidden=!waiting;
      U('undo').disabled=!undo.length||waiting;U('redo').disabled=!redo.length||waiting;
      U('lock').disabled=Boolean(draft)||waiting;U('setshot').disabled=!visible?.direcao?.planos?.length||waiting;
      U('savefilm').disabled=!visible||waiting;
    }
    function identify(){
      const q=project.parts.find(o=>o.id===selectedId())||project.parts[0],s=family(q.id),locked=new Set(project.direcao?.travas);
      const protectedAll=[...s].every(id=>locked.has(id));
      text('identity',q.id+' · '+D.signature(q).slice(0,8)+' · '+s.size+' peça(s)'+(locked.has(q.id)?' · protegida':''));
      text('lock',protectedAll?'Desproteger conjunto':'Proteger conjunto');
      U('lock').title=draft?'Descarte ou aplique a prévia antes de alterar proteções.':'Essa ação é aplicada ao projeto atual e pode ser desfeita.';
    }
    function refreshIdentity(){
      text('rev','rev. '+base().slice(0,8));
      U('peca').replaceChildren(...project.parts.map(p=>new Option(p.name+' · '+p.id,p.id)));
      U('peca').value=activeId;
      identify();buttons();
    }
    function selectShot(i){
      [...U('shots').children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    }
    function render(p,index=0,opts={}){
      visible=p;
      const label=draft?'PRÉVIA':'NO PROJETO';
      text('projeto',p.name);text('stage',label);U('stage').dataset.draft=String(!!draft);
      if(!player){
        U('viewer').replaceChildren($('dir-filme-fonte').content.cloneNode(true));
        const root=U('viewer').firstElementChild;
        player=montarCinema(root);root.addEventListener('plano',e=>selectShot(e.detail.index));
      }
      const count=p.direcao?.planos?.length??0;
      const meta=player.load(p,{clip:draft?.clipe??clipId,focus:draft?.peca??selectedId(),index:Math.min(index,Math.max(0,count-1)),...opts});
      shots=meta.shots;
      U('shots').replaceChildren(...shots.map((s,i)=>{
        const btn=document.createElement('button'),label=document.createElement('strong'),sub=document.createElement('small');
        btn.type='button';label.textContent=String(i+1).padStart(2,'0')+'   '+pretty(s.camera);sub.textContent=s.segundos.toFixed(1)+' s · '+s.clipe;
        btn.title=s.id+' / '+s.clipe;btn.append(label,sub);btn.addEventListener('click',()=>player.jump(i));return btn;
      }));
      selectShot(player.index);
      text('count',p.parts.length+' peça(s) · '+p.clips.length+' clipe(s) · '+meta.total.toFixed(1)+' s');
      buttons();
    }
    function cancel(){
      wanted++;if(task){task.abort();task=null;}buttons();
    }
    function clear(show=true){
      cancel();draft=null;player?.pause();
      U('changes').replaceChildren();U('diff').hidden=true;U('diff').open=false;U('copy-block').hidden=true;
      if(show)render(D.normal(project));
      buttons();identify();
    }
    function invalid(e){
      clear();write(explain(e),'error');
      return {ok:false,erro:e.code??e.erro??'ENTRADA',mensagem:explain(e)};
    }
    function predict(input,opts={}){
      cancel();
      const result=D.compile(project,input);
      if(!result.ok)return invalid(result);
      let plan;
      try{
        plan=structuredClone(D.planInput(input));plan.base=result.base;
        draft={...result,plan};U('copy-block').hidden=true;
        U('code').value=JSON.stringify(plan,null,2);
        const cuts=result.projeto.direcao.planos;
        const firstNewIndex=cuts.findIndex(s=>!project.direcao?.planos.some(old=>old.id===s.id&&JSON.stringify(old)===JSON.stringify(s)));
        render(result.projeto,opts.index??Math.max(0,firstNewIndex));
        const diff=result.diferenca;
        const lines=['Novas peças: '+diff.novas.length+'  ·  Aparências alteradas: '+diff.aparencia.length+'  ·  Removidas: '+diff.removidas.length,
          ...result.alteracoes];
        U('changes').replaceChildren(...lines.map(v=>{const li=document.createElement('li');li.textContent=v;return li;}));
        U('diff').hidden=false;identify();
        const warning=result.avisos.join(' ');
        write((opts.msg??(plan.acoes.length+' ação(ões) válidas. '+(diff.aparencia.length?'Muda a aparência de '+diff.aparencia.length+' peça(s).':'As peças que ficam mantêm a aparência.')))+
          (warning?'\n'+warning:'')+'\nNada foi aplicado. Revise a prévia antes de confirmar.',warning?'warning':'ok');
        const {projeto,...info}=result;
        return info;
      }catch(e){return invalid(e);}
    }
    function onApply(){
      if(!draft||task)return;
      if(blocked())return write('Encerre o treino, jogo ou exportação antes de aplicar.','warning');
      // Reconstruir a partir do plano (não da prévia) previne aplicar uma cópia desatualizada.
      const applied=D.compile(project,draft.plan);
      if(!applied.ok)return invalid(applied);
      if(applied.revisao!==draft.revisao)return invalid(Error('A prévia mudou. Valide outra vez.'));
      const isGame=draft.plan.acoes.some(o=>o.op==='jogador');
      const old=structuredClone(project);
      recordEdit();
      try{
        replaceProject(applied.projeto);
        select(applied.peca);
        if(applied.clipe&&project.clips.some(c=>c.id===applied.clipe))clipId=applied.clipe;
        if(applied.modo==='treinar'){
          trainId=applied.peca;loadArenaSettings();
        }
        if(isGame)setMode('cena');
        else if(applied.modo==='animar')chooseClip(clipId);
        else setMode(applied.modo);
        setProjection('3d');frameView(true);refresh();dirty=true;
        checkpoint=snapshot();store();dialog.close();
        status(isGame?'Fase pronta. Clique em Jogar.':'Direção aplicada. Ctrl+Z desfaz o plano inteiro.');
      }catch(e){
        if(checkpoint?.data===JSON.stringify(applied.projeto))restoreEdit('undo');else replaceProject(old);
        invalid(e);
      }
    }
    function show({demo=true}={}){
      if(blocked()){status('Primeiro encerre o treino, a exportação ou o teste do jogo.');return false;}
      stopPlayback();recordEdit();
      if(!dialog.open)dialog.showModal();
      clear(false);refreshIdentity();
      const pristine=base()===D.rev(D.normal(M.newProject()));
      U('modelo').value=pristine?'guardiao':'atual';U('atual').checked=!pristine;
      U('cor-rotulo').hidden=!pristine;U('gesto').value=pristine?'acenar':'respirar';U('jogo').checked=false;
      tab('simples');text('interp','');U('code').value='';
      if(demo&&pristine)predict(D.demo(project),{msg:'Exemplo de direção: um guardião, três planos e uma fase 3D.'});
      else {render(D.normal(project));write('Projeto atual. Escolha uma ação ou use a aba JSON.');}
      return true;
    }
    bind('abrir',()=>show());bind('close',()=>dialog.close());
    dialog.addEventListener('close',()=>{cancel();player?.pause();draft=null;visible=null;dirty=true;});
    bind('original',()=>{clear();U('code').value='';write('Prévia descartada. O projeto não mudou.');});
    bind('apply',onApply);
    for(const side of ['undo','redo'])bind(side,()=>{
      clear(false);restoreEdit(side);refreshIdentity();render(D.normal(project));U('code').value='';
      write(side==='undo'?'Ação desfeita.':'Ação refeita.');
    });
    bind('demo',()=>{U('modelo').value='guardiao';U('cor-rotulo').hidden=false;predict(D.demo(project));});
    let avatarSource=null;
    U('av').oninput=()=>{avatarSource=null;};
    function previewOld(data){
      try{
        const source=PonteAvatar.parse(data),plan=D.avatarPlan(project,source.code);
        avatarSource=source.code;U('modelo').value='viajante';U('cor-rotulo').hidden=true;U('jogo').checked=true;
        text('ficha-av',source.describe);
        predict(plan,{msg:source.name+' · interpretação 3D com roupa, sem copiar o desenho ou o atlas.'});
      }catch(e){text('ficha-av','Nenhuma alteração. '+explain(e));invalid(e);}
    }
    bind('preview-av',()=>previewOld(U('av').value));
    U('bruma-json').onchange=async e=>{
      const file=e.target.files[0];e.target.value='';if(!file)return;
      if(!/\.json$/i.test(file.name)||file.size>300000)return invalid(Error('Escolha o personagem.json extraído do pacote, até 300 kB.'));
      const b=base();try{
        const raw=await file.text();if(!dialog.open||base()!==b)return;
        previewOld(raw);
      }catch(e){invalid(e);}
    };
    U('peca').onchange=()=>{identify();if(!draft)render(D.normal(project));};
    U('modelo').onchange=()=>{
      U('cor-rotulo').hidden=['atual','viajante'].includes(U('modelo').value);
      if(U('modelo').value==='viajante')U('bruma').open=true;
    };
    bind('lock',()=>{
      if(draft||task)return;
      const d=project.direcao=D.read(project.direcao,project.parts,project.clips),s=family(selectedId()),l=new Set(d.travas);
      const turnOff=[...s].every(id=>l.has(id));for(const id of s)turnOff?l.delete(id):l.add(id);
      d.travas=[...l];edits();identify();buttons();text('rev','rev. '+base().slice(0,8));write(turnOff?'Proteção removida.':'Aparência e estrutura protegidas para novos planos da IA.');
    });
    function recipe(){
      const modelo=U('modelo').value;
      if(modelo==='viajante'){
        try{predict(D.avatarPlan(project,avatarSource||U('av').value,{gesto:U('gesto').value,camera:U('camera').value,jogo:U('jogo').checked}));}
        catch(e){invalid(e);}return;
      }
      try{predict(D.shortPlan(project,{modelo,gesto:U('gesto').value,camera:U('camera').value,cor:modelo==='atual'?'manter':U('cor').value,jogo:U('jogo').checked},selectedId()));}
      catch(e){invalid(e);}
    }
    bind('receita',recipe);
    bind('example',()=>{
      const id=selectedId();
      clear();U('code').value=JSON.stringify(D.shortPlan(project,{modelo:'atual',gesto:'flutuar',camera:'giro',cor:'manter',jogo:false},id),null,2);
      write('Exemplo editável: animar '+id+' sem trocar sua aparência. Valide para conferir.');
    });
    bind('setshot',()=>{
      const index=player.index,shot=visible?.direcao?.planos?.[index];if(!shot)return;
      const plan=structuredClone(draft?.plan??{base:base(),acoes:[]});
      const last=plan.acoes.findLast(o=>o.op==='plano'&&o.id===shot.id);
      if(last)Object.assign(last,shot);else plan.acoes.push({op:'plano',...shot});
      tab('json');clear();const box=U('code');box.value=JSON.stringify(plan,null,2);box.focus();
      const loc=box.value.lastIndexOf('"camera": "');if(loc>=0)box.setSelectionRange(loc+11,loc+11+shot.camera.length);
      box.scrollTop=box.scrollHeight;write('Edite o plano '+shot.id+' e valide novamente. A cena atual segue intacta.');
    });
    bind('check',()=>predict(U('code').value));bind('plan-save',()=>{if(draft)json(draft.plan,'direcao-plano');});
    bind('catalog',()=>json(catalog,'direcao-catalogo'));
    U('code').addEventListener('input',()=>{if(draft){clear();write('Novo texto: valide para conferir as mudanças.');}});
    bind('copy',async()=>{
      const s=D.prompt(project);
      try{await navigator.clipboard.writeText(s);write('Contexto copiado. Confira antes de compartilhar e acrescente o seu pedido no fim.');}
      catch{U('copy-block').hidden=false;U('copy-value').value=s;U('copy-value').select();write('Selecione e copie o contexto com Ctrl+C.');}
    });
    bind('savefilm',()=>{
      if(!visible)return;
      const p=structuredClone(visible);
      if(!p.direcao?.planos?.length){
        p.direcao=D.read(p.direcao,p.parts,p.clips);
        p.direcao.planos=[{id:'plano',foco:draft?.peca??selectedId(),clipe:draft?.clipe??clipId,segundos:3,camera:'orbita',zoom:1,legenda:''}];
      }
      save(exportarCinema(p),'text/html;charset=utf-8','filme-estudio.html');
    });
    bind('refs',()=>{
      const id=selectedId(),group=family(id),parts=project.parts.filter(q=>group.has(q.id)),rest=M.world(project.parts);
      const size=640,c=document.createElement('canvas');c.width=size*2;c.height=size*2+116;
      const previous=view.snapshot(),g=c.getContext('2d');g.fillStyle='#101f29';g.fillRect(0,0,c.width,c.height);
      const q=parts.find(q=>q.id===id);
      g.fillStyle='#d5edeb';g.font='600 27px system-ui';g.fillText(q.name,30,45,600);
      g.fillStyle='#94cec2';g.font='18px monospace';g.textAlign='right';g.fillText(id+' / '+base(),c.width-30,45);g.textAlign='left';
      try{
        const angles=[['frente','Frente'],['lado','Lateral direita'],['costas','Costas'],['esquerda','Lateral esquerda']];
        const cams=angles.map(([preset])=>{view.orient(preset);view.frameParts(parts,rest,[],true);return view.exportCamera();});
        const framing=Math.min(...cams.map(c=>c.framing));
        angles.forEach(([,name],i)=>{
          const x=i%2*size,y=Math.floor(i/2)*(size+24)+80;
          const img=view.captureFrame(parts,rest,size,false,{...cams[i],framing});
          g.fillStyle='#19303c';g.fillRect(x+10,y,size-20,size-8);g.drawImage(img,x,y);
          g.fillStyle='#aad5c9';g.font='17px monospace';g.fillText('0'+(i+1)+' / '+name,x+35,y+36);
        });
        c.toBlob(b=>b?SaidaPixel.download(b,'vistas-'+id+'.png'):write('Falha ao gravar o PNG.','error'),'image/png');
      }finally{view.restore(previous);dirty=true;}
    });
    function interpret(prompt,existing,target,answer){
      const {receita:r,corrigido,plano}=D.resolve(project,prompt,existing,target,answer);
      const msg=[r.modelo,r.gesto,r.camera,r.cor].map(pretty).join(' · ')+(r.jogo?' · Fase 3D':' · Só cena');
      text('interp',msg+(corrigido.length?'. Pedido priorizado em: '+corrigido.join(', ')+'.':''));
      predict(plano,{msg});
    }
    bind('offline',()=>{
      try{interpret(U('pedido').value.trim(),U('atual').checked,selectedId());}catch(e){invalid(e);}
    });
    bind('cancel',()=>{cancel();write('Pedido cancelado. Nenhuma mudança aplicada.');});
    bind('gerar',async()=>{
      clear();
      const prompt=U('pedido').value.trim(),existing=U('atual').checked,target=selectedId(),version=base();
      const port=Number(U('porta').value),model=U('nome-llm').value.trim();
      if(!Number.isInteger(port)||port<1024||port>65535||!model)return write('Confira o nome do modelo e a porta entre 1024 e 65535.','error');
      const token=++wanted,ctl=task=new AbortController();
      const timer=setTimeout(()=>ctl.abort(),90000);
      buttons();write('Aguardando a LLM local na porta '+port+'…');
      try{
        const body=D.inferPayload(prompt,existing,model);
        if(!U('schema').checked)delete body.response_format;
        const res=await fetch('http://127.0.0.1:'+port+'/v1/chat/completions',{
          method:'POST',mode:'cors',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store',
          headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:ctl.signal
        });
        if(!res.ok)throw Error('O servidor respondeu HTTP '+res.status+'. Confira o modelo e o suporte a JSON Schema.');
        const data=await res.json();if(token!==wanted)return;
        const content=data.choices?.[0]?.message?.content;
        if(typeof content!=='string'||content.length>8192)throw Error('Sem uma receita JSON curta. Tente interpretar sem modelo.');
        const value=content.replace(/<think>[\s\S]*?<\/think>/g,'').trim().replace(/^\x60\x60\x60(?:json)?\s*/i,'').replace(/\s*\x60\x60\x60$/,'');
        const answer=JSON.parse(value);
        if(base()!==version)throw Error('O projeto mudou durante o pedido. Confira novamente.');
        interpret(prompt,existing,target,answer);
      }catch(e){
        if(token!==wanted)return;
        const m=e.name==='AbortError'?'O servidor demorou mais de 90 segundos.':e instanceof TypeError?'Servidor local indisponível. Confira a porta e a permissão de origem (CORS).':e instanceof SyntaxError?'O modelo não enviou JSON válido. Ative JSON Schema.':explain(e);
        write(m+' Você pode interpretar sem modelo ou usar a aba JSON.','error');
      }finally{clearTimeout(timer);if(token===wanted){task=null;buttons();}}
    });
    // Rascunhos desatualizados não devem ser aprovados por acidente.
    for(const id of ['pedido','atual','modelo','gesto','camera','cor','jogo','peca']){
      U(id).addEventListener('input',()=>{if(task||draft){clear();write('O pedido mudou. Gere a prévia novamente.');}});
    }
    // Interface local: não cria portas nem recebe eventos de outras janelas.
    Object.defineProperty(window,'Direcao',{value:Object.freeze({
      contexto:(curto=false)=>D.summary(project,curto),
      catalogo:()=>D.catalog(),pedido:s=>D.prompt(project,s),
      projeto:()=>structuredClone(project),
      validar:input=>D.compile(project,input),
      prever:input=>dialog.open||show({demo:false})?predict(input):{ok:false,erro:'OCUPADO'},
      animar:(texto,usarAtual=false)=>D.resolve(project,texto,usarAtual,activeId).plano
    })});
  })();
