'use strict';
// Dinâmica de fios de roupa: Verlet, âncora fixa, comprimentos e contato opcional.
// Eixos do motor em centímetros. Não altera esqueleto nem faz simulação integral de tecido.
const FioOficina=(()=>{
  const V=(v)=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
  const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  const c=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
  function test(raw){
    if(!Array.isArray(raw)||raw.length<2||raw.length>16||!raw.every(V))throw Error('Use 2–16 nós finitos para o fio.');
    if(raw.some((v,i)=>i&&d(v,raw[i-1])<.05))throw Error('Nós coincidentes no fio.');
  }
  function create(raw){
    test(raw);let p=raw.map(x=>[...x]),prev=p.map(x=>[...x]),acc=0;
    const links=raw.slice(1).map((q,i)=>d(q,raw[i]));
    function step(dt,anchor,g=[0,258,0],collide=null){
      if(!V(anchor)||!V(g)||typeof dt!=='number'||!Number.isFinite(dt))throw Error('Parâmetros inválidos no fio.');
      if(d(anchor,p[0])>Math.max(40,links.reduce((a,b)=>a+b,0)*2))p=raw.map(r=>r.map((n,i)=>n+anchor[i]-raw[0][i])),prev=p.map(r=>[...r]);
      acc+=Math.max(0,Math.min(.075,dt));const h=1/120;
      while(acc>=h){
        acc-=h;p[0]=[...anchor];prev[0]=[...anchor];
        for(let i=1;i<p.length;i++){
          const nx=p[i].map((x,k)=>x+(x-prev[i][k])*.968+g[k]*h*h);prev[i]=p[i];p[i]=nx;
        }
        for(let pass=0;pass<10;pass++){
          for(let i=1;i<p.length;i++){
            const n=d(p[i-1],p[i])||1,a=(n-links[i-1])/n;
            const v=p[i].map((x,k)=>(x-p[i-1][k])*a);
            if(i>1)p[i-1]=p[i-1].map((x,k)=>x+v[k]*.5);
            p[i]=p[i].map((x,k)=>x-v[k]*(i>1?.5:1));
            if(collide){
              const next=collide(p[i]);if(V(next))p[i]=next;
            }
          }
        }
      }
      return p.map(r=>[...r]);
    }
    return {step,rest:raw.map(r=>[...r]),lengths:[...links]};
  }
  function elipse(p,center,axes){
    const v=p.map((x,k)=>x-center[k]),s=Math.hypot(...v.map((x,k)=>x/axes[k]));
    if(s>=1)return p;
    if(s<1e-5)return [center[0],center[1],center[2]+axes[2]];
    return v.map((x,k)=>center[k]+x/s);
  }
  return Object.freeze({create,elipse,interpolar:c});
})();
