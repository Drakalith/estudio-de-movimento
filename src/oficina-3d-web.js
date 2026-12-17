  (() => {
    const D=Diretor,F=OficinaMalha,O=s=>$('oficina-'+s),dialog=$('oficina'),over=O('overlay');
    let view=null,draft=F.modelo('pessoa'),shape=null,temp=null,built=null,viewName='frente',counter=0,
      framePose=0,undoCraft=[],stamp=null,track=null,frames=null,origin='',hasPaint=false,initial=null,done=false;
    const ray=()=>frames;
    const colorNames={'metal-ilhos':'Ilhós',tecido:'Moletom',costura:'Costura',punho:'Punhos',bolso:'Bolso',capuz:'Capuz',cordao:'Cordões',calca:'Calça',barra:'Barra',sapato:'Tênis',sola:'Sola',cadarco:'Cadarços',pele:'Pele',labio:'Lábios',cabelo:'Cabelo',mecha:'Mechas',anel:'Contorno das íris',narina:'Sombras do rosto',cilios:'Cílios',reflet:'Luz dos fios',fios:'Fios',barba:'Barba','labio-luz':'Lábio inferior',olho:'Olhos',iris:'Íris',pupila:'Pupila',brilho:'Reflexos',sobrancelha:'Sobrancelhas',vidro:'Cor do espírito',aura:'Partículas'};
    const tell=v=>{O('status').textContent=v;};
    function suppressEdit(){return training||exporting||drag||!$('jogo-no-editor').hidden;}
    function selectType(type){
      draft=F.modelo(type);undoCraft=[];viewName='frente';framePose=0;initial=null;update(true);
    }
    function edit(op){
      const result=F.edit(draft,Array.isArray(op)?op:[op],corpoOficina);
      if(JSON.stringify(result)===JSON.stringify(draft))return;
      undoCraft.push(draft);if(undoCraft.length>40)undoCraft.shift();
      draft=result;update();
    }
    function baseProject(id='viajante-adulto',source=null){
      const s=source??D.normal(M.newProject()),clean=!source||D.rev(s)===D.rev(D.normal(M.newProject()));
      const q=F.create(s,id,draft,M,{clean}),clips=F.clips(M,id);
      if(draft.tipo==='pessoa'){
        for(const c of clips){
          let n=1,original=c.id;
          while(q.clips.some(k=>k.id===c.id))c.id=original+'-'+(++n);
          q.clips.push(c);
        }
        if(clean){q.name='Viajante adulto · Oficina 3D';q.scene.dimension='3d';q.game.player=id;
          q.game.idle=clips[0].id;q.game.motion=clips[1].id;
          q.scene.start={x:230,z:55,yaw:25,lift:0};q.scene.target={x:415,z:-88};}
      }else if(clean)q.name='Espírito de bruma · Oficina 3D';
      return D.normal(q);
    }
    function update(force=false){
      O('tipo').value=draft.tipo;
      const isBody=draft.tipo==='pessoa',region=O('regiao').value;
      O('costura').hidden=!isBody;O('perfil').hidden=isBody;
      O('descricao').textContent=isBody?'Moletom, calça e feições editáveis. A superfície acompanha o esqueleto do Estúdio.':'Anéis fechados em uma malha 3D. A luz da própria forma e as partículas são controles separados.';
      for(const key of Object.keys(draft.parametros??{}))if($('of-'+key))$('of-'+key).value=draft.parametros[key];
      for(const key of ['brilho','raio','particulas'])if(draft.fx)$('of-'+key).value=draft.fx[key];
      if(draft.fx)$('of-rosto').checked=draft.fx.rosto;
      if(draft.perfil)$('of-aneis').value=JSON.stringify(draft.perfil.aneis);
      built=baseProject(isBody?'viajante-adulto':'espirito');temp=built.parts[0];shape=F.baked(temp.malhaNativa,corpoOficina);
      O('regiao').replaceChildren(...shape.regiao.map(([v])=>new Option(colorNames[v]||v,v)));
      if(shape.regiao.some(([k])=>k===region))O('regiao').value=region;
      O('cor').value=draft.cores[O('regiao').value]??F.defs[O('regiao').value]??'#274b42';
      O('detalhes').textContent=shape.triangulos.toLocaleString('pt-BR')+' triângulos · '+(built.parts.length-1)+' articulações · '+shape.vertices.toLocaleString('pt-BR')+' vértices';
      O('undo').disabled=!undoCraft.length;
      tell('A prévia não muda o projeto antes de Aplicar.');stamp=null;if(force)draw(performance.now());
    }
    function draw(t){
      if(!dialog.open||!view||!temp)return;
      const ts=viewName==='corrida'?Math.floor(t/28):0;
      if(stamp===viewName+':'+ts&&draft.tipo==='pessoa')return;
      stamp=viewName+':'+ts;
      framePose=ts;
      const pose=draft.tipo==='pessoa'?F.poses(M,temp.id,ts,viewName==='corrida'?'corrida':'parado'):{};
      frames=M.world(built.parts,pose,0);
      const a={frente:[.12,.07,2.19],costas:[Math.PI-.19,.12,2.15],lado:[1.48,.14,2.16],retrato:[.39,.045,9.12],corrida:[.71,.16,2.1]}[viewName];
      const r=frames.get(temp.id),y=draft.tipo==='pessoa'?(viewName==='retrato'?r.y-25:temp.y+45):r.y+48;
      const x=r.x,z=r.z,lampOne=[x-48,y-39,z+68],lampTwo=[x+52,y-21,z-53];
      const lighting={haze:draft.tipo==='pessoa'?[.084,.132,.156]:[.038,.072,.104],glow:[1.34,.84,.55],lampOne,lampTwo};
      view.restore({center:[x,y,z],yaw:a[0]+counter,pitch:a[1],zoom:draft.tipo==='pessoa'?a[2]:a[2]*1.34,perspectiva:0,luz:lighting});
      // A prévia usa o mesmo visor e a mesma superfície que a cena e o HTML exportado.
      const shadow={id:'sombra-estudio',parent:null,w:70,h:1,d:51,shape:'esfera',color:'#18292d'};
      if(viewName!=='retrato'&&draft.tipo==='pessoa'){
        frames.set(shadow.id,{x,y:temp.y+129.7*draft.parametros.altura,z,basis:M.identity});
        view.renderScene([...built.parts,shadow],frames,[],false);
      }else view.renderScene(built.parts,frames,[],false);
    }
    const render=(t)=>{if(!dialog.open)return;draw(t);track=requestAnimationFrame(render);};
    function invoke(eq){try{return eq();}catch(e){tell(e.message);return {ok:false,mensagem:e.message};}}
    const bind=(id,fn)=>O(id).addEventListener('click',()=>invoke(fn));
    function setup(){
      if(suppressEdit())throw Error('Feche o jogo ou treino para editar formas.');
      if(!view){
        view=visor3D(O('webgl'),over);
        if(!view)throw Error('Ative WebGL para abrir a Oficina.');
        new ResizeObserver(()=>{stamp=null;view.resize();draw(performance.now());}).observe(over);
      }
      if(!dialog.open){
        stopPlayback();origin=D.rev(D.normal(project));
        const q=selected()?.malhaNativa?selected():project.parts.find(p=>p.malhaNativa);
        if(q){draft=F.spec(q.malhaNativa);initial=q.id;undoCraft=[];viewName='frente';}
        else initial=null;
        dialog.showModal();stamp=null;view.resize();update();track=requestAnimationFrame(render);
      }
    }
    bind('abrir',setup);bind('fechar',()=>dialog.close());
    dialog.addEventListener('close',()=>{cancelAnimationFrame(track);stamp=null;});
    O('tipo').onchange=e=>invoke(()=>selectType(e.target.value));
    O('regiao').onchange=()=>{const k=O('regiao').value;O('cor').value=draft.cores[k]??F.defs[k];};
    for(const k of ['ombros','cabeca','tecido','calca']){
      $('of-'+k).onchange=e=>invoke(()=>edit({op:'pessoa',campo:k,valor:e.target.valueAsNumber}));
    }
    for(const k of ['particulas','raio','brilho']){
      $('of-'+k).onchange=()=>invoke(()=>edit({op:'efeito',...Object.fromEntries(['brilho','raio','particulas'].map(key=>[key,$('of-'+key).valueAsNumber]))}));
    }
    $('of-rosto').onchange=e=>invoke(()=>edit({op:'efeito',...draft.fx,rosto:e.target.checked}));
    bind('pintar',()=>edit({op:'cor',regiao:O('regiao').value,cor:O('cor').value}));
    $('of-an-aplicar').onclick=()=>invoke(()=>edit({op:'perfil',perfil:{...draft.perfil,aneis:JSON.parse($('of-aneis').value)}}));
    $('of-puxar').onclick=()=>invoke(()=>edit({op:'puxar',vertice:$('of-v').valueAsNumber,delta:['x','y','z'].map(k=>$('of-'+k).valueAsNumber)}));
    bind('undo',()=>{if(undoCraft.length){draft=undoCraft.pop();update();}});
    for(const b of dialog.querySelectorAll('[data-of-view]'))b.onclick=()=>{viewName=b.dataset.ofView;counter=0;stamp=null;};
    bind('lousa',()=>{
      const shape=project.draft??selected()?.sculpt;
      if(!shape?.front||!shape?.side)throw Error('Primeiro desenhe frente e perfil em Criar → Lousa e nós.');
      const dim=Math.sqrt(shape.front.length);
      if(!Number.isInteger(dim)||dim<3||dim>64||shape.side.length!==dim*dim)throw Error('Lousa não reconhecida.');
      let rs=[];
      for(let i=0;i<dim;i++){
        const hit=s=>[...s.slice(dim*i,dim*(i+1))].flatMap((v,j)=>v!=='0'?[j]:[]);
        const a=hit(shape.front),b=hit(shape.side);
        if(!a.length||!b.length)continue;
        const span=xs=>(xs.at(-1)-xs[0]+1)*2,mid=xs=>(xs[0]+xs.at(-1)+1-dim)*1.9;
        rs.push([i*4,mid(a),mid(b),span(a),span(b)]);
      }
      if(rs.length>24)rs=rs.filter((_,i)=>i%2===0);
      if(rs.length<3)throw Error('Cubra ao menos três linhas nas duas vistas.');
      selectType('perfil');
      edit({op:'perfil',perfil:{lados:24,aneis:rs.map(([y,x,z,a,b])=>[y-rs[0][0],x,z,a,b])}});
      tell('O volume foi reconstruído dos contornos da Lousa. Não é a textura do desenho.');
    });
    function apply(){
      if(suppressEdit())throw Error('Encerre treino/jogo e aplique novamente.');
      const before=D.normal(project);
      if(D.rev(before)!==origin)throw Error('O projeto mudou enquanto a Oficina estava aberta. Reabra a prévia.');
      const stem=draft.tipo==='pessoa'?'viajante-adulto':'espirito';
      const id=before.parts.some(p=>p.id===stem)?stem+'-'+Date.now().toString(36).slice(-4):stem;
      const existing=initial&&before.parts.find(p=>p.id===initial&&p.malhaNativa?.tipo===draft.tipo);
      let newOne=before, chosen=id;
      if(existing){
        const all=M.descendants(before.parts,existing.id);
        if(before.direcao?.travas.some(u=>all.has(u)))throw Error('O conjunto está protegido em Direção IA. Desproteja antes de alterar.');
        if(existing.malhaNativa.parametros?.altura!==draft.parametros?.altura)throw Error('Altura altera os pontos do esqueleto. Crie outra cópia para mudar essa proporção.');
        existing.malhaNativa=F.spec(draft);chosen=existing.id;
      }else newOne=baseProject(id,before);
      recordEdit();replaceProject(D.normal(newOne));select(chosen);setMode('criar');setProjection('3d');frameView(false);
      refresh();dirty=true;checkpoint=snapshot();store();dialog.close();
      status('Forma aplicada. Ctrl+Z desfaz; o projeto original pode ser preservado baixando a forma como novo projeto.');
    }
    bind('apply',apply);
    const write=(data,type,name)=>SaidaPixel.download(new Blob([data],{type}),name);
    bind('save',()=>write(JSON.stringify(built,null,2)+'\n','application/json',temp.id+'.movimento.json'));
    bind('obj',()=>{
      const str=['# Forma da Oficina 3D, sem esqueleto. Metros, eixo Y para cima.','# Mantenha o JSON nativo para modificar e animar.'];
      for(const {p} of shape.points)str.push('v '+[p[0]/100,-p[1]/100,p[2]/100].map(x=>x.toFixed(6)).join(' '));
      let last='';
      for(const f of shape.faces){
        if(last!==f.reg){last=f.reg;str.push('g '+f.reg);}
        str.push('f '+[f.inds[0]+1,f.inds[2]+1,f.inds[1]+1].join(' '));
      }
      write(str.join('\n')+'\n','text/plain',temp.id+'.obj');
    });
    function hit(e){
      if(!frames)return;const b=over.getBoundingClientRect(),X=e.clientX-b.left,Y=e.clientY-b.top;
      const data=F.transform(temp,M,shape,frames),ps=shape.points.map((p,i)=>view.project({x:data[i*6],y:data[i*6+1],z:data[i*6+2]}));
      let result=null,min=-Infinity;
      for(const f of shape.faces){
        const [a,b,c]=f.inds.map(i=>ps[i]);
        const det=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);
        if(Math.abs(det)<.01)continue;
        const u=((b.y-c.y)*(X-c.x)+(c.x-b.x)*(Y-c.y))/det;
        const v=((c.y-a.y)*(X-c.x)+(a.x-c.x)*(Y-c.y))/det;const w=1-u-v;
        if(Math.min(u,v,w)<0)continue;
        const z=u*a.z+v*b.z+w*c.z;if(z>min){min=z;result=f;}
      }
      if(result){const {i,inds}=result;
        $('of-v').value=inds[0];edit({op:'pintar',face:i,cor:O('cor').value});
        tell('Face '+i+' pintada. Vértice '+inds[0]+' selecionado para ajustar.');
      }
    }
    let x=null;
    over.onpointerdown=e=>{if(O('face').checked){invoke(()=>hit(e));return;}over.setPointerCapture(e.pointerId);x=e.clientX;};
    over.onpointermove=e=>{if(x!==null){counter+=(e.clientX-x)*.008;x=e.clientX;stamp=null;}};
    over.onpointercancel=over.onpointerup=()=>{x=null;};
    window.Oficina3D=Object.freeze({
      abrir:tipo=>invoke(()=>{setup();if(tipo)selectType(tipo);return {ok:true};}),
      prever:(ops)=>invoke(()=>{setup();edit(ops);return {ok:true,triangulos:shape.triangulos};}),
      estado:()=>({amostra:structuredClone(draft),malha:shape?{triangulos:shape.triangulos,vertices:shape.vertices,regioes:shape.regiao,base:origin}:null}),
      projeto:()=>built&&structuredClone(built)
    });
  })();
