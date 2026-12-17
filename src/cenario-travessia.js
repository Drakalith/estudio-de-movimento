'use strict';
// Biblioteca de volumes do Estúdio: medidas em centímetros, pivô no topo, frente +Z.
const CenarioTravessia=(()=>{
  const TAU=Math.PI*2, smooth=(a,b,t)=>a+(b-a)*t*t*(3-2*t);
  // Caixa chanfrada cacheada, sem subdivisões inúteis nas arestas grandes.
  function bevel(r=.105){
    const v=[],t=[],faces=[[0,-1,1,2],[0,1,2,1],[1,-1,2,0],[1,1,0,2],[2,-1,0,1],[2,1,1,0]];
    const grid=[-.5,-.5+r,0,.5-r,.5];
    for(const [axis,sign,u,w] of faces){
      let start=v.length/3;
      for(const z of grid)for(const x of grid){
        const p=[0,0,0];p[axis]=sign*.5;p[u]=x;p[w]=z;
        const q=p.map(d=>Math.max(-.5+r,Math.min(.5-r,d))),d=p.map((d,i)=>d-q[i]);
        const l=Math.hypot(...d)||1;
        const a=q.map((b,i)=>b+d[i]/l*r);a[1]+=.5;v.push(...a);
      }
      for(let j=0;j<4;j++)for(let i=0;i<4;i++){
        const a=start+j*5+i,b=a+1,d=a+5,c=d+1;t.push(a,c,b,a,d,c);
      }
    }
    return {vertices:v,triangles:t};
  }
  const chamfer=bevel();
  function solid(id,shape,x,y,z,w,h,d,color,extras={}){
    const {rounded=false,...others}=extras;
    return {id,name:id,parent:null,shape,x,y,z,w,h,d,r:0,rx:0,ry:0,color,...(rounded?{objectMesh:chamfer}:{}),...others};
  }
  function stage(){
    let list=[],n=0;
    const obj=(shape,x,y,z,w,h,d,c,k={})=>{
      const p=solid('decor-'+(++n),shape,x,y,z,w,h,d,c,k);list.push(p);return p;
    };
    const b=(x,y,z,w,h,d,c,k={})=>obj('caixa',x,y,z,w,h,d,c,k);
    const f=(x,y,z,w,h,d,c,k={})=>obj('esfera',x,y,z,w,h,d,c,k);
    const tube=(a,c,r,cor,emission=0)=>{
      const d=c.map((v,i)=>v-a[i]),len=Math.hypot(...d);
      const p=obj('capsula',...a,r,len,r,cor,{emission});
      const y=d.map(v=>v/len),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
      const a0=cross(y,Math.abs(y[2])>.9?[0,1,0]:[0,0,1]),l=Math.hypot(...a0),x=a0.map(n=>n/l);
      p.basis=[x,y,cross(x,y)];return p;
    };
    const reset=()=>{const old=list;list=[];return old;};
    return {obj,b,f,tube,reset};
  }
  function art(){
    const {b,f,tube,reset}=stage();
    const met='#82959b',metal='#a4b5b9',dark='#1f2834',wall='#c9ccbe',red='#ad3c39',blue='#355a68',black='#141d29';
    const tile=['#8f9990','#a6afa2','#969e93','#9ca69d','#b1baad','#929d94'];
    b(-30,0,351,183,19,574,'#797c76');b(48,-1,351,19,3,568,'#d6af4d');
    for(let z=76;z<=625;z+=15)b(47,-2.1,z,1.4,1.3,9,'#f6c861');
    for(let z=103,i=0;z<=621;z+=49,i++)for(let x=-101,j=0;x<=32;x+=32,j++)
      b(x,-1.5,z,30.8,1.65,47.8,tile[(i*13+j*3)%tile.length]);
    b(-126,-184,358,19,185,586,wall);
    for(let z=90,i=0;z<=629;z+=38,i++)for(let y=-173,j=0;y<-31;y+=27,j++){
      b(-115,y,z,3,25,36,tile[(i+j*3)%tile.length]);
    }
    b(-113,-51,358,3,18,586,'#267178');
    b(-112,-31,358,4,12,586,'#354e56');
    b(33,-186,360,345,14,590,'#818d86');
    for(let z=136;z<632;z+=83){
      b(-96,-171,z,19,171,19,'#b88d41',{rounded:true});
      b(-96,-22,z,20,20,20,'#536366',{rounded:true});
      b(-17,-169,z,112,5,8,'#d4eef2',{rounded:true,emission:.95});
      b(-17,-175,z,122,5,14,'#465960',{rounded:true});
    }
    b(-114,-124,330,6,12,111,'#142932',{rounded:true});
    b(-109,-122,332,2,8,95,'#295461',{emission:.6});
    b(-91,-42,255,13,4,57,'#57332b',{rounded:true});b(-83,-32,255,30,4,57,'#a6673f',{rounded:true});
    for(const z of [233,278])b(-83,-28,z,8,28,5,metal);
    for(let i=0;i<6;i++)b(-49,0-i*5,596+i*9,68,5+i*5,10,'#747b73');
    const platform=reset();
    // Aço sobre dormentes, e gomos curvos atrás da boca do túnel.
    b(131,36,433,150,20,1480,wall);
    for(const x of [101,166]){b(x,19,433,3.6,5,1440,metal);b(x,24,433,8,5,1440,'#525961');}
    for(let z=-65;z<1000;z+=39)b(132,25,z,100,13,10,'#635e54',{rounded:true});
    const arch=(z,rx,ry,r,col)=>{
      const at=i=>[130+rx*Math.cos(Math.PI*i/16),23-ry*Math.sin(Math.PI*i/16),z];
      for(let i=0;i<16;i++)tube(at(i),at(i+1),r,col);
    };
    b(225,-167,531,17,205,952,'#465963');
    b(130,-227,552,220,32,980,'#4a5960');
    b(0,-120,638,125,127,13,'#22414a');
    for(let z=636,i=0;z<=1040;z+=66,i++)arch(z,96,171,14,i%3===0?'#60737b':'#536670');
    for(let z=664;z<1030;z+=86)b(131,-140,z,20,4,5,'#d1eaef',{emission:.95,rounded:true});
    const tracks=reset();
    // Vagão de geometria 3D, não uma imagem. A cabine tem recorte e camadas próprias.
    b(126,-1,461,98,8,213,'#777f7d',{rounded:true});
    b(126,-139,461,107,11,207,metal,{rounded:true});
    b(126,-26,461,106,3,211,red);
    b(126,-11,461,110,5,211,dark);
    for(const x of [73,178]){
      b(x,-38,461,5.5,35,208,met,{rounded:true});
      b(x,-132,461,5,23,207,metal,{rounded:true});
      for(const z of [355,408,484,560])b(x,-118,z,6,89,11,metal,{rounded:true});
      for(const z of [378,524])b(x,-108,z,5.3,61,46,blue,{emission:.42});
    }
    b(126,-129,355,99,112,8,dark,{rounded:true});
    b(125,-114,350,65,59,3,'#293e4e',{rounded:true,emission:.13});
    b(125,-112,348,61,44,2,'#4f737c',{rounded:true,emission:.35});
    b(126,-56,350,80,5,2,red,{rounded:true,emission:.4});
    for(const x of [95,155]){
      f(x,-34,348,10,10,2,'#edf3c8',{emission:1});
      f(x+13,-29,347,6,6,2,'#eb7260',{emission:1});
    }
    const train=reset();
    for(const z of [430,468]){
      b(72,-116,z,6,115,36,metal,{rounded:true});b(69,-104,z,2,56,22,blue,{rounded:true});
      b(68,-39,z,3,3,34,red);
    }
    const doors=reset();
    b(122,0,502,100,11,328,'#867d78');
    b(122,-141,502,101,6,328,'#7e939c');
    b(73,-140,502,5,22,328,'#657f91');
    b(73,-54,502,5,54,328,'#a3a5a1');
    b(176,-140,502,5,21,328,'#6a8493');
    b(176,-53,502,6,53,328,'#a9aaa3');
    b(124,-137,666,106,139,9,'#4f626f',{rounded:true});
    b(126,-115,660,42,108,6,'#89a4ac',{rounded:true});b(126,-111,655,32,52,3,'#375568',{rounded:true});
    b(125,-131,660,49,11,4,'#5b422f',{rounded:true});b(125,-129,657,36,4,3,'#f6ab74',{emission:.90});
    b(124,-137,337,106,139,9,'#6a7d87',{rounded:true});
    b(126,-117,344,41,105,9,'#b3b8af',{rounded:true});b(126,-107,349,31,41,3,blue,{rounded:true});
    b(126,-132,348,47,8,3,'#5f4533',{rounded:true});b(126,-130,352,42,3,3,'#eda261',{emission:.85});
    for(const [a,z] of [[73,391],[176,391],[73,477],[176,477],[73,531],[176,531],[73,590],[176,590],[73,640],[176,640]]){
      b(a,-121,z,8,66,8,'#879599',{rounded:true});
    }
    for(const x of [172,77])for(const z of [389,480,553,614]){
      if(x===77&&z===480)continue;
      b(x+(x===77?5:-5),-71,z,11,44,51,'#8d5545',{rounded:true});
      b(x+(x===77?10:-10),-37,z,26,10,51,'#ca825c',{rounded:true});
      for(const e of [-15,1,16])b(x+(x===77?10:-10),-38,z+e,25,1,1.3,'#a76553',{rounded:true});
      b(x+(x===77?8:-8),-28,z,20,17,49,'#5c4a4a',{rounded:true});
    }
    for(const x of [96,152]){
      tube([x,-118,350],[x,-118,649],4,'#adbabc');
      for(const z of [368,396,425,451,488,520,560,590,623])tube([x,-119,z],[x,-100,z],3,'#a7b9c4');
      for(const z of [393,491,584,633])tube([x,-139,z],[x,-2,z],3.8,'#bdbca4');
    }
    b(123,-135,496,10,3,286,'#e6d4b1',{emission:1,rounded:true});
    for(const x of [177,72])for(const z of [375,435,507,559,615]){
      b(x,-118,z,2,61,43,'#284452',{emission:.15});b(x+(x>100?-2:2),-118,z,3,2,43,'#849cac');
      b(x+(x>100?-2:2),-112,z-9,1,1.5,12,'#6a4756',{emission:.35});
    }
    const interior=reset();
    // As formas dos arcos e faixas são reutilizáveis para uma segunda estação.
    b(129,-153,1590,80,5,2140,'#556975');
    b(186,-164,1590,16,206,2150,'#0b1822');b(127,31,1590,164,12,2150,'#283948');
    for(let i=0;i<28;i++){
      const z=565+i*77;
      b(175,-153,z,8,178,7,'#657d8b');
      b(160,-116,z,10,6,27,'#afd4dc',{emission:.85});
      b(107,15,z,2,5,76,met);b(151,15,z,2,5,76,met);
    }
    const bore=reset();
    const masonry=['#8d8270','#9b9279','#9f937b','#766f62','#857b68','#aaa28a','#746c61'];
    b(0,0,7,326,18,315,'#635e55');
    for(let i=0;i<9;i++)for(let j=0;j<9;j++)
      b(-139+j*34+(i%2?2:-2),-1,.5-135+i*35,32,2,33,masonry[(i*13+j*9)%masonry.length],{rounded:true});
    for(let i=0;i<7;i++){
      const y=-161+i*23;
      for(let j=0;j<11;j++)b(-146+j*29+(i%2?12:0),y,147,28,22,13,masonry[(i*3+j*4)%7],{rounded:true});
      for(const x of [-159,153])for(let j=0;j<11;j++)b(x,y,-132+j*27+(i%2?12:0),13,22,26,masonry[(i*4+j*3)%7],{rounded:true});
    }
    b(0,-169,4,326,12,315,'#3b424b');
    b(-103,-130,139,52,77,5,'#293948',{rounded:true});
    for(const x of [-123,-103,-84])b(x,-128,135,4,72,4,'#798f98',{rounded:true});
    b(-103,-97,134,48,4,4,'#7aa6b0',{rounded:true,emission:.55});
    for(let i=0;i<11;i++){
      const a=Math.PI*i/10;
      b(55+42*Math.cos(a),-54-52*Math.sin(a),135,19,21,16,'#b2a488',{r:-90+i*18,rounded:true});
    }
    for(const x of [13,97])for(let j=0;j<3;j++)b(x,-60+j*21,135,17,20,17,'#a29981',{rounded:true});
    b(55,-109,146,64,109,8,'#443f38',{rounded:true});
    for(let i=0;i<8;i++)b(28+i*7.8,-103,140,7.5,104,5,i%2?'#554436':'#654d37',{rounded:true});
    b(55,-46,136,62,5,5,'#424248');b(77,-51,133,4,13,6,'#a7824f',{rounded:true});
    b(-92,-54,65,74,9,61,'#a77b53',{rounded:true});
    for(const x of [-121,-65])for(const z of [43,86])b(x,-46,z,8,47,8,'#61442f',{rounded:true});
    b(-93,-41,68,69,12,49,'#715139',{rounded:true});
    b(-94,-37,39,33,7,2,'#997451',{rounded:true});
    b(-95,-53,18,44,6,23,'#725538',{rounded:true});
    for(const x of [-110,-81])b(x,-47,18,8,47,17,'#554638',{rounded:true});
    for(const [x,z] of [[111,91],[-122,114],[114,-83]]){
      b(x,-40,z,32,40,35,'#76573c',{rounded:true});b(x,-34,z,33,4,36,'#9c7954',{rounded:true});
      b(x,-11,z,33,4,36,'#504d47',{rounded:true});
    }
    // Fogão central feito de pedras e metal; a luz no chão é uma camada cenográfica, não sombra raytraced.
    for(let i=0;i<12;i++){const a=TAU*i/12;f(26*Math.cos(a),-8,14+24*Math.sin(a),15,10,14,'#4d4945');}
    b(0,-3,14,48,3,44,'#5a3a2c',{rounded:true});b(0,-2,14,70,2,64,'#805845',{rounded:true});
    b(1,-4,14,39,2,34,'#b35728',{rounded:true,emission:.25});
    for(const a of [-32,24,91])b(0,-6,14,35,6,6,'#452c24',{ry:a,rounded:true});
    f(0,-19,14,18,20,15,'#ed7038',{emission:.97,fire:1});
    f(2,-24,13,9,21,9,'#ffba6f',{r:7,emission:1,fire:2});
    f(-4,-25,14,8,21,10,'#f18d45',{r:-18,emission:.97,fire:3});
    for(let i=0;i<12;i++)f(Math.sin(i*1.7)*8,-10,14+Math.cos(i*3)*7,1.35,1.5,1.35,'#ffd18d',{emission:1,ember:i+1});
    b(-123,-51,61,12,9,12,'#7a573b',{rounded:true});f(-123,-67,61,9,18,9,'#ffe082',{emission:1});
    const penF=[];const a=[-83,-57,62],j=[-80,-75,68],head=[-76,-87,74];
    penF.push(tube(a,head,.85,'#d1a177',.44));
    for(let i=0;i<11;i++){
      const t=i/11,p=j.map((n,k)=>n+(head[k]-n)*t);
      const sw=Math.sin(Math.PI*t);
      penF.push(tube(p,[p[0]+(.9+4.2*sw),p[1]-3.5,p[2]+.3],.9,'#efca98',.35));
      penF.push(tube(p,[p[0]-(.5+2.2*sw),p[1]-2.8,p[2]-.6],.71,'#d9b487',.30));
    }
    for(const x of [-105,-89]){
      b(x,-58,62,17,5,24,'#6d3f28',{rounded:true});b(x,-59,63,16,3,23,'#e7c38a',{rounded:true});
      for(let j=0;j<4;j++)b(x,-59.4,57+j*3.5,11,1,1,'#aa7a51',{rounded:true});
    }
    b(-74,-59,55,8,7,8,'#242938',{rounded:true});
    const forge=reset();
    const all={platform,tracks,train,doors,interior,bore,forge};
    for(const [k,arr] of Object.entries(all))for(const a of arr)a.id=k+'-'+a.id;
    for(const p of penF)p.key='pena';
    return all;
  }
  function mix(a,b,t){return a.map((v,i)=>smooth(v,b[i],Math.max(0,Math.min(1,t))));}
  return Object.freeze({art,solid,bevel,mix});
})();
