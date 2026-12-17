
// Escopo: modelos articulados da Direção. Não converte uma peça livre do usuário
// em membro por semelhança de nome. Só um rig conhecido fornece os papéis.
const CorpoDiretor=(()=>{
  const axes=['rx','ry','r'],channels=['x','y','z',...axes];
  const limits={
    braco:[27,0,9],perna:[28,0,4],pe:[15,0,3],
    asa:[16,22,9],joelho:[125,0,0],cotovelo:[110,0,15],cabeca:[22,46,12],fixo:[0,0,0]
  };
  function bind(parts,clips,d){
    for(const base of parts.filter(p=>p.malhaNativa?.tipo==='pessoa')){
      base.papelRig='raiz';
      for(const [tag] of OficinaMalha.bones.slice(1)){
        const p=parts.find(p=>p.id===OficinaMalha.idFor(base.id,tag));
        if(!p)continue;
        const raw=tag.replace(/-(e|d)$/,'');
        const role={ombro:'braco',perna:'perna',pe:'pe',joelho:'joelho',cotovelo:'cotovelo',cabeca:'cabeca'}[raw];
        p.papelRig=role??'fixo';
      }
    }
    for(const rig of d?.rigs??[]){
      if(!['guardiao','vaga-lume','farol','viajante'].includes(rig.modelo))continue;
      const family=Movimento.descendants(parts,rig.id);
      for(const q of parts){
        if(!family.has(q.id))continue;
        const role=Object.keys(rig.bones).find(k=>rig.bones[k]===q.id);
        const name=role?.replace(/-(d|e)$/,'');
        q.papelRig=q.id===rig.id?'raiz':['braco','perna','pe','asa'].includes(name)?name:'fixo';
      }
    }
    for(const c of clips){
      if(c.origin!=='treino')continue;
      const target=parts.find(q=>q.id===c.objective?.part);
      if(!target?.papelRig)continue;
      const problem=check(parts,c.tracks,target.id);
      if(problem)c.diagnostico=problem;
    }
  }
  function bodies(parts,id){
    const root=parts.find(p=>p.id===id);
    if(!root?.papelRig)return parts;
    const family=Movimento.descendants(parts,id);
    return parts.map(q=>family.has(q.id)&&q.papelRig==='fixo'?{...q,fixed:true}:q);
  }
  function axis(part,key){
    const r=limits[part.papelRig],i=axes.indexOf(key);
    return r&&i!==-1?[-r[i],r[i]]:null;
  }
  function check(parts,tracks,id){
    if(!parts.some(p=>p.id===id&&p.papelRig==='raiz'))return '';
    const family=Movimento.descendants(parts,id);
    for(const p of parts){
      if(!family.has(p.id))continue;
      for(const key of tracks[p.id]??[]){
        if(channels.some(k=>!Number.isFinite(key[k])))return 'Transformação inválida em '+p.name+'.';
        if(p.id===id){
          if(Math.hypot(key.rx,key.r)>22.01)return 'Inclinação acima do limite de estabilidade.';
          continue;
        }
        if(Math.hypot(key.x,key.y,key.z)>.00001)return 'Encaixe deslocado: '+p.name+'.';
        const lim=limits[p.papelRig];
        if(lim&&axes.some((k,i)=>Math.abs(key[k])>(p.fixed?0:lim[i])+.001))return 'Encaixe fora do limite: '+p.name+'.';
      }
    }
    return '';
  }
  return Object.freeze({bind,bodies,axis,check});
})();
