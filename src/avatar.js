'use strict';
// Tradutor de dados (não de código). As formas 3D e as cores padrão abaixo são
// interpretações próprias. Não incorporam sprites, atlas, pele nem scripts externos.
const PonteAvatar=(()=>{
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const obj=o=>o&&typeof o==='object'&&!Array.isArray(o);
  const check=(ok,msg)=>{if(!ok)throw new Error(msg);};
  const labels=[['curto','preso'],['escura','média','clara'],['preto','castanho','ruivo escuro','loiro','platinado','ruivo','laranja','azul','verde'],['azul','branca','verde','verde clara','vermelha','roxa','amarela'],['marinho','vinho','marrom','cinza','azul claro']];
  const pal=[
    ['#854c32','#ce8b61','#edbc96'],
    ['#211e2d','#63392d','#8a3f39','#efba53','#ddd9d3','#c45432','#ea8830','#315a93','#417855'],
    ['#346bab','#f4eade','#369071','#9ac763','#c9444c','#8855a1','#e3ac42'],
    ['#283958','#62354b','#72533d','#565b63','#698fba']];
  function av(raw){
    check(Array.isArray(raw)&&raw.length===5,'O código av precisa de cinco números.');
    return raw.map((v,i)=>{check(Number.isInteger(v)&&v>=0&&v<labels[i].length,'Número '+(i+1)+': use de 0 a '+(labels[i].length-1)+'.');return v;});
  }
  function plainName(v){
    check(v===undefined||typeof v==='string','Nome de personagem inválido.');
    const name=(v??'Viajante').trim().slice(0,40);
    check(name&&!/[\u0000-\u001f<>]/.test(name),'Use um nome sem marcação.');return name;
  }
  function color(v,base){
    if(v===undefined)return base;
    check(typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v),'Use cores #RRGGBB.');return v.toLowerCase();
  }
  function number(m,k,lo,hi){
    if(!own(m,k))return 100;
    const v=m[k];check(Number.isFinite(v)&&v>=lo&&v<=hi,'Proporção inválida: '+k+'.');return v;
  }
  function translate(data){
    check(obj(data),'Informe o código av ou um personagem da Bancada.');
    if(own(data,'av')){
      check(Object.keys(data).every(k=>k==='av'||k==='name'),'Além de av, só o campo name é aceito.');
      const a=av(data.av),name=plainName(data.name);
      return {source:'av',name,code:{av:a,...(data.name?{name}:{})},
        hair:labels[0][a[0]],skin:pal[0][a[1]],hairColor:pal[1][a[2]],shirt:pal[2][a[3]],pants:pal[3][a[4]],eyes:'#33252b',
        height:1,head:1,width:1,legs:1,cape:false,missing:false,describe:a.map((n,i)=>labels[i][n]).join(' · ')};
    }
    check(data.schema==='brumaforte.personagem'&&data.version===1,'Esperado personagem.json no formato brumaforte.personagem v1.');
    check(data.kind==='human','A importação aceita apenas o humanoide da Bancada, não a forma livre.');
    const m=data.model,name=plainName(data.name);check(obj(m),'O arquivo não tem descrição do corpo.');
    const hair=m.hair??'curto',outfit=m.outfit??'nenhuma';
    check(['raspado','curto','preso','solto'].includes(hair),'Cabelo incompatível.');
    check(['nenhuma','capa','conjunto','conjunto-capa'].includes(outfit),'Traje incompatível.');
    check(m.withoutArm===undefined||typeof m.withoutArm==='boolean','Estado do braço inválido.');
    const model={height:number(m,'height',72,120),head:number(m,'head',73,129),trunk:number(m,'trunk',87,128),legs:number(m,'legs',73,125),
      hair,hairColor:color(m.hairColor,'#57372e'),eyeColor:color(m.eyeColor,'#52362a'),skin:color(m.skin,'#c9825c'),outfit,withoutArm:!!m.withoutArm};
    const code={schema:'brumaforte.personagem',version:1,kind:'human',name,model};
    return {name,source:'bancada',code,hair,skin:model.skin,hairColor:model.hairColor,shirt:'#2b7b81',pants:'#293a52',eyes:model.eyeColor,
      height:model.height/100,head:model.head/100,width:model.trunk/100,legs:model.legs/100,cape:outfit.includes('capa'),missing:model.withoutArm,
      describe:'Bancada · proporções, cabelo, cores e braços. Figurino 3D simplificado.'};
  }
  function parse(value){
    if(typeof value==='string'){
      check(value.length<=300000,'O limite de leitura é 300 kB.');
      const s=value.trim();
      if(/^\d+(\s*[,; ]\s*\d+){4}$/.test(s))value={av:s.split(/[,; ]+/).map(Number)};
      else{try{value=JSON.parse(s);}catch{throw Error('Cole os cinco números de av ou escolha o personagem.json extraído do ZIP.');}}
    }
    if(Array.isArray(value))value={av:value};return translate(value);
  }
  function create(input,root,pos,add){
    const a=translate(input),M=Movimento,bones={},scale=a.height,w=a.width,h=a.head,leg=a.legs;
    const [x,y,z]=pos,ink='#232d3c',trim='#e6b875',boot='#5a3f33',lining='#664133';
    const round=n=>Math.round(n*100)/100;
    const s=n=>round(n*scale),len=n=>Math.max(6,s(n));
    const piece=(id,name,parent,xyz,size,shape,col,r=0,mat='plastico')=>{
      const key=id?root+'-'+id:root,pid=parent===null?null:parent?root+'-'+parent:root;
      const v=id?xyz.map(s):[x,y,z],dims=size.map(len);
      const q={...M.part(key,name,pid,v[0],v[1],dims[0],dims[1],shape,col,r),z:v[2],d:dims[2],material:mat};
      add(q);if(id)bones[id]=key;return q;
    };
    piece('',a.name,null,[0,0,0],[48*w,58,35],'capsula',a.shirt);
    piece('gola','Gola','',[0,-2,1],[30*w,10,24],'capsula',ink);
    piece('cinto','Cinto','',[0,45,0],[50*w,10,37],'capsula',lining);
    piece('fivela','Fivela','',[0,46,18],[12,8,6],'caixa',trim);
    piece('pescoco','Pescoço','',[0,-10,0],[18,18,17],'capsula',a.skin);
    piece('cabeca','Rosto','',[0,-52*h-5,0],[60*h,54*h,48*h],'capsula',a.skin);
    if(a.hair!=='raspado'){
      piece('cabelo','Cabelo','cabeca',[0,-6*h,-3*h],[66*h,25*h,52*h],'capsula',a.hairColor);
      piece('nuca','Nuca','cabeca',[0,4*h,-15*h],[59*h,(a.hair==='solto'?63:31)*h,24*h],'capsula',a.hairColor);
      piece('franja','Franja','cabeca',[-12*h,5*h,18*h],[31*h,17*h,13*h],'capsula',a.hairColor,17);
      if(a.hair==='preso'){
        piece('laco','Laço','cabeca',[0,1*h,-27*h],[16*h,15*h,18*h],'elipse',trim);
        piece('rabo','Cabelo preso','laco',[0,7*h,-6*h],[21*h,48*h,17*h],'capsula',a.hairColor,-11);
      }
    }
    for(const [tag,b] of [['e',-1],['d',1]]){
      const side=tag==='e'?'E':'D';
      piece('olho-'+tag,'Olho '+side,'cabeca',[b*12*h,25*h,22.2*h],[7*h,10*h,6*h],'capsula',a.eyes);
      piece('orelha-'+tag,'Orelha '+side,'cabeca',[b*29*h,24*h,0],[9*h,13*h,8*h],'elipse',a.skin);
      if(a.hair!=='raspado')piece('mecha-'+tag,'Mecha '+side,'cabeca',[b*26*h,7*h,6*h],[12*h,22*h,17*h],'capsula',a.hairColor);
      if(!(a.missing&&tag==='d')){
        piece('braco-'+tag,'Braço '+side,'',[b*(22*w+5),6,0],[15,36,17],'capsula',a.shirt,-b*8);
        piece('ombro-'+tag,'Ombro '+side,'braco-'+tag,[0,-1,0],[18,18,20],'capsula',a.shirt);
        piece('punho-'+tag,'Punho '+side,'braco-'+tag,[0,28,0],[17,9,18],'capsula',ink);
        piece('mao-'+tag,'Mão '+side,'braco-'+tag,[0,34,0],[17,19,17],'elipse',a.skin);
      }
      piece('perna-'+tag,'Perna '+side,'',[b*12*w,50,0],[20*w,43*leg,21],'capsula',a.pants);
      piece('pe-'+tag,'Bota '+side,'perna-'+tag,[0,34*leg,4],[22*w,18,30],'capsula',boot);
      piece('sola-'+tag,'Sola '+side,'pe-'+tag,[0,13,0],[23*w,7,31],'capsula',ink,0,'borracha');
    }
    piece('alca','Alça','',[14*w,8,16],[8,44,8],'caixa',lining,32);
    piece('pochete','Bolsa','',[-13*w,34,18],[21,15,12],'capsula',boot);
    piece('broche','Fecho','pochete',[0,3,6],[7,7,6],'losango',trim);
    if(a.cape)piece('capa','Capa','',[0,0,-20],[55*w,80,9],'escudo','#883e3f');
    return {id:root,modelo:'viajante',bones,origem:a.code};
  }
  return Object.freeze({parse,translate,create});
})();
