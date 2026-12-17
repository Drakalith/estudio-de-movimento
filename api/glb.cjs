'use strict';
// glTF 2.0 binário, Y para cima. Mantém a hierarquia nativa e animação rígida.
// Cada unidade do editor representa 1 cm. O arquivo nativo é a fonte de verdade.
const {Movimento:M,Diretor:D,EstudioForma:E,OficinaMalha:F,corpoOficina}=require('./motor.cjs'),mesh=require('./geometria.cjs');
const diff=(a,b)=>a.map((n,i)=>n-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=v=>{const n=Math.hypot(...v);return n>1e-12?v.map(x=>x/n):[0,1,0];};
const rgb=hex=>[1,3,5].map(i=>{const s=parseInt(hex.slice(i,i+2),16)/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4;});
function rot(q,k=M.blank){
  const x=-M.deg(q.rx+k.rx)*.5,y=M.deg(q.ry+k.ry)*.5,z=-M.deg(q.r+k.r)*.5;
  const cx=Math.cos(x),cy=Math.cos(y),cz=Math.cos(z),sx=Math.sin(x),sy=Math.sin(y),sz=Math.sin(z);
  return [sx*cy*cz-cx*sy*sz,cx*sy*cz+sx*cy*sz,cx*cy*sz-sx*sy*cz,cx*cy*cz+sx*sy*sz];
}
const pos=(q,k=M.blank)=>[(q.x+k.x)*.01,-(q.y+k.y)*.01,(q.z+k.z)*.01];
function groups(p){
  if(p.node||p.texture||p.surfaceTexture||p.cracked)throw Error('GLB rígido: '+p.name+' usa superfície, textura ou dano não convertível sem perda. Preserve o JSON ou use o filme HTML.');
  const out=[];
  function group(data,color=p.color,size=[p.w,p.h,p.d],offset=[0,0,0]){out.push({data,color,size,offset});}
  if(p.sculpt){
    E.mesh(p.sculpt).forEach((a,i)=>{if(a.length)group(a,E.palette[i].color);});
  }else if(p.objectMesh){
    const {vertices:v,triangles:t}=p.objectMesh,arr=[];
    for(let i=0;i<t.length;i+=3){
      const [a,b,c]=t.slice(i,i+3).map(j=>v.slice(j*3,j*3+3)),n=unit(cross(diff(b,a),diff(c,a)));
      for(const a1 of [a,b,c])arr.push(...a1,...n);
    }
    group(arr);
  }else group(mesh(p.shape));
  const plate=(x,y,w,h,c,z=p.d/2+1)=>group(mesh('caixa'),c,[w,h,2],[x,y,z]);
  if(p.decal==='rosto'){
    plate(0,p.h*.23,p.w*.77,p.h*.47,'#203d42');
    for(const x of [-p.w*.17,p.w*.17])plate(x,p.h*.41,9,5,'#bff3d1',p.d/2+3);
  }else if(p.decal==='peito'){
    plate(0,p.h*.27,p.w*.44,p.h*.34,'#254c4a');
    for(const x of [-7,0,7])plate(x,p.h*.42,4,4,'#c6f2b4',p.d/2+3);
  }
  if(!out.length)throw Error('Peça sem geometria: '+p.id);
  return out;
}
function binary(raw){
  const p=D.normal(raw);
  const root=p.parts.find(q=>!q.parent),mats=M.world(p.parts);
  const doc={asset:{version:'2.0',generator:'Estúdio de Movimento / Direção IA 1.0'},scene:0,scenes:[{name:p.name,nodes:[0]}],
    nodes:[{name:p.name,children:[],extras:{revisao:D.rev(p),escala:0.01}}],meshes:[],materials:[],animations:[],accessors:[],bufferViews:[],buffers:[]};
  const buffers=[],ids=new Map(p.parts.map((q,i)=>[q.id,i+1])),matsMap=new Map();
  let size=0,low=Infinity;
  function material(color,type){
    const name=type+' '+color;
    if(!matsMap.has(name)){
      const metal=type==='ferro'||type==='metal';
      const v={name,doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[...rgb(color),1],metallicFactor:metal?.28:0,roughnessFactor:type==='vidro'?.2:metal?.44:.75}};
      matsMap.set(name,doc.materials.push(v)-1);
    }
    return matsMap.get(name);
  }
  function access(values,n,range=false,target=false){
    if(!values.length||values.length%n||size+4*values.length>128_000_000)throw Error('Fluxo de vértices vazio, inconsistente ou maior que 128 MB.');
    const buf=Buffer.alloc(values.length*4);
    const view={buffer:0,byteOffset:size,byteLength:buf.length,...(target?{target:34962}:{})};
    const acc={componentType:5126,type:n===16?'MAT4':n===1?'SCALAR':'VEC'+n,count:values.length/n,bufferView:doc.bufferViews.push(view)-1};
    const min=Array(n).fill(Infinity),max=Array(n).fill(-Infinity);
    for(let i=0;i<values.length;i++){
      const k=i%n,x=Math.fround(values[i]);if(!Number.isFinite(x))throw Error('Valor 3D não finito.');
      buf.writeFloatLE(x,i*4);min[k]=Math.min(min[k],x);max[k]=Math.max(max[k],x);
    }
    if(range)Object.assign(acc,{min,max});
    size+=buf.length;buffers.push(buf);return doc.accessors.push(acc)-1;
  }
  for(const q of p.parts){
    if(q.ossoNativo||q.malhaNativa){
      doc.nodes.push({name:q.name,translation:pos(q),rotation:rot(q),extras:{id:q.id,camada:q.layer}});
      continue;
    }
    const primitives=[];
    for(const {data,color,size:scale,offset} of groups(q)){
      const verts=[],norms=[];
      if(data.length%18)throw Error('Triangulação incompleta em '+q.id);
      for(let i=0;i<data.length;i+=18){
        const v=[],n=[];
        for(let j=0;j<3;j++){
          const a=i+j*6;
          const src=[0,1,2].map(k=>data[a+k]*scale[k]+offset[k]);
          low=Math.min(low,-M.point(mats.get(q.id),...src).y*.01);
          v.push([src[0]*.01,-src[1]*.01,src[2]*.01]);
          n.push(unit([data[a+3]/scale[0],-data[a+4]/scale[1],data[a+5]/scale[2]]));
        }
        const face=cross(diff(v[1],v[0]),diff(v[2],v[0]));
        if(Math.hypot(...face)<1e-14)continue;
        const direction=n.reduce((total,normal)=>total+M.dot(face,normal),0);
        for(const j of direction>=0?[0,1,2]:[0,2,1]){verts.push(...v[j]);norms.push(...n[j]);}
      }
      if(verts.length)primitives.push({attributes:{POSITION:access(verts,3,true,true),NORMAL:access(norms,3,false,true)},material:material(color,q.material)});
    }
    if(!primitives.length)throw Error('Peça sem triângulos visíveis: '+q.id);
    const node={name:q.name,mesh:doc.meshes.push({name:q.id,primitives})-1,translation:pos(q),rotation:rot(q),
       extras:{id:q.id,assinatura:D.signature(q),camada:q.layer}};
    doc.nodes.push(node);
  }
  for(const q of p.parts){
    const parent=doc.nodes[q.parent?ids.get(q.parent):0];(parent.children??=[]).push(ids.get(q.id));
  }
  // Skins glTF usam os mesmos pesos e posições de repouso que o visor.
  // O pai das joints e da malha é deslocado em conjunto quando se ancora o chão.
  function unsigned(values,n,index=false){
    if(!values.length||values.length%n)throw Error('Índices incompletos.');
    const buf=Buffer.alloc((values.length*2+3)&~3);
    for(let i=0;i<values.length;i++){
      const x=values[i];if(!Number.isInteger(x)||x<0||x>=65536)throw Error('Índice glTF fora da faixa.');
      buf.writeUInt16LE(x,i*2);
    }
    const view={buffer:0,byteOffset:size,byteLength:values.length*2,target:index?34963:34962};
    const acc={componentType:5123,type:n===1?'SCALAR':'VEC'+n,count:values.length/n,bufferView:doc.bufferViews.push(view)-1};
    size+=buf.length;buffers.push(buf);return doc.accessors.push(acc)-1;
  }
  for(const q of p.parts.filter(a=>a.malhaNativa)){
    const raw=F.baked(q.malhaNativa,corpoOficina),world=F.transform(q,M,raw,mats),positions=[],normals=[],jointData=[],weights=[];
    const tags=Object.fromEntries(F.bones.map(([tag],i)=>[tag,i]));
    const skin=q.malhaNativa.tipo==='pessoa';
    for(const [i,point] of raw.points.entries()){
      const at=i*6,v=[world[at]*.01,-world[at+1]*.01,world[at+2]*.01];
      low=Math.min(low,v[1]);positions.push(...v);normals.push(...unit([world[at+3],-world[at+4],world[at+5]]));
      if(skin){const a=tags[point.tag]??0,b=tags[point.tag2]??a,w=a===b?0:point.t;
        const d=w>.999999?1:w<.000001?0:w;
        jointData.push(d===1?b:a,d===0||d===1?0:b,0,0);weights.push(d===1?1:1-d,d===1?0:d,0,0);}
    }
    const attributes={POSITION:access(positions,3,true,true),NORMAL:access(normals,3,false,true),
      ...(skin?{JOINTS_0:unsigned(jointData,4),WEIGHTS_0:access(weights,4,false,true)}:{})};
    const primitive=raw.groups.map(g=>{
      const seq=Array.from(g.ids);
      for(let i=0;i<seq.length;i+=3){const t=seq[i+1];seq[i+1]=seq[i+2];seq[i+2]=t;}
      const m=material(g.cor,q.malhaNativa.tipo==='perfil'?'vidro':'tecido');
      if(!skin&&q.malhaNativa.fx?.brilho&&g.cor===(q.malhaNativa.cores.vidro??F.defs.vidro))
        doc.materials[m].emissiveFactor=rgb(g.cor).map(v=>v*q.malhaNativa.fx.brilho*.65);
      return {attributes,indices:unsigned(seq,1,true),material:m};
    });
    const node={name:q.name+' · superfície',mesh:doc.meshes.push({name:q.id+'-malha',primitives:primitive})-1,extras:{id:q.id+'-malha',triangulos:raw.triangulos}};
    if(skin){
      const rest=F.bones.map(([tag])=>mats.get(F.idFor(q.id,tag)));
      const sign=[1,-1,1],flat=[];
      for(const f of rest){
        const b=f.basis.map((a,j)=>a.map((v,i)=>v*sign[i]*sign[j]));
        const t=[f.x*.01,-f.y*.01,f.z*.01];
        flat.push(b[0][0],b[1][0],b[2][0],0,b[0][1],b[1][1],b[2][1],0,b[0][2],b[1][2],b[2][2],0,
          -M.dot(b[0],t),-M.dot(b[1],t),-M.dot(b[2],t),1);
      }
      (doc.skins??=[]).push({name:q.id,skeleton:ids.get(q.id),joints:F.bones.map(([tag])=>ids.get(F.idFor(q.id,tag))),inverseBindMatrices:access(flat,16)});
      node.skin=doc.skins.length-1;
    }
    const meshIndex=doc.nodes.push(node)-1;
    if(skin)doc.scenes[0].nodes.push(meshIndex);else doc.nodes[0].children.push(meshIndex);
  }

  doc.nodes[0].translation=[-root.x*.01,-low,-root.z*.01];
  for(const c of p.clips){
    if(c.diagnostico)continue;
    const out={name:c.name,channels:[],samplers:[],extras:{id:c.id,loop:c.loop,origem:c.origin,fps:c.fps,quadros:c.frames}};
    let input;
    for(const q of p.parts){
      if(!c.tracks[q.id]?.length)continue;
      const a=[],b=[];let previous=null;
      for(let i=0;i<=c.frames;i++){
        const f=i===c.frames?(c.loop?0:c.frames-1):i;
        const k=M.jointPose(q,M.sample(c.tracks[q.id],f));a.push(...pos(q,k));
        let v=rot(q,k);if(previous&&v.reduce((sum,n,j)=>sum+n*previous[j],0)<0)v=v.map(n=>-n);
        b.push(...v);previous=v;
      }
      for(const [path,list,width,rest] of [['translation',a,3,pos(q)],['rotation',b,4,rot(q)]]){
        if(list.every((x,i)=>Math.abs(x-rest[i%width])<1e-10))continue;
        input??=access(Array.from({length:c.frames+1},(_,i)=>i/c.fps),1,true);
        const sampler=out.samplers.push({input,output:access(list,width),interpolation:'LINEAR'})-1;
        out.channels.push({sampler,target:{node:ids.get(q.id),path}});
      }
    }
    if(out.channels.length)doc.animations.push(out);
  }
  if(!doc.animations.length)delete doc.animations;
  doc.buffers.push({byteLength:size});
  const rawJson=Buffer.from(JSON.stringify(doc)),meta=Buffer.alloc((rawJson.length+3)&~3,32);rawJson.copy(meta);
  const head=Buffer.alloc(20),bin=Buffer.alloc(8);
  head.writeUInt32LE(0x46546c67);head.writeUInt32LE(2,4);head.writeUInt32LE(28+meta.length+size,8);
  head.writeUInt32LE(meta.length,12);head.writeUInt32LE(0x4e4f534a,16);
  bin.writeUInt32LE(size);bin.writeUInt32LE(0x004e4942,4);
  return Buffer.concat([head,meta,bin,...buffers]);
}
module.exports={binary};
