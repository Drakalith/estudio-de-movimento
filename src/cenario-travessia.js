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
    // Abóbada curva do corpo da estação; o revestimento e os arcos reaproveitam a
    // mesma malha. O passageiro pode olhá-la do início e no contracampo do rosto.
    const vault={vertices:[],triangles:[]};
    for(let i=0;i<=32;i++){
      const t=Math.PI*i/32,k=i*2;
      for(const z of [-.5,.5])vault.vertices.push(.5*Math.cos(t),1-Math.sin(t),z);
      if(i)vault.triangles.push(k-2,k,k+1,k-2,k+1,k-1);
    }
    b(52,-302,309,354,157,765,'#bcb7a6',{objectMesh:vault,detalhe:7});
    for(let z=-29;z<670;z+=83){
      b(52,-300,z,348,155,4,'#46545a',{objectMesh:vault,detalhe:8});
      for(const x of [-112.7,215.8]){
        b(x,-146,z,5,147,5,'#465865',{detalhe:8});
        b(x,-28,z,8,27,9,'#323f4b',{detalhe:6});
      }
      for(const x of [-49,6]){
        tube([x,-271,z],[x,-239,z],1.24,'#2c3941');
        b(x,-242,z,7,5.7,68,'#313e48');
        b(x,-237,z,5.22,3.6,62,'#e4efdf',{emission:.97,rounded:true});
      }
    }
    // Peças de ferro e dutos protegidos por presilhas no lado dos trilhos.
    for(const h of [-121,-113,-108,-99,-45]){
      tube([213,h,-60],[213,h,614],h===-121?5:2.3,h===-99?'#886344':'#172832');
    }
    for(let z=61;z<625;z+=47)b(210,-127,z,8,35,3,'#4c5960',{detalhe:6});
    const tile=['#8f9990','#a6afa2','#969e93','#9ca69d','#b1baad','#929d94'];
    b(-30,0,351,183,19,574,'#797c76');b(48,-1,351,19,3,568,'#d6af4d');
    for(let z=76;z<=625;z+=15)b(47,-2.1,z,1.4,1.3,9,'#f6c861');
    for(let z=103,i=0;z<=621;z+=49,i++)for(let x=-101,j=0;x<=32;x+=32,j++)
      b(x,-1.5,z,30.8,1.65,47.8,tile[(i*13+j*3)%tile.length],{detalhe:9});
    b(-126,-148,313,19,149,739,wall,{detalhe:8});
    for(let z=14,i=0;z<=629;z+=38,i++)for(let y=-144,j=0;y<-31;y+=22,j++){
      b(-115,y,z,3,21.1,37,tile[(i+j*3)%tile.length],{detalhe:8});
    }
    b(-113,-51,358,3,18,586,'#267178');
    b(-112,-31,358,4,12,586,'#354e56');
    // Placas suspensas. Os sinais são recortes vetoriais em malha, sem fonte externa.
    const glyph={L:['1000','1000','1000','1000','1111'],I:['111','010','010','010','111'],
       N:['1001','1101','1011','1001','1001'],H:['1001','1001','1111','1001','1001'],
       A:['0110','1001','1111','1001','1001'],'4':['1001','1001','1111','0001','0001'],
       S:['1111','1000','1111','0001','1111'],D:['1110','1001','1001','1001','1110'],
       ' ':['00','00','00','00','00'],'>':['0010','0001','11111','0001','0010']};
    function sign(z,word,x=-24,y=-210,reverse=false){
      const width=[...word].reduce((v,c)=>v+glyph[c][2].length+1,0);
      const img={vertices:[],triangles:[]};let off=0;
      for(const c of word){
        for(const [row,bits] of glyph[c].entries())for(let col=0;col<bits.length;col++)if(bits[col]==='1'){
          const k=img.vertices.length/3,left=(reverse?1:-1)*((off+col)/width-.5),w=(reverse?1:-1)/width;
          img.vertices.push(left,row/5,0,left+w,row/5,0,left+w,(row+1)/5,0,left,(row+1)/5,0);
          img.triangles.push(k,k+1,k+2,k,k+2,k+3);
        }
        off+=glyph[c][2].length+1;
      }
      const dz=reverse?1:-1;
      for(const s of [-1,1])tube([x+s*31,y-21,z],[x+s*31,y+2,z],1.1,'#22343e');
      b(x,y,z,92,20,4,'#253e41',{rounded:true});
      b(x,y+.92,z+dz*2.1,90,16.7,1.8,'#edba45',{emission:.67});
      b(x,y+4.2,z+dz*3.3,76,10.8,.1,'#1d303d',{objectMesh:img,emission:.61});
      b(x,y+19.1,z+dz*2,85,1.2,1,'#ffdf98',{emission:.96});
    }
    sign(345,'LINHA 4');sign(559,'SAIDA >',-29);
    sign(69,'LINHA 4',-22,-186,true);
    b(-45,-298,-26,146,299,9,'#2c464c',{detalhe:8});
    for(let i=0;i<7;i++)b(-43,-285+i*19,-20,143,18,4,'#798b84',{detalhe:8});
    for(const x of [-92,-65,-38,-11,16])b(x,-137,-18,22,132,2,'#687d80',{detalhe:6});
    for(const x of [-82,-52,-21,8])b(x,-160,-14,24,3,3,'#ffdfa7',{emission:.87});
    // Mostrador preso acima da plataforma, voltado para quem chega.
    tube([-89,-244,247],[-89,-182,247],2.38,'#233448');
    f(-89,-187,247,37,37,6,'#2a3339');
    f(-89,-184.4,244.43,32,32,2.43,'#f3e2c5',{emission:.70});
    const dial=(i,r)=>[-89-r*Math.sin(i*Math.PI/6),-168.4-r*Math.cos(i*Math.PI/6),242.9];
    for(let i=0;i<12;i++)tube(dial(i,12),dial(i,14.1),i%3===0?1.01:.54,'#303939');
    tube(dial(0,0),dial(10.12,8.1),1.32,'#17232c');
    tube(dial(0,0),dial(2.4,11),.95,'#17232c');
    tube(dial(0,0),dial(5.1,12),.5,'#b54b30');
    // Faixa tátil com linha branca e ressaltos.
    b(37,-1.97,351,1.9,1.5,566,'#f7dfad',{emission:.25});
    for(let i=0;i<3;i++)b(42+i*3.7,-2.35,351,.88,.63,565,'#faC457',{emission:.25});
    b(-114,-124,330,6,12,111,'#142932',{rounded:true});
    b(-79,-209,459,25,10,2,'#242c33',{rounded:true});
    tube([-79,-251,459],[-79,-209,459],1.25,'#262d33');
    // Caixa lateral de sinalização e luminárias de via.
    for(const x of [-85,-81,-77,-73])b(x,-206,457,2.22,3.3,3,'#dfa84c',{emission:.72});
    for(const z of [184,301,424,551]){
      b(-114,-98,z,5,29,28,'#515c56',{rounded:true,detalhe:6});
      b(-111,-95,z,4,25,23,'#b99645',{rounded:true});
      b(-108.5,-92,z,2,3,14,'#3a423a');b(-108.5,-87,z,2,2,11,'#272c2c');
      b(-108.5,-82,z,2,2,9,'#575e54');
    }
    for(let i=0;i<24;i++){
      const z=103+i*22.17,x=-112.5;
      b(x,-22+(i%3)*3,z,1.1,1.25+(i%6)*.46,10+i%5*2.0,i%4===0?'#667169':'#768074',{detalhe:4});
    }
    for(const z of [207,386,544]){
      b(42,-.9,z,5,.9,18,'#59706d',{rounded:true,detalhe:6});
      for(let i=0;i<5;i++)b(42,-1.2,z-6.8+i*3.1,4,.32,.9,'#263b39');
    }
    b(-109,-122,332,2,8,95,'#295461',{emission:.6});
    b(-91,-42,255,13,4,57,'#57332b',{rounded:true});b(-83,-32,255,30,4,57,'#a6673f',{rounded:true});
    for(const z of [233,278])b(-83,-28,z,8,28,5,metal);
    for(let i=0;i<6;i++)b(-49,0-i*5,596+i*9,68,5+i*5,10,'#747b73');
    const platform=reset();
    // Aço sobre dormentes, e gomos curvos atrás da boca do túnel.
    b(131,36,433,150,20,1480,wall);
    for(const x of [101,166]){b(x,19,321,3.6,5,1010,metal,{detalhe:6});b(x,24,321,8,5,1010,'#525961',{detalhe:6});}
    for(let z=-65;z<625;z+=39)b(132,25,z,100,13,10,'#635e54',{rounded:true,detalhe:5});
    const bend=(z)=>Math.max(0,z-620)/17+Math.pow(Math.max(0,z-620)/88,2)*2.15;
    const arch=(z,rx,ry,r,col)=>{
      const rad=16;
      const at=i=>[130+bend(z)+rx*Math.cos(Math.PI*i/rad),23-ry*Math.sin(Math.PI*i/rad),z];
      for(let i=0;i<rad;i++){
        const a=at(i),d=at(i+1),x=(a[0]+d[0])/2,y=(a[1]+d[1])/2;
        b(x,y-r/2,z,Math.hypot(d[0]-a[0],d[1]-a[1])+1.1,r,22,col,
           {r:Math.atan2(d[1]-a[1],d[0]-a[0])*180/Math.PI,rounded:true,detalhe:4});
      }
    };
    for(let z=622;z<1160;z+=22){
      b(132+bend(z),25,z,100,12,8,'#63574b',{rounded:true,detalhe:5});
      for(const x of [101,166]){
        const tangent=(bend(z+11)-bend(z-11))/22;
        b(x+bend(z),19,z,3.6,5,22.5,'#94acb3',{ry:Math.atan(tangent)*180/Math.PI,detalhe:6});
        b(x+bend(z),24,z,8,5,22.5,'#525961',{ry:Math.atan(tangent)*180/Math.PI,detalhe:6});
      }
    }
    b(225,-155,482,17,193,1100,'#566873',{detalhe:8});
    // A boca acompanha a altura da cabine. Fecha o fundo da estação sem tapar os trilhos.
    b(-47,-305,643,170,313,15,'#556464',{detalhe:8});
    b(129,-306,644,197,67,15,'#536165',{detalhe:8});
    for(let i=0;i<20;i++){
      const px=-95+(i%5)*26,py=-214+Math.floor(i/5)*38;
      b(px,py,634,25,37,4,i%3?'#778984':'#76837c',{detalhe:8});
    }
    b(-42,-128,621,132,26,5,'#223439',{rounded:true});
    b(-42,-129,617,128,1.8,2,'#edd694',{emission:.51});
    for(const x of [-85,-13]){
      b(x,-177,630,7,148,8,'#3b5556',{detalhe:6});
      b(x,-190,629,5,18,7,'#f7d58a',{emission:.86});
    }
    const archEdge={vertices:[],triangles:[]};
    for(let i=0;i<=26;i++){
      const a=Math.PI*i/26,k=2*i,x=.5*Math.cos(a);
      archEdge.vertices.push(x,0,0,x,1-.925*Math.sin(a),0);
      if(i)archEdge.triangles.push(k-2,k,k+1,k-2,k+1,k-1);
    }
    b(130,-274,633,192,297,9,'#4c5d60',{objectMesh:archEdge,detalhe:8});
    for(let z=636,i=0;z<=1040;z+=66,i++)arch(z,96,275,14,i%3===0?'#60737b':'#536670');
    for(let z=664;z<1030;z+=86)b(131+bend(z),-238,z,20,4,5,'#d1eaef',{emission:.95,rounded:true});
    const tracks=reset();
    // Vagão de geometria 3D, não uma imagem. A cabine tem recorte e camadas próprias.
    b(126,-1,461,98,8,213,'#777f7d',{rounded:true});
    b(126,-139,461,107,11,207,metal,{rounded:true});
    b(126,-26,461,106,3,211,red);
    b(126,-11,461,110,5,211,dark);
    for(const x of [73,178]){
      b(x,-38,461,5.5,35,208,met,{rounded:true});
      b(x,-138,461,5,13,207,metal,{rounded:true});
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
    for(const x of [73,178])for(const z of [366,399,423,480,552]){
      b(x+(x>100?1.1:-1.1),-28,z,1.25,3.5,21,'#7a898f',{rounded:true,detalhe:6});
      b(x+(x>100?1.1:-1.1),-38,z,1.1,1.2,19,'#899a9e',{emission:.12});
    }
    b(124,-126,347,53,9,3,'#7e8884',{rounded:true,detalhe:6});
    b(124,-124,345,46,4.5,1.6,'#263f42',{rounded:true,emission:.4});
    for(const x of [110,114,118,124,129,132,136])b(x,-123,344,2,1.8,1.1,'#f1b56a',{emission:.94});
    const train=reset();
    for(const z of [430,468]){
      b(72,-125,z,6,124,36,metal,{rounded:true});b(69,-104,z,2,56,22,blue,{rounded:true});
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
      b(x+(x===77?5:-5),-71,z,11,44,51,'#945744',{rounded:true,detalhe:3});
      b(x+(x===77?10:-10),-37,z,26,10,51,'#cc855d',{rounded:true,detalhe:3});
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
    // Pegadores em argola na barra, mapa de faixa e marca de emergência na cabine.
    for(const x of [96,152])for(const z of [368,396,425,451,488,520,560,590,623]){
      tube([x,-100,z],[x,-94,z-3.7],1.45,'#d6af67');
      tube([x,-100,z],[x,-94,z+3.7],1.45,'#d6af67');
      tube([x,-94,z-3.7],[x,-94,z+3.7],1.72,'#cca55e');
    }
    b(125,-69,651,33,6,2,'#85612a',{emission:.36});
    for(let i=0;i<6;i++)f(111+i*5.6,-67.7,649,2.38,1.94,1.5,i===2?'#fdcf68':'#cde2d8',{emission:.62});
    b(162,-88,655,8,18,4,'#9d3b30',{rounded:true,detalhe:6});
    b(162,-84,652,5,4,2,'#f3e3be',{emission:.39});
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
    // Reaproveita as bases e o arredondamento da estação. O beiral e as vigas da
    // forja contornam as zonas jogáveis em vez de ocupar o percurso.
    const masonry=['#8d8270','#9b9279','#9f937b','#766f62','#857b68','#aaa28a','#746c61'];
    b(0,0,7,326,18,315,'#635e55');
    for(let i=0;i<9;i++)for(let j=0;j<9;j++)
      b(-139+j*34+(i%2?2:-2),-1,.5-135+i*35,32,2,33,masonry[(i*13+j*9)%masonry.length],{rounded:true,detalhe:4});
    for(let i=0;i<7;i++){
      const y=-161+i*23;
      for(let j=0;j<11;j++)b(-146+j*29+(i%2?12:0),y,147,28,22,13,masonry[(i*3+j*4)%7],{rounded:true,detalhe:4});
      for(const x of [-159,153])for(let j=0;j<11;j++)b(x,y,-132+j*27+(i%2?12:0),13,22,26,masonry[(i*4+j*3)%7],{rounded:true,detalhe:4});
    }
    b(0,-169,4,326,12,315,'#4d4847',{detalhe:5});
    for(const z of [-118,-57,8,72,124]){
      b(0,-166,z,313,12,18,'#6e5441',{rounded:true,detalhe:5});
      b(0,-154,z+2,303,3,7,'#59473d',{rounded:true,detalhe:5});
    }
    for(const x of [-131,-47,47,131])b(x,-172,6,11,12,305,'#746050',{rounded:true,detalhe:5});
    for(let i=0;i<6;i++)for(let j=0;j<9;j++)b(-141+j*33.5+(i%2?6:0),-147+i*24,-149,31,23,12,
      masonry[(i*13+j*7)%7],{rounded:true,detalhe:4});
    for(const x of [-147,147])for(const z of [-116,-44,33,111])b(x,-153,z,15,154,14,'#655144',{rounded:true,detalhe:5});
    for(const z of [51,66,81,96])b(-101,-.5,z,36,.5,9,'#70868b',{r:0,ry:-9,emission:.22,detalhe:4});
    for(const x of [-116,-101,-86])b(x,-.7,75,1.2,.32,58,'#535b62',{ry:-9,emission:.12});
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
    b(-92,-54,65,74,9,61,'#a77b53',{rounded:true,detalhe:5});
    for(const x of [-121,-65])for(const z of [43,86])b(x,-46,z,8,47,8,'#61442f',{rounded:true});
    b(-93,-41,68,69,12,49,'#715139',{rounded:true,detalhe:5});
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
    b(-74,-58,55,8,5,8,'#3a3941',{rounded:true,detalhe:6});
    f(-74,-60.5,55,6.3,3.2,6.3,'#242735',{emission:.14});
    b(-123,-58.5,61,7,7.5,7,'#a88d62',{rounded:true,detalhe:5});
    tube([-123,-58,61],[-123,-62,61],.62,'#51433a');f(-123,-66.9,61,2.7,4.7,2.5,'#ffd58a',{emission:1,fire:1});
    for(const z of [45,92])b(-93,-53.7,z,71,.4,.9,'#76583f',{detalhe:5});
    // Ferraduras dobradas e ferramentas de metal com cabo, ao alcance da mesa.
    for(const z of [87,108]){
      for(let i=0;i<11;i++){
        const a=Math.PI*.13+i*Math.PI*1.74/11,c=Math.PI*.13+(i+1)*Math.PI*1.74/11;
        tube([-145,-91+7*Math.sin(a),z+7*Math.cos(a)],[-145,-91+7*Math.sin(c),z+7*Math.cos(c)],1.65,'#454a48');
      }
    }
    for(const [x,z] of [[111,75],[115,112]]){
      b(x,-14,z,13,14,16,'#6f553d',{rounded:true,detalhe:5});f(x,-15,z,8,2.7,10,'#242e33');
    }
    const forge=reset();
    // Pivôs no topo: eleva a cabine e as portas até a escala do Viajante adulto.
    for(const item of [...train,...doors,...interior]){
      item.y*=1.47;
      if(!item.basis){item.h*=1.47;continue;}
      // As barras horizontais não devem crescer em profundidade com o pé-direito.
      const [x,y,z]=item.basis[1],l=Math.hypot(x,y*1.47,z),axis=[x/l,y*1.47/l,z/l];
      item.h*=l;
      const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
      const side=cross(axis,Math.abs(axis[2])>.9?[0,1,0]:[0,0,1]),n=Math.hypot(...side);
      const right=side.map(v=>v/n);item.basis=[right,axis,cross(right,axis)];
    }
    const all={platform,tracks,train,doors,interior,bore,forge};
    for(const [k,arr] of Object.entries(all))for(const a of arr)a.id=k+'-'+a.id;
    for(const p of penF)p.key='pena';
    return all;
  }
  function mix(a,b,t){return a.map((v,i)=>smooth(v,b[i],Math.max(0,Math.min(1,t))));}
  return Object.freeze({art,solid,bevel,mix});
})();
