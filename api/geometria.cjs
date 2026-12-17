// Gerado diretamente de visor3D.mesh no HTML original.
const cache=new Map();
  const add=(a,b)=>a.map((v,i)=>v+b[i]);
  const mul=(a,k)=>a.map(v=>v*k);
  const sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit=a=>mul(a,1/(Math.hypot(...a)||1));
  function mesh(kind){
    if(cache.has(kind))return cache.get(kind);
    const vertices=[];
    const tri=(a,b,c,smooth=false)=>{
      const face=unit(cross(sub(b,a),sub(c,a)));
      for(const p of [a,b,c])vertices.push(...p,...(smooth?unit([p[0],p[1]-.5,p[2]]):face));
    };
    if(kind==='caixa'){
      const q=[[-.5,0,-.5],[.5,0,-.5],[.5,1,-.5],[-.5,1,-.5],[-.5,0,.5],[.5,0,.5],[.5,1,.5],[-.5,1,.5]];
      for(const [a,b,c,d] of [[0,3,2,1],[4,5,6,7],[0,1,5,4],[3,7,6,2],[0,4,7,3],[1,2,6,5]]){
        tri(q[a],q[b],q[c]);tri(q[a],q[c],q[d]);
      }
    }else if(kind==='escudo'||kind==='espada'){
      const outlines=kind==='escudo'?
        [[[-.43,0],[.43,0],[.5,.25],[.38,.7],[0,1],[-.38,.7],[-.5,.25]]]:
        [[[0,0],[.21,.15],[.18,.69],[-.18,.69],[-.21,.15]],[[-.5,.69],[.5,.69],[.5,.75],[-.5,.75]],[[-.13,.75],[.13,.75],[.13,1],[-.13,1]]];
      for(const outline of outlines){
        const front=outline.map(([x,y])=>[x,y,.5]),back=outline.map(([x,y])=>[x,y,-.5]);
        for(let i=1;i<outline.length-1;i++){tri(front[0],front[i],front[i+1]);tri(back[0],back[i+1],back[i]);}
        for(let i=0;i<outline.length;i++){
          const j=(i+1)%outline.length;
          tri(front[i],back[i],back[j]);tri(front[i],back[j],front[j]);
        }
      }
    }else if(kind==='losango'){
      const q=[[0,0,0],[0,1,0],[.5,.5,0],[0,.5,.5],[-.5,.5,0],[0,.5,-.5]];
      for(let i=0;i<4;i++){const a=q[2+i],b=q[2+(i+1)%4];tri(q[0],a,b);tri(q[1],b,a);}
    }else{
      const capsule=kind==='capsula';
      const rings=capsule
        ? [[0,0],[.04,.29],[.115,.44],[.22,.50],[.78,.50],[.885,.44],[.96,.29],[1,0]]
        : Array.from({length:11},(_,i)=>[(1-Math.cos(i*Math.PI/10))/2,Math.sin(i*Math.PI/10)/2]);
      const radial=16;
      const at=(i,j)=>{const [y,r]=rings[i],a=j*Math.PI*2/radial;return [Math.cos(a)*r,y,Math.sin(a)*r];};
      for(let i=1;i<rings.length;i++)for(let j=0;j<radial;j++){
        const a=at(i-1,j),b=at(i-1,j+1),c=at(i,j+1),d=at(i,j);
        if(i>1)tri(a,b,c,true);
        if(i<rings.length-1)tri(a,c,d,true);
      }
    }
    const value=vertices;cache.set(kind,value);return value;
  }

module.exports=mesh;
