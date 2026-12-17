'use strict';
// Uma oficina em centímetros: perfil e vértices locais, grupos de faces, ancoragem em juntas do motor.
const OficinaMalha=(()=>{
  const tau=2*Math.PI, lerp=(a,b,t)=>a+(b-a)*t, clean=(s,n=32)=>typeof s==='string'&&s.length>=1&&s.length<=n&&/^[a-z][a-z0-9-]*$/.test(s)&&!Object.hasOwn(Object.prototype,s),
    int=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi,num=(n,lo,hi)=>Number.isFinite(n)&&n>=lo&&n<=hi,clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),
    cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
    sub=(a,b)=>a.map((v,i)=>v-b[i]), unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l);}, add=(a,b)=>a.map((v,i)=>v+b[i]);
  function check(yes,msg){if(!yes)throw Error('Oficina 3D: '+msg+'.');}
  function fields(o,names,label){
    check(o&&typeof o==='object'&&!Array.isArray(o)&&[null,Object.prototype].includes(Object.getPrototypeOf(o)),label+' inválido');
    check(Object.keys(o).every(k=>names.includes(k)),label+' tem campo desconhecido');
  }
  function tint(v){check(typeof v==='string'&&/^#[0-9a-fA-F]{6}$/.test(v),'cor inválida (use #RRGGBB)');return v.toLowerCase();}
  function vec(v,min,max){check(Array.isArray(v)&&v.length===3&&v.every(x=>num(x,min,max)),'vetor fora do limite');return [...v];}
  const defs={
    tecido:'#395e49',costura:'#2b453b',punho:'#3a554a',bolso:'#3c6555',capuz:'#3d6252',cordao:'#b4ab92',
    calca:'#666760',barra:'#515653',sapato:'#66867f',sola:'#b9c7ba',cadarco:'#c5cbc1',
    pele:'#d19b7f',labio:'#8e5b4a',cabelo:'#625042',mecha:'#775e48',fios:'#795f4b',barba:'#9a7565',olho:'#e7d9c0',iris:'#667163',pupila:'#2e2b28',
    anel:'#413829',cilios:'#4e3029',narina:'#633a32','labio-luz':'#cb826c',reflet:'#714930','metal-ilhos':'#896e52',brilho:'#f6edd9',sobrancelha:'#51392e',vidro:'#3edace',aura:'#62e4dd'
  };
  const specDefault={
    pessoa:{v:1,tipo:'pessoa',retrato:2,parametros:{ombros:1,cabeca:1,tecido:1,calca:1,altura:1},cores:{},ajustes:[],pincel:[]},
    perfil:{v:1,tipo:'perfil',perfil:{lados:20,aneis:[[0,0,0,3,3],[6,0,0,13,11],[17,0,0,18,15],[30,0,0,17,15],[43,1,0,12,11],[58,3,0,8.5,7.5],[73,7,2,5.2,4.3],[88,16,3,2.9,2.2],[96,22,5,.7,.6]]},fx:{brilho:.66,raio:20,particulas:34,rosto:true},cores:{},ajustes:[],pincel:[]}
  };
  const bones=[['',null,[0,44,0] ],['pescoco','',[0,29,0] ],['cabeca','pescoco',[0,19,0] ],
    ['ombro-e','',[-20,40,0] ],['cotovelo-e','ombro-e',[-26,64,0] ],['mao-e','cotovelo-e',[-30,91,0] ],
    ['ombro-d','',[20,40,0] ],['cotovelo-d','ombro-d',[26,64,0] ],['mao-d','cotovelo-d',[30,91,0] ],
    ['quadril','',[0,94,0] ],['perna-e','quadril',[-10,92,0] ],['joelho-e','perna-e',[-10,128,1] ],['pe-e','joelho-e',[-10,158,0] ],
    ['perna-d','quadril',[10,92,0] ],['joelho-d','perna-d',[10,128,1] ],['pe-d','joelho-d',[10,158,0] ]];
  const joints=Object.fromEntries(bones.map((v,i)=>[v[0],i]));
  const regions=['tecido','costura','punho','bolso','capuz','cordao','calca','barra','sapato','sola','cadarco','pele','labio','cabelo','mecha','fios','barba','olho','iris','pupila','brilho','sobrancelha','vidro','aura','anel','cilios','narina','labio-luz','reflet','metal-ilhos'];
  const idFor=(base,tag)=>tag?base+'-'+tag:base;
  function spec(raw){
    const type=raw?.tipo;
    check(raw?.v===1&&['perfil','pessoa'].includes(type),'formato de malha inválido');
    fields(raw,['v','tipo','parametros','perfil','fx','cores','ajustes','pincel','retrato'],'malha');
    const c=raw.cores??{},params=raw.parametros??{};
    fields(c,regions,'cores');
    const out={v:1,tipo:type};
    if(raw.retrato!==undefined){check(type==='pessoa'&&raw.retrato===2,'versão de retrato inválida');out.retrato=2;}
    if(type==='pessoa'){
      fields(params,['ombros','cabeca','tecido','calca','altura'],'parâmetros');
      out.parametros={};
      for(const [k,d] of Object.entries(specDefault.pessoa.parametros)){
        const v=params[k]??d,max=k==='altura'?1.08:k==='tecido'?1.34:1.20,min=k==='altura'?.93:k==='tecido'?.73:.83;
        check(num(v,min,max),'ajuste de '+k+' fora do limite');out.parametros[k]=+v.toFixed(4);
      }
    }else{
      const p=raw.perfil??specDefault.perfil.perfil,fx=raw.fx??specDefault.perfil.fx;
      fields(p,['lados','aneis'],'perfil');fields(fx,['brilho','raio','particulas','rosto'],'efeitos');
      check(int(p.lados,8,40)&&Array.isArray(p.aneis)&&p.aneis.length>=3&&p.aneis.length<=24,'use 3–24 anéis e 8–40 lados');
      let y=-1;
      out.perfil={lados:p.lados,aneis:p.aneis.map(a=>{
        check(Array.isArray(a)&&a.length===5&&num(a[0],0,180)&&a[0]>y&&a.slice(1,3).every(x=>num(x,-76,76))&&a.slice(3).every(x=>num(x,.1,64)),'anel deve ser [altura,x,z,raioX,raioZ], em ordem');
        y=a[0];return a.map(x=>+x.toFixed(4));
      })};
      const a=fx.brilho??0,b=fx.raio??0,d=fx.particulas??0;
      check(num(a,0,1)&&num(b,0,28)&&int(d,0,64),'intensidade de efeito fora do limite');
      check(fx.rosto===undefined||typeof fx.rosto==='boolean','rosto inválido');out.fx={brilho:a,raio:b,particulas:d,rosto:fx.rosto===true};
    }
    out.cores=Object.fromEntries(Object.entries(c).sort().map(([k,v])=>[k,tint(v)]));
    out.ajustes=readBrush(raw.ajustes,384,'ajustes',['v','delta'],a=>{
      check(int(a.v,0,14999),'índice do vértice inválido');return {v:a.v,delta:vec(a.delta,-12,12)};
    },'v');
    out.pincel=readBrush(raw.pincel,512,'pintura',['face','cor'],a=>{
      check(int(a.face,0,29999),'índice da face inválido');return {face:a.face,cor:tint(a.cor)};
    },'face');
    return out;
  }
  function readBrush(os,max,name,keys,f,key){
    os=os??[];
    check(Array.isArray(os)&&os.length<=max,'muitas operações de '+name);
    const map=new Map();
    for(const a of os){fields(a,keys,name);const o=f(a);map.set(o[key],o);}
    return [...map.values()].sort((a,b)=>a[key]-b[key]);
  }
  function make(){
    const vertices=[],faces=[];
    const v=(p,tag,t=0,tag2=tag)=>{vertices.push({p,tag,tag2,t:clamp(t,0,1)});return vertices.length-1;};
    const face=(a,b,c,reg)=>faces.push({a,b,c,reg});
    function strip(a,b,reg,skip){
      check(a.length===b.length,'contornos com número de lados diferente');
      for(let j=0;j<a.length;j++){
        const k=(j+1)%a.length;
        if(skip?.has(j))continue;
        face(a[j],a[k],b[k],reg);face(a[j],b[k],b[j],reg);
      }
    }
    function close(ring,reg,tag,top){
      const p=ring.map(i=>vertices[i].p).reduce(add,[0,0,0]).map(v=>v/ring.length),n=v(p,tag);
      for(let j=0;j<ring.length;j++){
        const k=(j+1)%ring.length;top?face(n,ring[k],ring[j],reg):face(n,ring[j],ring[k],reg);
      }
    }
    function ring(row,n,ta,effect){
      const [y,x,z,rX,rZ,angle=0]=row;
      return Array.from({length:n},(_,j)=>{
        const a=j/n*tau,cos=Math.cos(a),sin=Math.sin(a);
        const p=[x+sin*rX*Math.cos(angle),y+sin*rX*Math.sin(angle),z+cos*rZ];
        const q=effect?effect(p,a,j):p,[tag,t,tag2]=ta?.(q)??['',0,''];
        return v(q,tag,t,tag2);
      });
    }
    function loft(rows,n,reg,opt={}){
      const r=rows.map((row,i)=>ring(row,n,opt.tag,(p,a,j)=>opt.fx?opt.fx(p,a,j,i):p));
      for(let i=1;i<r.length;i++)strip(r[i-1],r[i],Array.isArray(reg)?reg[i-1]:reg,opt.omit?.[i]);
      if(opt.closed!==false){
        close(r[0],Array.isArray(reg)?reg[0]:reg,vertices[r[0][0]].tag,true);
        close(r.at(-1),Array.isArray(reg)?reg.at(-1):reg,vertices[r.at(-1)[0]].tag,false);
      }
      return r;
    }
    function egg(x,y,z,w,h,d,reg,tag='',rotate=0,n=14,lat=7){
      const rows=[];
      for(let i=0;i<=lat;i++){
        const u=.014+i*(1-.028)/lat,a=u*Math.PI,k=Math.sin(a);
        rows.push([y+(1-Math.cos(a))*h/2,x,z,k*w,k*d]);
      }
      return loft(rows,n,reg,{tag:()=>[tag],fx:p=>{
        const a=p[0]-x,b=p[1]-y-h/2;
        return [x+a*Math.cos(rotate)-b*Math.sin(rotate),y+h/2+b*Math.cos(rotate)+a*Math.sin(rotate),p[2]];
      }});
    }
    // Tubo orientável para costura, cadarço e adereços. Perfis são malhas fechadas.
    function tube(path,r,reg,tag='',n=8,aspect=1){
      const rings=path.map((p,i)=>{
        const d=unit(sub(path[Math.min(i+1,path.length-1)],path[Math.max(i-1,0)]));
        const x=unit(cross(d,Math.abs(d[2])>.91?[0,1,0]:[0,0,1])),z=cross(x,d);
        const w=Array.isArray(r)?r[i]:r;
        return Array.from({length:n},(_,j)=>{
          const a=j/n*tau,point=p.map((q,k)=>q+w*(Math.sin(a)*x[k]+Math.cos(a)*z[k]*aspect));
          return v(point,tag);
        });
      });
      for(let j=1;j<rings.length;j++)strip(rings[j-1],rings[j],reg);
      close(rings[0],reg,tag,true);close(rings.at(-1),reg,tag,false);
    }
    return {vertices,faces,v,face,ring,strip,close,loft,egg,tube};
  }
  function shell(raw,moduleBody){
    const m=make();
    if(raw.tipo==='pessoa'){
      check(typeof moduleBody==='function','forma humana indisponível');
      moduleBody(raw,m);
    }else{
      const p=raw.perfil;
      const rows=[];
      function interp(a,b,c,d,t){return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);}
      for(let i=0;i<p.aneis.length-1;i++){
        const a=p.aneis[Math.max(0,i-1)],b=p.aneis[i],c=p.aneis[i+1],d=p.aneis[Math.min(p.aneis.length-1,i+2)];
        for(const t of [0,1/3,2/3])rows.push(b.map((x,j)=>j===0?lerp(b[0],c[0],t):j>2?clamp(interp(a[j],x,c[j],d[j],t),.1,64):interp(a[j],x,c[j],d[j],t)));
      }
      rows.push(p.aneis.at(-1));
      m.loft(rows,p.lados,'vidro',{fx:(p,a,j,i)=>{
        const noise=(Math.sin(a*3+i*.58)*.018+Math.cos(a*2-i*.45)*.014);
        return [p[0]+Math.sin(a)*noise*p[0],p[1],p[2]+Math.cos(a)*noise*p[2]];
      }});
      if(raw.fx.rosto){
        const wide=p.aneis.reduce((a,b)=>b[3]>a[3]?b:a),[y,x,z,rx,rz]=wide;
        for(const s of [-1,1]){
          m.egg(x+s*rx*.36,y-2,z+rz*.91,rx*.105,4.15,.64,'pupila','',0,12,7);
          m.egg(x+s*rx*.36-.40,y-1.16,z+rz*.944,.55,1.13,.30,'brilho','',0,9,5);
        }
        m.tube([[x-2.05,y+4.5,z+rz*.982],[x,y+5.95,z+rz*.995],[x+2.03,y+4.5,z+rz*.982]],[.26,.38,.26],'pupila','',7);
      }
    }
    for(const a of raw.ajustes){
      check(a.v<m.vertices.length,'vértice não existe na malha atual');
      m.vertices[a.v].p=add(m.vertices[a.v].p,a.delta);
    }
    for(const a of raw.pincel)check(a.face<m.faces.length,'face não existe na malha atual');
    return m;
  }
  function baked(raw,shape){
    const m=shell(raw,shape),N=m.vertices.map(()=>[0,0,0]), colors=new Map(raw.pincel.map(p=>[p.face,p.cor]));
    const group=new Map(),groupReg=new Map(), palette=Object.assign({},defs,raw.cores);
    const divisions=new Map();
    const nearest=[];
    for(const [i,f] of m.faces.entries()){
      const j=[f.a,f.b,f.c],n=cross(sub(m.vertices[f.b].p,m.vertices[f.a].p),sub(m.vertices[f.c].p,m.vertices[f.a].p));
      if(Math.hypot(...n)<1e-7)continue;
      for(const k of j)N[k]=add(N[k],n);
      const color=colors.get(i)??palette[f.reg];check(color,'grupo de faces desconhecido');
      const mat=color+':'+f.reg;
      if(!group.has(mat)){group.set(mat,[]);groupReg.set(mat,f.reg);}
      group.get(mat).push(...j);nearest.push({i,inds:j,reg:f.reg,color});
      if(!divisions.has(f.reg))divisions.set(f.reg,i);
    }
    // Decorações muito finas podem unir linhas; não exportar normais nulas ou NaN.
    for(let i=0;i<N.length;i++)if(Math.hypot(...N[i])<1e-8)N[i]=[0,0,1];
    check(m.vertices.length<=15000&&m.faces.length<=30000,'molde acima do orçamento de vértices ou faces');
    const sample=i=>m.vertices[i].p;
    return {points:m.vertices,faces:nearest,normals:N.map(unit),groups:[...group.entries()].map(([c,i])=>({cor:c.slice(0,7),ids:new Uint16Array(i),reg:groupReg.get(c)})),
      indices:new Uint16Array(nearest.flatMap(f=>f.inds)),
      regiao:[...divisions.entries()],vertices:m.vertices.length,triangulos:nearest.length,sample};
  }
  function transform(base,M,source,frames,filter=false){
    const s=base.malhaNativa,b=frames.get(base.id);if(!b)return null;
    const framesFor=tag=>frames.get(idFor(base.id,tag))??b,r0=bones[0][2];
    const shape=s.tipo==='pessoa'?s.parametros.altura:1,rig=s.tipo==='pessoa';
    const ds=(tag,p)=>{
      if(!rig)return p;
      const o=bones[joints[tag]??0][2];
      return [(p[0]-o[0])*shape,(p[1]-o[1])*shape,(p[2]-o[2])*shape];
    };
    const transformVec=(n,w)=>[w.basis[0][0]*n[0]+w.basis[1][0]*n[1]+w.basis[2][0]*n[2],
      w.basis[0][1]*n[0]+w.basis[1][1]*n[1]+w.basis[2][1]*n[2],
      w.basis[0][2]*n[0]+w.basis[1][2]*n[1]+w.basis[2][2]*n[2]];
    const data=new Float32Array(source.vertices*6);
    const blink=clamp(Number(filter?.piscar)||0,0,1);
    for(const [i,v] of source.points.entries()){
      const a=framesFor(v.tag),c=framesFor(v.tag2),alpha=v.tag===v.tag2?0:v.t;
      const p0=M.point(a,...ds(v.tag,v.p)),p1=alpha?M.point(c,...ds(v.tag2,v.p)):p0,p=['x','y','z'].map(k=>lerp(p0[k],p1[k],alpha));
      if(blink&&v.piscar)for(let j=0;j<3;j++)p[j]+=blink*v.piscar*shape*a.basis[1][j];
      const na=transformVec(source.normals[i],a),nb=alpha?transformVec(source.normals[i],c):na,n=unit(na.map((x,j)=>lerp(x,nb[j],alpha)));
      data.set(p,i*6);data.set(n,i*6+3);
    }
    return data;
  }
  const modelo=tipo=>{
    const r=structuredClone(specDefault[tipo]);
    if(tipo==='pessoa')r.parametros.calca=1.055;
    if(tipo==='pessoa')r.cores={pele:'#db9875',labio:'#a05a4b',barba:'#9d7056',olho:'#cbb9a6',iris:'#596d54',pupila:'#201c1b',brilho:'#fffce9',sobrancelha:'#4b3125',cabelo:'#402718',mecha:'#513420',fios:'#6a432b',tecido:'#295b4d',bolso:'#2b6050',costura:'#203b35',punho:'#29493d',capuz:'#2b5143',cordao:'#c6bca2',calca:'#585f60',sapato:'#3f6258'};
    return spec(r);
  };
  function rig(root,M){
    const h=root.malhaNativa.parametros.altura;
    return bones.slice(1).map(([tag,parent,p])=>{
      const orig=bones[joints[parent]][2],d=p.map((x,i)=>(x-orig[i])*h);
      const type=tag.split('-')[0];
      const dims={pescoco:[12,12,12],cabeca:[21,23,19],quadril:[28,8,18],perna:[11,36,12],joelho:[10,30,10],pe:[10,root.malhaNativa.retrato===2?14.4:11,21],
        ombro:[13,25,13],cotovelo:[11,25,11],mao:[8,10,7]};
      const [w,height,depth]=dims[type];
      return {...M.part(idFor(root.id,tag),tag,idFor(root.id,parent),d[0],d[1],w*h,height*h,'capsula','#66746d'),
        d:depth*h,z:d[2],ossoNativo:true,layer:'ossos',collider:['perna','joelho','pe'].includes(type),
        ...(['perna','joelho','pe'].includes(type)?{joint:{perna:'hip',joelho:'knee',pe:'ankle'}[type]}:{})};
    });
  }
  function uniquePart(all,id){
    check(clean(id,20),'ID de objeto inválido');check(!all.some(p=>p.id===id||p.id.startsWith(id+'-')),'ID já existe');
  }
  function create(source,id,raw,M,opts={}){
    const s=spec(raw),parts=source.parts;if(opts.clean)check(parts.length===1&&parts[0].id==='p1'&&!source.game?.player&&!source.direcao?.planos.length&&!source.direcao?.travas.length,'crie um projeto vazio ou acrescente a malha sem substituir');
    const data=structuredClone(source);
    if(opts.clean){data.parts=[];data.clips=[M.clip('base','Repouso')];data.direcao={versao:1,travas:[],planos:[],rigs:[]};}
    uniquePart(data.parts,id);
    check(data.parts.length+(s.tipo==='pessoa'?bones.length:1)<=48,'não cabem mais tantas peças');
    const h=s.tipo==='pessoa'?s.parametros.altura:1;
    const name=opts.name??(s.tipo==='pessoa'?'Viajante adulto':'Espírito de bruma');
    check(typeof name==='string'&&name.trim().length>0&&name.length<=40,'nome inválido');
    const root={...M.part(id,name,null,320,s.tipo==='pessoa'?326-130*h:150,s.tipo==='pessoa'?42*h:54,s.tipo==='pessoa'?52*h:100,'capsula',s.cores.vidro??defs.tecido),
      d:s.tipo==='pessoa'?28*h:54,malhaNativa:s,collider:s.tipo==='pessoa'};
    data.parts.push(root);
    if(s.tipo==='pessoa')data.parts.push(...rig(root,M));
    return data;
  }
  function edit(base,ops,moduleBody){
    check(Array.isArray(ops)&&ops.length>=1&&ops.length<=100,'envie de 1 a 100 ajustes');
    const x=spec(base);
    for(const o of ops){
      const op=o?.op;
      if(op==='cor'){
        fields(o,['op','regiao','cor'],'cor');check(regions.includes(o.regiao),'região desconhecida');
        x.cores[o.regiao]=tint(o.cor);
      }else if(op==='pessoa'){
        fields(o,['op','campo','valor'],'ajuste da roupa');check(x.tipo==='pessoa'&&Object.hasOwn(x.parametros,o.campo),'parâmetro da pessoa inválido');
        x.parametros[o.campo]=o.valor;
      }else if(op==='puxar'){
        fields(o,['op','vertice','delta'],'vértice');x.ajustes.push({v:o.vertice,delta:o.delta});
      }else if(op==='pintar'){
        fields(o,['op','face','cor'],'face');x.pincel.push({face:o.face,cor:o.cor});
      }else if(op==='perfil'){
        fields(o,['op','perfil'],'editar perfil');check(x.tipo==='perfil','objeto não é perfil');x.perfil=o.perfil;
        x.ajustes=[];x.pincel=[];x.fx={...x.fx,rosto:false};
      }else if(op==='efeito'){
        fields(o,['op','brilho','raio','particulas','rosto'],'efeito');check(x.tipo==='perfil','objeto não admite emissão de perfil');
        x.fx={brilho:o.brilho,raio:o.raio,particulas:o.particulas,rosto:o.rosto??x.fx.rosto};
      }else check(false,'operação desconhecida');
    }
    const approved=spec(x);shell(approved,moduleBody);return approved;
  }
  function poses(M,base,frame,kind='corrida'){
    const theta=tau*frame/28,s=Math.sin(theta),c=Math.cos(theta),k={};
    const put=(tag,v)=>{k[idFor(base,tag)]=[{...M.blank,...Object.fromEntries(Object.entries(v).map(([k,n])=>[k,n===0?0:n])),f:0}];};
    if(kind==='parado'){
      put('',{r:-.45});put('cabeca',{ry:1.5,r:.7,rx:1.6});put('ombro-e',{r:1.75,rx:-3});put('ombro-d',{r:-2.45,rx:2.5});
      put('cotovelo-e',{rx:11.25});put('cotovelo-d',{rx:7.3});
      put('mao-e',{ry:59});put('mao-d',{ry:-62});return k;
    }
    // Corrida articular em 28 quadros: apoio do calcanhar, compressão, ponta, voo e balanço.
    // A extensão vertical vem das duas cadeias do próprio rig, não de uma senoide de altura.
    const phase=((frame%28)+28)%28,rad=Math.PI/180,C=x=>Math.cos(rad*x),S=x=>Math.sin(rad*x);
    const hip=[23,19,15,10,5,0,-5,-10,-14,-17,-19,-19,-18,-16,-13,-8,0,10,21,30,38,42,43,42,39,36,32,27];
    const knee=[-14,-18,-22,-25,-27,-28,-27,-25,-21,-18,-16,-18,-25,-39,-55,-69,-82,-91,-96,-96,-94,-90,-82,-69,-54,-37,-23,-15];
    const sole=[5,1,0,0,0,0,-2,-5,-12,-22,-34,-48,-59,-65,-69,-72,-75,-74,-70,-62,-54,-48,-40,-27,-16,-6,-1,4];
    let down=0;
    put('quadril',{rx:8,ry:-5*c});
    put('cabeca',{rx:7+1.8*Math.sin(2*theta),ry:-4*c,r:-1.2*s});
    for(const [tag,side] of [['e',-1],['d',1]]){
      const step=(phase+(side<0?14:0))%28,i=Math.floor(step),j=(i+1)%28;
      const read=a=>lerp(a[i],a[j],step-i),a=read(hip),b=read(knee);
      const ankle=clamp(read(sole)-a-b,-40,20),d=ankle+a+b;
      const pass=side*Math.cos(theta+.42);
      put('ombro-'+tag,{rx:-13-30*pass,r:-side*(4.2+1.8*pass)});
      put('cotovelo-'+tag,{rx:74-15*pass,ry:-side*(14-6*pass)});
      put('mao-'+tag,{rx:-12,ry:-side*58});
      put('perna-'+tag,{rx:a});put('joelho-'+tag,{rx:b});put('pe-'+tag,{rx:ankle});
      down=Math.max(down,48*C(-8)+36*C(a)-S(a)+30*C(a+b)+S(a+b)+14.4*C(d)+Math.max(8.8*S(d),-14.8*S(d)));
    }
    const u=phase%14,flight=Math.sin(Math.PI*clamp((u-9)/5,0,1));
    put('',{y:129.65-down-6.9*flight,rx:-8,ry:4*c,r:1.5*s});
    return k;
  }
  function clips(M,base){
    const out=[];
    for(const [kind,t] of [['parado','Parado'],['corrida','Corrida']]){
      const c=M.clip(kind,t);c.frames=28;c.fps=kind==='corrida'?36:24;c.loop=true;
      for(let i=0;i<c.frames;i++)for(const [tag,key] of Object.entries(poses(M,base,i,kind)))M.putKey(c,tag,i,key[0]);
      out.push(c);
    }
    return out;
  }
  return Object.freeze({spec,modelo,create,edit,baked,transform,poses,clips,regions,defs,rig,bones,idFor});
})();
