'use strict';
// Retrato 2. Os pontos de controle estão em centímetros no mesmo espaço do rig.
// A versão do molde é preservada para que as pinceladas dos projetos antigos não mudem de face.
function retratoOficina(o,m){
  const {loft,egg,tube,v,face}=m,H=o.parametros.cabeca;
  const {sin,cos,PI,abs,exp,sqrt,max,min}=Math,tau=PI*2;
  const h=(x,y,z)=>[H*x,15+H*(y-15),z*H];
  const unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l);};
  const sub=(a,b)=>a.map((e,i)=>e-b[i]),add=(a,b)=>a.map((e,i)=>e+b[i]),mul=(a,k)=>a.map(e=>e*k);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const S=(p,q,t)=>p+(q-p)*t,F=(x,a,b)=>min(1,max(0,(x-a)/(b-a)));
  const sq=x=>x*x,g=(x,y,r,t)=>exp(-sq(x/r)-sq(y/t));
  const pt=(p)=>v(h(...p),'cabeca');
  const line=(path,w,reg,n=6)=>tube(path.map(p=>h(...p)),w.map(z=>z*H),reg,'cabeca',n);
  const peb=(x,y,z,w,a,b,reg,tilt=0,n=12,lat=6)=>egg(...h(x,y,z),w*H,a*H,b*H,reg,'cabeca',tilt,n,lat);
  // Na frente, variar x e depois y dá normal +z, mesmo para o lado esquerdo do rosto.
  function sheet(nx,ny,fn,reg,flip=false){
    let prev;
    for(let j=0;j<=ny;j++){
      const curr=Array.from({length:nx+1},(_,i)=>pt(fn(i/nx,j/ny)));
      if(prev)for(let i=0;i<nx;i++){
        const a=prev[i],b=prev[i+1],c=curr[i+1],d=curr[i];
        if(flip){face(a,c,b,reg);face(a,d,c,reg);}else{face(a,b,c,reg);face(a,c,d,reg);}
      }
      prev=curr;
    }
  }
  // largura, projeção da frente e da nuca por altura; interpolação cúbica não uniforme.
  const skull=[
    [1.6,2.3,1.3,-5.1],[2.7,4.8,4.85,-8.1],[4.8,7.02,7.18,-10.14],
    [7.3,8.12,8.27,-10.96],[9.9,8.34,8.57,-11.35],[11.5,8.35,8.7,-11.02],
    [13,8.31,8.25,-10.53],[14.9,8.45,8.38,-9.68],[16.4,8.27,8.26,-8.91],
    [18.3,7.82,8.16,-7.26],[20,7.47,8.4,-5.51],[21.5,7.13,8.32,-4.38],
    [23.1,6.40,8.05,-2.83],[24.4,5.18,8.39,-.35],[25.5,3.32,8.14,2.67],[26,1.46,7.27,4.68]
  ];
  function row(y){
    let i=0;while(i<skull.length-2&&y>skull[i+1][0])i++;
    const a=skull[max(0,i-1)],b=skull[i],c=skull[i+1],d=skull[min(skull.length-1,i+2)],u=F(y,b[0],c[0]);
    const x=u*u,h=c[0]-b[0];
    return [1,2,3].map(k=>b[k]*(2*x*u-3*x+1)+c[k]*(3*x-2*x*u)+
      (c[k]-a[k])/(c[0]-a[0])*h*u*(1-u)*(1-u)+(d[k]-b[k])/(d[0]-b[0])*h*x*(u-1));
  }
  function dz(x,y){
    const a=abs(x);
    // Frente, têmporas e maçãs; órbitas ficam abaixo do arco supraciliar.
    const cheek=.75*g(a-4.8,y-15.6,2.65,2.12)-.34*g(a-6.0,y-18.8,1.9,1.82);
    const lids=-.78*g(a-3.30,y-13.15,2.06,1.45)+.55*g(a-3.08,y-11,2.63,.95);
    // Dorso, ponta e narinas pertencem à própria superfície, não a uma peça colada.
    const bridge=1.22*g(x,y-14.4,1.14,3.0)+.70*g(x,y-16.2,1.05,2.24);
    const nose=1.78*g(x,y-17.1,1.16,1.04)+1.01*g(a-1.31,y-17.6,.66,.74)
        +.24*g(x,y-18.05,.36,.5)-.38*g(a-.98,y-18.06,.46,.36);
    const lips=.58*g(x,y-20.50,3.16,1.66)+.20*g(a-.44,y-19.25,.26,.82)-.16*g(x,y-22.14,1.85,.46);
    return cheek+lids+bridge+nose+lips+.19*g(x,y-24.12,2.28,1.08)+.07*sin(x*.7+y*.39);
  }
  function depth(x,y) {
    const [r,f,b]=row(y),c=sqrt(max(0,1-sq(x/r)));
    return (f+b)*.5+(f-b)*.5*c+dz(x,y)*c*c;
  }
  const samples=[1.6,2.7,4.8,6.5,7.6,8.8,9.6,10.4,11,11.5,12,12.5,13,13.5,14,14.5,15,15.6,16.2,16.7,17.1,17.45,17.86,18.12,18.45,18.9,19.35,19.9,20.32,20.72,21.18,21.65,22.12,22.62,23.23,23.82,24.4,25,25.55,26];
  loft(samples.map(y=>[y,0,0,1,1]),58,'pele',{tag:()=>['cabeca'],fx:(p,t)=>{
    // Maior densidade perto dos olhos e da ponta do nariz.
    const a=t-.56*sin(t),q=cos(a),y=p[1],[r,f,b]=row(y),x=r*sin(a);
    return h(x,y,(f+b)*.5+(f-b)*.5*q+sq(max(0,q))*dz(x,y));
  }});
  for(const d of [-1,1]){
    const sx=3.31*d,cy=13.16+d*.036;
    const eye=(x,y)=>depth(x,y)+.21+.54*max(0,1-sq((x-sx)/1.71)-sq((y-cy)/1.48));
    const lid=(u,top)=>{
      const b=sin(PI*u)**.78;
      return cy-.19*d*(u-.5)+(top?-.61:.48)*b+.025*sin(tau*u);
    };
    const eyeStart=m.vertices.length;
    sheet(14,4,(u,w)=>{
      const x=sx+(u-.5)*3.41,y=S(lid(u,true),lid(u,false),w);
      return [x,y,eye(x,y)];
    },'olho');
    // A íris é recortada pelas pálpebras: nunca há esferas saltando da face.
    for(const [rad,reg,offset] of [[.777,'anel',.045],[.688,'iris',.064],[.418,'pupila',.087]]){
      sheet(14,5,(u,w)=>{
        const x=sx+(u*2-1)*rad-.042,uy=(x-sx)/3.41+.5,dY=rad*sqrt(max(0,1-sq(2*u-1)));
        const y=S(max(lid(uy,true)+.011,cy-.08-dY),min(lid(uy,false)-.012,cy-.08+dY),w);
        return [x,y,eye(x,y)+offset];
      },reg);
    }
    peb(sx-.27,cy-.464,eye(sx-.27,cy-.35)+.105,.13,.21,.06,'brilho',0,8,4);
    peb(sx+.20,cy+.13,eye(sx+.20,cy+.18)+.084,.052,.10,.033,'brilho',0,7,3);
    for(const upper of [true,false]){
      const path=[],widths=[];
      for(let i=0;i<=10;i++){
        const u=i/10,x=sx+3.45*(u-.5),y=lid(u,upper);
        path.push([x,y,eye(x,y)+.064]);widths.push(.03+sin(u*PI)**.66*(upper?.074:.039));
      }
      line(path,widths,upper?'cilios':'labio',5);
      sheet(12,3,(u,r)=>{
        const x=sx+(u-.5)*3.46,y=lid(u,upper)+(upper?-1:1)*r*(.13+.42*sin(PI*u));
        return [x,y,S(eye(x,lid(u,upper))+.025,depth(x,y)-.055,r)+sin(PI*r)*.086];
      },'pele',upper);
    }
    // A piscada não troca o rosto nem a topologia. Registra o deslocamento local de
    // cada ponto da fenda e mantém a borda externa das pálpebras presa ao rosto.
    for(const p of m.vertices.slice(eyeStart)){
      const x=p.p[0]/H,y=15+(p.p[1]-15)/H,u=F(x,sx-1.725,sx+1.725);
      const top=lid(u,true),base=lid(u,false),pad=.13+.42*sin(PI*u);
      const bound=min(base,max(top,y)),close=cy+.095-.19*d*(u-.5);
      p.piscar=(close-bound)*H*(1-F(abs(bound-y),0,pad));
    }
    const brow=[],taper=[];
    for(let i=0;i<=9;i++){
      const t=i/9,x=d*(1.4+t*4.66),y=11.37-.63*sin(t*PI*.93)+.31*t+.14*d*(1-t);
      brow.push([x,y,depth(x,y)+.13]);taper.push((.16+.15*sin(t*PI))*(1-.84*t*t));
    }
    line(brow,taper,'sobrancelha',7);
    for(let j=0;j<6;j++){
      const [x,y,z]=brow[j+1];line([[x-.13*d,y+.08,z],[x+.08*d,y-.18,z+.17],[x+.49*d,y-.25,z-.12]],[.037,.057,.015],'fios',4);
    }
    const nostril=[.57,.82,1.12,1.44].map((u,i)=>[d*u,18.0+.11*sin(i)-i*.027,0]);
    line(nostril.map(([x,y])=>[x,y,depth(x,y)+.075]),[.034,.091,.103,.018],'narina',6);
    // Hélice, antélice e cavidade da orelha.
    peb(8.10*d,12.53,-.76,1.51,5.78,1.37,'pele',d*.22,14,7);
    peb(8.7*d,13.65,.11,.77,3.30,.74,'labio',d*.22,10,5);
    line([[8.25*d,13.96,.72],[8.80*d,13.35,.51],[9.44*d,13.81,.28],[9.40*d,15.2,.45],[8.90*d,16.59,.73],[8.26*d,17.44,.70]],[.14,.27,.27,.24,.22,.07],'pele');
    line([[8.58*d,14.34,.76],[8.76*d,15.18,.94],[8.33*d,16.12,.94]],[.07,.15,.10],'pele');
  }
  // Vermelhão com arco do cupido, sulco central discreto e lábio inferior mais claro.
  function oral(t){
    const x=t*5.54-2.77,y=20.64+.15*cos(PI*x/2.76)+.047*sin(PI*x/1.45);
    return [x,y,sin(PI*t)**.75];
  }
  for(const upper of [true,false])sheet(20,4,(t,w)=>{
    const [x,base,s]=oral(t);
    const y=base+(upper?-w*(.31+.13*g(abs(x)-.71,0,.53,1)):w*.47)*s;
    return [x,y,depth(x,y)+s*(.082+.14*sin(w*PI)-.08*w)+.03];
  },upper?'labio':'labio-luz',upper);
  const edge=Array.from({length:15},(_,i)=>oral(i/14));
  line(edge.map(([x,y,s])=>[x,y,depth(x,y)+.15*s+.042]),edge.map(([x,y,s])=>.019+.056*s),'narina',5);
  // Uma coroa contínua suporta as faixas curvas. A direção das mechas segue a risca,
  // não os eixos globais de um conjunto de esferas.
  const crown=(angle,p)=> {
    const front=max(0,cos(angle)),back=max(0,-cos(angle)),cut=1.81-.64*front+.62*back+.055*sin(5*angle);
    const b=p*cut,r=sin(b),x=9.10*r*sin(angle),z=-1.59+11.12*r*cos(angle)+Math.max(0,p-.87)*back*8;
    return [x,10.4-11.27*cos(b)+.29*sin(4*angle)*p,z];
  };
  loft(Array.from({length:10},(_,i)=>[i,0,0,1,1]),36,'cabelo',{tag:()=>['cabeca'],fx:(p,a,j,i)=>h(...crown(a,.016+i*.108))});
  // Mechas afiladas com seção lenticular, nervuras finas e pontas soltas.
  const spline=(a,t)=>{
    let b=t*(a.length-1),i=min(a.length-2,Math.floor(b)),u=b-i;
    const p=a[max(0,i-1)],q=a[i],r=a[i+1],s=a[min(i+2,a.length-1)];
    return p.map((v,j)=>q[j]+.5*u*(r[j]-v+u*(2*v-5*q[j]+4*r[j]-s[j]+u*(-v+3*q[j]-3*r[j]+s[j]))));
  };
  let ci=0;
  function lock(path,width,height,material){
    const n=ci++,len=7;
    function point(t,u,lift=0){
      const p=spline(path,t),a=unit(sub(spline(path,min(1,t+.02)),spline(path,max(0,t-.02)))),
         across=unit(cross(a,sub(p,[0,12,-2]))),normal=unit(cross(across,a));
      const w=width*(.32+.7*sin(PI*(t*.74+.04)))*(1-.96*t**4),rad=height*(.10+.91*sin(PI*(t*.86+.06)))*(1-.93*t**4);
      return add(p,add(mul(across,w*u),mul(normal,lift+rad*(1-1.17*u*u+.055*cos(u*14+n)))));
    }
    sheet(6,len,(p,t)=>point(t,p*2-1),material);
    // As mechas finas também existem no perfil; nenhuma é desenhada por cima da câmera.
    for(let j=0;j<3;j++){
      const k=-.64+.51*j+.09*sin(n*1.91+j);
      sheet(1,len,(p,t)=>point(.09+t*.909,k+(p-.5)*.071+.09*sin(3.9*t+n+j),.054+.045*sin(PI*t)),j===0?'fios':j===1?'mecha':'cabelo');
    }
    if(n%2===0){
      const start=point(.53,.74,.12),b=point(.78,.91,.18),end=point(1,1,.14);
      line([start,b,add(end,[.49*sin(n),.38,.26*cos(n)])],[.062,.048,.013],'fios',4);
    }
  }
  // Franja assimétrica, com mechas penteadas para a frente.
  const fringes=[
    [-8.35,10.15,3.42,-1.17],[-6.92,8.14,6.73,-1.24],[-5.45,9.04,7.92,-.77],
    [-3.6,7.43,8.93,-1.26],[-1.95,8.59,9.31,-1.43],[-.61,6.76,9.45,-.53],
    [1.62,7.66,9.68,-.44],[3.65,6.23,9.18,1.2],[5.42,8.67,7.90,1.33],
    [7.66,8.75,5.96,1.38],[8.91,11.92,2.66,1.1]
  ];
  for(let j=0;j<fringes.length;j++){
    const [x,y,z,sweep]=fringes[j],b=abs(x)/9,p=sin(j*1.74+.81),q=cos(j*1.31);
    lock([[x*.33+.63,-.46+b*2.3,-3.34+p],
          [x*.65+1.26-sweep*.63,-1.66+1.77*b+1.08*p,1.73-.98*b],
          [x*.74+1.23-sweep*.75,.28+1.82*b+.85*q,6.95-2.47*b],
          [x+.84-sweep*.72,3.64+1.11*p+1.08*b,9.77-3.64*b*b],
          [x+.15*p,y+.90*q,z+.42*p]],1.86+.29*p,1.43+.32*q,j%3===0?'mecha':'cabelo');
  }
  for(const side of [-1,1]){
    lock([[side*6.36,2.0,3.46],[side*7.84,5.6,3.84],[side*8.34,8.74,2.39],[side*8.40,12.42,1.55],[side*8.29,14.11,1.14]],1.25,.67,'cabelo');
  }
  for(let j=0;j<21;j++){
    const u=j/20,a=1.03+u*(tau-2.06),n=Math.sin(j*3.81)*.065;
    const path=[.15,.42,.70,.90,1.047+.055*cos(j*1.7)].map((s,i)=>{
      const p=crown(a+n+.094*Math.sin(i*.87+j*.52),s);
      return [p[0]*(1.055-.057*(i/4)**4),p[1]-.83+.23*i+.43*sin(j),p[2]*(1.061-.082*(i/4)**4)];
    });
    lock(path,2.11+.32*cos(j*2.33),1.28+.13*sin(j*2.17),j%3?'cabelo':'mecha');
  }
  for(let j=0;j<6;j++){
    const x=-4.4+j*1.6,di=sin(j*3.4);
    lock([[x*.35,1.2,-5.3],[x*.82,-.32,-3.38],[x,-1.56,-2.4],[x+di*.87,-1.94+.16*cos(j),-.7],[x+1.7*di+.3,-2.1+.84*sin(j*2.36),1.06]],1.04,.6,'mecha');
  }
  // Fios mais longos saem da silhueta junto à risca e às têmporas.
  for(let i=0;i<15;i++){
    const side=i%2?1:-1,u=i/14,ang=side*(1.20+u*.67);
    const pts=[.21,.35,.48,.63,.74].map((d,j)=>{
      const a=ang+.061*sin(i+j),p=crown(a,d);
      return [p[0]*(1.15+.07*sin(i)),p[1]-.9-.86*sin(j*.72+i),p[2]*1.03+.94*cos(i*2.39+j*.68)];
    });
    line(pts,[.035,.067,.061,.043,.011],i%3?'mecha':'reflet',4);
  }
  // Barba por fazer: pontas ligadas à superfície, variação determinística.
  for(let j=0;j<65;j++){
    const side=j%2?1:-1,y=20.1+.073*j+.38*sin(j*3.41);
    const x=side*(4.09+1.61*sin(j*2.09)-.041*j);
    const z=depth(x,y);
    line([[x,y,z+.018],[x+side*.052,y+.13,z+.075]],[.024,.011],'barba',4);
  }
}
