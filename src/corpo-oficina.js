'use strict';
// Formas autorais, sem raster, OBJ externo ou peças primitivas sobrepostas nas juntas.
function corpoOficina(o,m){
  const {ombros:O,cabeca:H,tecido:T,calca:C}=o.parametros,pi=Math.PI,tau=pi*2;
  const {egg,tube,loft,ring,strip,close,v,face,vertices}=m;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),s=(x)=>Math.sin(x),c=(x)=>Math.cos(x);
  const w=(t,a,b)=>clamp((t-a)/(b-a),0,1);
  const neck=p=>['pescoco',w(p[1],32,43),''];
  // Gola, cava e mangas usam os mesmos índices. Mangas modeladas ao redor do cotovelo
  // em vez de desenhar caixas separadas para antebraço e braço.
  const R=24,front=(p,a,j,i)=>{
    const [x,y,z]=p;
    const dress=o.retrato===2;
    const tension=dress?Math.pow(Math.max(0,c(a)),2)*(.43*s(i*.92+a*6.5)+.26*s(a*10-i*.4)):0;
    const drape=dress&&i>5?.61*s(a*3.0+i*.32):0;
    return [x,y+drape,z+(.14*s(i*1.7)*c(a*2)+.34*s(i*1.31+a*1.62)+tension)*T];
  };
  const omit={3:new Set([4,5,6,7,16,17,18,19]),4:new Set([4,5,6,7,16,17,18,19])};
  const rows=[
    [28.8,0,-.7,7.4,6.8],[33,0,-.7,14.5*O,8.9],[38,0,-.7,20.3*O,11.3*T],
    [47,0,-.9,21.8*O,12.6*T],[55,0,-.8,21*O,13.2*T],[62,0,-.65,19.5*O,12.6*T],
    [73,0,-.1,19.7*O,12.3*T],[82,0,.5,20.3*O,12.9*T],[88,0,.6,19.5*O,13.1*T],
    [93,0,0,19.01*O,12.1*T],[95.4,0,0,18.7*O,11.6*T]];
  if(o.retrato===2){
    rows[0]=[29.7,0,-.22,7.0,6.6];rows[1]=[33.1,0,-.32,13.5*O,9.1*T];
    rows[2]=[36.7,0,-.4,19.68*O,11.4*T];
    rows[8]=[87.6,0,.55,20.25*O,13.55*T];rows[9]=[91.4,0,.21,20.10*O,13.33*T];
    rows[10]=[95.7,0,.20,19.97*O,13.18*T];
  }
  const top=loft(rows,R,['capuz','tecido','tecido','tecido','tecido','tecido','tecido','tecido','costura','punho'],{omit,fx:front,tag:neck});
  for(const [side,sign,start] of [['d',1,4],['e',-1,16]]){
    const end=start+4,first=[...top[2].slice(start,end+1),top[3][end],top[4][end],
      ...top[4].slice(start,end).reverse(),top[3][start]];
    const sleeveTag=p=>p[1]<53?['',w(p[1],38,53),'ombro-'+side]:
      p[1]<73?['ombro-'+side,w(p[1],58,71),'cotovelo-'+side]:
      ['cotovelo-'+side,w(p[1],87,95),'mao-'+side];
    const sx=(d)=>sign*(d+(O-1)*17-(o.retrato===2?2.0:0));
    const path=[[48.2,sx(25.7),-.7,8.5*T,9.6*T,sign*-.47],
      [54.7,sx(26.3),-.65,8.15*T,9.15*T,sign*.15],[60,sx(26.4),-.7,8.4*T,8.7*T,sign*.24],
      [66,sx(27.2),0,8.5*T,8.5*T,sign*.16],[70,sx(28.5),.10,7.6*T,7.8*T,sign*.13],
      [77,sx(29.2),.2,6.9*T,7.1*T,sign*.21],[83,sx(29.7),.1,6.12*T,6.85*T,sign*.21],
      [86,sx(29.9),0,6.15*T,6.5*T,sign*.19],[89,sx(30),0,5.8*T,5.9*T,sign*.18],
      [92,sx(30),0,5.58*T,5.8*T,sign*.1]];
    if(o.retrato===2){
      path[0]=[43.42,sx(24.81),-.75,7.40*T,8.91*T,-sign*.63];
      path[1]=[47.77,sx(25.22),-.6,8.05*T,9.04*T,-sign*.42];
      path[2]=[56.4,sx(26.1),-.51,7.9*T,8.65*T,-sign*.12];
      path.splice(3,0,[61.8,sx(26.75),-.55,7.6*T,8.48*T,sign*-.06],[64.1,sx(27),-.63,8.18*T,8.68*T,sign*.27]);
      path.splice(-3,0,[84.45,sx(29.8),0,6.88*T,7.10*T,sign*-.15]);
    }
    const rs=path.map((p,i)=>ring(p,first.length,sleeveTag,(q,a)=>[q[0]+.31*c(a*3+i*2),q[1]+(o.retrato===2?.26*s(a*2+i):0),q[2]+.31*s(a*3+i*2)]));
    // Alinha os contornos por rotação cíclica e costura sem duplicar os vértices.
    let best=null,score=Infinity;
    for(const dir of [1,-1])for(let off=0;off<first.length;off++){
      const ix=first.map((_,i)=>(i*dir+off+2*first.length)%first.length);
      const sum=ix.reduce((d,k,i)=>{
        const a=vertices[first[i]].p,b=vertices[rs[0][k]].p;return d+a.reduce((x,v,j)=>x+(v-b[j])**2,0);
      },0);
      if(sum<score){best={ix,dir};score=sum;}
    }
    // A primeira faixa usa o contorno recortado; a sequência da manga conserva a orientação axial.
    for(let k=0;k<first.length;k++){
      const n=(k+1)%first.length,a=first[k],b=first[n],d=rs[0][best.ix[k]],e=rs[0][best.ix[n]];
      if(best.dir>0){face(a,b,e,'tecido');face(a,e,d,'tecido');}
      else {face(a,e,b,'tecido');face(a,d,e,'tecido');}
    }
    for(let i=1;i<rs.length;i++)strip(rs[i-1],rs[i],i>=rs.length-2?'punho':'tecido');
    close(rs.at(-1),'punho','mao-'+side,false);
    const handTag=()=>['mao-'+side];
    if(o.retrato===2){
      loft([[90,sx(30),.1,3.3,2.4],[94,sx(30.25),.17,3.43,2.38],[97.3,sx(30.38),.34,3.96,2.08],[100.45,sx(30.42),.75,3.71,1.91]],14,'pele',{tag:handTag});
      for(let j=0;j<4;j++){
        const d=(j-1.5)*1.75,x=30.4+d,len=[6.88,7.47,6.55,5.14][j];
        tube([[sx(x),99.27,.8],[sx(x+.042*d),101.36,1.07],[sx(x-.15+.052*d),99.8+len*.61,2.65],
          [sx(x-.43+.018*d),99.8+len,4.46+.27*j],[sx(x-.46+.014*d),99.96+len,4.93+.26*j]],
          [1.06,.96,.9,.72,.46],'pele','mao-'+side,7);
      }
      tube([[sx(27.95),95.28,1.08],[sx(26.66),97.64,2.25],[sx(25.98),99.82,2.58],[sx(25.84),101.22,3.13]],
        [1.47,1.12,.92,.49],'pele','mao-'+side,8);
      continue;
    }
    loft([[90,sx(30),0,4.1,3.4],[95,sx(30.6),.1,3.8,2.9],
      [99,sx(30.8),.9,3.95,2.6],[102,sx(30.6),1.3,3.6,2.22],[105,sx(30.2),1.9,2.87,1.88],
      [108,sx(29.7),2.8,1.75,1.2]],12,'pele',{tag:handTag});
    tube([[sx(28.2),97,1.6],[sx(26.4),99.6,2.7],[sx(26.2),102,4]],[1.55,1.5,.85],'pele','mao-'+side,7);
    for(const k of [0,1,2])tube([[sx(29.2+k*1.3),103.9,2.15],[sx(29.2+k*1.2),107.5-(k===2?.9:0),3.2]], [1.05,.57],'pele','mao-'+side,6);
  }
  // O bolso é uma superfície costurada sobre o tronco. As bocas são costuras
  // de geometria; o arquivo preserva grupos independentes pinceláveis.
  if(o.retrato===2){
    // Fileiras curvas evitam que o painel frontal atravesse a malha quando o moletom está largo.
    const where=(x,y)=>{
      const i=rows.findIndex(r=>r[0]>=y),b=rows[i],a=rows[i-1],t=(y-a[0])/(b[0]-a[0]);
      const mix=(k)=>a[k]+t*(b[k]-a[k]);
      const X=x*O,Z=mix(2)+mix(4)*Math.sqrt(Math.max(.001,1-(X/mix(3))**2));
      return [X,y,Z+1.22*T+.34*s((y-72)*pi/17)];
    };
    const bands=[[72.6,8.5],[74.2,8.9],[78.1,10.35],[82.6,13.38],[85.6,12.5],[86.54,12.1]];
    const quads=bands.map(([y,l])=>Array.from({length:13},(_,i)=>v(where((i-6)/6*l,y),'')));
    for(let j=1;j<quads.length;j++)for(let k=0;k<12;k++){
      const a=quads[j-1],b=quads[j];face(a[k],a[k+1],b[k+1],'bolso');face(a[k],b[k+1],b[k],'bolso');
    }
    for(const e of [-1,1])tube(bands.slice(0,4).map(([y,x])=>where(e*x,y)),[.19,.38,.39,.21],'costura','',6);
    for(const [y,x] of [bands.at(-1),bands[0]])tube(Array.from({length:13},(_,i)=>where((i-6)/6*x,y)),.16,'costura','',5);
  }else{
  const poc=(x,y)=>[x*O,y,(13.3*T+.78)-.016*x*x+.72*s(pi*(y-72)/17)];
  const pocket=[[0,74],[-8.9,74],[-13.4,84],[-10.8,89],[0,89],[10.8,89],[13.4,84],[8.9,74]];
  const ids=pocket.map(([x,y])=>v(poc(x,y),''));
  const center=v(poc(0,81.5),'');
  for(let i=0;i<ids.length;i++)face(center,ids[i],ids[(i+1)%ids.length],'bolso');
  for(const e of [-1,1])tube([[6.9*e,74],[8.9*e,76.2],[11.8*e,83.5]].map(([x,y])=>poc(x,y).map((n,i)=>i===2?n+.24:n)),.42,'costura','',6);
  tube([[-10.8,89],[0,90],[10.8,89]].map(([x,y])=>poc(x,y)),.4,'costura','',6);
  }
  // Capuz abaixado: faixa arredondada que cobre as costas da gola, dobrada no meio.
  loft([[27,0,-4.7,5.5,4.5],[30.1,0,-6.4,10.8,7.1],[33.9,0,-8.4,13.7,8.3],
    [38.4,0,-10.7,13.5,7.2],[44,0,-11.3,10.2,5.7],[49.2,0,-12.1,4.7,3.8]],
    24,['capuz','capuz','capuz','costura','capuz'],{tag:p=>['pescoco',w(p[1],28,45),''],
      fx:(p,a)=>[p[0],p[1]+(1.3*c(a*2)-.9*c(a))*Math.max(0,-c(a)),p[2]]});
  if(o.retrato===2){
    // Duas bordas da gola, com espessura e encaixe de ilhós.
    loft([[26.9,0,-2.6,7.06,7.8],[27.4,0,-2.2,8.67,9.17],[29.15,0,-1.75,10.5,9.85],[31.75,0,-1.25,12.22,9.86],[34.0,0,-.85,12.75,10.21],[35.8,0,-.8,12.42,10.51]],
       32,['costura','capuz','capuz','tecido','capuz'],{closed:false,tag:neck,fx:(p,a,j,i)=>{
         const fd=Math.max(0,c(a)),d=(5.12-i*.55)*fd**2+.34*s(a*3.0+i*.95);
         return [p[0],p[1]+d,p[2]+fd*.55];
       }});
    for(const e of [-1,1]){
      const path=[[e*10.5,28.3,-1],[e*10.67,29.4,2.2],[e*8.8,31.42,6.21*T],[e*5.24,33.13,9.09*T],[e*1.2,34.51,10.31*T],[-e*1.62,35.36,10.84*T]];
      tube(path,[.70,1.12,1.11,.92,.83,.24],'capuz','pescoco',8);
      egg(e*4.2,34.58,10.81*T,.84,1.75,.45,'metal-ilhos','pescoco',0,10,5);
    }
  }else tube([[-8,29.5,2],[-7.2,32.9,5],[-4.2,35.6,8.8],[0,35.8,9.9],[4.2,35.6,8.8],[7.2,32.9,5],[8,29.5,2]],
    [.53,.68,.8,.8,.8,.68,.53],'costura','pescoco',8);
  for(const [e,d] of [[-1,3],[1,0]]){
    const path=[[e*4.2,35.5,o.retrato===2?11.13*T:9.4],[e*4.2,41,12.3*T],[e*4.9,48,13.6*T],[e*4.8,55+d,13.8*T]];
    const first=vertices.length;
    tube(path,[.44,.38,.35,.34],'cordao','',8);
    const tip=[e*4.75,57+d,13.81*T];tube([path.at(-1),tip],.49,'punho','',8);
    for(const q of vertices.slice(first)){
      q.fio={e,t:w(q.p[1],35.5,57+d)};
    }
  }
  // Bifurcação do quadril nas duas pernas com o mesmo contorno na costura da virilha.
  const legStart=loft([[92,0,0,17.4,11.4],[99,0,0,19.7,12.3*C],[104.5,0,.4,19.3,11.6*C],[109.5,0,.5,18.5,10.2*C]],28,'calca',
    {closed:false,tag:()=>['quadril']});
  close(legStart[0],'calca','quadril',true);
  const lr=legStart.at(-1);
  const bridge=[v([0,113.5,6],'quadril'),v([0,117.5,.6],'quadril'),v([0,113.5,-5],'quadril')];
  for(const [tag,e] of [['d',1],['e',-1]]){
    const bod=p=>p[1]<121?['quadril',w(p[1],107,120),'perna-'+tag]:
      p[1]<140?['perna-'+tag,w(p[1],121,137),'joelho-'+tag]:
      ['joelho-'+tag,w(p[1],151,165),'pe-'+tag];
    const seam=e>0?[...lr.slice(0,15),...bridge.slice().reverse()]:[...lr.slice(14),lr[0],...bridge];
    const rs=[[114,e*9.5,-.1,9.2*C,9.8*C],[120,e*9.6,.1,9.1*C,9.2*C],[127,e*9.95,.8,8.45*C,8.5*C],
      [134,e*10.10,.25,8.1*C,8.2*C],[143,e*10.1,-.3,7.4*C,7.47*C],[149,e*10.17,.1,7.75*C,8.1*C],
      [152,e*10.2,-.1,6.6*C,7.2*C],[155,e*10.2,-.5,7.05*C,7.35*C],[159,e*10.2,-.1,6.4*C,7*C],
      [162,e*10.2,.2,6.0*C,6.3*C]].map((p,i)=>ring(p,seam.length,bod,(u,a)=>{
        return [u[0],u[1]+s(a*3+i*.75)*(i>4?1.17:.2),u[2]+.39*s(a*4+i*2.1)];
      }));
    let gap=Infinity,off=0;
    for(let a=0;a<seam.length;a++){
      const q=seam.reduce((x,u,i)=>x+vertices[u].p.reduce((b,z,k)=>b+(z-vertices[rs[0][(i+a)%seam.length]].p[k])**2,0),0);
      if(q<gap){gap=q;off=a;}
    }
    strip(seam,seam.map((_,i)=>rs[0][(i+off)%seam.length]),'calca');
    for(let i=1;i<rs.length;i++)strip(rs[i-1],rs[i],i>=9?'barra':'calca');
    close(rs.at(-1),'barra','pe-'+tag,false);
    const x=e*10.2,foot=()=>['pe-'+tag];
    if(o.retrato===2){
      // Empeine, vira, sola gasta e cadarços fora do cabedal. O calcanhar é mais estreito que a ponta.
      loft([[158.3,x,-1.67,5.91,6.26],[159.97,x,-1.59,6.13,6.9],[161.5,x,-.58,6.24,7.9],
          [164.38,x,2.78,6.45,11.16],[166.1,x,3.32,6.79,12.34],[168.66,x,3.40,6.89,12.72],
          [169.07,x,3.37,7.19,12.85],[171.46,x,3.23,7.12,12.85],[172.4,x,3.30,7.08,12.38]],22,
        ['barra','sapato','sapato','sapato','sapato','cadarco','sola','barra'],
        {tag:foot,fx:(q,a,j,i)=>{
          const lift=i>3?.92*Math.max(0,c(a))**6:.09;
          const z=q[2],d=i>2?.44:0;
          return [q[0]+s(a)*d*c(a)+e*Math.max(0,z)*.063,q[1]-lift,z];
        }});
      for(let j=0;j<4;j++){
        const z=5.37+j*1.90,y=159.63+j*1.10,v=x+e*z*.062;
        tube([[v-3.9,y+1.79,z-.52],[v-.27,y+.16,z+.08],[v+3.87,y+2.04,z+.65]],
          [.23,.32,.22],'cadarco','pe-'+tag,6);
      }
      for(const side of [-1,1])tube([[x+side*5.9,162,-5],[x+side*6.50,164,.5],
        [x+side*6.82+e*.33,165.4,5.2],[x+side*5.63+e*.76,166.2,10.22]],
        [.24,.37,.37,.18],'cadarco','pe-'+tag,6);
      continue;
    }
    loft([[159,x,-.8,5.5,6.3],[161,x,1.6,6.45,8.8],[164,x,2.8,6.95,11.1],[166.7,x,3.0,7.06,12.1],
      [169.5,x,3.3,7.38,12.25],[171,x,3.3,7.25,12.05],[172.4,x,3.3,7.06,11.85]],20,
    ['sapato','sapato','sapato','sapato','sola','sola'],{tag:foot,fx:(p,a)=>[p[0]+s(a)*.35*c(a),p[1],p[2]]});
    for(let j=0;j<3;j++){
      const z=6.4+j*2;
      tube([[x-3.75,163.7+j*.35,z],[x,162.7+j*.50,z+.55],[x+3.75,163.7+j*.35,z]],.31,'cadarco','pe-'+tag,7);
    }
    tube([[x-e*5.3,165,5],[x-e*6.4,164.2,1],[x-e*6.3,163.7,-4]],.38,'cadarco','pe-'+tag,7);
  }
  if(o.retrato===2){
    loft([[18.2,0,-2.31,4.08,4.05],[21.94,0,-1.73,4.61,4.64],[24.2,0,-1.23,4.72,4.91],
      [26,0,-1.02,4.92,5.12],[30.8,0,-.34,5.44,5.53],[35.1,0,0,6.22,6.28]],26,'pele',{tag:()=>['pescoco']});
  }else loft([[21.7,0,-.1,4.7,4.2],[25,0,0,5.65,5.1],[31,0,.4,6.1,5.9],[36,0,0,6.0,5.8]],16,'pele',{tag:()=>['pescoco']});
  if(o.retrato===2){retratoOficina(o,m);return;}
  // Molde 1.6 conserva a sequência de faces e vértices dos projetos já pintados.
  const h=(x,y,z)=>[x*H,15+(y-15)*H,z*H];
  const headTag=()=>['cabeca'];
  const faceRows=[[2.2,0,-.8,2.7,2.4],[4.1,0,-1.8,6.7,6.3],[6.5,0,-1.95,9.9,8.1],
    [10,0,-1.47,10.4,9.85],[13,0,-.9,10.25,10.35],[16,0,-.6,10.05,9.6],
    [20,0,-.37,8.8,9.02],[23.2,0,.3,7.2,8.2],[25.7,0,1.0,4.55,6.45],[26.9,0,1.2,2.0,3.2]];
  loft(faceRows,30,'pele',{tag:headTag,fx:(p,a)=>{
    const [x,y,z]=p,f=Math.max(0,c(a))**4;
    const nose=3.36*Math.exp(-((x/2.1)**2)-(((y-16.5)/3.65)**2));
    const bridge=1.52*Math.exp(-((x/1.64)**2)-(((y-13.25)/4.1)**2));
    const lips=.76*Math.exp(-((x/3.1)**2)-(((y-21.2)/1.15)**2));
    const lids=-.40*Math.exp(-(((Math.abs(x)-4.7)/2.55)**2)-(((y-12.2)/1.8)**2));
    return h(x,y,z+f*(nose+bridge+lips+lids));
  }});
  function eggH(x,y,z,rx,hy,rz,reg,tilt=0,n=14,lat=7){
    const q=h(x,y,z);egg(...q,rx*H,hy*H,rz*H,reg,'cabeca',tilt,n,lat);
  }
  function lineH(path,r,region,n=8){tube(path.map(p=>h(...p)),Array.isArray(r)?r.map(v=>v*H):r*H,region,'cabeca',n);}
  for(const d of [-1,1]){
    eggH(d*9.85,12.1,-.25,2.2,6.16,1.83,'pele',d*.22);
    eggH(d*10.54,13.75,.67,1.25,3.68,1.09,'labio',d*.16,10,5);
    eggH(d*4.45,10.81,8.64,2.95,3.82,1.26,'olho',d*.05,22,8);
    eggH(d*4.52,11.13,9.76,1.45,3.18,.33,'iris',0,18,8);
    eggH(d*4.48,11.46,10.03,.92,2.52,.19,'pupila',0,16,7);
    eggH(d*4.48-.40,11.71,10.17,.37,.72,.12,'brilho',0,10,5);
    lineH([[d*1.66,12.72,9.06],[d*2.4,11.5,9.72],[d*3.75,10.72,9.84],[d*5.15,10.73,9.31],[d*6.88,11.5,8.46],[d*7.34,12.2,7.88]],[.12,.18,.23,.23,.17,.10],'sobrancelha',7);
    lineH([[d*2.04,9.27,9.47],[d*3.52,8.54,9.63],[d*5.43,8.52,9.01],[d*7.47,9.26,7.70]],[.31,.54,.47,.17],'sobrancelha',8);
  }
  lineH([[-2.8,21,8.46],[-1.45,21.25,9.47],[0,21.33,9.90],[1.44,21.25,9.48],[2.8,21.04,8.46]],[.10,.20,.26,.20,.10],'labio',8);
  lineH([[-1.32,22.37,9.2],[0,22.48,9.89],[1.29,22.3,9.21]],[.11,.17,.11],'pele',7);
  // Cabelo de mechas arredondadas sobre uma touca contínua, não uma pilha de volumes esféricos.
  loft([[-1.3,.1,-3.1,2.6,2.2],[.3,.15,-2.7,7.7,6.8],[3.2,.1,-2.35,10.8,9.53],[6.5,0,-1.96,11.7,11.1],
    [10.6,0,-2.8,11.15,10.85],[15.8,0,-4.8,8.98,8.95],[18.6,0,-5.6,6.1,6.9]],
    28,'cabelo',{tag:headTag,fx:(p,a,j,i)=>{
      const front=Math.max(0,c(a)),back=Math.max(0,-c(a)),side=Math.abs(s(a));
      const l=[0,0,0,.23,.58,.84,1][i],x=p[0]+.22*s(j*2.9+i);
      return h(x,p[1]-l*(front*9.1+side*1.8-back*1.6)+.55*s(j*.97+i*.69),p[2]+.31*s(j*.78));
    }});
  const lock=(path,wide,mat)=>lineH(path,wide,mat,11);
  lock([[-6.8,4.04,.55],[-5.9,2.4,2.8],[-4.1,3.5,6.0],[-5.1,5.4,9.65],[-8.53,7.9,7.61]],[3.55,4.05,4.23,3.34,.2],'mecha');
  lock([[-5.9,1.02,-1.3],[-4.7,.46,2.6],[-3.05,2.12,6.79],[-1.57,5.91,9.18],[-2.5,8.41,9.41]],[2.51,3.68,3.95,2.95,.17],'cabelo');
  lock([[-2.6,-1.85,-3.7],[-1.65,.18,.55],[.9,2.68,5.4],[2.4,5.71,9.25],[.45,7.62,9.68]],[1.84,3.07,3.45,2.86,.16],'mecha');
  lock([[.15,-2.7,-4.75],[1.67,-.55,.4],[4.91,2.27,4.33],[7.27,5.74,7.69],[8.9,10.02,6.51]],[.38,3.15,3.28,2.4,.18],'cabelo');
  lock([[3.75,-.8,-5.38],[6.17,.89,-2.05],[8.28,3.4,1.38],[10.55,6.33,3.05],[11.35,9.07,1.45]],[1.15,3.18,3.39,2.93,.14],'mecha');
  lock([[8.2,4.28,-6.2],[10.07,6.4,-4.9],[10.5,9.73,-3.8],[9.8,14.24,-1.53]],[2.12,2.83,2.47,.19],'cabelo');
  lock([[-6.83,2.46,-6.66],[-9.1,4.68,-5.71],[-10.1,8.4,-3.46],[-9.93,13.1,-1.5]],[2.2,3,2.94,.19],'cabelo');
  lock([[-4.65,-.65,-7.6],[-5.9,2.29,-9.89],[-5.75,6.99,-10.97],[-6.5,13.2,-11.2]],[1.25,2.98,3.32,.18],'mecha');
  lock([[1.2,-.85,-8.5],[2.5,3.42,-10.97],[3.8,8.42,-12.68],[4.82,14.26,-11.32]],[1.5,3.6,3.29,.28],'cabelo');
}
